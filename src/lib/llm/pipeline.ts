import { LlmProvider } from "./types";
import { QUIZ_SYSTEM_PROMPT, buildQuizUserPrompt } from "@/lib/prompts/quiz-prompt";
import { WORKSHEET_FORMATTING_SYSTEM_PROMPT, buildWorksheetFormattingUserPrompt } from "@/lib/prompts/worksheet-formatting-prompt";
import { QuizGenerationSettings } from "@/types/quiz";
import { logger } from "@/lib/logger";

export interface TwoStageResult {
  raw: string;
  stagesRun: 1 | 2;
}

/**
 * Runs the two-stage generation pipeline:
 *   Stage 1 — invent original, mathematically correct puzzle content.
 *   Stage 2 — a SEPARATE model call that polishes structure, section
 *             balance, and tone, forbidden from touching any math content.
 *
 * The mock/demo provider skips Stage 2: its output is deterministic
 * template content with no ambiguity for a "formatting pass" to improve,
 * and calling it a second time would just produce a different random
 * worksheet rather than a polish of the first. Two-stage generation only
 * engages for real model providers (OpenAI/Claude), where it meaningfully
 * improves consistency.
 *
 * If Stage 2 fails for any reason (bad JSON, provider error), we fall back
 * to the still-valid Stage 1 content rather than losing the generation.
 */
export async function runTwoStageGeneration(
  provider: LlmProvider,
  settings: QuizGenerationSettings,
  temperature: number
): Promise<TwoStageResult> {
  const stage1Raw = await provider.generateJson({
    systemPrompt: QUIZ_SYSTEM_PROMPT,
    userPrompt: buildQuizUserPrompt(settings),
    temperature,
  });

  if (provider.name === "mock") {
    return { raw: stage1Raw, stagesRun: 1 };
  }

  try {
    const stage2Raw = await provider.generateJson({
      systemPrompt: WORKSHEET_FORMATTING_SYSTEM_PROMPT,
      userPrompt: buildWorksheetFormattingUserPrompt(stage1Raw, settings),
      // Lower temperature for Stage 2 — this pass should be a faithful,
      // consistent polish, not another round of creative variation.
      temperature: 0.4,
    });
    return { raw: stage2Raw, stagesRun: 2 };
  } catch (err) {
    logger.warn("two-stage generation: stage 2 formatting failed, falling back to stage 1 content", {
      error: err instanceof Error ? err.message : String(err),
    });
    return { raw: stage1Raw, stagesRun: 1 };
  }
}
