import { describe, it, expect } from "vitest";
import { sanitizeMathText, sanitizeQuiz } from "@/lib/sanitize-math-text";
import { Quiz } from "@/types/quiz";

describe("sanitizeMathText: real-world examples from the reported bug", () => {
  it("cleans a Latin square question with \\times and \\{...\\} set notation", () => {
    const input =
      "Consider a $3 \\times 3$ Latin square on the set $\\{1, 2, 3\\}$ where the main diagonal elements (from top-left to bottom-right) are all 1, and the top-right entry is 3. What is the value of the bottom-left entry?";
    const output = sanitizeMathText(input);
    expect(output).toBe(
      "Consider a 3 × 3 Latin square on the set {1, 2, 3} where the main diagonal elements (from top-left to bottom-right) are all 1, and the top-right entry is 3. What is the value of the bottom-left entry?"
    );
    expect(output).not.toMatch(/[$\\]/);
  });

  it("cleans a symmetric Latin square question with subscripts and \\le", () => {
    const input =
      "A Latin square of order $n$ is symmetric if $L_{i,j} = L_{j,i}$ for all $1 \\le i, j \\le n$. How many symmetric $3 \\times 3$ Latin squares can be formed using the elements $\\{1, 2, 3\\}$?";
    const output = sanitizeMathText(input);
    expect(output).toBe(
      "A Latin square of order n is symmetric if L(i,j) = L(j,i) for all 1 ≤ i, j ≤ n. How many symmetric 3 × 3 Latin squares can be formed using the elements {1, 2, 3}?"
    );
    expect(output).not.toMatch(/[$\\]/);
  });
});

describe("sanitizeMathText: individual LaTeX constructs", () => {
  it("converts \\frac{a}{b} to (a)/(b)", () => {
    expect(sanitizeMathText("\\frac{1}{2}")).toBe("(1)/(2)");
  });

  it("converts \\sqrt{16} to √(16)", () => {
    expect(sanitizeMathText("\\sqrt{16}")).toBe("√(16)");
  });

  it("special-cases ^2 and ^3 to Unicode superscripts", () => {
    expect(sanitizeMathText("x^2 + y^3")).toBe("x² + y³");
    expect(sanitizeMathText("x^{2}")).toBe("x²");
  });

  it("falls back to caret-parens form for other exponents", () => {
    expect(sanitizeMathText("x^{n+1}")).toBe("x^(n+1)");
    expect(sanitizeMathText("x^n")).toBe("x^(n)");
  });

  it("converts common relation and operator commands", () => {
    expect(sanitizeMathText("a \\ge b")).toBe("a ≥ b");
    expect(sanitizeMathText("a \\neq b")).toBe("a ≠ b");
    expect(sanitizeMathText("a \\cdot b")).toBe("a · b");
    expect(sanitizeMathText("a \\pm b")).toBe("a ± b");
    expect(sanitizeMathText("a \\approx b")).toBe("a ≈ b");
  });

  it("strips $$...$$ display math delimiters", () => {
    expect(sanitizeMathText("$$x = 5$$")).toBe("x = 5");
  });

  it("strips \\text{} wrappers, keeping the inner content", () => {
    expect(sanitizeMathText("\\text{Area} = \\pi r^2")).toBe("Area = π r²");
  });

  it("falls back to stripping the backslash for unrecognized commands", () => {
    expect(sanitizeMathText("\\somemadeupcommand")).toBe("somemadeupcommand");
  });

  it("leaves already-clean plain text untouched", () => {
    const clean = "What is 12 + 15? Show your work.";
    expect(sanitizeMathText(clean)).toBe(clean);
  });

  it("handles empty and falsy input without throwing", () => {
    expect(sanitizeMathText("")).toBe("");
  });
});

describe("sanitizeQuiz", () => {
  function makeQuiz(overrides: Partial<Quiz> = {}): Quiz {
    return {
      id: "q1",
      quizTitle: "Test $3 \\times 3$ Quiz",
      instructions: "Solve each \\{problem\\}.",
      difficulty: "Medium",
      funFact: "\\pi is irrational.",
      settings: {
        difficulty: "Medium",
        numQuestions: 5,
        ageGroup: "Middle School",
        categories: ["Algebra"],
        questionType: "Mixed",
        timeLimit: "None",
        theme: "Modern",
        language: "English",
      },
      questions: [
        {
          id: "quest-1",
          question: "Solve $x^2 = 4$",
          options: ["$2$", "$-2$", "$4$", "$-4$"],
          answer: "$2$",
          solution: "\\sqrt{4} = 2",
          hint: "Use \\sqrt{}",
          marks: 2,
          difficulty: "Medium",
          estimatedTime: "2 min",
          tags: ["Algebra"],
          section: "Main Puzzle Section",
        },
      ],
      totalMarks: 2,
      estimatedTotalTime: "10 min",
      seed: "seed",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ownerId: "user-1",
      pdfTemplate: "Modern Academic",
      ...overrides,
    };
  }

  it("sanitizes every text field of a quiz", () => {
    const cleaned = sanitizeQuiz(makeQuiz());
    expect(cleaned.quizTitle).toBe("Test 3 × 3 Quiz");
    expect(cleaned.instructions).toBe("Solve each {problem}.");
    expect(cleaned.funFact).toBe("π is irrational.");
    expect(cleaned.questions[0].question).toBe("Solve x² = 4");
    expect(cleaned.questions[0].options).toEqual(["2", "-2", "4", "-4"]);
    expect(cleaned.questions[0].answer).toBe("2");
    expect(cleaned.questions[0].solution).toBe("√(4) = 2");
    expect(cleaned.questions[0].hint).toBe("Use √()");
  });

  it("does not mutate the original quiz object", () => {
    const original = makeQuiz();
    const originalTitleBefore = original.quizTitle;
    sanitizeQuiz(original);
    expect(original.quizTitle).toBe(originalTitleBefore);
  });

  it("leaves an already-clean quiz unchanged", () => {
    const clean = makeQuiz({
      quizTitle: "Clean Quiz",
      instructions: "Read carefully.",
      funFact: undefined,
    });
    clean.questions[0].question = "What is 2 + 2?";
    clean.questions[0].options = [];
    clean.questions[0].answer = "4";
    clean.questions[0].solution = "2 + 2 = 4";
    clean.questions[0].hint = "Add them up.";

    const cleaned = sanitizeQuiz(clean);
    expect(cleaned.quizTitle).toBe("Clean Quiz");
    expect(cleaned.questions[0].question).toBe("What is 2 + 2?");
  });
});
