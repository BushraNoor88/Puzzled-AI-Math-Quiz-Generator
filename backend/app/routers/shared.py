"""Student-facing router (PUBLIC): open a shared quiz and submit answers.

Students do not need an account. If they ARE signed in, the attempt is linked to their user so
they can see their history under GET /api/v1/attempts/mine.
"""
import re

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_optional_user
from app.database import get_db
from app.errors import ApiError
from app.models import Attempt, Quiz, QuizShare, User
from app.schemas import AttemptCreate, AttemptEnvelope, SharedQuizEnvelope
from app.services.grading import grade_attempt
from app.services.rate_limit import attempt_rate_limit

router = APIRouter(prefix="/api/v1/shared", tags=["student (public)"])

NOT_FOUND = "This quiz link is invalid or is no longer active."


def _active_quiz(db: Session, code: str) -> Quiz:
    share = db.scalar(select(QuizShare).where(QuizShare.code == code, QuizShare.is_active.is_(True)))
    if share is None:
        raise ApiError(404, NOT_FOUND)
    return share.quiz


def _time_limit_minutes(quiz: Quiz) -> int | None:
    match = re.match(r"(\d+)\s*min", str((quiz.settings or {}).get("timeLimit", "")))
    return int(match.group(1)) if match else None


def to_attempt_detail(a: Attempt) -> dict:
    return {
        "id": a.id, "quizId": a.quiz_id, "quizTitle": a.quiz_title, "studentName": a.student_name,
        "score": a.score, "totalMarks": a.total_marks, "percentage": a.percentage, "grade": a.grade,
        "correctCount": a.correct_count, "questionCount": a.question_count,
        "timeTakenSeconds": a.time_taken_seconds, "submittedAt": a.submitted_at, "results": a.results,
    }


@router.get("/{code}", response_model=SharedQuizEnvelope, response_model_exclude_none=True)
def open_shared_quiz(code: str, db: Session = Depends(get_db)):
    """The quiz WITHOUT answers or solutions (those are only revealed after submitting)."""
    quiz = _active_quiz(db, code)
    questions = [{k: v for k, v in q.items() if k not in ("answer", "solution")} for q in quiz.questions]
    return {
        "quiz": {
            "quizTitle": quiz.quiz_title,
            "instructions": quiz.instructions,
            "difficulty": quiz.difficulty,
            "totalMarks": quiz.total_marks,
            "estimatedTotalTime": quiz.estimated_total_time,
            "timeLimitMinutes": _time_limit_minutes(quiz),
            "questions": questions,
        }
    }


@router.post(
    "/{code}/attempts", status_code=201, response_model=AttemptEnvelope, response_model_exclude_none=True,
    dependencies=[Depends(attempt_rate_limit)],
)
def submit_attempt(
    code: str, body: AttemptCreate, db: Session = Depends(get_db), user: User | None = Depends(get_optional_user)
):
    """Grade the answers on the server and store the attempt. The result includes correct answers + solutions."""
    quiz = _active_quiz(db, code)
    questions = quiz.questions
    valid_ids = {q["id"] for q in questions}

    answers_by_id: dict[str, str] = {}
    for a in body.answers:
        if a.question_id not in valid_ids:
            raise ApiError(422, f"Unknown question id: {a.question_id}")
        answers_by_id[a.question_id] = a.answer  # if repeated, the last answer wins

    graded = grade_attempt(questions, answers_by_id)
    attempt = Attempt(
        quiz_id=quiz.id,
        quiz_title=quiz.quiz_title,
        student_name=body.student_name.strip(),
        student_user_id=user.id if user else None,
        answers=[{"questionId": qid, "answer": ans} for qid, ans in answers_by_id.items()],
        results=graded.results,
        score=graded.score,
        total_marks=graded.total_marks,
        percentage=graded.percentage,
        grade=graded.grade,
        correct_count=graded.correct_count,
        question_count=len(questions),
        time_taken_seconds=body.time_taken_seconds,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return {"attempt": to_attempt_detail(attempt)}
