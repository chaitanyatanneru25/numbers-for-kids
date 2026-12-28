"""
Maths for Kid - Adventure Levels
Defines the worlds and levels of Adventure mode, and generates the interactive
questions (tap an answer, number pad, missing number, true/false, compare, pairs)
for each level.
"""

import random
from typing import Any, Dict, List, Optional, Tuple

from generator import OP_ADD, OP_SUB, OP_MUL, OP_DIV, OP_SYMBOLS

OP_ORDER = "order_of_operations"

# Question kinds
KIND_CHOICE = "choice"        # Tap one of four answers
KIND_TYPE = "type"            # Enter the answer on the number pad
KIND_MISSING = "missing"      # Find the missing number inside the sum
KIND_TRUE_FALSE = "truefalse"  # Is this sum right?
KIND_COMPARE = "compare"      # Choose <, = or >
KIND_PAIR = "pair"            # Tap two number tiles that make the target

HEARTS_PER_LEVEL = 3
QUESTIONS_PER_LEVEL = 10
QUESTIONS_PER_BOSS = 12

WORLDS = [
    {"id": 1, "name": "Number Meadow", "emoji": "🌻", "blurb": "Adding and taking away up to 20"},
    {"id": 2, "name": "Times Table Jungle", "emoji": "🌴", "blurb": "Times tables and sharing equally"},
    {"id": 3, "name": "Double-Digit Desert", "emoji": "🏜️", "blurb": "Bigger sums with tens and ones"},
    {"id": 4, "name": "Galaxy of Hundreds", "emoji": "🌌", "blurb": "Hundreds and mixed operations"},
]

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
    }
    for number, (world, name, emoji, specs, kinds, extras) in enumerate(_LEVEL_ROWS, 1)
]
LEVELS_BY_ID = {level["id"]: level for level in LEVELS_LIST}


def public_level(level: Dict[str, Any]) -> Dict[str, Any]:
    """The part of a level the browser needs to draw the map."""
    return {key: level[key] for key in ("id", "world", "name", "emoji", "boss")}


class AdventureGenerator:
    """Builds a fresh set of questions each time a level is played."""

    def __init__(self, seed: Optional[int] = None):
        self.rng = random.Random(seed)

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
                if question["prompt"] not in seen:
                    break
                question = self._question(kind, spec, level["visual"])
            seen.add(question["prompt"])
            question["id"] = number
            questions.append(question)

        return {**public_level(level), "hearts": HEARTS_PER_LEVEL, "questions": questions}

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
