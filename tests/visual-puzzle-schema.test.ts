import { describe, it, expect } from "vitest";
import { llmQuizSchema, validateQuizSemantics } from "@/lib/validation/quiz-schema";

const base = {
  quizTitle: "Visual Puzzle Quiz",
  difficulty: "Medium" as const,
  instructions: "Solve each puzzle.",
  funFact: "A fun fact.",
};

function withQuestion(visual: unknown) {
  return {
    ...base,
    questions: [
      {
        question: "Complete the puzzle.",
        options: [],
        answer: "5",
        solution: "Because math.",
        hint: "Think carefully.",
        marks: 3,
        difficulty: "Medium" as const,
        estimatedTime: "3 min",
        tags: ["Sudoku Style"],
        section: "Main Puzzle Section" as const,
        visual,
      },
    ],
  };
}

describe("visual puzzle schema", () => {
  it("accepts a well-formed magic square", () => {
    const payload = withQuestion({
      type: "magic_square",
      gridSize: 3,
      numbers: [8, 1, 6, 3, 5, 7, 4, 9, null],
    });
    const result = llmQuizSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it("accepts a well-formed pattern grid", () => {
    const payload = withQuestion({
      type: "pattern_grid",
      rows: 2,
      columns: 3,
      cells: [1, 3, 5, 7, null, 11],
    });
    const result = llmQuizSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it("accepts a question with no visual at all", () => {
    const payload = withQuestion(undefined);
    const result = llmQuizSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it("rejects an unknown visual type", () => {
    const payload = withQuestion({ type: "bar_chart", data: [1, 2, 3] });
    const result = llmQuizSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it("flags a magic square whose cell count doesn't match gridSize", () => {
    const payload = withQuestion({
      type: "magic_square",
      gridSize: 3,
      numbers: [8, 1, 6, 3, 5, 7], // only 6 cells, should be 9
    });
    const parsed = llmQuizSchema.parse(payload);
    const { valid, errors } = validateQuizSemantics(parsed, "Mixed");
    expect(valid).toBe(false);
    expect(errors[0]).toMatch(/magic square/i);
  });

  it("flags a pattern grid whose cell count doesn't match rows×columns", () => {
    const payload = withQuestion({
      type: "pattern_grid",
      rows: 2,
      columns: 3,
      cells: [1, 2, 3], // only 3 cells, should be 6
    });
    const parsed = llmQuizSchema.parse(payload);
    const { valid, errors } = validateQuizSemantics(parsed, "Mixed");
    expect(valid).toBe(false);
    expect(errors[0]).toMatch(/pattern grid/i);
  });
});
