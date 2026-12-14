import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getLlmProvider } from "@/lib/llm";

const ENV_KEYS = ["LLM_PROVIDER", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GEMINI_API_KEY"] as const;
const savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

describe("getLlmProvider", () => {
  it("falls back to the mock provider when no key is configured", () => {
    expect(getLlmProvider().name).toBe("mock");
  });

  it("auto-detects Gemini when only GEMINI_API_KEY is set (no LLM_PROVIDER needed)", () => {
    process.env.GEMINI_API_KEY = "test-key";
    expect(getLlmProvider().name).toBe("gemini");
  });

  it("auto-detects OpenAI when only OPENAI_API_KEY is set", () => {
    process.env.OPENAI_API_KEY = "test-key";
    expect(getLlmProvider().name).toBe("openai");
  });

  it("auto-detects Claude when only ANTHROPIC_API_KEY is set", () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    expect(getLlmProvider().name).toBe("claude");
  });

  it("prefers OpenAI over Gemini/Claude when multiple keys are set and LLM_PROVIDER is unset", () => {
    process.env.OPENAI_API_KEY = "test-key";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.ANTHROPIC_API_KEY = "test-key";
    expect(getLlmProvider().name).toBe("openai");
  });

  it("respects an explicit LLM_PROVIDER=gemini even when other keys are also set", () => {
    process.env.LLM_PROVIDER = "gemini";
    process.env.OPENAI_API_KEY = "test-key";
    process.env.GEMINI_API_KEY = "test-key";
    expect(getLlmProvider().name).toBe("gemini");
  });

  it("falls back to auto-detect if LLM_PROVIDER is set but its key is missing", () => {
    process.env.LLM_PROVIDER = "claude"; // no ANTHROPIC_API_KEY set
    process.env.GEMINI_API_KEY = "test-key";
    expect(getLlmProvider().name).toBe("gemini");
  });
});
