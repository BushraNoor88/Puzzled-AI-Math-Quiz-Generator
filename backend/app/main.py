"""FastAPI application entry point.  Run:  uvicorn app.main:app --reload"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app import logger
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.errors import register_error_handlers
from app.routers import attempts, generations, quizzes, shared, users

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.auto_create_tables:
        Base.metadata.create_all(bind=engine)  # convenient for development; use Alembic in production
    logger.info("Puzzled API started", environment=settings.environment)
    yield


app = FastAPI(
    title="Puzzled API",
    description="REST API for the Puzzled AI Math Quiz Generator (FastAPI + PostgreSQL + SQLAlchemy + Pydantic).",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.frontend_url.split(",") if o.strip()],
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
    expose_headers=["Retry-After"],
)
register_error_handlers(app)

app.include_router(generations.router)
app.include_router(quizzes.router)
app.include_router(users.router)
app.include_router(shared.router)
app.include_router(attempts.router)


@app.get("/api/v1/health", tags=["health"])
def health():
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
    except Exception:  # noqa: BLE001
        return JSONResponse({"status": "degraded", "database": "down"}, status_code=503)
    return {"status": "ok", "database": "up"}
