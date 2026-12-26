import pytest
from rest_framework.test import APIClient

from rag import services
from rag.models import Chunk, Document


def vec(index):
    values = [0.0] * 384
    values[index] = 1.0
    return values


def make_document(title, status):
    doc = Document.objects.create(title=title, unit="Registrar", status=status)
    Chunk.objects.create(
        document=doc, position=0, text=f"{title} text", embedding=vec(0)
    )
    return doc


@pytest.mark.django_db
def test_only_approved_documents_are_retrieved(monkeypatch, settings):
    settings.LLM_MODE = "extractive"
    settings.SIMILARITY_THRESHOLD = 0.8
    make_document("Approved doc", "approved")
    make_document("Pending doc", "pending")
    make_document("Rejected doc", "rejected")
    monkeypatch.setattr(services, "embed_query", lambda question: vec(0))

    result = services.answer("How do I get a transcript?")

    assert result["status"] == "answered"
    assert {d["title"] for d in result["debug"]} == {"Approved doc"}


@pytest.mark.django_db
def test_weak_evidence_is_refused_without_calling_the_model(monkeypatch, settings):
    settings.LLM_MODE = "llm"
    settings.LLM_API_KEY = "test-key"
    settings.LLM_MODEL = "test-model"
    settings.SIMILARITY_THRESHOLD = 0.8
    make_document("Approved doc", "approved")
    monkeypatch.setattr(services, "embed_query", lambda question: vec(5))

    def must_not_be_called(prompt):
        raise AssertionError("The model must not be called when evidence is weak")

    monkeypatch.setattr(services, "call_llm", must_not_be_called)

    result = services.answer("Where is the library?")

    assert result["status"] == "refused"
    assert result["nearest_unit"] == "Registrar"


@pytest.mark.django_db
def test_model_saying_not_found_becomes_a_refusal(monkeypatch, settings):
    settings.LLM_MODE = "llm"
    settings.LLM_API_KEY = "test-key"
    settings.LLM_MODEL = "test-model"
    settings.SIMILARITY_THRESHOLD = 0.8
    make_document("Approved doc", "approved")
    monkeypatch.setattr(services, "embed_query", lambda question: vec(0))
    monkeypatch.setattr(services, "call_llm", lambda prompt: "NOT_FOUND.")

    assert services.answer("Something unrelated")["status"] == "refused"


@pytest.mark.django_db
def test_not_found_inside_normal_answer_is_not_refused(monkeypatch, settings):
    settings.LLM_MODE = "llm"
    settings.LLM_API_KEY = "test-key"
    settings.LLM_MODEL = "test-model"
    settings.SIMILARITY_THRESHOLD = 0.8
    make_document("Approved doc", "approved")
    monkeypatch.setattr(services, "embed_query", lambda question: vec(0))
    monkeypatch.setattr(
        services,
        "call_llm",
        lambda prompt: "If the portal shows NOT_FOUND, contact the Registrar [1].",
    )

    result = services.answer("What does that error mean?")

    assert result["status"] == "answered"
    assert len(result["sources"]) == 1


@pytest.mark.django_db
def test_missing_llm_key_returns_unavailable(monkeypatch, settings):
    settings.LLM_MODE = "llm"
    settings.LLM_API_KEY = ""
    settings.LLM_MODEL = "test-model"
    settings.SIMILARITY_THRESHOLD = 0.8
    make_document("Approved doc", "approved")
    monkeypatch.setattr(services, "embed_query", lambda question: vec(0))

    result = services.answer("How do I get a transcript?")

    assert result["status"] == "unavailable"


@pytest.mark.django_db
def test_chat_api_hides_debug_by_default(monkeypatch, settings):
    settings.LLM_MODE = "extractive"
    settings.SIMILARITY_THRESHOLD = 0.8
    make_document("Approved doc", "approved")
    monkeypatch.setattr(services, "embed_query", lambda question: vec(0))

    client = APIClient()
    res = client.post("/api/v1/chat/", {"question": "Transcript?"}, format="json")
    assert res.status_code == 200
    assert "debug" not in res.data

    res_debug = client.post(
        "/api/v1/chat/", {"question": "Transcript?", "debug": True}, format="json"
    )
    assert res_debug.status_code == 200
    assert len(res_debug.data["debug"]) == 1


@pytest.mark.django_db
def test_document_approval_toggle_and_status_endpoint(settings):
    settings.EMBEDDING_MODEL = "fake"
    settings.LLM_MODE = "extractive"
    doc = make_document("Transcript Guide", "pending")
    client = APIClient()

    assert len(client.get("/api/v1/rag/documents/?status=approved").data) == 0
    assert len(client.get("/api/v1/rag/documents/?status=pending").data) == 1

    patch = client.patch(
        f"/api/v1/rag/documents/{doc.id}/", {"status": "approved"}, format="json"
    )
    assert patch.status_code == 200
    assert patch.data["status"] == "approved"

    status_res = client.get("/api/v1/rag/status/")
    assert status_res.status_code == 200
    assert status_res.data["approved_documents"] == 1
    assert "llm_api_key" not in status_res.data
    assert "image_ocr_available" in status_res.data


@pytest.mark.django_db
def test_image_upload_without_ocr_key_returns_clear_error(settings):
    from django.core.files.uploadedfile import SimpleUploadedFile

    settings.LLM_API_KEY = ""
    client = APIClient()
    img = SimpleUploadedFile("notice.png", b"\x89PNG\r\n\x1a\nfake", content_type="image/png")
    res = client.post(
        "/api/v1/rag/documents/",
        {"title": "Notice Image", "unit": "Registrar", "file": img},
        format="multipart",
    )
    assert res.status_code == 400
    assert res.data["error"]["code"] == "ocr_unavailable"


@pytest.mark.django_db
def test_image_upload_with_mocked_ocr_indexes_document(monkeypatch, settings):
    from django.core.files.uploadedfile import SimpleUploadedFile

    from rag import services as rag_services
    from rag import views as rag_views

    settings.EMBEDDING_MODEL = "fake"
    monkeypatch.setattr(
        rag_views,
        "extract_text",
        lambda path: (
            "Dilla University registration for semester two opens on February 10, 2027 "
            "at the Registrar office for all regular undergraduate students."
        ),
    )
    monkeypatch.setattr(rag_services, "embed_passages", lambda texts: [vec(0) for _ in texts])
    client = APIClient()
    img = SimpleUploadedFile("calendar.jpg", b"\xff\xd8\xff\xe0fake", content_type="image/jpeg")
    res = client.post(
        "/api/v1/rag/documents/",
        {"title": "Semester Two Dates", "unit": "Registrar", "file": img},
        format="multipart",
    )
    assert res.status_code == 201
    assert res.data["chunks"] == 1
    assert res.data["status"] == "approved"
