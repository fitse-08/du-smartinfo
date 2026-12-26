import csv

from django.core.management.base import BaseCommand

from rag import services


class Command(BaseCommand):
    help = "Run questions from a CSV (columns: question,expect,keyword) and report the results."

    def add_arguments(self, parser):
        parser.add_argument("csv_file")
        parser.add_argument("--out", default="eval_results.csv")

    def handle(self, *args, **options):
        with open(options["csv_file"], encoding="utf-8") as handle:
            rows = list(csv.DictReader(handle))
        results, checked, passed = [], 0, 0
        for row in rows:
            result = services.answer(row["question"])
            expect = (row.get("expect") or "").strip().lower()
            keyword = (row.get("keyword") or "").strip().lower()
            ok = ""
            if expect:
                checked += 1
                good = (result["status"] == "answered") == (expect == "answer")
                if good and expect == "answer" and keyword:
                    good = keyword in result["answer"].lower()
                passed += good
                ok = "PASS" if good else "FAIL"
            self.stdout.write(
                f"{ok or '----':5} {result['status']:9} {result['best_score']:.3f}  "
                f"{row['question'][:70]}"
            )
            results.append(
                {
                    "question": row["question"],
                    "expect": expect,
                    "status": result["status"],
                    "best_score": result["best_score"],
                    "result": ok,
                    "answer": result["answer"],
                }
            )
        if not results:
            self.stdout.write("No questions found in CSV.")
            return
        with open(options["out"], "w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(results[0]))
            writer.writeheader()
            writer.writerows(results)
        self.stdout.write(
            f"\n{passed}/{checked} checked questions passed. Saved to {options['out']}"
        )
