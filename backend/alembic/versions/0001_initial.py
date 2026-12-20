"""initial schema: users, quizzes, generation_logs

Revision ID: 0001
Revises:
Create Date: 2026-12-20
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("clerk_id", sa.String(128), nullable=False),
        sa.Column("email", sa.String(255), nullable=True),
        sa.Column("name", sa.String(100), nullable=True),
        sa.Column("institution", sa.String(150), nullable=True),
        sa.Column("preferred_difficulty", sa.String(20), nullable=False, server_default="Medium"),
        sa.Column("default_pdf_template", sa.String(40), nullable=False, server_default="Modern Academic"),
        sa.Column("theme", sa.String(20), nullable=False, server_default="Modern"),
        sa.Column("role", sa.String(10), nullable=False, server_default="USER"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("email", name="uq_users_email"),
    )
    op.create_index("ix_users_clerk_id", "users", ["clerk_id"], unique=True)

    op.create_table(
        "quizzes",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("owner_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("quiz_title", sa.String(200), nullable=False),
        sa.Column("instructions", sa.Text, nullable=False),
        sa.Column("fun_fact", sa.Text, nullable=True),
        sa.Column("difficulty", sa.String(20), nullable=False),
        sa.Column("settings", JSON_TYPE, nullable=False),
        sa.Column("questions", JSON_TYPE, nullable=False),
        sa.Column("total_marks", sa.Float, nullable=False, server_default="0"),
        sa.Column("estimated_total_time", sa.String(40), nullable=False),
        sa.Column("seed", sa.String(64), nullable=False),
        sa.Column("pdf_template", sa.String(40), nullable=False, server_default="Modern Academic"),
        sa.Column("institution_name", sa.String(150), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_quizzes_owner_id", "quizzes", ["owner_id"])
    op.create_index("ix_quizzes_created_at", "quizzes", ["created_at"])
    op.create_index("ix_quizzes_owner_updated", "quizzes", ["owner_id", "updated_at"])

    op.create_table(
        "generation_logs",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("user_id", sa.String(64), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("provider", sa.String(20), nullable=False),
        sa.Column("model", sa.String(80), nullable=True),
        sa.Column("prompt_tokens", sa.Integer, nullable=True),
        sa.Column("output_tokens", sa.Integer, nullable=True),
        sa.Column("stages_run", sa.Integer, nullable=False, server_default="1"),
        sa.Column("attempts", sa.Integer, nullable=False, server_default="1"),
        sa.Column("duration_ms", sa.Integer, nullable=False, server_default="0"),
        sa.Column("succeeded", sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column("error_message", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_generation_logs_user_id", "generation_logs", ["user_id"])
    op.create_index("ix_generation_logs_created_at", "generation_logs", ["created_at"])


def downgrade() -> None:
    op.drop_table("generation_logs")
    op.drop_table("quizzes")
    op.drop_table("users")
