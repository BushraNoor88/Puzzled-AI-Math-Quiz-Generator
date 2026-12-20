"""Semantic validation of LLM output (port of validateQuizSemantics in quiz-schema.ts).

Shape checking is done by Pydantic (LlmQuizPayload). This catches the common
ways an LLM quietly produces an invalid worksheet: MCQ without options, answer
not among the options, duplicate questions, wrong visual cell counts.
"""
import json

from app.schemas import LlmQuizPayload


def validate_quiz_semantics(payload: LlmQuizPayload, question_type: str) -> list[str]:
    errors: list[str] = []
    seen: set[str] = set()

    for i, q in enumerate(payload.questions, start=1):
        visual_key = json.dumps(q.visual.model_dump(by_alias=True), sort_keys=True) if q.visual else ""
        key = f"{q.question.strip().lower()}|{q.answer.strip().lower()}|{visual_key}"
        if key in seen:
            errors.append(f"Question {i} duplicates an earlier question.")
        seen.add(key)

        is_mcq = question_type == "MCQs" or (question_type == "Mixed" and len(q.options) > 0)
        if is_mcq:
            if len(q.options) < 2:
                errors.append(f"Question {i} is missing multiple-choice options.")
            elif q.answer.strip() not in [o.strip() for o in q.options]:
                errors.append(f"Question {i}'s answer does not match any of its options.")

        if q.visual is not None and q.visual.type == "magic_square":
            expected = q.visual.grid_size * q.visual.grid_size
            if len(q.visual.numbers) != expected:
                errors.append(
                    f"Question {i}'s magic square has {len(q.visual.numbers)} cells but gridSize implies {expected}."
                )
        if q.visual is not None and q.visual.type == "pattern_grid":
            expected = q.visual.rows * q.visual.columns
            if len(q.visual.cells) != expected:
                errors.append(
                    f"Question {i}'s pattern grid has {len(q.visual.cells)} cells but rows×columns implies {expected}."
                )

    return errors
