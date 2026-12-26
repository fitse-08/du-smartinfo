import mimetypes
import re
from pathlib import Path

from django.conf import settings

DOCUMENT_EXTENSIONS = {".txt", ".md", ".pdf", ".docx"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
SUPPORTED = DOCUMENT_EXTENSIONS | IMAGE_EXTENSIONS

OCR_PROMPT = (
    "Extract ALL visible text from this image accurately, preserving headings, dates, "
    "tables (using ' | ' between columns), numbers, and bullet points. Output ONLY the "
    "extracted text with no commentary. If there is no readable text, output nothing."
)


class ExtractionError(ValueError):
    """Raised when text cannot be extracted with a user-facing message."""


def chunk_text(text, size=1000, overlap=150):
    """Split text into chunks of about `size` characters.

    Paragraphs stay together where possible, and each chunk starts with the
    end of the previous one, so an answer cut at a boundary is not lost.
    """
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    pieces = []
    for paragraph in paragraphs:
        while len(paragraph) > size:
            cut = paragraph.rfind(" ", 0, size)
            if cut < size // 2:
                cut = size
            pieces.append(paragraph[:cut].strip())
            paragraph = paragraph[cut:].strip()
        if paragraph:
            pieces.append(paragraph)

    chunks, current = [], ""
    for piece in pieces:
        if current and len(current) + len(piece) + 2 > size:
            chunks.append(current)
            tail = current[-overlap:]
            if " " in tail:
                start = tail.index(" ") + 1
                tail = tail[start:]
            current = f"{tail}\n\n{piece}"
        else:
            current = f"{current}\n\n{piece}" if current else piece
    if current:
        chunks.append(current)
    return chunks


def _extract_image_text(path):
    """Extract text from an image using Gemini Vision (or Tesseract if installed)."""
    if settings.LLM_API_KEY and settings.LLM_MODEL:
        from google import genai
        from google.genai import types

        mime_type, _ = mimetypes.guess_type(str(path))
        if not mime_type or not mime_type.startswith("image/"):
            mime_type = "image/png"
        image_bytes = Path(path).read_bytes()
        client = genai.Client(api_key=settings.LLM_API_KEY)
        response = client.models.generate_content(
            model=settings.LLM_MODEL,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                OCR_PROMPT,
            ],
            config=types.GenerateContentConfig(temperature=0.0),
        )
        return (response.text or "").strip()

    try:
        import pytesseract
        from PIL import Image

        return pytesseract.image_to_string(Image.open(str(path))).strip()
    except ImportError:
        pass

    raise ExtractionError(
        "Image OCR requires LLM_API_KEY and LLM_MODEL in .env (for Gemini Vision) "
        "or a PDF/DOCX/TXT/MD file with selectable text."
    )


def extract_text(path):
    """Read plain text from a .txt, .md, .pdf, .docx, or image (.png/.jpg/.jpeg/.webp) file."""
    path = Path(path)
    suffix = path.suffix.lower()
    if suffix in {".txt", ".md"}:
        return path.read_text(encoding="utf-8", errors="ignore")
    if suffix == ".pdf":
        from pypdf import PdfReader

        pages = PdfReader(str(path)).pages
        return "\n\n".join((page.extract_text() or "") for page in pages)
    if suffix == ".docx":
        import docx

        document = docx.Document(str(path))
        parts = [p.text for p in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                parts.append(" | ".join(cell.text.strip() for cell in row.cells))
        return "\n\n".join(p for p in parts if p.strip())
    if suffix in IMAGE_EXTENSIONS:
        return _extract_image_text(path)
    raise ExtractionError(
        f"Unsupported file type: {suffix}. Use .pdf, .docx, .txt, .md, .png, .jpg, .jpeg, or .webp."
    )
