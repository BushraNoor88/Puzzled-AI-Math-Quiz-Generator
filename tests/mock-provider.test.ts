import { describe, it, expect } from "vitest";
import { MockProvider } from "@/lib/llm/mock-provider";
import { llmQuizSchema, validateQuizSemantics } from "@/lib/validation/quiz-schema";

const provider = new MockProvider();

function buildPrompt(overrides: Partial<{ numQuestions: number; difficulty: string; categories: string[] }> = {}) {
  const { numQuestions = 10, difficulty = "Medium", categories = ["Arithmetic"] } = overrides;
  return `Number of questions: ${numQuestions}\nDifficulty: ${difficulty}\nCategories: ${categories.join(", ")}\nQuestion type: Mixed`;
}

describe("MockProvider", () => {
  it("produces output that passes full schema + semantic validation", async () => {
    const raw = await provider.generateJson({ systemPrompt: "", userPrompt: buildPrompt() });
    const parsed = llmQuizSchema.safeParse(JSON.parse(raw));
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const { valid, errors } = validateQuizSemantics(parsed.data, "Mixed");
      expect(valid, errors.join("; ")).toBe(true);
    }
  });

  it("includes a Bonus Question when there are enough questions", async () => {
    const raw = await provider.generateJson({ systemPrompt: "", userPrompt: buildPrompt({ numQuestions: 10 }) });
    const payload = JSON.parse(raw);
    expect(payload.questions.some((q: { section: string }) => q.section === "Bonus Question")).toBe(true);
  });

  it("generates a genuinely valid magic square for Sudoku Style category", async () => {
    const raw = await provider.generateJson({
      systemPrompt: "",
      userPrompt: buildPrompt({ categories: ["Sudoku Style"], numQuestions: 5 }),
    });
    const payload = JSON.parse(raw);
    const withSquare = payload.questions.find((q: { visual?: { type: string } }) => q.visual?.type === "magic_square");
    expect(withSquare).toBeDefined();

    const { numbers, gridSize } = withSquare.visual as { numbers: (number | null)[]; gridSize: number };
    expect(numbers.length).toBe(gridSize * gridSize);

    // Reconstruct the full square using the answer field, then verify every
    // row/column/diagonal sums to the same magic constant.
    const answers: number[] = String(withSquare.answer).split(",").map((s: string) => parseInt(s.trim(), 10));
    let ai = 0;
    const full = numbers.map((n) => (n === null ? answers[ai++] : n)) as number[];

    const lines: number[][] = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
      [0, 4, 8], [2, 4, 6], // diagonals
    ];
    const sums = lines.map((line) => line.reduce((sum, i) => sum + full[i], 0));
    expect(new Set(sums).size).toBe(1);
  });

  it("assigns harder difficulty to Brain Challenge than Warm-up", async () => {
    const raw = await provider.generateJson({ systemPrompt: "", userPrompt: buildPrompt({ numQuestions: 20 }) });
    const payload = JSON.parse(raw);
    const ladder = ["Easy", "Medium", "Hard", "Expert", "Olympiad"];
    const warmup = payload.questions.find((q: { section: string }) => q.section === "Warm-up");
    const brain = payload.questions.find((q: { section: string }) => q.section === "Brain Challenge");
    expect(ladder.indexOf(brain.difficulty)).toBeGreaterThanOrEqual(ladder.indexOf(warmup.difficulty));
  });
});

describe("MockProvider regression: single-category worksheets", () => {
  it("generates a full worksheet of Sudoku Style questions without false duplicate flags", async () => {
    const raw = await provider.generateJson({
      systemPrompt: "",
      userPrompt: buildPrompt({ categories: ["Sudoku Style"], numQuestions: 10 }),
    });
    const parsed = llmQuizSchema.safeParse(JSON.parse(raw));
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const { valid, errors } = validateQuizSemantics(parsed.data, "Mixed");
      expect(valid, errors.join("; ")).toBe(true);
    }
  });
});

describe("MockProvider regression: full category coverage and variety", () => {
  const ALL_CATEGORIES = [
    "Arithmetic", "Algebra", "Geometry", "Number Theory", "Logic", "Probability",
    "Statistics", "Brain Teasers", "Word Problems", "Pattern Recognition",
    "Sudoku Style", "Sequence Problems",
  ];

  it.each(ALL_CATEGORIES)("generates questions genuinely tagged with the requested category: %s", async (category) => {
    const raw = await provider.generateJson({
      systemPrompt: "",
      userPrompt: buildPrompt({ categories: [category], numQuestions: 8 }),
    });
    const payload = JSON.parse(raw);
    // Every question's tag should match the requested category — this was
    // failing before the fix for Logic/Probability/Statistics/Brain Teasers,
    // which silently produced Arithmetic questions instead.
    for (const q of payload.questions) {
      expect(q.tags).toContain(category);
    }
  });

  it("produces varied question wording within a single category across many questions", async () => {
    const raw = await provider.generateJson({
      systemPrompt: "",
      userPrompt: buildPrompt({ categories: ["Arithmetic"], numQuestions: 20 }),
    });
    const payload = JSON.parse(raw);
    const operators = new Set(
      payload.questions.map((q: { question: string }) =>
        q.question.includes("×") ? "×" : q.question.includes("÷") ? "÷" : q.question.includes("+") ? "+" : "-"
      )
    );
    // With 20 questions and 3 distinct generators, we should see more than one operator style.
    expect(operators.size).toBeGreaterThan(1);
  });

  it("resolves 'Mixed' to varied concrete categories rather than always Arithmetic", async () => {
    const raw = await provider.generateJson({
      systemPrompt: "",
      userPrompt: buildPrompt({ categories: ["Mixed"], numQuestions: 20 }),
    });
    const payload = JSON.parse(raw);
    const tagsUsed = new Set(payload.questions.map((q: { tags: string[] }) => q.tags[0]));
    expect(tagsUsed.size).toBeGreaterThan(1);
  });
});
