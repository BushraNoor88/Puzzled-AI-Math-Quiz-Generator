import { describe, it, expect } from "vitest";
import { llmQuizSchema, validateQuizSemantics } from "@/lib/validation/quiz-schema";

const validPayload = {
  quizTitle: "Sample Quiz",
  difficulty: "Medium" as const,
  instructions: "Answer all questions.",
  questions: [
    {
      question: "What is 4 + 5?",
      options: ["7", "8", "9", "10"],
      answer: "9",
      solution: "4 + 5 = 9",
      hint: "Count up from 4.",
      marks: 2,
      difficulty: "Medium" as const,
      estimatedTime: "1 min",
      tags: ["Arithmetic"],
    },
  ],
};

describe("llmQuizSchema", () => {
  it("accepts a well-formed quiz payload", () => {
    const result = llmQuizSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("rejects a payload with no questions", () => {
    const result = llmQuizSchema.safeParse({ ...validPayload, questions: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a payload with an invalid difficulty value", () => {
    const result = llmQuizSchema.safeParse({ ...validPayload, difficulty: "Impossible" });
    expect(result.success).toBe(false);
  });
});

describe("validateQuizSemantics", () => {
  it("flags an MCQ whose answer is not among its options", () => {
    const parsed = llmQuizSchema.parse(validPayload);
    parsed.questions[0].answer = "42";
    const { valid, errors } = validateQuizSemantics(parsed, "MCQs");
    expect(valid).toBe(false);
    expect(errors[0]).toMatch(/does not match any of its options/);
  });

  it("flags duplicate questions", () => {
    const parsed = llmQuizSchema.parse(validPayload);
    parsed.questions.push({ ...parsed.questions[0] });
    const { valid, errors } = validateQuizSemantics(parsed, "MCQs");
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes("duplicates"))).toBe(true);
  });

  it("passes a clean, well-formed MCQ quiz", () => {
    const parsed = llmQuizSchema.parse(validPayload);
    const { valid } = validateQuizSemantics(parsed, "MCQs");
    expect(valid).toBe(true);
  });
});
