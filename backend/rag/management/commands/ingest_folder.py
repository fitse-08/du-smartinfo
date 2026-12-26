from pathlib import Path

from django.core.management.base import BaseCommand

from rag import services
from rag.text import SUPPORTED, extract_text


class Command(BaseCommand):
    help = "Ingest .txt, .md, .pdf and .docx files. Folder layout: unit/category/file."

    def add_arguments(self, parser):
        parser.add_argument("folder", nargs="?", default="knowledge")

    def handle(self, *args, **options):
        root = Path(options["folder"])
        if not root.is_dir():
            self.stderr.write(f"Folder not found: {root}")
            return
        total = 0
        for path in sorted(root.rglob("*")):
            if not path.is_file() or path.suffix.lower() not in SUPPORTED:
                continue
            parts = path.relative_to(root).parts
            unit = parts[0] if len(parts) > 1 else "General"
            category = parts[1] if len(parts) > 2 else ""
            try:
                text = extract_text(path)
            except Exception as exc:
                self.stderr.write(f"SKIPPED {path}: {exc}")
                continue
            if len(text.strip()) < 50:
                self.stderr.write(f"SKIPPED {path}: no readable text (scanned PDF?)")
                continue
            title = path.stem.replace("_", " ").replace("-", " ")
            _, count = services.ingest_document(title, unit, category, text, str(path))
            total += 1
            self.stdout.write(
                f"OK  {unit} / {category or '-'} / {title}: {count} chunks"
            )
        self.stdout.write(f"Done. {total} documents ingested.")
