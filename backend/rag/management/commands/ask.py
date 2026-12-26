from django.core.management.base import BaseCommand

from rag import services


class Command(BaseCommand):
    help = (
        "Ask one question and print the answer, the scores and the retrieved passages."
    )

    def add_arguments(self, parser):
        parser.add_argument("question")

    def handle(self, *args, **options):
        result = services.answer(options["question"])
        self.stdout.write(
            f"STATUS: {result['status']}   best score: {result['best_score']}"
        )
        self.stdout.write(f"\nANSWER:\n{result['answer']}\n")
        for source in result["sources"]:
            self.stdout.write(f"SOURCE: {source['unit']} | {source['title']}")
        self.stdout.write("\nRETRIEVED (for tuning):")
        for hit in result["debug"]:
            preview = hit["text"][:90].replace("\n", " ")
            self.stdout.write(
                f"  {hit['score']:.3f}  {hit['unit']} | {hit['title']}: {preview}"
            )
