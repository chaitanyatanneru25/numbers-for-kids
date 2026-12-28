import itertools
import operator
import re
import unittest
from fractions import Fraction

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


def work_through(expression):
    value = Fraction(eval(expression.replace("×", "*").replace("÷", "/"))).limit_denominator(1000)
    assert value.denominator == 1, expression
    return int(value)


def topic_answer(q):
    """Work out a topic question again from its numbers, separately from the generator."""
    f, story = q["figure"], q["story"]
    if f["type"] == "shape":
        around = "around" in story
        if "area" in f:
            return f["area"] // f["length"]
        if "perimeter" in f:
            return (f["perimeter"] - 2 * f["length"]) // 2
        if f["shape"] == "square":
            return f["side"] * 4 if around else f["side"] ** 2
        if f["shape"] == "triangle":
            return int(f["base"] * f["height"] / 2)
        if around:
            return f["length"] * 2 + f["width"] * 2
        if f["shape"] == "l":
            return (f["length"] - f["cut_length"]) * f["width"] + f["cut_length"] * (f["width"] - f["cut_width"])
        return f["length"] * f["width"]
    if f["type"] == "bar":
        return f["part"] * 100 // f["total"] if f["percent"] == "?" else f["total"] * f["percent"] // 100
    if f["type"] == "road":
        if f["distance"] == "?":
            return f["speed"] * f["minutes"] // 60
        if f["speed"] == "?":
            return f["distance"] * 60 // f["minutes"]
        minutes = f["distance"] * 60 // f["speed"]
        return minutes if "minutes" in story else minutes // 60
    if "price" in f:
        return f["price"] * (100 + f["percent"]) // 100
    if f["kind"] == "compound":
        return round(f["start"] * (1 + f["rate"] / 100) ** f["years"])
    interest = f["start"] * f["rate"] * f["years"] // 100
    return interest if f["kind"] == "interest" else f["start"] + interest


class TestAdventureLevels(unittest.TestCase):
    def setUp(self):
        self.gen = AdventureGenerator(seed=7)

    def all_questions(self, topics=False, rounds=40):
        for level in LEVELS_LIST:
            if (level["world"] > 4) != topics:
                continue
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
                prompts = [q.get("story") or q["prompt"] for q in questions]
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

    def test_topic_answers_are_correct(self):
        for level, q in self.all_questions(topics=True):
            with self.subTest(level=level["name"], story=q["story"]):
                answer = topic_answer(q)
                if q["kind"] == "truefalse":
                    shown = int(re.search(r" = (\d+)", q["prompt"]).group(1))
                    self.assertEqual(str(shown == answer), q["answer"])
                else:
                    self.assertEqual(q["answer"], answer)

                # The worked answer adds up, and ends on the right number
                for step in q["explanation"].split(". "):
                    parts = [re.sub(r"^.*: | (cm|m|km)?[²%]?$| (km/h|coins|hours|minutes|cm²|m²)$|%$", "", p)
                             for p in step.split(" = ")]
                    self.assertEqual(work_through(parts[-2]), int(parts[-1]), q["explanation"])
                self.assertEqual(int(parts[-1]), answer)

    def test_slider_can_reach_the_answer(self):
        for _, q in self.all_questions(topics=True):
            if q["kind"] == "slider":
                self.assertEqual(q["answer"] % q["slider"]["step"], 0)
                self.assertLessEqual(q["answer"], q["slider"]["max"])

    def test_open_levels(self):
        self.assertEqual([lvl["id"] for lvl in LEVELS_LIST if lvl["open"]], [1, 21, 26, 31, 36])

    def test_topic_levels_have_a_lesson(self):
        for level in LEVELS_LIST:
            self.assertEqual(level["lesson"] is not None, level["world"] > 4 and not level["boss"])

    def test_options_are_unique_and_include_the_answer(self):
        sizes = {"choice": 4, "truefalse": 2, "compare": 3, "pair": 6}
        for _, q in itertools.chain(self.all_questions(), self.all_questions(topics=True)):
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
