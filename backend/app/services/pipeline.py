"""Two-stage generation (port of src/lib/llm/pipeline.ts).

Stage 1 invents mathematically correct content. Stage 2 is a separate model
call that only polishes structure/wording. The mock provider skips Stage 2.
If Stage 2 fails we fall back to the still-valid Stage 1 output.
"""
from app import logger
from app.schemas import GenerationSettings
from app.services.prompts import (
    QUIZ_SYSTEM_PROMPT,
    WORKSHEET_FORMATTING_SYSTEM_PROMPT,
    build_quiz_user_prompt,
    build_worksheet_formatting_user_prompt,
)
from app.services.providers import LlmProvider


def run_two_stage_generation(provider: LlmProvider, settings: GenerationSettings, temperature: float) -> tuple[str, int]:
    stage1 = provider.generate_json(QUIZ_SYSTEM_PROMPT, build_quiz_user_prompt(settings), temperature)

    if provider.name == "mock":
        return stage1, 1

    try:
        stage2 = provider.generate_json(
            WORKSHEET_FORMATTING_SYSTEM_PROMPT,
            build_worksheet_formatting_user_prompt(stage1, settings),
            0.4,  # lower temperature: a faithful, consistent polish
        )
        return stage2, 2
    except Exception as err:  # noqa: BLE001
        logger.warn("two-stage generation: stage 2 failed, falling back to stage 1 content", error=str(err))
        return stage1, 1
