"""Unit tests of the auto-grading rules."""
import pytest

from app.services.grading import answers_match, grade_attempt, letter_grade


@pytest.mark.parametrize(
    "student,correct",
    [
        ("42", "42"), ("  42 ", "42"), ("Yes", "yes"), ("yes.", "Yes"), ("Priya", "priya"),
        ("0.5", "1/2"), ("3/6", "0.5"), ("$12", "12"), ("12", "$12"), ("45°", "45"), ("42 km", "42"),
        ("x = 5", "5"), ("1,000", "1000"), ("113.1", "113.10"), ("113.09", "113.1"),
        ("8, 3, 5", "8,3,5"), ("8;3;5", "8, 3, 5"), ("True", "true"), ("1/6", "1/6"),
    ],
)
def test_correct_answers_are_accepted(student, correct):
    assert answers_match(student, correct)


@pytest.mark.parametrize(
    "student,correct",
    [
        ("", "42"), ("   ", "42"), ("43", "42"), ("No", "Yes"), ("1/3", "1/2"), ("8, 3", "8, 3, 5"),
        ("3, 8, 5", "8, 3, 5"), ("114", "113.1"), ("abc", "42"), ("False", "True"),
    ],
)
def test_wrong_answers_are_rejected(student, correct):
    assert not answers_match(student, correct)


def test_mcq_must_match_option_exactly():
    assert answers_match("12", "12", is_mcq=True)
    assert not answers_match("12.0 ", "13", is_mcq=True)
    assert not answers_match("", "12", is_mcq=True)


def test_letter_grades():
    assert [letter_grade(p) for p in (95, 85, 75, 65, 55, 10)] == ["A+", "A", "B", "C", "D", "F"]


def test_grade_attempt_scores_and_marks():
    questions = [
        {"id": "q1", "question": "2+2", "answer": "4", "solution": "s", "marks": 1, "options": []},
        {"id": "q2", "question": "pick", "answer": "B", "solution": "s", "marks": 2, "options": ["A", "B"]},
        {"id": "q3", "question": "3x3", "answer": "9", "solution": "s", "marks": 4, "options": []},
    ]
    g = grade_attempt(questions, {"q1": "4", "q2": "A"})  # q3 unanswered
    assert (g.score, g.total_marks, g.correct_count) == (1.0, 7.0, 1)
    assert g.percentage == 14.3 and g.grade == "F"
    by_id = {r["questionId"]: r for r in g.results}
    assert by_id["q1"]["correct"] and not by_id["q2"]["correct"] and not by_id["q3"]["answered"]
    assert by_id["q3"]["correctAnswer"] == "9"
