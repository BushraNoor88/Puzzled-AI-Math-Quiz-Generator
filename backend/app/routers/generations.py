"""Generation router: AI quiz generation (guests allowed, rate limited)."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import logger
from app.auth import get_optional_user
from app.config import get_settings
from app.database import get_db
from app.errors import ApiError
from app.models import GenerationLog, User
from app.schemas import GenerateRequest
from app.services.generation import GenerationFailed, generate_quiz
from app.services.rate_limit import generate_rate_limit

router = APIRouter(prefix="/api/v1/generations", tags=["generations"])


def _write_log(db: Session, user: User | None, *, provider: str, model: str | None, stages: int, attempts: int,
               duration_ms: int, succeeded: bool, error: str | None = None) -> None:
    """Logging must never break the request."""
    try:
        db.add(GenerationLog(
            user_id=user.id if user else None, provider=provider, model=model, stages_run=stages,
            attempts=attempts, duration_ms=duration_ms, succeeded=succeeded, error_message=(error or None) and error[:1000],
        ))
        db.commit()
    except Exception as err:  # noqa: BLE001
        db.rollback()
        logger.error("could not write generation log", error=repr(err))


@router.post("", status_code=201, dependencies=[Depends(generate_rate_limit)])
def create_generation(body: GenerateRequest, db: Session = Depends(get_db), user: User | None = Depends(get_optional_user)):
    """Generate a quiz draft with the LLM. The draft is NOT saved; the client saves it via PUT /quizzes/{id}."""
    settings = get_settings()
    owner_ref = user.clerk_id if user else "anonymous"
    try:
        result = generate_quiz(body.settings, owner_ref, settings)
    except GenerationFailed as err:
        _write_log(db, user, provider=err.provider, model=err.model, stages=1, attempts=err.attempts,
                   duration_ms=err.duration_ms, succeeded=False, error=err.last_error)
        raise ApiError(
            502,
            f"Quiz generation failed after {err.attempts} attempts.",
            # Raw provider errors only outside production, so internals never reach end users.
            detail=None if settings.is_production else err.last_error,
        ) from err

    _write_log(db, user, provider=result.provider, model=result.model, stages=result.stages_run,
               attempts=result.attempts, duration_ms=result.duration_ms, succeeded=True)
    return {"quiz": result.quiz}
