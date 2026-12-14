import { describe, it, expect, vi } from "vitest";
import { runTwoStageGeneration } from "@/lib/llm/pipeline";
import { LlmProvider } from "@/lib/llm/types";
import { QuizGenerationSettings } from "@/types/quiz";

const settings: QuizGenerationSettings = {
  difficulty: "Medium",
  numQuestions: 10,
  ageGroup: "Middle School",
  categories: ["Arithmetic"],
  questionType: "Mixed",
  timeLimit: "30 min",
  theme: "Modern",
  language: "English",
};

function fakeProvider(name: string, responses: string[]): LlmProvider {
  let call = 0;
  return {
    name,
    generateJson: vi.fn(async () => {
      const response = responses[Math.min(call, responses.length - 1)];
      call += 1;
      return response;
    }),
  };
}

describe("runTwoStageGeneration", () => {
  it("skips Stage 2 entirely for the mock provider", async () => {
    const provider = fakeProvider("mock", ['{"stage":"one"}']);
    const result = await runTwoStageGeneration(provider, settings, 0.9);
    expect(result.stagesRun).toBe(1);
    expect(provider.generateJson).toHaveBeenCalledTimes(1);
  });

  it("runs both stages for a real provider and returns Stage 2 output", async () => {
    const provider = fakeProvider("openai", ['{"stage":"one"}', '{"stage":"two"}']);
    const result = await runTwoStageGeneration(provider, settings, 0.9);
    expect(result.stagesRun).toBe(2);
    expect(result.raw).toBe('{"stage":"two"}');
    expect(provider.generateJson).toHaveBeenCalledTimes(2);
  });

  it("uses a lower temperature for the Stage 2 formatting call", async () => {
    const provider = fakeProvider("openai", ['{"stage":"one"}', '{"stage":"two"}']);
    await runTwoStageGeneration(provider, settings, 0.95);
    const calls = (provider.generateJson as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0][0].temperature).toBe(0.95);
    expect(calls[1][0].temperature).toBeLessThan(calls[0][0].temperature);
  });

  it("falls back to Stage 1 content if Stage 2 throws", async () => {
    const provider: LlmProvider = {
      name: "openai",
      generateJson: vi
        .fn()
        .mockResolvedValueOnce('{"stage":"one"}')
        .mockRejectedValueOnce(new Error("provider error")),
    };
    const result = await runTwoStageGeneration(provider, settings, 0.9);
    expect(result.stagesRun).toBe(1);
    expect(result.raw).toBe('{"stage":"one"}');
  });
});
