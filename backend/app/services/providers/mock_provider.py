"""Offline provider: builds worksheet JSON from randomized templates (no API key needed).

Produces the same sectioned structure (Warm-up / Main / Brain Challenge / Bonus)
and the same visual puzzle metadata (magic squares, pattern grids, triangles)
that the real LLM is instructed to produce, so demos and tests behave like
production.
"""
import json
import random
import re
from math import gcd, pi

FUN_FACTS = [
    "Zero is the only number that can't be represented in Roman numerals.",
    "A 'googol' is 1 followed by 100 zeros — and it's smaller than the number of atoms some physicists estimate exist in the observable universe.",
    "The symbol for pi (π) was first used by Welsh mathematician William Jones in 1706.",
    "Every whole number greater than 1 is either prime, or can be written as a unique product of primes.",
    "A 3×3 magic square using the numbers 1–9 always has a magic constant of 15.",
    "The Fibonacci sequence appears in the spiral patterns of sunflower seeds and pinecones.",
]
DIFFICULTY_LADDER = ["Easy", "Medium", "Hard", "Expert", "Olympiad"]
BASE_MAGIC_3X3 = [8, 1, 6, 3, 5, 7, 4, 9, 2]
rand = random.randint


def _extract_params(prompt: str) -> dict:
    num = re.search(r"Number of questions:\s*(\d+)", prompt, re.I)
    diff = re.search(r"Difficulty:\s*([A-Za-z]+)", prompt, re.I)
    cats = re.search(r"Categories:\s*(.+)", prompt, re.I)
    qtype = re.search(r"Question type:\s*(.+)", prompt, re.I)
    return {
        "num_questions": int(num.group(1)) if num else 10,
        "difficulty": diff.group(1) if diff else "Medium",
        "categories": [c.strip() for c in cats.group(1).split(",")] if cats else ["Arithmetic"],
        "question_type": qtype.group(1).strip() if qtype else "Mixed",
    }


def _section_plan(n: int) -> list[str]:
    has_bonus = n >= 5
    bonus = 1 if has_bonus else 0
    remaining = n - bonus
    warmup = max(1, round(remaining * 0.18))
    brain = max(1 if has_bonus else 0, round(remaining * 0.18))
    main = max(1, remaining - warmup - brain)
    plan = ["Warm-up"] * warmup + ["Main Puzzle Section"] * main + ["Brain Challenge"] * brain + ["Bonus Question"] * bonus
    return plan[:n]


def _difficulty_for(base: str, section: str) -> str:
    i = DIFFICULTY_LADDER.index(base) if base in DIFFICULTY_LADDER else 0
    if section == "Warm-up":
        return DIFFICULTY_LADDER[max(i - 1, 0)]
    if section == "Brain Challenge":
        return DIFFICULTY_LADDER[min(i + 1, len(DIFFICULTY_LADDER) - 1)]
    if section == "Bonus Question":
        return "Olympiad"
    return base


def _marks_for(section: str) -> int:
    return {"Warm-up": 1, "Brain Challenge": 4, "Bonus Question": 6}.get(section, 2)


# ------------------------------------------------------------------ visuals
def _magic_square():
    offset = rand(0, 40)
    full = [n + offset for n in BASE_MAGIC_3X3]
    constant = 15 + offset * 3
    missing = sorted(random.sample(range(9), rand(2, 4)))
    numbers = [None if i in missing else n for i, n in enumerate(full)]
    return {
        "visual": {"type": "magic_square", "gridSize": 3, "numbers": numbers},
        "question": f"Complete the magic square so every row, column, and diagonal adds up to {constant}.",
        "answer": ", ".join(str(full[i]) for i in missing),
        "solution": f"Every row, column, and diagonal must sum to the magic constant, {constant}. Reading the blanks "
        f"left-to-right, top-to-bottom: " + "; ".join(f"cell {i + 1} = {full[i]}" for i in missing) + ".",
    }


def _pattern_grid():
    rows, cols = 2, 3
    start, step = rand(1, 10), rand(2, 6)
    full = [start + i * step for i in range(rows * cols)]
    missing = sorted(random.sample(range(rows * cols), rand(1, 2)))
    cells = [None if i in missing else n for i, n in enumerate(full)]
    return {
        "visual": {"type": "pattern_grid", "rows": rows, "columns": cols, "cells": cells},
        "question": f"Fill in the missing cell(s). Each cell follows the same pattern: start at {start}, add {step} each time.",
        "answer": ", ".join(str(full[i]) for i in missing),
        "solution": f"The grid increases by {step} at each step, reading left-to-right then top-to-bottom, starting from "
        f"{start}. " + "; ".join(f"Cell {i + 1} = {start} + {i} × {step} = {full[i]}" for i in missing) + ".",
    }


def _triangle():
    a, b = rand(30, 80), rand(30, 80)
    c = 180 - a - b
    return {
        "visual": {"type": "geometry", "shape": "triangle", "angles": {"A": a, "B": b}},
        "question": f"A triangle has angle A = {a}° and angle B = {b}°. What is angle C?",
        "answer": f"{c}°",
        "solution": f"The angles of a triangle always sum to 180°. Angle C = 180° − {a}° − {b}° = {c}°.",
    }


# ------------------------------------------------------------------ text questions
def _q(question, answer, solution):
    return {"question": question, "answer": str(answer), "solution": solution}


def _add_sub():
    a, b, op = rand(12, 98), rand(4, 47), random.choice("+-")
    ans = a + b if op == "+" else a - b
    return _q(f"Compute: {a} {op} {b}", ans, f"{a} {op} {b} = {ans}. Line up the digits by place value and {'add' if op == '+' else 'subtract'} carefully.")


def _multiplication():
    a, b = rand(6, 24), rand(3, 12)
    return _q(f"Compute: {a} × {b}", a * b, f"{a} × {b} = {a * b}.")


def _division():
    d, q = rand(3, 12), rand(4, 15)
    return _q(f"Compute: {d * q} ÷ {d}", q, f"{d * q} ÷ {d} = {q} (since {d} × {q} = {d * q}).")


def _linear_equation():
    x, a, b = rand(2, 15), rand(2, 9), rand(1, 20)
    c = a * x + b
    return _q(f"Solve for x: {a}x + {b} = {c}", x, f"Subtract {b} from both sides: {a}x = {c - b}. Divide by {a}: x = {x}.")


def _expression_eval():
    a, b, c = rand(2, 9), rand(2, 9), rand(2, 9)
    return _q(f"Evaluate: {a} + {b} × {c}", a + b * c, f"Multiply first: {b} × {c} = {b * c}. Then add {a}: {a} + {b * c} = {a + b * c}.")


def _rectangle():
    w, h = rand(3, 15), rand(3, 15)
    return _q(f"A rectangle is {w} cm wide and {h} cm tall. What is its area in cm²?", w * h, f"Area = width × height = {w} × {h} = {w * h} cm².")


def _circle():
    r = rand(2, 10)
    ans = round(pi * r * r, 2)
    return _q(f"What is the area of a circle with radius {r} cm? Use π ≈ 3.14159 and round to 2 decimals.", ans, f"Area = π × r² = 3.14159 × {r}² ≈ {ans} cm².")


def _square():
    s = rand(3, 20)
    return _q(f"A square has side length {s} cm. What is its perimeter?", 4 * s, f"Perimeter = 4 × side = 4 × {s} = {4 * s} cm.")


def _prime_check():
    n = rand(10, 97)
    is_prime = n > 1 and all(n % d for d in range(2, int(n**0.5) + 1))
    return _q(f"Is {n} a prime number? Answer Yes or No.", "Yes" if is_prime else "No", f"{n} is {'only divisible by 1 and itself' if is_prime else 'divisible by a number other than 1 and itself'}, so the answer is {'Yes' if is_prime else 'No'}.")


def _factor_count():
    n = rand(12, 60)
    factors = [d for d in range(1, n + 1) if n % d == 0]
    return _q(f"How many positive factors does {n} have?", len(factors), f"The factors of {n} are {', '.join(map(str, factors))}, which is {len(factors)} factors.")


def _gcd_question():
    g, a, b = rand(2, 9), rand(2, 9), rand(2, 9)
    x, y = g * a, g * b
    return _q(f"What is the greatest common divisor of {x} and {y}?", gcd(x, y), f"The largest number dividing both {x} and {y} is {gcd(x, y)}.")


def _ordering_logic():
    names = random.sample(["Amara", "Kian", "Priya", "Oscar", "Layla", "Diego"], 3)
    return _q(
        f"{names[0]} is taller than {names[1]}, and {names[1]} is taller than {names[2]}. Who is the shortest?",
        names[2],
        f"{names[0]} > {names[1]} > {names[2]} in height, so {names[2]} is the shortest.",
    )


def _true_false_logic():
    statements = [("All squares are rectangles.", True), ("Every prime number is odd.", False), ("0 is an even number.", True), ("A triangle can have two right angles.", False)]
    text, truth = random.choice(statements)
    return _q(f'True or False: "{text}"', "True" if truth else "False", f"The statement is {'true' if truth else 'false'}.")


def _dice_probability():
    target = rand(2, 6)
    return _q(f"A fair six-sided die is rolled once. What is the probability of rolling a number greater than {target - 1}? Give a fraction.", f"{7 - target}/6", f"Numbers from {target} to 6 qualify: {7 - target} outcomes out of 6, so {7 - target}/6.")


def _coin_probability():
    n = rand(2, 4)
    return _q(f"A fair coin is tossed {n} times. What is the probability that all tosses are heads? Give a fraction.", f"1/{2 ** n}", f"Each toss is heads with probability 1/2, so all {n} give (1/2)^{n} = 1/{2 ** n}.")


def _mean():
    nums = [rand(2, 20) for _ in range(5)]
    total = sum(nums)
    nums[-1] += (5 - total % 5) % 5
    mean = sum(nums) // 5
    return _q(f"Find the mean of: {', '.join(map(str, nums))}", mean, f"Sum = {sum(nums)}; mean = {sum(nums)} ÷ 5 = {mean}.")


def _mode():
    m = rand(2, 9)
    nums = [m, m, rand(10, 20), rand(21, 30), m, rand(31, 40)]
    random.shuffle(nums)
    return _q(f"Find the mode of: {', '.join(map(str, nums))}", m, f"{m} appears three times, more often than any other value.")


def _age_riddle():
    kid = rand(5, 12)
    mult = rand(2, 4)
    return _q(f"A parent is {mult} times as old as their child. The child is {kid}. How old is the parent?", kid * mult, f"{mult} × {kid} = {kid * mult}.")


def _number_riddle():
    n = rand(4, 20)
    return _q(f"I am a number. If you double me and add {n}, you get {3 * n}. What number am I?", n, f"2x + {n} = {3 * n}, so 2x = {2 * n} and x = {n}.")


def _shopping():
    price, qty = rand(2, 9), rand(3, 9)
    paid = (price * qty // 10 + 1) * 10
    return _q(f"Notebooks cost ${price} each. Sara buys {qty} and pays with ${paid}. How much change does she get?", f"${paid - price * qty}", f"Cost = {qty} × {price} = {price * qty}. Change = {paid} − {price * qty} = {paid - price * qty}.")


def _distance():
    speed, hours = rand(30, 80), rand(2, 6)
    return _q(f"A car travels at {speed} km/h for {hours} hours. How far does it go?", f"{speed * hours} km", f"Distance = speed × time = {speed} × {hours} = {speed * hours} km.")


def _arith_sequence():
    start, step = rand(1, 12), rand(2, 9)
    seq = [start + i * step for i in range(5)]
    return _q(f"What is the next number? {', '.join(map(str, seq))}, ...", start + 5 * step, f"The sequence goes up by {step} each time, so the next term is {seq[-1]} + {step} = {start + 5 * step}.")


def _geom_sequence():
    start, ratio = rand(1, 5), rand(2, 4)
    seq = [start * ratio**i for i in range(5)]
    return _q(f"What is the next number? {', '.join(map(str, seq))}, ...", start * ratio**5, f"Each term is multiplied by {ratio}, so the next term is {seq[-1]} × {ratio} = {start * ratio ** 5}.")


CATEGORY_GENERATORS = {
    "Arithmetic": [_add_sub, _multiplication, _division],
    "Algebra": [_linear_equation, _expression_eval],
    "Geometry": [_rectangle, _circle, _square, _triangle, _triangle],
    "Number Theory": [_prime_check, _factor_count, _gcd_question],
    "Logic": [_ordering_logic, _true_false_logic],
    "Probability": [_dice_probability, _coin_probability],
    "Statistics": [_mean, _mode],
    "Brain Teasers": [_age_riddle, _number_riddle],
    "Word Problems": [_shopping, _distance],
    "Pattern Recognition": [_pattern_grid, _arith_sequence],
    "Sudoku Style": [_magic_square],
    "Sequence Problems": [_pattern_grid, _arith_sequence, _geom_sequence],
}


def _resolve_category(requested: list[str]) -> str:
    pick = random.choice(requested) if requested else "Arithmetic"
    if pick == "Mixed" or pick not in CATEGORY_GENERATORS:
        return random.choice(list(CATEGORY_GENERATORS))
    return pick


def _build_question(params: dict, section: str) -> dict:
    category = _resolve_category(params["categories"])
    built = random.choice(CATEGORY_GENERATORS[category])()
    if params["question_type"] == "MCQs":
        # Visual puzzles (grids/diagrams) have no answer options, so in strict MCQ mode
        # prefer a text generator from the same category, else fall back to arithmetic.
        text_gens = [g for g in CATEGORY_GENERATORS[category] if "visual" not in g()]
        built = random.choice(text_gens)() if text_gens else _add_sub()
    visual = built.get("visual")

    wants_mcq = visual is None and (
        params["question_type"] == "MCQs" or (params["question_type"] == "Mixed" and random.random() > 0.5)
    )
    options: list[str] = []
    if wants_mcq:
        digits = re.sub(r"[^0-9.\-]", "", built["answer"])
        try:
            n = float(digits)
            as_int = n == int(n)
            raw = [n + rand(1, 5), n - rand(1, 5), n + rand(6, 12)]
            distractors = [str(int(x)) if as_int else str(round(x, 2)) for x in raw]
            prefix = "$" if built["answer"].startswith("$") else ""
            suffix = built["answer"][len(prefix) + len(digits):] if built["answer"].startswith(prefix + digits) else ""
            distractors = [f"{prefix}{d}{suffix}" for d in distractors]
        except ValueError:
            distractors = ["Option B", "Option C", "Option D"]
        options = list(dict.fromkeys([built["answer"], *distractors]))
        while len(options) < 4:
            options.append(f"{built['answer']} (alt {len(options)})")
        random.shuffle(options)

    question = {
        "question": built["question"],
        "options": options,
        "answer": built["answer"],
        "solution": built["solution"],
        "hint": "Break the problem into smaller steps and double-check your work.",
        "marks": _marks_for(section),
        "difficulty": _difficulty_for(params["difficulty"], section),
        "estimatedTime": "8 min" if section == "Bonus Question" else "5 min" if section == "Brain Challenge" else "2 min",
        "tags": [category],
        "section": section,
    }
    if visual:
        question["visual"] = visual
    return question


class MockProvider:
    name = "mock"
    model = None

    def generate_json(self, system_prompt: str, user_prompt: str, temperature: float = 0.9) -> str:
        params = _extract_params(user_prompt)
        questions: list[dict] = []
        seen: set[str] = set()
        for section in _section_plan(params["num_questions"]):
            for _ in range(20):  # avoid duplicate questions
                q = _build_question(params, section)
                key = q["question"] + q["answer"]
                if key not in seen:
                    seen.add(key)
                    break
            questions.append(q)
        payload = {
            "quizTitle": f"{params['difficulty']} {params['categories'][0] if params['categories'] else 'Math'} Worksheet",
            "difficulty": params["difficulty"] if params["difficulty"] in DIFFICULTY_LADDER else "Medium",
            "instructions": "Read each question carefully, show all working in the space provided, and circle your final answer.",
            "funFact": random.choice(FUN_FACTS),
            "questions": questions,
        }
        return json.dumps(payload)
