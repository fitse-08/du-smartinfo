from rag.services import _fake_embedding


def cosine(a, b):
    return sum(x * y for x, y in zip(a, b))


def test_fake_embedding_prefers_shared_words():
    doc = _fake_embedding("Request a transcript at the Registrar office")
    related = _fake_embedding("How do I apply for a transcript?")
    unrelated = _fake_embedding("Where is the library?")
    assert len(doc) == 384
    assert cosine(doc, related) > cosine(doc, unrelated)
