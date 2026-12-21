"""Auto-grading of a student's attempt (the business logic of the Student actor).

Rules
* Multiple-choice questions (the question has options): the chosen option must equal the
  correct answer (case-insensitive, extra spaces ignored).
* Everything else is compared "smartly":
    - text: case-insensitive, extra spaces and trailing punctuation ignored
    - numbers: numeric comparison, so 0.5 == 1/2 == 3/6, "$12" == "12", "45°" == "45",
      and units are ignored ("42 km" == "42")
    - decimals: a tolerance of 0.01 when either side has a decimal point (rounding)
    - lists ("8, 3, 5"): same length and every item equal, in the same order
* A question is worth its full marks or zero (no partial credit). Unanswered = 0.
"""
import re
import unicodedata
from dataclasses import dataclass
from fractions import Fraction
from typing import Any

_CURRENCY = "$£€"
_NUMBER = re.compile(r"^([-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:/\d+(?:\.\d+)?)?)(?:\s*[a-z²³/ .]*)?$")
_THOUSANDS = re.compile(r"(?<=\d),(?=\d{3}(?:\D|$))")


def normalize_text(value: str) -> str:
    text = unicodedata.normalize("NFKC", value or "").casefold().strip()
    text = re.sub(r"\s+", " ", text)
    return text.strip(" .!?;:")


def _to_number(value: str) -> Fraction | None:
    text = normalize_text(value)
    text = re.sub(r"^[a-z]\s*=\s*", "", text)  # "x = 5" -> "5"
    text = _THOUSANDS.sub("", text)
    for ch in _CURRENCY + "°%":
        text = text.replace(ch, "")
    text = text.strip()
    match = _NUMBER.match(text)
    if not match:
        return None
    try:
        return Fraction(match.group(1))
    except (ValueError, ZeroDivisionError):
        return None


def _split_list(value: str) -> list[str]:
    text = _THOUSANDS.sub("", value or "")
    return [part.strip() for part in re.split(r"[;,]", text) if part.strip()]


def _single_equal(student: str, correct: str) -> bool:
    if normalize_text(student) == normalize_text(correct):
        return True
    a, b = _to_number(student), _to_number(correct)
    if a is None or b is None:
        return False
    if "." in student or "." in correct:
        return abs(a - b) <= Fraction(1, 100)
    return a == b


def answers_match(student: str, correct: str, is_mcq: bool = False) -> bool:
    if not (student or "").strip():
        return False
    if is_mcq:
        return normalize_text(student) == normalize_text(correct)
    correct_parts = _split_list(correct)
    if len(correct_parts) > 1:  # e.g. magic square blanks "8, 3, 5"
        student_parts = _split_list(student)
        return len(student_parts) == len(correct_parts) and all(
            _single_equal(s, c) for s, c in zip(student_parts, correct_parts)
        )
    return _single_equal(student, correct)


def letter_grade(percentage: float) -> str:
    for threshold, grade in ((90, "A+"), (80, "A"), (70, "B"), (60, "C"), (50, "D")):
        if percentage >= threshold:
            return grade
    return "F"


@dataclass
class GradedAttempt:
    results: list[dict[str, Any]]
    score: float
    total_marks: float
    percentage: float
    grade: str
    correct_count: int


def grade_attempt(questions: list[dict[str, Any]], answers_by_id: dict[str, str]) -> GradedAttempt:
    results: list[dict[str, Any]] = []
    score = 0.0
    total = 0.0
    correct_count = 0

    for q in questions:
        marks = float(q.get("marks", 0) or 0)
        total += marks
        student_answer = (answers_by_id.get(q["id"]) or "").strip()
        is_mcq = bool(q.get("options"))
        correct = answers_match(student_answer, q.get("answer", ""), is_mcq)
        awarded = marks if correct else 0.0
        score += awarded
        correct_count += 1 if correct else 0
        results.append(
            {
                "questionId": q["id"],
                "question": q.get("question", ""),
                "studentAnswer": student_answer,
                "correctAnswer": q.get("answer", ""),
                "solution": q.get("solution", ""),
                "answered": bool(student_answer),
                "correct": correct,
                "marks": marks,
                "marksAwarded": awarded,
            }
        )

    percentage = round(score / total * 100, 1) if total > 0 else 0.0
    return GradedAttempt(results, score, total, percentage, letter_grade(percentage), correct_count)
