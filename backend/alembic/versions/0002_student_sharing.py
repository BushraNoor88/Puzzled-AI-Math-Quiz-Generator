"""student sharing: quiz_shares and attempts

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-20
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")


def upgrade() -> None:
    op.create_table(
        "quiz_shares",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("quiz_id", sa.String(64), sa.ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("code", sa.String(32), nullable=False),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("quiz_id", name="uq_quiz_shares_quiz_id"),
    )
    op.create_index("ix_quiz_shares_code", "quiz_shares", ["code"], unique=True)

    op.create_table(
        "attempts",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("quiz_id", sa.String(64), sa.ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("quiz_title", sa.String(200), nullable=False),
        sa.Column("student_name", sa.String(80), nullable=False),
        sa.Column("student_user_id", sa.String(64), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("answers", JSON_TYPE, nullable=False),
        sa.Column("results", JSON_TYPE, nullable=False),
        sa.Column("score", sa.Float, nullable=False),
        sa.Column("total_marks", sa.Float, nullable=False),
        sa.Column("percentage", sa.Float, nullable=False),
        sa.Column("grade", sa.String(3), nullable=False),
        sa.Column("correct_count", sa.Integer, nullable=False),
        sa.Column("question_count", sa.Integer, nullable=False),
        sa.Column("time_taken_seconds", sa.Integer, nullable=True),
        sa.Column("submitted_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_attempts_quiz_id", "attempts", ["quiz_id"])
    op.create_index("ix_attempts_student_user_id", "attempts", ["student_user_id"])
    op.create_index("ix_attempts_submitted_at", "attempts", ["submitted_at"])


def downgrade() -> None:
    op.drop_table("attempts")
    op.drop_table("quiz_shares")
