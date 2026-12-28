"""
Maths for Kid - Maths Topics
Generates word problems with pictures for the topic worlds of Adventure mode:
area and perimeter, percentages, interest, and speed, distance and time.
Every answer is a whole number.
"""

import random
from typing import Any, Dict, List

SHAPES = "area_perimeter"
PERCENT = "percentages"
INTEREST = "interest"
SPEED = "speed"

# Things that travel: (emoji, who, sensible speeds in km/h)
TRAVELLERS = [
    ("🚶", "A walker", [3, 4, 5, 6]),
    ("🚴", "A cyclist", [12, 15, 16, 18, 20, 24]),
    ("🚗", "A car", [40, 50, 60, 70, 80, 90]),
    ("🚆", "A train", [90, 100, 120, 150, 160]),
    ("✈️", "A plane", [500, 600, 700, 800]),
]


class TopicProblems:
    """Each public method makes one problem. `given` holds its numbers and also drives the picture."""

    def __init__(self, rng: random.Random):
        self.rng = rng

    def build(self, name: str) -> Dict[str, Any]:
        return getattr(self, name)()

    @staticmethod
    def _problem(topic: str, story: str, label: str, answer: int, unit: str, hint: str,
                 working: str, traps: List[int], figure: str, **given: Any) -> Dict[str, Any]:
        return {
            "operation": topic, "story": story, "label": label, "answer": answer, "unit": unit,
            "hint": hint, "explanation": working, "traps": traps,
            "figure": {"type": figure, **given},
        }

    # --- Area and perimeter ---

    def _sides(self):
        length = self.rng.randint(4, 14)
        return length, self.rng.randint(2, length - 1)

    def _place(self):
        return self.rng.choice([
            ("garden", "m"), ("playground", "m"), ("swimming pool", "m"),
            ("sticker", "cm"), ("photo", "cm"), ("card", "cm"),
        ])

    def perimeter_rectangle(self):
        length, width = self._sides()
        thing, unit = self._place()
        answer = 2 * (length + width)
        return self._problem(
            SHAPES, f"A {thing} is {length} {unit} long and {width} {unit} wide. How far is it all the way around?",
            "Perimeter", answer, unit, "Add up all four sides. Opposite sides are the same length.",
            f"Perimeter = 2 × ({length} + {width}) = {answer} {unit}",
            [length * width, length + width], "shape", shape="rectangle", length=length, width=width, side_unit=unit)

    def perimeter_square(self):
        side = self.rng.randint(3, 15)
        thing, unit = self._place()
        answer = 4 * side
        return self._problem(
            SHAPES, f"A square {thing} has sides of {side} {unit}. How far is it all the way around?",
            "Perimeter", answer, unit, "A square has four equal sides. Add them all up.",
            f"Perimeter = 4 × {side} = {answer} {unit}",
            [side * side, 2 * side], "shape", shape="square", side=side, side_unit=unit)

    def area_rectangle(self):
        length, width = self._sides()
        thing, unit = self._place()
        answer = length * width
        return self._problem(
            SHAPES, f"A {thing} is {length} {unit} long and {width} {unit} wide. How much space does it cover?",
            "Area", answer, f"{unit}²", "Multiply the length by the width.",
            f"Area = {length} × {width} = {answer} {unit}²",
            [2 * (length + width), length + width], "shape",
            shape="rectangle", length=length, width=width, side_unit=unit)

    def area_square(self):
        side = self.rng.randint(3, 12)
        thing, unit = self._place()
        answer = side * side
        return self._problem(
            SHAPES, f"A square {thing} has sides of {side} {unit}. How much space does it cover?",
            "Area", answer, f"{unit}²", "Multiply the side by itself.",
            f"Area = {side} × {side} = {answer} {unit}²",
            [4 * side, 2 * side], "shape", shape="square", side=side, side_unit=unit)

    def side_from_area(self):
        length, width = self._sides()
        thing, unit = self._place()
        area = length * width
        return self._problem(
            SHAPES, f"A {thing} has an area of {area} {unit}². It is {length} {unit} long. How wide is it?",
            "Width", width, unit, "Length × width makes the area, so divide the area by the length.",
            f"Width = {area} ÷ {length} = {width} {unit}",
            [area - length], "shape", shape="rectangle", length=length, width="?", area=area, side_unit=unit)

    def side_from_perimeter(self):
        length, width = self._sides()
        thing, unit = self._place()
        perimeter = 2 * (length + width)
        return self._problem(
            SHAPES, f"It is {perimeter} {unit} all the way around a {thing}. It is {length} {unit} long. How wide is it?",
            "Width", width, unit, "Halve the perimeter to get one length plus one width. Then take away the length.",
            f"Width = {perimeter} ÷ 2 - {length} = {width} {unit}",
            [perimeter - length, perimeter - 2 * length], "shape",
            shape="rectangle", length=length, width="?", perimeter=perimeter, side_unit=unit)

    def area_triangle(self):
        base, height = self.rng.randint(3, 14), self.rng.randint(3, 12)
        if base * height % 2:
            base += 1
        answer = base * height // 2
        return self._problem(
            SHAPES, f"A triangle has a base of {base} cm and a height of {height} cm. What is its area?",
            "Area", answer, "cm²", "A triangle is half of a rectangle. Multiply base by height, then halve it.",
            f"Area = {base} × {height} ÷ 2 = {answer} cm²",
            [base * height, base + height], "shape", shape="triangle", base=base, height=height, side_unit="cm")

    def _l_shape(self):
        length, width = self.rng.randint(6, 12), self.rng.randint(5, 10)
        cut_length, cut_width = self.rng.randint(2, length - 3), self.rng.randint(2, width - 2)
        story = (f"A {cut_length} m by {cut_width} m corner is cut from a room "
                 f"that is {length} m by {width} m.")
        given = {"shape": "l", "length": length, "width": width,
                 "cut_length": cut_length, "cut_width": cut_width, "side_unit": "m"}
        return length, width, cut_length, cut_width, story, given

    def area_l_shape(self):
        length, width, cut_length, cut_width, story, given = self._l_shape()
        answer = length * width - cut_length * cut_width
        return self._problem(
            SHAPES, f"{story} What area is left?", "Area", answer, "m²",
            "Find the area of the whole rectangle, then take away the corner.",
            f"Area = {length} × {width} - {cut_length} × {cut_width} = {answer} m²",
            [length * width, length * width + cut_length * cut_width], "shape", **given)

    def perimeter_l_shape(self):
        length, width, cut_length, cut_width, story, given = self._l_shape()
        answer = 2 * (length + width)
        return self._problem(
            SHAPES, f"{story} How far is it around the new shape?", "Perimeter", answer, "m",
            "Slide the two cut edges outwards. The distance around is the same as the whole rectangle!",
            f"Perimeter = 2 × ({length} + {width}) = {answer} m",
            [answer - cut_length - cut_width, length * width], "shape", **given)

    # --- Percentages ---

    def percent_easy(self):
        return self._percent_of([10, 20, 25, 50, 75], 10)

    def percent_any(self):
        return self._percent_of([5, 15, 30, 35, 40, 45, 60, 65, 70, 80, 85, 90, 95], 20)

    def _percent_of(self, percents, most_twenties):
        percent = self.rng.choice(percents)
        total = 20 * self.rng.randint(1, most_twenties)
        answer = total * percent // 100
        tips = {
            50: "50% is a half. Divide by 2.", 25: "25% is a quarter. Divide by 4.",
            75: "75% is three quarters. Find one quarter, then times it by 3.",
            10: "10% is one tenth. Divide by 10.", 20: "Find 10% first, then double it.",
            5: "Find 10% first, then halve it.",
        }
        hint = tips.get(percent, "Find 10% by dividing by 10. Then build up the percentage from tens and fives.")
        story = self.rng.choice([
            f"There are {total} sweets in a jar. {percent}% are red. How many are red?",
            f"A book has {total} pages. You have read {percent}% of it. How many pages is that?",
            f"{total} people came to the show. {percent}% were children. How many children came?",
        ])
        return self._problem(
            PERCENT, story, f"{percent}% of {total}", answer, "", hint,
            f"{percent}% of {total} = {total} × {percent} ÷ 100 = {answer}",
            [total - answer, percent], "bar", percent=percent, total=total, part="?")

    def what_percent(self):
        total = self.rng.choice([20, 40, 60, 80, 100, 200])
        percent = 5 * self.rng.randint(1, 19)
        part = total * percent // 100
        story = self.rng.choice([
            f"You got {part} out of {total} in a quiz. What percentage is that?",
            f"{part} of the {total} fish in a tank are gold. What percentage are gold?",
            f"A team won {part} of its {total} games. What percentage did it win?",
        ])
        return self._problem(
            PERCENT, story, "Score" if "quiz" in story else "Percentage", percent, "%",
            f"Per cent means out of 100. How do you turn {total} into 100? Do the same to {part}.",
            f"{part} out of {total} = {part} × 100 ÷ {total} = {percent}%",
            [100 - percent, part], "bar", percent="?", total=total, part=part)

    def percent_off(self):
        price, percent = 20 * self.rng.randint(2, 20), self.rng.choice([5, 10, 15, 20, 25, 30, 40, 50])
        off = price * percent // 100
        thing = self.rng.choice(["skateboard", "game", "backpack", "football", "scooter"])
        return self._problem(
            PERCENT, f"A {thing} costs {price} coins. It is {percent}% off in the sale. What is the new price?",
            "New price", price - off, "coins", f"Work out {percent}% of {price}, then take it away from the price.",
            f"New price = {price} - {off} = {price - off} coins",
            [off, price + off], "facts", facts=[["🏷️", f"{price} coins"], ["✂️", f"{percent}% off"]],
            price=price, percent=-percent)

    def percent_more(self):
        price, percent = 20 * self.rng.randint(2, 20), self.rng.choice([5, 10, 15, 20, 25, 30, 40, 50])
        more = price * percent // 100
        thing = self.rng.choice(["ticket", "comic", "pizza", "bus pass", "toy robot"])
        return self._problem(
            PERCENT, f"A {thing} costs {price} coins. The price goes up by {percent}%. What is the new price?",
            "New price", price + more, "coins", f"Work out {percent}% of {price}, then add it to the price.",
            f"New price = {price} + {more} = {price + more} coins",
            [more, price - more], "facts", facts=[["🏷️", f"{price} coins"], ["📈", f"up {percent}%"]],
            price=price, percent=percent)

    # --- Interest ---

    def _savings(self, years, kind):
        start, rate = 100 * self.rng.randint(2, 20), self.rng.randint(2, 10)
        facts = [["💰", f"{start} coins"], ["📈", f"{rate}% a year"],
                 ["📅", f"{years} year{'s' if years > 1 else ''}"]]
        return start, rate, {"facts": facts, "start": start, "rate": rate, "years": years, "kind": kind}

    def interest_one_year(self):
        start, rate, given = self._savings(1, "interest")
        answer = start * rate // 100
        return self._problem(
            INTEREST, f"You save {start} coins. The bank adds {rate}% interest each year. How much interest do you get after 1 year?",
            "Interest", answer, "coins", f"Find 1% of {start} by dividing by 100, then times it by {rate}.",
            f"Interest = {start} × {rate} ÷ 100 = {answer} coins",
            [start + answer], "facts", **given)

    def interest_years(self):
        years = self.rng.randint(2, 5)
        start, rate, given = self._savings(years, "interest")
        answer = start * rate * years // 100
        return self._problem(
            INTEREST, f"You save {start} coins at {rate}% simple interest a year. How much interest do you get in {years} years?",
            "Interest", answer, "coins", f"Find the interest for one year, then times it by {years}.",
            f"Interest = {start} × {rate} × {years} ÷ 100 = {answer} coins",
            [answer // years, start + answer], "facts", **given)

    def interest_total(self):
        years = self.rng.randint(1, 4)
        start, rate, given = self._savings(years, "total")
        interest = start * rate * years // 100
        length = f"{years} year{'s' if years > 1 else ''}"
        return self._problem(
            INTEREST, f"You save {start} coins at {rate}% simple interest a year. How many coins do you have after {length}?",
            "Total", start + interest, "coins", "Work out all the interest, then add it to the coins you started with.",
            f"Total = {start} + {interest} = {start + interest} coins",
            [interest, start + interest // years], "facts", **given)

    def compound_interest(self):
        # These starting amounts keep every year's total a whole number
        rate, years, step, most = self.rng.choice([(10, 2, 100, 20), (20, 2, 100, 20), (5, 2, 400, 5), (10, 3, 1000, 4)])
        start = step * self.rng.randint(1, most)
        total, workings = start, []
        for year in range(1, years + 1):
            interest = total * rate // 100
            workings.append(f"Year {year}: {total} + {interest} = {total + interest}")
            total += interest
        return self._problem(
            INTEREST, f"You save {start} coins at {rate}% compound interest a year. How many coins do you have after {years} years?",
            "Total", total, "coins",
            "Go one year at a time. Each year, work out the interest on the new total.",
            ". ".join(workings) + " coins",
            [start + start * rate * years // 100, start + start * rate // 100], "facts",
            facts=[["💰", f"{start} coins"], ["📈", f"{rate}% compound"], ["📅", f"{years} years"]],
            start=start, rate=rate, years=years, kind="compound")

    # --- Speed, distance and time ---

    def _trip(self):
        emoji, who, speeds = self.rng.choice(TRAVELLERS)
        speed, hours = self.rng.choice(speeds), self.rng.randint(2, 6)
        return emoji, who, speed, hours, speed * hours

    def find_distance(self):
        emoji, who, speed, hours, distance = self._trip()
        return self._problem(
            SPEED, f"{who} goes at {speed} km/h for {hours} hours. How far is that?",
            "Distance", distance, "km", f"{speed} km/h means {speed} km every hour. How many hours are there?",
            f"Distance = {speed} × {hours} = {distance} km",
            [speed + hours], "road", emoji=emoji, speed=speed, minutes=hours * 60, distance="?")

    def find_speed(self):
        emoji, who, speed, hours, distance = self._trip()
        return self._problem(
            SPEED, f"{who} covers {distance} km in {hours} hours. What is the average speed?",
            "Speed", speed, "km/h", "How many km in just one hour? Divide the distance by the time.",
            f"Speed = {distance} ÷ {hours} = {speed} km/h",
            [distance - hours], "road", emoji=emoji, speed="?", minutes=hours * 60, distance=distance)

    def find_time(self):
        emoji, who, speed, hours, distance = self._trip()
        return self._problem(
            SPEED, f"{who} covers {distance} km at {speed} km/h. How many hours does it take?",
            "Time", hours, "hours", f"How many lots of {speed} km fit into {distance} km?",
            f"Time = {distance} ÷ {speed} = {hours} hours",
            [], "road", emoji=emoji, speed=speed, minutes="?", distance=distance)

    def _short_trip(self):
        emoji, who, speeds = self.rng.choice([
            ("🚴", "A cyclist", [12, 16, 20, 24]), ("🚗", "A car", [40, 48, 60, 72, 80]),
            ("🚆", "A train", [100, 120, 140, 160]),
        ])
        speed, minutes = self.rng.choice(speeds), self.rng.choice([15, 30, 45, 90])
        return emoji, who, speed, minutes, speed * minutes // 60

    def distance_in_minutes(self):
        emoji, who, speed, minutes, distance = self._short_trip()
        return self._problem(
            SPEED, f"{who} goes at {speed} km/h for {minutes} minutes. How far is that?",
            "Distance", distance, "km", "What fraction of 60 minutes is it? Take that much of one hour's distance.",
            f"Distance = {speed} × {minutes} ÷ 60 = {distance} km",
            [speed], "road", emoji=emoji, speed=speed, minutes=minutes, distance="?")

    def time_in_minutes(self):
        emoji, who, speed, minutes, distance = self._short_trip()
        return self._problem(
            SPEED, f"{who} covers {distance} km at {speed} km/h. How many minutes does it take?",
            "Time", minutes, "minutes", f"It covers {speed} km in 60 minutes. What fraction of that is {distance} km?",
            f"Time = {distance} × 60 ÷ {speed} = {minutes} minutes",
            [60], "road", emoji=emoji, speed=speed, minutes="?", distance=distance)
