import { LlmProvider } from "./types";
import { OpenAiProvider } from "./openai-provider";
import { ClaudeProvider } from "./claude-provider";
import { GeminiProvider } from "./gemini-provider";
import { MockProvider } from "./mock-provider";
import { logger } from "@/lib/logger";

/**
 * Reads LLM_PROVIDER (and the matching API key) from the environment and
 * returns the right implementation. This is the ONLY place in the codebase
 * that decides which model powers generation — every API route imports
 * `getLlmProvider()` instead of a vendor SDK, so switching providers, or
 * adding a brand new one, never touches route/business logic.
 *
 * Two ways to configure a provider:
 *   1. Set LLM_PROVIDER explicitly ("openai" | "claude" | "gemini") plus
 *      that provider's API key — used when more than one key is present
 *      and you want to pick which one wins.
 *   2. Just set ONE API key and leave LLM_PROVIDER unset — it's
 *      auto-detected. This is the common case (e.g. only GEMINI_API_KEY
 *      set for the free tier) and needs no extra env var.
 */
export function getLlmProvider(): LlmProvider {
  const preferred = process.env.LLM_PROVIDER?.toLowerCase();

  if (preferred === "openai" && process.env.OPENAI_API_KEY) {
    return new OpenAiProvider(process.env.OPENAI_API_KEY, process.env.OPENAI_MODEL);
  }
  if ((preferred === "claude" || preferred === "anthropic") && process.env.ANTHROPIC_API_KEY) {
    return new ClaudeProvider(process.env.ANTHROPIC_API_KEY, process.env.ANTHROPIC_MODEL);
  }
  if ((preferred === "gemini" || preferred === "google") && process.env.GEMINI_API_KEY) {
    return new GeminiProvider(process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL);
  }
  if (preferred) {
    logger.warn(`LLM_PROVIDER="${preferred}" is set but its matching API key is missing — falling back to auto-detect.`);
  }

  // No explicit (valid) preference: auto-detect from whichever key is set.
  if (process.env.OPENAI_API_KEY) return new OpenAiProvider(process.env.OPENAI_API_KEY, process.env.OPENAI_MODEL);
  if (process.env.GEMINI_API_KEY) return new GeminiProvider(process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL);
  if (process.env.ANTHROPIC_API_KEY) return new ClaudeProvider(process.env.ANTHROPIC_API_KEY, process.env.ANTHROPIC_MODEL);

  // No key configured anywhere: fall back to the local mock provider so the
  // app is fully runnable out of the box. Set GEMINI_API_KEY (free tier),
  // OPENAI_API_KEY, or ANTHROPIC_API_KEY in .env.local to turn this off.
  return new MockProvider();
}

export type { LlmProvider } from "./types";
export { LlmProviderError } from "./types";
export { runTwoStageGeneration } from "./pipeline";
export type { TwoStageResult } from "./pipeline";
