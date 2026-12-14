import { describe, it, expect } from "vitest";
import { allocateAnswerSpace } from "@/components/pdf/layout-utils";
import { pdfSafeText } from "@/components/pdf/typography";
import { QuizQuestion } from "@/types/quiz";

function baseQuestion(overrides: Partial<QuizQuestion> = {}): QuizQuestion {
  return {
    id: "q1",
    question: "What is 2 + 2?",
    options: [],
    answer: "4",
    solution: "2 + 2 = 4",
    hint: "Count up.",
    marks: 2,
    difficulty: "Easy",
    estimatedTime: "1 min",
    tags: ["Arithmetic"],
    section: "Main Puzzle Section",
    ...overrides,
  };
}

describe("allocateAnswerSpace", () => {
  it("gives MCQs no answer lines (they circle an option instead)", () => {
    const q = baseQuestion({ options: ["1", "2", "3", "4"] });
    expect(allocateAnswerSpace(q).kind).toBe("mcq");
  });

  it("gives low-mark questions a small number of lines", () => {
    const q = baseQuestion({ marks: 2 });
    const space = allocateAnswerSpace(q);
    expect(space.kind).toBe("lines");
    expect(space.lineCount).toBeLessThanOrEqual(4);
  });

  it("gives mid-mark questions more lines than low-mark questions", () => {
    const low = allocateAnswerSpace(baseQuestion({ marks: 2 }));
    const mid = allocateAnswerSpace(baseQuestion({ marks: 4 }));
    expect(mid.lineCount!).toBeGreaterThan(low.lineCount!);
  });

  it("gives high-mark questions a half-page box", () => {
    const q = baseQuestion({ marks: 6 });
    expect(allocateAnswerSpace(q).kind).toBe("half-page");
  });

  it("gives visual-puzzle questions a couple of lines regardless of marks", () => {
    const q = baseQuestion({
      marks: 6,
      visual: { type: "magic_square", gridSize: 3, numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
    });
    expect(allocateAnswerSpace(q).kind).toBe("lines");
  });
});

describe("pdfSafeText", () => {
  it("substitutes math symbols outside the WinAnsi glyph set", () => {
    expect(pdfSafeText("√16 = 4")).toBe("sqrt 16 = 4");
    expect(pdfSafeText("Area = πr²")).toBe("Area = pir²");
    expect(pdfSafeText("∑ of the series")).toBe("sum of the series");
    expect(pdfSafeText("x ≤ 5 and y ≥ 2")).toBe("x <= 5 and y >= 2");
  });

  it("leaves ordinary text untouched", () => {
    expect(pdfSafeText("Solve for x: 3x + 8 = 29")).toBe("Solve for x: 3x + 8 = 29");
  });

  it("also runs the LaTeX sanitizer first, so raw LaTeX never reaches the PDF", () => {
    expect(pdfSafeText("$3 \\times 3$ grid")).toBe("3 × 3 grid");
    expect(pdfSafeText("L_{i,j} = L_{j,i}")).toBe("L(i,j) = L(j,i)");
  });

  it("substitutes the two additional non-WinAnsi symbols the LaTeX pass can introduce", () => {
    expect(pdfSafeText("a \\approx b")).toBe("a ~= b");
    expect(pdfSafeText("\\theta = 45")).toBe("theta = 45");
  });
});
