"""Test setup: in-memory SQLite database + a fake login (no Clerk needed).

A test "logs in" by sending the header  X-Test-User: <clerk id>.
"""
import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["AUTO_CREATE_TABLES"] = "false"
for key in ("OPENAI_API_KEY", "GEMINI_API_KEY", "ANTHROPIC_API_KEY", "LLM_PROVIDER"):
    os.environ[key] = ""

import pytest
from fastapi import Request
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import auth
from app.database import Base, SessionLocal, engine, get_db
from app.main import app
from app.services.rate_limit import limiter


def _fake_user(request: Request, db: Session = None):
    clerk_id = request.headers.get("x-test-user")
    if not clerk_id:
        return None
    return auth.provision_user(db, {"sub": clerk_id})


def _fake_required(request: Request, db: Session = None):
    user = _fake_user(request, db)
    if user is None:
        raise auth.ApiError(401, "Authentication required. Please sign in.")
    return user


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    limiter.reset()
    yield


@pytest.fixture
def client():
    from fastapi import Depends

    def get_test_db():
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    def current(request: Request, db: Session = Depends(get_db)):
        return _fake_required(request, db)

    def optional(request: Request, db: Session = Depends(get_db)):
        return _fake_user(request, db)

    app.dependency_overrides[get_db] = get_test_db
    app.dependency_overrides[auth.get_current_user] = current
    app.dependency_overrides[auth.get_optional_user] = optional
    yield TestClient(app)
    app.dependency_overrides.clear()


ALICE = {"X-Test-User": "user_alice"}
BOB = {"X-Test-User": "user_bob"}

SETTINGS = {
    "difficulty": "Medium", "numQuestions": 10, "ageGroup": "Middle School", "categories": ["Arithmetic", "Algebra"],
    "questionType": "Mixed", "timeLimit": "None", "theme": "Modern", "language": "English",
}
