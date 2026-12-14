import { describe, it, expect } from "vitest";
import { buildQuizUserPrompt, QUIZ_SYSTEM_PROMPT } from "@/lib/prompts/quiz-prompt";
import { QuizGenerationSettings } from "@/types/quiz";

const settings: QuizGenerationSettings = {
  difficulty: "Hard",
  numQuestions: 15,
  ageGroup: "High School",
  categories: ["Algebra", "Geometry"],
  questionType: "MCQs",
  timeLimit: "30 min",
  theme: "Modern",
  language: "English",
  customInstructions: "Avoid negative numbers.",
};

describe("buildQuizUserPrompt", () => {
  it("includes every requested setting in the prompt", () => {
    const prompt = buildQuizUserPrompt(settings);
    expect(prompt).toContain("Difficulty: Hard");
    expect(prompt).toContain("Number of questions: 15");
    expect(prompt).toContain("Age group: High School");
    expect(prompt).toContain("Algebra, Geometry");
    expect(prompt).toContain("Question type: MCQs");
    expect(prompt).toContain("Avoid negative numbers.");
  });

  it("includes a random seed so consecutive calls differ", () => {
    const first = buildQuizUserPrompt(settings);
    const second = buildQuizUserPrompt(settings);
    expect(first).not.toEqual(second);
  });
});

describe("QUIZ_SYSTEM_PROMPT", () => {
  it("instructs the model to never repeat questions", () => {
    expect(QUIZ_SYSTEM_PROMPT).toMatch(/never reuse a question/i);
  });

  it("instructs the model to return JSON only", () => {
    expect(QUIZ_SYSTEM_PROMPT).toMatch(/only valid json/i);
  });
});
