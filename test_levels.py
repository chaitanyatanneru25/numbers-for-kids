import itertools
import operator
import re
import unittest

from levels import AdventureGenerator, LEVELS_LIST, WORLDS

COMPARE = {"<": operator.lt, "=": operator.eq, ">": operator.gt}


def work_out(expression):
    """Evaluate a sum exactly as a child reads it, checking that divisions are whole."""
    if "÷" in expression:
        a, b = map(int, expression.split(" ÷ "))
        assert a % b == 0, expression
        return a // b
    assert re.fullmatch(r"[\d +\-×()]+", expression), expression
    return eval(expression.replace("×", "*"))


class TestAdventureLevels(unittest.TestCase):
    def setUp(self):
        self.gen = AdventureGenerator(seed=7)

    def all_questions(self, rounds=40):
        for level in LEVELS_LIST:
            for _ in range(rounds):
                for q in self.gen.generate_level(level["id"])["questions"]:
                    yield level, q

    def test_every_world_ends_with_its_only_boss(self):
        for world in WORLDS:
            bosses = [lvl["boss"] for lvl in LEVELS_LIST if lvl["world"] == world["id"]]
            self.assertEqual(bosses, [False] * 4 + [True])

    def test_question_counts_and_no_repeats(self):
        for level in LEVELS_LIST:
            for _ in range(20):
                questions = self.gen.generate_level(level["id"])["questions"]
                self.assertEqual(len(questions), 12 if level["boss"] else 10)
                prompts = [q["prompt"] for q in questions]
                self.assertEqual(len(set(prompts)), len(prompts), level["name"])

    def test_answers_are_correct(self):
        for level, q in self.all_questions():
            with self.subTest(level=level["name"], prompt=q["prompt"]):
                left, right = q["explanation"].split(" = ")
                self.assertEqual(work_out(left), int(right))
                self.assertGreaterEqual(int(right), 0)

                if q["kind"] in ("choice", "type"):
                    self.assertEqual(work_out(q["prompt"].split(" = ")[0]), q["answer"])
                elif q["kind"] == "missing":
                    left, right = q["prompt"].replace("?", str(q["answer"])).split(" = ")
                    self.assertEqual(work_out(left), int(right))
                elif q["kind"] == "truefalse":
                    left, right = q["prompt"].split(" = ")
                    self.assertEqual(str(work_out(left) == int(right)), q["answer"])
                elif q["kind"] == "compare":
                    left, right = q["prompt"].split(" ? ")
                    self.assertTrue(COMPARE[q["answer"]](work_out(left), int(right)))
                elif q["kind"] == "pair":
                    combine = operator.add if "+" in q["prompt"] else operator.mul
                    pairs = itertools.combinations(q["options"], 2)
                    self.assertTrue(any(combine(a, b) == q["answer"] for a, b in pairs))
                else:
                    self.fail(f"Unknown kind {q['kind']}")

    def test_options_are_unique_and_include_the_answer(self):
        sizes = {"choice": 4, "truefalse": 2, "compare": 3, "pair": 6}
        for _, q in self.all_questions():
            if q["kind"] in sizes:
                self.assertEqual(len(set(q["options"])), sizes[q["kind"]])
                if q["kind"] != "pair":
                    self.assertIn(q["answer"], q["options"])
            else:
                self.assertNotIn("options", q)

    def test_every_level_mixes_question_kinds(self):
        for level in LEVELS_LIST:
            kinds = {q["kind"] for q in self.gen.generate_level(level["id"])["questions"]}
            self.assertGreaterEqual(len(kinds), 3, level["name"])


if __name__ == "__main__":
    unittest.main()
