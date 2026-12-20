"""Quiz generation service: retries, JSON salvage, validation, quiz assembly.

Port of the body of src/app/api/quiz/generate/route.ts.
"""
import json
import re
import time
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from pydantic import ValidationError

from app import logger
from app.config import Settings
from app.schemas import GenerationSettings, LlmQuizPayload
from app.services.pipeline import run_two_stage_generation
from app.services.prompts import generate_seed
from app.services.providers import LlmProviderError, get_llm_provider
from app.services.validators import validate_quiz_semantics

MAX_RETRIES = 2  # attempts 0..2 = 3 attempts in total


@dataclass
class GenerationResult:
    quiz: dict[str, Any]  # camelCase dict ready for JSON
    provider: str
    model: str | None
    stages_run: int
    attempts: int
    duration_ms: int


class GenerationFailed(Exception):
    def __init__(self, last_error: str, provider: str, model: str | None, attempts: int, duration_ms: int):
        super().__init__(last_error)
        self.last_error = last_error
        self.provider = provider
        self.model = model
        self.attempts = attempts
        self.duration_ms = duration_ms


def safe_json_parse(raw: str) -> Any | None:
    try:
        return json.loads(raw)
    except (json.JSONDecodeError, TypeError):
        match = re.search(r"\{.*\}", raw or "", re.S)  # salvage the outermost {...}
        if not match:
            return None
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            return None


def generate_quiz(settings: GenerationSettings, owner_ref: str, app_settings: Settings) -> GenerationResult:
    provider = get_llm_provider(app_settings)
    started = time.monotonic()
    last_error: str | None = None

    for attempt in range(MAX_RETRIES + 1):
        try:
            raw, stages_run = run_two_stage_generation(provider, settings, 0.9 + attempt * 0.05)

            parsed = safe_json_parse(raw)
            if parsed is None:
                last_error = "Model returned malformed JSON."
                logger.warn("quiz-generate: malformed JSON, retrying", attempt=attempt, provider=provider.name)
                continue

            try:
                payload = LlmQuizPayload.model_validate(parsed)
            except ValidationError as exc:
                last_error = "Model output failed schema validation."
                logger.warn("quiz-generate: schema validation failed", attempt=attempt, provider=provider.name, issues=exc.errors()[:5])
                continue

            errors = validate_quiz_semantics(payload, settings.question_type)
            if errors:
                last_error = " ".join(errors)
                logger.warn("quiz-generate: semantic validation failed", attempt=attempt, errors=errors)
                continue

            now = datetime.now(timezone.utc)
            questions = []
            for q in payload.questions:
                d = q.model_dump(by_alias=True, exclude_none=True)
                d["id"] = str(uuid.uuid4())
                questions.append(d)

            quiz = {
                "id": str(uuid.uuid4()),
                "quizTitle": payload.quiz_title,
                "instructions": payload.instructions,
                "difficulty": payload.difficulty,
                "funFact": payload.fun_fact,
                "settings": settings.model_dump(by_alias=True, exclude_none=True),
                "questions": questions,
                "totalMarks": sum(q.marks for q in payload.questions),
                "estimatedTotalTime": settings.time_limit if settings.time_limit != "None" else f"{settings.num_questions * 2} min",
                "seed": generate_seed(),
                "createdAt": now.isoformat(),
                "updatedAt": now.isoformat(),
                "ownerId": owner_ref,
                "pdfTemplate": "Modern Academic",
            }
            duration = int((time.monotonic() - started) * 1000)
            logger.info("quiz-generate: success", provider=provider.name, attempt=attempt, stages_run=stages_run, questions=len(questions))
            return GenerationResult(quiz, provider.name, getattr(provider, "model", None), stages_run, attempt + 1, duration)

        except Exception as err:  # noqa: BLE001
            cause = getattr(err, "cause", None) if isinstance(err, LlmProviderError) else None
            last_error = str(cause) if cause else str(err) or "Unknown generation error."
            logger.error("quiz-generate: provider error", attempt=attempt, error=last_error, provider=provider.name)

    duration = int((time.monotonic() - started) * 1000)
    raise GenerationFailed(last_error or "Unknown generation error.", provider.name, getattr(provider, "model", None), MAX_RETRIES + 1, duration)
