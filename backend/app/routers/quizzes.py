"""Quizzes router: full CRUD for the signed-in user's saved quizzes."""
import secrets
from uuid import uuid4

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.errors import ApiError
from app.models import Attempt, Quiz, QuizShare, User
from app.routers.shared import to_attempt_detail
from app.schemas import (
    AttemptEnvelope,
    AttemptListEnvelope,
    QuizBody,
    QuizCreate,
    QuizEnvelope,
    QuizListEnvelope,
    QuizOut,
    ShareEnvelope,
)

router = APIRouter(prefix="/api/v1/quizzes", tags=["quizzes"])


def to_out(quiz: Quiz, owner_clerk_id: str) -> QuizOut:
    return QuizOut.model_validate(
        {
            "id": quiz.id,
            "quizTitle": quiz.quiz_title,
            "instructions": quiz.instructions,
            "funFact": quiz.fun_fact,
            "difficulty": quiz.difficulty,
            "settings": quiz.settings,
            "questions": quiz.questions,
            "totalMarks": quiz.total_marks,
            "estimatedTotalTime": quiz.estimated_total_time,
            "seed": quiz.seed,
            "createdAt": quiz.created_at,
            "updatedAt": quiz.updated_at,
            "ownerId": owner_clerk_id,
            "pdfTemplate": quiz.pdf_template,
            "institutionName": quiz.institution_name,
        }
    )


def _apply(quiz: Quiz, body: QuizBody) -> None:
    quiz.quiz_title = body.quiz_title
    quiz.instructions = body.instructions
    quiz.fun_fact = body.fun_fact
    quiz.difficulty = body.difficulty
    quiz.settings = body.settings.model_dump(by_alias=True, exclude_none=True)
    quiz.questions = [q.model_dump(by_alias=True, exclude_none=True) for q in body.questions]
    quiz.total_marks = sum(q.marks for q in body.questions)  # always recalculated by the server
    quiz.estimated_total_time = body.estimated_total_time
    quiz.seed = body.seed
    quiz.pdf_template = body.pdf_template
    quiz.institution_name = body.institution_name


def _owned_quiz(db: Session, quiz_id: str, user: User) -> Quiz:
    """404 for both 'does not exist' and 'belongs to someone else', so ids cannot be probed."""
    quiz = db.scalar(select(Quiz).where(Quiz.id == quiz_id, Quiz.owner_id == user.id))
    if quiz is None:
        raise ApiError(404, "Quiz not found.")
    return quiz


@router.get("", response_model=QuizListEnvelope, response_model_exclude_none=True)
def list_quizzes(
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    difficulty: str | None = Query(None),
    q: str | None = Query(None, max_length=100, description="Search in the quiz title"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(Quiz).where(Quiz.owner_id == user.id)
    if difficulty:
        stmt = stmt.where(Quiz.difficulty == difficulty)
    if q:
        stmt = stmt.where(Quiz.quiz_title.ilike(f"%{q}%"))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(Quiz.updated_at.desc()).limit(limit).offset(offset)).all()
    return {"quizzes": [to_out(r, user.clerk_id) for r in rows], "total": total}


@router.post("", status_code=201, response_model=QuizEnvelope, response_model_exclude_none=True)
def create_quiz(body: QuizCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    quiz_id = body.id or uuid4().hex
    if db.get(Quiz, quiz_id) is not None:
        raise ApiError(409, "A quiz with this id already exists.")
    quiz = Quiz(id=quiz_id, owner_id=user.id)
    _apply(quiz, body)
    db.add(quiz)
    db.commit()
    db.refresh(quiz)
    return {"quiz": to_out(quiz, user.clerk_id)}


@router.get("/{quiz_id}", response_model=QuizEnvelope, response_model_exclude_none=True)
def get_quiz(quiz_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return {"quiz": to_out(_owned_quiz(db, quiz_id, user), user.clerk_id)}


@router.put("/{quiz_id}", response_model=QuizEnvelope, response_model_exclude_none=True)
def upsert_quiz(quiz_id: str, body: QuizBody, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Create the quiz if it does not exist yet, otherwise replace its content (idempotent)."""
    existing = db.get(Quiz, quiz_id)
    if existing is not None and existing.owner_id != user.id:
        raise ApiError(404, "Quiz not found.")  # never reveal that someone else owns this id
    quiz = existing or Quiz(id=quiz_id, owner_id=user.id)
    _apply(quiz, body)
    if existing is None:
        db.add(quiz)
    db.commit()
    db.refresh(quiz)
    return {"quiz": to_out(quiz, user.clerk_id)}


@router.delete("/{quiz_id}", status_code=204)
def delete_quiz(quiz_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(_owned_quiz(db, quiz_id, user))
    db.commit()
    return Response(status_code=204)


@router.post("/{quiz_id}/duplicate", status_code=201, response_model=QuizEnvelope, response_model_exclude_none=True)
def duplicate_quiz(quiz_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    original = _owned_quiz(db, quiz_id, user)
    copy = Quiz(
        id=uuid4().hex,
        owner_id=user.id,
        quiz_title=f"{original.quiz_title} (Copy)"[:200],
        instructions=original.instructions,
        fun_fact=original.fun_fact,
        difficulty=original.difficulty,
        settings=original.settings,
        questions=original.questions,
        total_marks=original.total_marks,
        estimated_total_time=original.estimated_total_time,
        seed=original.seed,
        pdf_template=original.pdf_template,
        institution_name=original.institution_name,
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return {"quiz": to_out(copy, user.clerk_id)}


# ====================================================================== sharing (teacher)
def _share_out(share: QuizShare | None) -> dict:
    return {"share": {"shareCode": share.code, "active": share.is_active} if share else None}


@router.get("/{quiz_id}/share", response_model=ShareEnvelope, response_model_exclude_none=True)
def get_share(quiz_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Is this quiz shared? Returns { share: null } if a link was never created."""
    return _share_out(_owned_quiz(db, quiz_id, user).share)


@router.post("/{quiz_id}/share", response_model=ShareEnvelope)
def enable_share(quiz_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Create the public link (or re-activate the old one, so a link you already sent keeps working)."""
    quiz = _owned_quiz(db, quiz_id, user)
    share = quiz.share
    if share is None:
        share = QuizShare(quiz_id=quiz.id, code=secrets.token_urlsafe(8))
        db.add(share)
    share.is_active = True
    db.commit()
    db.refresh(share)
    return _share_out(share)


@router.delete("/{quiz_id}/share", status_code=204)
def disable_share(quiz_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Stop sharing: the link stops working immediately. Past results are kept."""
    share = _owned_quiz(db, quiz_id, user).share
    if share is not None:
        share.is_active = False
        db.commit()
    return Response(status_code=204)


# ====================================================================== results (teacher)
@router.get("/{quiz_id}/attempts", response_model=AttemptListEnvelope, response_model_exclude_none=True)
def list_attempts(quiz_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """All student submissions for one of my quizzes, newest first, with class statistics."""
    quiz = _owned_quiz(db, quiz_id, user)
    rows = db.scalars(select(Attempt).where(Attempt.quiz_id == quiz.id).order_by(Attempt.submitted_at.desc())).all()
    pcts = [a.percentage for a in rows]
    stats = {
        "count": len(rows),
        "averagePercentage": round(sum(pcts) / len(pcts), 1) if pcts else 0.0,
        "highestPercentage": max(pcts, default=0.0),
        "lowestPercentage": min(pcts, default=0.0),
        "passRate": round(sum(1 for p in pcts if p >= 50) / len(pcts) * 100, 1) if pcts else 0.0,
    }
    return {"attempts": [to_attempt_detail(a) for a in rows], "stats": stats}


def _owned_attempt(db: Session, quiz_id: str, attempt_id: str, user: User) -> Attempt:
    quiz = _owned_quiz(db, quiz_id, user)
    attempt = db.scalar(select(Attempt).where(Attempt.id == attempt_id, Attempt.quiz_id == quiz.id))
    if attempt is None:
        raise ApiError(404, "Attempt not found.")
    return attempt


@router.get("/{quiz_id}/attempts/{attempt_id}", response_model=AttemptEnvelope, response_model_exclude_none=True)
def get_attempt(quiz_id: str, attempt_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return {"attempt": to_attempt_detail(_owned_attempt(db, quiz_id, attempt_id, user))}


@router.delete("/{quiz_id}/attempts/{attempt_id}", status_code=204)
def delete_attempt(quiz_id: str, attempt_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(_owned_attempt(db, quiz_id, attempt_id, user))
    db.commit()
    return Response(status_code=204)
