from django.core.management.base import BaseCommand

from rag import services


class Command(BaseCommand):
    help = "Re-embed all stored document chunks using the currently configured EMBEDDING_MODEL."

    def handle(self, *args, **options):
        count = services.reembed_all()
        self.stdout.write(f"Re-embedded {count} chunks.")
