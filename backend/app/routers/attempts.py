"""A signed-in student's own attempt history."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Attempt, User
from app.routers.shared import to_attempt_detail
from app.schemas import MyAttemptsEnvelope

router = APIRouter(prefix="/api/v1/attempts", tags=["student"])


@router.get("/mine", response_model=MyAttemptsEnvelope, response_model_exclude_none=True)
def my_attempts(limit: int = Query(100, ge=1, le=200), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.scalars(
        select(Attempt).where(Attempt.student_user_id == user.id).order_by(Attempt.submitted_at.desc()).limit(limit)
    ).all()
    return {"attempts": [to_attempt_detail(a) for a in rows]}
