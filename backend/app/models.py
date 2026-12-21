"""SQLAlchemy models (the PostgreSQL data design).

users 1 --- * quizzes
users 1 --- * generation_logs  (user is optional: guests can generate too)
"""
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

# JSONB on PostgreSQL, plain JSON elsewhere (SQLite is only used by the tests).
JsonType = JSON().with_variant(JSONB(), "postgresql")


def new_id() -> str:
    return uuid4().hex


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=new_id)
    clerk_id: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    institution: Mapped[str | None] = mapped_column(String(150), nullable=True)
    preferred_difficulty: Mapped[str] = mapped_column(String(20), default="Medium")
    default_pdf_template: Mapped[str] = mapped_column(String(40), default="Modern Academic")
    theme: Mapped[str] = mapped_column(String(20), default="Modern")
    role: Mapped[str] = mapped_column(String(10), default="USER")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # The ORM performs the cascade itself (works on every database); the FK also has ON DELETE CASCADE / SET NULL.
    quizzes: Mapped[list["Quiz"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
    generations: Mapped[list["GenerationLog"]] = relationship(back_populates="user")
    attempts: Mapped[list["Attempt"]] = relationship(back_populates="student")


class Quiz(Base):
    __tablename__ = "quizzes"
    __table_args__ = (Index("ix_quizzes_owner_updated", "owner_id", "updated_at"),)

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=new_id)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    quiz_title: Mapped[str] = mapped_column(String(200))
    instructions: Mapped[str] = mapped_column(Text)
    fun_fact: Mapped[str | None] = mapped_column(Text, nullable=True)
    difficulty: Mapped[str] = mapped_column(String(20))
    settings: Mapped[dict] = mapped_column(JsonType)
    questions: Mapped[list] = mapped_column(JsonType)
    total_marks: Mapped[float] = mapped_column(Float, default=0)
    estimated_total_time: Mapped[str] = mapped_column(String(40))
    seed: Mapped[str] = mapped_column(String(64))
    pdf_template: Mapped[str] = mapped_column(String(40), default="Modern Academic")
    institution_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    owner: Mapped[User] = relationship(back_populates="quizzes")
    share: Mapped["QuizShare | None"] = relationship(back_populates="quiz", cascade="all, delete-orphan", uselist=False)
    attempts: Mapped[list["Attempt"]] = relationship(back_populates="quiz", cascade="all, delete-orphan")


class GenerationLog(Base):
    __tablename__ = "generation_logs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    provider: Mapped[str] = mapped_column(String(20))
    model: Mapped[str | None] = mapped_column(String(80), nullable=True)
    prompt_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    output_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    stages_run: Mapped[int] = mapped_column(Integer, default=1)
    attempts: Mapped[int] = mapped_column(Integer, default=1)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    succeeded: Mapped[bool] = mapped_column(Boolean, default=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)

    user: Mapped[User | None] = relationship(back_populates="generations")


class QuizShare(Base):
    """A public share link for one quiz. Kept in its own table so sharing can be switched on/off without touching the quiz."""

    __tablename__ = "quiz_shares"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=new_id)
    quiz_id: Mapped[str] = mapped_column(ForeignKey("quizzes.id", ondelete="CASCADE"), unique=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    quiz: Mapped[Quiz] = relationship(back_populates="share")


class Attempt(Base):
    """One student's submission of a shared quiz, together with the graded result."""

    __tablename__ = "attempts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=new_id)
    quiz_id: Mapped[str] = mapped_column(ForeignKey("quizzes.id", ondelete="CASCADE"), index=True)
    quiz_title: Mapped[str] = mapped_column(String(200))
    student_name: Mapped[str] = mapped_column(String(80))
    student_user_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    answers: Mapped[list] = mapped_column(JsonType)
    results: Mapped[list] = mapped_column(JsonType)
    score: Mapped[float] = mapped_column(Float)
    total_marks: Mapped[float] = mapped_column(Float)
    percentage: Mapped[float] = mapped_column(Float)
    grade: Mapped[str] = mapped_column(String(3))
    correct_count: Mapped[int] = mapped_column(Integer)
    question_count: Mapped[int] = mapped_column(Integer)
    time_taken_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), server_default=func.now(), index=True
    )

    quiz: Mapped[Quiz] = relationship(back_populates="attempts")
    student: Mapped[User | None] = relationship(back_populates="attempts")
