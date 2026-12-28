"""
Maths for Kid - Adventure Levels
Defines the worlds and levels of Adventure mode, and generates the interactive
questions (tap an answer, number pad, missing number, true/false, compare, pairs,
percentage slider) for each level. Word problems for the topic worlds are in topics.py.
"""

import random
from typing import Any, Dict, List, Optional, Tuple

from generator import OP_ADD, OP_SUB, OP_MUL, OP_DIV, OP_SYMBOLS
from topics import TopicProblems

OP_ORDER = "order_of_operations"

# Question kinds
KIND_CHOICE = "choice"        # Tap one of four answers
KIND_TYPE = "type"            # Enter the answer on the number pad
KIND_MISSING = "missing"      # Find the missing number inside the sum
KIND_TRUE_FALSE = "truefalse"  # Is this sum right?
KIND_COMPARE = "compare"      # Choose <, = or >
KIND_PAIR = "pair"            # Tap two number tiles that make the target
KIND_SLIDER = "slider"        # Slide a bar to the answer

HEARTS_PER_LEVEL = 3
QUESTIONS_PER_LEVEL = 10
QUESTIONS_PER_BOSS = 12

GROUP_NUMBERS = "numbers"
GROUP_TOPICS = "topics"

GROUPS = [
    {"id": GROUP_NUMBERS, "name": "Number skills", "emoji": "🔢"},
    {"id": GROUP_TOPICS, "name": "Maths topics", "emoji": "📐"},
]

# Number worlds unlock one after another. Every topic world is open from the start.
WORLDS = [
    {"id": 1, "name": "Number Meadow", "emoji": "🌻", "blurb": "Adding and taking away up to 20"},
    {"id": 2, "name": "Times Table Jungle", "emoji": "🌴", "blurb": "Times tables and sharing equally"},
    {"id": 3, "name": "Double-Digit Desert", "emoji": "🏜️", "blurb": "Bigger sums with tens and ones"},
    {"id": 4, "name": "Galaxy of Hundreds", "emoji": "🌌", "blurb": "Hundreds and mixed operations"},
    {"id": 5, "name": "Shape City", "emoji": "🏙️", "blurb": "Area and perimeter"},
    {"id": 6, "name": "Percent Island", "emoji": "🏝️", "blurb": "Percentages, sales and price rises"},
    {"id": 7, "name": "Money Mountain", "emoji": "🏔️", "blurb": "Simple and compound interest"},
    {"id": 8, "name": "Speedway", "emoji": "🏁", "blurb": "Speed, distance and time"},
]
for _world in WORLDS:
    _world["group"] = GROUP_NUMBERS if _world["id"] <= 4 else GROUP_TOPICS

Range = Tuple[int, int]


def _spec(operation: str, first: Range, second: Range) -> Dict[str, Any]:
    """
    One kind of sum a level can ask. The ranges mean:
      - addition: the two numbers being added
      - subtraction: the number taken away, then the answer
      - multiplication: the two numbers being multiplied
      - division: the number divided by, then the answer
      - order_of_operations: the number added or taken away, then both factors
    """
    return {"operation": operation, "first": first, "second": second}


_CALM = [KIND_CHOICE, KIND_TYPE, KIND_CHOICE, KIND_TRUE_FALSE]
_MIXED = [KIND_CHOICE, KIND_TYPE, KIND_MISSING, KIND_TRUE_FALSE, KIND_COMPARE]
_PAIRS = _MIXED + [KIND_PAIR]
_ORDER = [KIND_CHOICE, KIND_TYPE, KIND_TRUE_FALSE, KIND_COMPARE]
_TOPIC = [KIND_CHOICE, KIND_TYPE, KIND_CHOICE, KIND_TRUE_FALSE, KIND_TYPE]
_SLIDE = [KIND_SLIDER, KIND_CHOICE, KIND_TYPE, KIND_SLIDER, KIND_TRUE_FALSE]


def _topics(*names: str) -> List[Dict[str, Any]]:
    """Problems a topic level can ask, named after the methods of TopicProblems."""
    return [{"topic": name} for name in names]


def _lesson(rule: str, example: str) -> Dict[str, Any]:
    """Shown before the level starts: the rule in one line and a worked example."""
    return {"lesson": {"rule": rule, "example": example}}


# (world, name, emoji, specs, kinds, extras)
_LEVEL_ROWS = [
    (1, "First Sums", "🌱", [_spec(OP_ADD, (1, 9), (1, 9))], _CALM, {"visual": True}),
    (1, "Take Away Trail", "🐞", [_spec(OP_SUB, (1, 5), (1, 5))], _CALM, {"visual": True}),
    (1, "Make a Match", "🦋", [_spec(OP_ADD, (2, 10), (2, 10))], _PAIRS, {}),
    (1, "Minus Meadow", "🍄", [_spec(OP_SUB, (2, 10), (1, 10))], _MIXED, {}),
    (1, "Grumpy Goat", "🐐", [_spec(OP_ADD, (3, 12), (3, 12)), _spec(OP_SUB, (3, 10), (2, 10))], _PAIRS, {"boss": True}),

    (2, "Twos, Fives and Tens", "🐒", [_spec(OP_MUL, (2, 2), (2, 10)), _spec(OP_MUL, (5, 5), (2, 10)), _spec(OP_MUL, (10, 10), (2, 10))], _CALM, {}),
    (2, "Threes and Fours", "🦜", [_spec(OP_MUL, (3, 4), (2, 10))], _PAIRS, {}),
    (2, "Sixes to Nines", "🐍", [_spec(OP_MUL, (6, 9), (3, 10))], _PAIRS, {}),
    (2, "Sharing Falls", "💧", [_spec(OP_DIV, (2, 10), (2, 10))], _MIXED, {}),
    (2, "Times Table Tiger", "🐯", [_spec(OP_MUL, (3, 12), (3, 12)), _spec(OP_DIV, (3, 12), (3, 12))], _PAIRS, {"boss": True}),

    (3, "Sandy Sums", "🐪", [_spec(OP_ADD, (12, 59), (11, 40))], _PAIRS, {}),
    (3, "Cactus Countdown", "🌵", [_spec(OP_SUB, (11, 45), (11, 50))], _MIXED, {}),
    (3, "Multiply Mirage", "🏺", [_spec(OP_MUL, (12, 49), (2, 9))], _MIXED, {}),
    (3, "Dividing Dunes", "🦎", [_spec(OP_DIV, (2, 9), (11, 30))], _MIXED, {}),
    (3, "Sneaky Scorpion", "🦂", [
        _spec(OP_ADD, (25, 99), (25, 99)), _spec(OP_SUB, (15, 60), (15, 39)),
        _spec(OP_MUL, (12, 60), (3, 9)), _spec(OP_DIV, (3, 12), (11, 30)),
    ], _PAIRS, {"boss": True}),

    (4, "Rocket Adding", "🚀", [_spec(OP_ADD, (110, 899), (110, 899))], _MIXED, {}),
    (4, "Moon Minus", "🌙", [_spec(OP_SUB, (110, 499), (105, 499))], _MIXED, {}),
    (4, "Comet Multiply and Divide", "☄️", [_spec(OP_MUL, (101, 400), (2, 9)), _spec(OP_DIV, (3, 15), (20, 60))], _MIXED, {}),
    (4, "Order in Orbit", "🪐", [_spec(OP_ORDER, (2, 20), (2, 10))], _ORDER, {}),
    (4, "Alien Overlord", "👾", [
        _spec(OP_ADD, (150, 999), (150, 999)), _spec(OP_SUB, (150, 499), (150, 500)),
        _spec(OP_MUL, (101, 500), (3, 12)), _spec(OP_DIV, (4, 20), (15, 50)),
        _spec(OP_ORDER, (5, 40), (3, 12)),
    ], _MIXED, {"boss": True}),

    (5, "Around the Block", "🚧", _topics("perimeter_rectangle", "perimeter_square"), _TOPIC, _lesson(
        "Perimeter is the distance all the way around a shape. Add up every side.",
        "A rectangle 6 cm long and 4 cm wide: 6 + 4 + 6 + 4 = 20 cm")),
    (5, "Floor Plans", "🧱", _topics("area_rectangle", "area_square", "side_from_area"), _TOPIC, _lesson(
        "Area is the space inside a shape. For a rectangle: Area = length × width.",
        "A rectangle 6 cm long and 4 cm wide: 6 × 4 = 24 cm²")),
    (5, "Triangle Towers", "🔺", _topics("area_triangle"), _TOPIC, _lesson(
        "A triangle covers half of a rectangle. Area = base × height ÷ 2.",
        "Base 8 cm, height 5 cm: 8 × 5 = 40, then 40 ÷ 2 = 20 cm²")),
    (5, "Cut Corners", "🧩", _topics("area_l_shape", "perimeter_l_shape", "side_from_perimeter"), _TOPIC, _lesson(
        "For a shape with a corner cut out, find the whole rectangle first, then take away the corner.",
        "An 8 m by 6 m room with a 3 m by 2 m corner cut out: 48 - 6 = 42 m²")),
    (5, "Skyscraper Giant", "🦍", _topics(
        "perimeter_rectangle", "area_rectangle", "area_triangle", "area_l_shape", "side_from_area", "side_from_perimeter",
    ), _TOPIC, {"boss": True}),

    (6, "Handy Percents", "🥥", _topics("percent_easy"), _SLIDE, _lesson(
        "Per cent means out of 100. 50% is a half, 25% is a quarter and 10% is a tenth.",
        "25% of 80: 80 ÷ 4 = 20")),
    (6, "Any Percent", "🐠", _topics("percent_any"), _TOPIC, _lesson(
        "Find 10% first by dividing by 10. Then build up to the percentage you need.",
        "35% of 60: 10% is 6, so 30% is 18 and 5% is 3. 18 + 3 = 21")),
    (6, "What Percent?", "🐢", _topics("what_percent"), _SLIDE, _lesson(
        "To turn a score into a percentage, work out what it would be out of 100.",
        "15 out of 20: 20 × 5 = 100, so 15 × 5 = 75%")),
    (6, "Sale Day", "🏷️", _topics("percent_off", "percent_more"), _TOPIC, _lesson(
        "Work out the percentage first. Take it away for a sale, or add it on for a price rise.",
        "20% off 50 coins: 20% of 50 is 10, so 50 - 10 = 40 coins")),
    (6, "Percent Pirate", "🏴‍☠️", _topics("percent_any", "percent_off", "what_percent", "percent_more"), _TOPIC, {"boss": True}),

    (7, "Piggy Bank", "🐷", _topics("interest_one_year"), _TOPIC, _lesson(
        "Interest is extra money the bank pays you for saving. It is a percentage of what you put in.",
        "200 coins at 5% for 1 year: 200 × 5 ÷ 100 = 10 coins")),
    (7, "Years Go By", "📅", _topics("interest_years"), _TOPIC, _lesson(
        "With simple interest you get the same amount every year. Interest = start × rate × years ÷ 100.",
        "200 coins at 5% for 3 years: 10 coins a year, so 3 × 10 = 30 coins")),
    (7, "Total Treasure", "💎", _topics("interest_total"), _TOPIC, _lesson(
        "Total = the coins you started with + all the interest.",
        "200 coins with 30 coins of interest: 200 + 30 = 230 coins")),
    (7, "Snowball Savings", "⛄", _topics("compound_interest"), _TOPIC, _lesson(
        "With compound interest, each year's interest is worked out on the new total, so it grows faster.",
        "100 coins at 10%: after year 1 you have 110. Year 2 adds 11, so you have 121 coins")),
    (7, "Treasure Dragon", "🐉", _topics("interest_one_year", "interest_years", "interest_total", "compound_interest"), _TOPIC, {"boss": True}),

    (8, "How Far?", "🚗", _topics("find_distance"), _TOPIC, _lesson(
        "Distance = speed × time.",
        "A car at 50 km/h for 3 hours: 50 × 3 = 150 km")),
    (8, "How Fast?", "🚴", _topics("find_speed"), _TOPIC, _lesson(
        "Speed = distance ÷ time.",
        "A cyclist covers 60 km in 4 hours: 60 ÷ 4 = 15 km/h")),
    (8, "How Long?", "⏱️", _topics("find_time"), _TOPIC, _lesson(
        "Time = distance ÷ speed.",
        "A train covers 200 km at 100 km/h: 200 ÷ 100 = 2 hours")),
    (8, "Minute Race", "🏎️", _topics("distance_in_minutes", "time_in_minutes"), _TOPIC, _lesson(
        "km/h means km in 60 minutes. 30 minutes is a half of that and 15 minutes is a quarter.",
        "60 km/h for 15 minutes: 60 ÷ 4 = 15 km")),
    (8, "Lightning Cheetah", "🐆", _topics("find_distance", "find_speed", "find_time", "distance_in_minutes"), _TOPIC, {"boss": True}),
]

LEVELS_LIST: List[Dict[str, Any]] = [
    {
        "id": number,
        "world": world,
        "name": name,
        "emoji": emoji,
        "specs": specs,
        "kinds": kinds,
        "boss": extras.get("boss", False),
        "visual": extras.get("visual", False),
        "lesson": extras.get("lesson"),
    }
    for number, (world, name, emoji, specs, kinds, extras) in enumerate(_LEVEL_ROWS, 1)
]
LEVELS_BY_ID = {level["id"]: level for level in LEVELS_LIST}

# "open" levels can be played straight away: level 1, and the first level of each topic
_open_worlds = {1} | {world["id"] for world in WORLDS if world["group"] == GROUP_TOPICS}
for _level in LEVELS_LIST:
    _before = LEVELS_BY_ID.get(_level["id"] - 1)
    _is_first = _before is None or _before["world"] != _level["world"]
    _level["open"] = _is_first and _level["world"] in _open_worlds


def public_level(level: Dict[str, Any]) -> Dict[str, Any]:
    """The part of a level the browser needs to draw the map."""
    return {key: level[key] for key in ("id", "world", "name", "emoji", "boss", "open")}


class AdventureGenerator:
    """Builds a fresh set of questions each time a level is played."""

    def __init__(self, seed: Optional[int] = None):
        self.rng = random.Random(seed)
        self.topics = TopicProblems(self.rng)

    def generate_level(self, level_id: int) -> Dict[str, Any]:
        """Generate all questions for one level. Raises KeyError for an unknown level."""
        level = LEVELS_BY_ID[level_id]
        count = QUESTIONS_PER_BOSS if level["boss"] else QUESTIONS_PER_LEVEL

        # Cycle through kinds and sums so every level has an even mix of both
        kinds = [level["kinds"][i % len(level["kinds"])] for i in range(count)]
        specs = [level["specs"][i % len(level["specs"])] for i in range(count)]
        self.rng.shuffle(kinds)
        self.rng.shuffle(specs)

        questions: List[Dict[str, Any]] = []
        seen = set()
        for number, (kind, spec) in enumerate(zip(kinds, specs), 1):
            question = self._question(kind, spec, level["visual"])
            for _ in range(40):
                if self._key(question) not in seen:
                    break
                question = self._question(kind, spec, level["visual"])
            seen.add(self._key(question))
            question["id"] = number
            questions.append(question)

        return {
            **public_level(level),
            "lesson": level["lesson"],
            "hearts": HEARTS_PER_LEVEL,
            "questions": questions,
        }

    @staticmethod
    def _key(question: Dict[str, Any]) -> str:
        """What makes a question feel like a repeat."""
        return question.get("story") or question["prompt"]

    # --- Sums ---

    def _sum(self, spec: Dict[str, Any]) -> Dict[str, Any]:
        """Pick numbers for a sum. Answers are always whole and never negative."""
        operation = spec["operation"]
        first = self.rng.randint(*spec["first"])
        second = self.rng.randint(*spec["second"])

        if operation == OP_ORDER:
            return self._order_sum(spec)
        if operation == OP_ADD:
            a, b, answer = first, second, first + second
            if b > 99:
                clue = "Add the ones, then the tens, then the hundreds. Don't forget to carry."
            elif b > 10:
                clue = f"Split {b} into tens and ones. Add the tens to {a} first, then the ones."
            else:
                clue = f"Start at {max(a, b)} and count on {min(a, b)} more."
        elif operation == OP_SUB:
            a, b, answer = first + second, first, second
            if b > 10:
                clue = f"Jump up from {b} to {a} in easy steps, then add up your jumps."
            else:
                clue = f"Count up from {b}. How many steps until you reach {a}?"
        elif operation == OP_MUL:
            a, b = first, second
            if self.rng.random() < 0.5:
                a, b = b, a
            answer = a * b
            big, small = max(a, b), min(a, b)
            if big > 12:
                clue = f"Split {big} into parts, multiply each part by {small}, then add them up."
            else:
                clue = f"Work out {big} × {small - 1} first, then add one more {big}."
        else:
            a, b, answer = first * second, first, second
            clue = f"Which number times {b} makes {a}?"

        return {
            "operation": operation, "a": a, "b": b, "answer": answer, "clue": clue,
            "text": f"{a} {OP_SYMBOLS[operation]} {b}", "traps": [],
        }

    def _order_sum(self, spec: Dict[str, Any]) -> Dict[str, Any]:
        b = self.rng.randint(*spec["second"])
        c = self.rng.randint(*spec["second"])
        a = self.rng.randint(*spec["first"])
        shape = self.rng.choice(["add", "subtract", "brackets"])

        if shape == "add":
            text, answer, trap = f"{a} + {b} × {c}", a + b * c, (a + b) * c
            clue = "Multiply before you add."
        elif shape == "subtract":
            a += b * c
            text, answer, trap = f"{a} - {b} × {c}", a - b * c, (a - b) * c
            clue = "Multiply before you take away."
        else:
            text, answer, trap = f"({a} + {b}) × {c}", (a + b) * c, a + b * c
            clue = "Do the part inside the brackets first."

        # The trap is what you get by working in the wrong order
        return {"operation": OP_ORDER, "answer": answer, "clue": clue, "text": text, "traps": [trap]}

    def _near_misses(self, sum_: Dict[str, Any], count: int) -> List[int]:
        """Believable wrong answers, such as a slip of one or of ten."""
        answer = sum_["answer"]
        slips = [1, -1, 2, -2]
        if answer >= 20:
            slips += [10, -10]
        if answer >= 200:
            slips += [100, -100]
        if sum_["operation"] == OP_MUL:
            slips += [sum_["a"], -sum_["a"], sum_["b"], -sum_["b"]]

        options = sorted({answer + slip for slip in slips if answer + slip >= 0} - {answer})
        self.rng.shuffle(options)
        traps = [trap for trap in sum_["traps"] if trap != answer]
        options = traps + [option for option in options if option not in traps]
        step = 3
        while len(options) < count:
            if answer + step not in options:
                options.append(answer + step)
            step += 1
        return options[:count]

    # --- Questions ---

    def _question(self, kind: str, spec: Dict[str, Any], visual: bool) -> Dict[str, Any]:
        if "topic" in spec:
            return self._topic_question(kind, spec["topic"])
        if kind == KIND_PAIR:
            if spec["operation"] in (OP_ADD, OP_MUL):
                return self._pair_question(spec)
            kind = KIND_MISSING  # Pairs only make sense for + and ×
        if kind == KIND_MISSING and spec["operation"] == OP_ORDER:
            kind = KIND_TYPE

        sum_ = self._sum(spec)
        text, answer = sum_["text"], sum_["answer"]
        question = {
            "kind": kind,
            "operation": sum_["operation"],
            "instruction": "Work it out!",
            "prompt": f"{text} = ?",
            "answer": answer,
            "hint": sum_["clue"],
            "explanation": f"{text} = {answer}",
        }

        if kind == KIND_CHOICE:
            question["instruction"] = "Tap the right answer"
            question["options"] = self._near_misses(sum_, 3) + [answer]
            self.rng.shuffle(question["options"])

        elif kind == KIND_MISSING:
            question.update(self._hide_a_number(sum_))

        elif kind == KIND_TRUE_FALSE:
            is_true = self.rng.random() < 0.5
            shown = answer if is_true else self._near_misses(sum_, 1)[0]
            question["instruction"] = "Is this right?"
            question["prompt"] = f"{text} = {shown}"
            question["options"] = ["True", "False"]
            question["answer"] = "True" if is_true else "False"

        elif kind == KIND_COMPARE:
            other = answer if self.rng.random() < 0.34 else self._near_misses(sum_, 1)[0]
            question["instruction"] = "Which sign goes in the middle?"
            question["prompt"] = f"{text} ? {other}"
            question["options"] = ["<", "=", ">"]
            question["answer"] = "<" if answer < other else ">" if answer > other else "="
            question["hint"] = f"Find {text}, then compare. {sum_['clue']}"

        if visual and kind in (KIND_CHOICE, KIND_TYPE):
            question["visual"] = {"operation": sum_["operation"], "a": sum_["a"], "b": sum_["b"]}
        return question

    def _topic_question(self, kind: str, topic: str) -> Dict[str, Any]:
        problem = self.topics.build(topic)
        answer, label = problem["answer"], problem["label"]
        unit = f" {problem['unit']}" if problem["unit"] else ""
        question = {
            "kind": kind,
            "operation": problem["operation"],
            "instruction": "Work it out!",
            "story": problem["story"],
            "figure": problem["figure"],
            "prompt": f"{label} = ?{unit}",
            "answer": answer,
            "hint": problem["hint"],
            "explanation": problem["explanation"],
        }

        if kind == KIND_CHOICE:
            question["instruction"] = "Tap the right answer"
            question["options"] = self._topic_near_misses(problem, 3) + [answer]
            self.rng.shuffle(question["options"])
        elif kind == KIND_TRUE_FALSE:
            is_true = self.rng.random() < 0.5
            shown = answer if is_true else self._topic_near_misses(problem, 1)[0]
            question["instruction"] = "Is this answer right?"
            question["prompt"] = f"{label} = {shown}{unit}".replace(" %", "%")
            question["options"] = ["True", "False"]
            question["answer"] = "True" if is_true else "False"
        elif kind == KIND_SLIDER:
            top = 100 if problem["figure"]["percent"] == "?" else problem["figure"]["total"]
            question["instruction"] = "Slide to the answer"
            question["slider"] = {"max": top, "step": top // 20}
        return question

    def _topic_near_misses(self, problem: Dict[str, Any], count: int) -> List[int]:
        """Common mistakes first, then nearby numbers that are as round as the answer."""
        answer = problem["answer"]
        traps = [trap for trap in dict.fromkeys(problem["traps"]) if trap > 0 and trap != answer]
        step = next((size for size in (100, 10, 5) if answer % size == 0 and answer > size), 1)
        nearby = [answer + slip * step for slip in (-2, -1, 1, 2, 3)]
        nearby = [n for n in nearby if n > 0 and n not in traps and not (problem["unit"] == "%" and n > 100)]
        self.rng.shuffle(nearby)
        self.rng.shuffle(traps)
        return (traps[:2] + nearby)[:count]

    def _hide_a_number(self, sum_: Dict[str, Any]) -> Dict[str, Any]:
        """Turn 7 + 5 = 12 into ? + 5 = 12 or 7 + ? = 12."""
        operation, a, b, answer = sum_["operation"], sum_["a"], sum_["b"], sum_["answer"]
        symbol = OP_SYMBOLS[operation]
        if self.rng.random() < 0.5:
            back = {
                OP_ADD: f"{answer} - {b}", OP_SUB: f"{answer} + {b}",
                OP_MUL: f"{answer} ÷ {b}", OP_DIV: f"{answer} × {b}",
            }[operation]
            hidden, prompt = a, f"? {symbol} {b} = {answer}"
        else:
            back = {
                OP_ADD: f"{answer} - {a}", OP_SUB: f"{a} - {answer}",
                OP_MUL: f"{answer} ÷ {a}", OP_DIV: f"{a} ÷ {answer}",
            }[operation]
            hidden, prompt = b, f"{a} {symbol} ? = {answer}"
        return {
            "instruction": "Find the missing number",
            "prompt": prompt,
            "answer": hidden,
            "hint": f"Work backwards: try {back}.",
        }

    def _pair_question(self, spec: Dict[str, Any]) -> Dict[str, Any]:
        """Six different tiles, at least one pair of which makes the target."""
        sum_ = self._sum(spec)
        while sum_["a"] == sum_["b"]:
            sum_ = self._sum(spec)
        a, b, target = sum_["a"], sum_["b"], sum_["answer"]
        adding = sum_["operation"] == OP_ADD

        tiles = [a, b]
        while len(tiles) < 6:
            tile = max(1, self.rng.choice([a, b]) + self.rng.randint(-6, 6))
            if tile not in tiles:
                tiles.append(tile)
        self.rng.shuffle(tiles)

        return {
            "kind": KIND_PAIR,
            "operation": sum_["operation"],
            "instruction": "Tap two tiles",
            "prompt": f"? {'+' if adding else '×'} ? = {target}",
            "answer": target,
            "options": tiles,
            "hint": (
                f"Pick a tile and take it away from {target}. Is the number left on another tile?"
                if adding else
                f"Pick a tile and divide {target} by it. Is the result on another tile?"
            ),
            "explanation": f"{sum_['text']} = {target}",
        }
