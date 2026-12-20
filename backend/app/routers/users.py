"""Users router: the signed-in user's profile and preferences."""
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import User
from app.schemas import UserOut, UserUpdate

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.get("/me", response_model=UserOut, response_model_exclude_none=True)
def read_me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut, response_model_exclude_none=True)
def update_me(body: UserUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/me", status_code=204)
def delete_me(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Deletes the user and (by cascade) all of their quizzes. Generation logs are kept, anonymised."""
    db.delete(user)
    db.commit()
    return Response(status_code=204)
