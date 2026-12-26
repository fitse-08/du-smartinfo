import logging
import tempfile
import time
from datetime import date
from pathlib import Path

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from . import services
from .models import Document, StaffProfile
from .permissions import IsApprovedStaff, IsSuperAdmin, is_superadmin
from .text import IMAGE_EXTENSIONS, SUPPORTED, ExtractionError, extract_text

logger = logging.getLogger(__name__)
User = get_user_model()

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
VALID_APPROVAL_STATUSES = {code for code, _ in StaffProfile.APPROVAL_CHOICES}
CANONICAL_CATEGORIES = {
    code.lower(): code for code, _ in Document.CATEGORY_CHOICES
}


def error(code, message, status=400, extra=None):
    payload = {"code": code, "message": message}
    if extra:
        payload.update(extra)
    return Response({"error": payload}, status=status)


def _is_valid_full_name(name):
    if not name or len(name) < 2 or len(name) > 150:
        return False
    has_letter = False
    for ch in name:
        if ch.isalpha():
            has_letter = True
        elif not ch.isspace():
            return False
    return has_letter


def _parse_iso_date(raw_value, field_label):
    value = (raw_value or "").strip()
    if not value:
        return None, None
    try:
        return date.fromisoformat(value), None
    except ValueError:
        return None, f"{field_label} must be a valid date (YYYY-MM-DD)."


def _user_json(user):
    profile = getattr(user, "staff_profile", None)
    if is_superadmin(user):
        return {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "name": user.get_full_name() or user.username,
            "role": "admin",
            "unit": profile.department if profile else "",
            "staff_id": profile.staff_id if profile else "",
            "approval_status": "approved",
        }
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "name": profile.full_name if profile else user.username,
        "role": "dept",
        "unit": profile.department if profile else "",
        "staff_id": profile.staff_id if profile else "",
        "approval_status": profile.approval_status if profile else "pending",
    }


def _staff_request_json(profile):
    return {
        "id": profile.id,
        "full_name": profile.full_name,
        "department": profile.department,
        "staff_id": profile.staff_id,
        "email": profile.user.email,
        "approval_status": profile.approval_status,
        "rejection_reason": profile.rejection_reason,
        "reviewed_by": profile.reviewed_by.username if profile.reviewed_by else None,
        "reviewed_at": profile.reviewed_at.isoformat() if profile.reviewed_at else None,
        "created_at": profile.created_at.isoformat(),
    }


def _document_json(doc, include_internal=False):
    data = {
        "id": doc.id,
        "title": doc.title,
        "unit": doc.unit,
        "category": doc.category,
        "start_date": doc.start_date.isoformat() if doc.start_date else None,
        "end_date": doc.end_date.isoformat() if doc.end_date else None,
        "is_currently_valid": doc.is_currently_valid(),
        "created_at": doc.created_at.isoformat(),
    }
    if include_internal:
        data["status"] = doc.status
        data["chunks"] = doc.chunks.count()
        data["submitted_by"] = doc.submitted_by.username if doc.submitted_by else None
    return data


@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def csrf_token(request):
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def auth_me(request):
    if not request.user.is_authenticated:
        return Response({"authenticated": False, "user": None})
    if not is_superadmin(request.user):
        profile = getattr(request.user, "staff_profile", None)
        if not profile or profile.approval_status != "approved":
            logout(request)
            return Response({"authenticated": False, "user": None})
    return Response({"authenticated": True, "user": _user_json(request.user)})


@api_view(["POST"])
@parser_classes([JSONParser])
@permission_classes([AllowAny])
def auth_register(request):
    full_name = " ".join((request.data.get("full_name") or "").split())
    department = (request.data.get("department") or "").strip()
    staff_id = (request.data.get("staff_id") or "").strip()
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    confirm_password = request.data.get("confirm_password") or ""

    if not _is_valid_full_name(full_name):
        return error(
            "invalid_full_name",
            "Full name must contain alphabetic letters and spaces only (no numbers or punctuation).",
        )
    if not department or len(department) > 120:
        return error(
            "invalid_department", "Please enter a valid department or office name."
        )
    if not staff_id or len(staff_id) < 2 or len(staff_id) > 50:
        return error("invalid_staff_id", "Please enter a valid staff ID.")
    try:
        validate_email(email)
    except DjangoValidationError:
        return error("invalid_email", "Please enter a valid email address.")
    if len(password) < 8:
        return error("weak_password", "Password must be at least 8 characters long.")
    if password != confirm_password:
        return error("password_mismatch", "Password and confirm password do not match.")

    if StaffProfile.objects.filter(staff_id__iexact=staff_id).exists():
        return error(
            "staff_id_taken", "A staff account with this Staff ID already exists."
        )
    if User.objects.filter(username__iexact=staff_id).exists():
        return error(
            "staff_id_taken", "A staff account with this Staff ID already exists."
        )
    if User.objects.filter(email__iexact=email).exists():
        return error("email_taken", "An account with this email address already exists.")

    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=staff_id,
                email=email,
                password=password,
                first_name=full_name[:150],
                is_active=True,
                is_staff=False,
                is_superuser=False,
            )
            profile = StaffProfile.objects.create(
                user=user,
                full_name=full_name,
                department=department,
                staff_id=staff_id,
                approval_status="pending",
            )
    except IntegrityError:
        return error(
            "account_exists",
            "An account with that Staff ID or email already exists.",
            status=409,
        )

    return Response(
        {
            "status": "pending",
            "message": (
                "Your staff registration has been submitted and is pending superadmin "
                "approval. You will be able to sign in once approved."
            ),
            "request": _staff_request_json(profile),
        },
        status=201,
    )


@api_view(["POST"])
@parser_classes([JSONParser])
@permission_classes([AllowAny])
def auth_login(request):
    identifier = (
        request.data.get("identifier") or request.data.get("username") or ""
    ).strip()
    password = request.data.get("password") or ""

    if not identifier or not password:
        return error("missing_credentials", "Enter your email/staff ID and password.")

    matched_user = (
        User.objects.filter(
            Q(username__iexact=identifier) | Q(email__iexact=identifier)
        )
        .select_related("staff_profile")
        .first()
    )
    if not matched_user:
        profile = (
            StaffProfile.objects.filter(staff_id__iexact=identifier)
            .select_related("user")
            .first()
        )
        matched_user = profile.user if profile else None

    if not matched_user:
        return error("invalid_credentials", "Invalid login credentials.", status=401)

    user = authenticate(request, username=matched_user.username, password=password)
    if not user:
        return error("invalid_credentials", "Invalid login credentials.", status=401)

    if is_superadmin(user):
        login(request, user)
        return Response(_user_json(user))

    profile = getattr(user, "staff_profile", None)
    if not profile or profile.approval_status == "pending":
        return error(
            "pending_approval",
            "Your staff account request is still pending superadmin approval.",
            status=403,
            extra={"approval_status": "pending"},
        )
    if profile.approval_status == "rejected":
        reason = profile.rejection_reason.strip()
        msg = "Your staff account request was rejected by the superadmin."
        if reason:
            msg = f"{msg} Reason: {reason}"
        return error(
            "account_rejected",
            msg,
            status=403,
            extra={"approval_status": "rejected", "rejection_reason": reason},
        )

    login(request, user)
    return Response(_user_json(user))


@api_view(["POST"])
@permission_classes([AllowAny])
def auth_logout(request):
    logout(request)
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([IsSuperAdmin])
def staff_requests_list(request):
    qs = StaffProfile.objects.select_related("user", "reviewed_by").order_by(
        "-created_at"
    )
    status_filter = (request.query_params.get("status") or "").strip().lower()
    if status_filter:
        if status_filter not in VALID_APPROVAL_STATUSES:
            return error("bad_status", "Invalid approval status filter.")
        qs = qs.filter(approval_status=status_filter)
    return Response([_staff_request_json(p) for p in qs])


@api_view(["PATCH"])
@parser_classes([JSONParser])
@permission_classes([IsSuperAdmin])
def staff_request_detail(request, pk):
    profile = (
        StaffProfile.objects.select_related("user", "reviewed_by")
        .filter(pk=pk)
        .first()
    )
    if not profile:
        return error("not_found", "Staff account request not found.", status=404)

    new_status = (
        request.data.get("approval_status") or request.data.get("status") or ""
    ).strip().lower()
    if new_status not in VALID_APPROVAL_STATUSES:
        return error("bad_status", "Invalid approval status.")

    reason = (request.data.get("rejection_reason") or "").strip()
    profile.approval_status = new_status
    profile.rejection_reason = reason if new_status == "rejected" else ""
    profile.reviewed_by = request.user
    profile.reviewed_at = timezone.now()
    profile.save(
        update_fields=[
            "approval_status",
            "rejection_reason",
            "reviewed_by",
            "reviewed_at",
        ]
    )
    return Response(_staff_request_json(profile))


@api_view(["GET"])
@permission_classes([AllowAny])
def rag_status(request):
    return Response(services.get_status())


@api_view(["POST"])
@permission_classes([AllowAny])
def chat(request):
    question = (request.data.get("question") or "").strip()
    if not question:
        return error("empty_question", "Please type a question.")
    if len(question) > 500:
        return error(
            "question_too_long", "Please keep your question under 500 characters."
        )
    include_debug = bool(request.data.get("debug", False)) and is_superadmin(
        request.user
    )
    return Response(services.answer(question, include_debug=include_debug))


@api_view(["GET"])
@permission_classes([AllowAny])
def public_documents(request):
    qs = Document.objects.currently_available().order_by("unit", "-created_at")
    unit_filter = (request.query_params.get("unit") or "").strip()
    if unit_filter:
        qs = qs.filter(unit__iexact=unit_filter)
    category_filter = (request.query_params.get("category") or "").strip().lower()
    if category_filter:
        canonical = CANONICAL_CATEGORIES.get(category_filter)
        if not canonical:
            return error(
                "invalid_category",
                "Category must be News, Events, or Announcements.",
            )
        qs = qs.filter(category__iexact=canonical)
    return Response([_document_json(d, include_internal=False) for d in qs])


@api_view(["GET"])
@permission_classes([AllowAny])
def public_units(request):
    qs = Document.objects.currently_available().order_by("unit")
    counts = {}
    for doc in qs:
        key = doc.unit.strip()
        if not key:
            continue
        counts[key] = counts.get(key, 0) + 1
    units = [
        {"id": name, "name": name, "updates": count}
        for name, count in sorted(counts.items(), key=lambda pair: pair[0].lower())
    ]
    return Response(units)


@api_view(["GET", "POST"])
@parser_classes([JSONParser, MultiPartParser, FormParser])
@permission_classes([IsApprovedStaff])
def documents(request):
    admin_user = is_superadmin(request.user)

    if request.method == "GET":
        qs = Document.objects.select_related("submitted_by").order_by("-created_at")
        if not admin_user:
            qs = qs.filter(submitted_by=request.user)
        category_filter = (request.query_params.get("category") or "").strip().lower()
        if category_filter and category_filter in CANONICAL_CATEGORIES:
            qs = qs.filter(category__iexact=CANONICAL_CATEGORIES[category_filter])
        return Response([_document_json(d, include_internal=True) for d in qs])

    title = (request.data.get("title") or "").strip()
    profile = getattr(request.user, "staff_profile", None)

    # Enforce registered department/office on the backend — never trust the unit
    # supplied by the browser for department staff accounts.
    if not admin_user:
        if not profile or not profile.department.strip():
            return error(
                "missing_department",
                "Your staff account does not have a registered department.",
                status=400,
            )
        unit = profile.department.strip()
    else:
        unit = (
            (request.data.get("unit") or "").strip()
            or (profile.department.strip() if profile else "")
        )

    raw_category = (request.data.get("category") or "").strip().lower()
    category = CANONICAL_CATEGORIES.get(raw_category)
    if not category:
        return error(
            "invalid_category",
            "Please select a valid category: News, Events, or Announcements.",
        )

    text = (request.data.get("text") or "").strip()
    client_request_id = (request.data.get("client_request_id") or "").strip()[:64] or None

    start_date, start_err = _parse_iso_date(
        request.data.get("start_date"), "Start date"
    )
    if start_err:
        return error("invalid_start_date", start_err)
    end_date, end_err = _parse_iso_date(request.data.get("end_date"), "End date")
    if end_err:
        return error("invalid_end_date", end_err)
    if start_date and end_date and start_date > end_date:
        return error(
            "invalid_date_range",
            "Start date cannot be after the end date.",
        )

    upload = request.FILES.get("file")
    if not title or not unit:
        return error("missing_fields", "Title and department/unit are required.")

    source_file = "text"
    extract_started = time.monotonic()
    if upload:
        suffix = Path(upload.name).suffix.lower()
        if suffix not in SUPPORTED:
            return error(
                "bad_file_type",
                "Use a .pdf, .docx, .txt, .md, .png, .jpg, .jpeg, or .webp file.",
            )
        if upload.size > MAX_UPLOAD_BYTES:
            return error("file_too_large", "The file must be smaller than 10 MB.")
        try:
            with tempfile.NamedTemporaryFile(suffix=suffix) as handle:
                for part in upload.chunks():
                    handle.write(part)
                handle.flush()
                text = extract_text(handle.name)
        except ExtractionError as exc:
            return error("ocr_unavailable", str(exc))
        except Exception:
            logger.exception("Failed to extract text from uploaded file %s", upload.name)
            return error(
                "file_read_error",
                "Could not read text from this file. Make sure it is not corrupted "
                "or password-protected.",
            )
        source_file = Path(upload.name).name
    extract_seconds = time.monotonic() - extract_started

    if len(text.strip()) < 50:
        if upload and Path(upload.name).suffix.lower() in IMAGE_EXTENSIONS:
            return error(
                "no_text",
                "Could not find enough readable text in this image (minimum 50 characters).",
            )
        return error("no_text", "No readable text found. Scanned PDFs need OCR first.")

    # Approved staff publish immediately — no per-document approval queue.
    doc, count, is_duplicate = services.ingest_document(
        title,
        unit,
        category,
        text,
        source_file=source_file,
        status="approved",
        start_date=start_date,
        end_date=end_date,
        submitted_by=request.user,
        client_request_id=client_request_id,
    )
    logger.info(
        "Upload handled doc=%s unit=%s dup=%s extract=%.2fs chunks=%d",
        doc.id,
        unit,
        is_duplicate,
        extract_seconds,
        count,
    )
    return Response(
        {
            **_document_json(doc, include_internal=True),
            "chunks": count,
            "duplicate": is_duplicate,
        },
        status=200 if is_duplicate else 201,
    )
