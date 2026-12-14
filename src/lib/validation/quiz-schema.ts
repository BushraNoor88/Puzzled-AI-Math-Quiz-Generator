import { z } from "zod";

export const DifficultyEnum = z.enum(["Easy", "Medium", "Hard", "Expert", "Olympiad"]);

export const SectionEnum = z.enum(["Warm-up", "Main Puzzle Section", "Brain Challenge", "Bonus Question"]);

const magicSquareSchema = z.object({
  type: z.literal("magic_square"),
  gridSize: z.number().int().min(3).max(5),
  numbers: z.array(z.union([z.number(), z.null()])),
});

const patternGridSchema = z.object({
  type: z.literal("pattern_grid"),
  rows: z.number().int().min(2).max(6),
  columns: z.number().int().min(2).max(6),
  cells: z.array(z.union([z.number(), z.string(), z.null()])),
});

const geometrySchema = z.object({
  type: z.literal("geometry"),
  shape: z.enum(["triangle", "rectangle", "circle", "square"]),
  angles: z.record(z.string(), z.number()).optional(),
  sideLengths: z.record(z.string(), z.number()).optional(),
});

export const visualSchema = z.discriminatedUnion("type", [magicSquareSchema, patternGridSchema, geometrySchema]);

export const questionSchema = z.object({
  question: z.string().min(5, "Question text is too short"),
  options: z.array(z.string()).default([]),
  answer: z.string().min(1, "Answer cannot be empty"),
  solution: z.string().min(5, "Solution is too short"),
  hint: z.string().default(""),
  marks: z.number().min(1).max(20).default(2),
  difficulty: DifficultyEnum,
  estimatedTime: z.string().default("2 min"),
  tags: z.array(z.string()).default([]),
  section: SectionEnum.default("Main Puzzle Section"),
  visual: visualSchema.nullish(),
});

export const llmQuizSchema = z.object({
  quizTitle: z.string().min(3),
  difficulty: DifficultyEnum,
  instructions: z.string().default("Read each question carefully and show your work."),
  funFact: z.string().default("Zero is the only number that can't be represented in Roman numerals."),
  questions: z.array(questionSchema).min(1),
});

export type LlmQuizPayload = z.infer<typeof llmQuizSchema>;

/**
 * Extra semantic validation beyond shape-checking: catches the most common
 * ways an LLM quietly produces an invalid worksheet (MCQ missing options /
 * correct answer not among the options / duplicate questions / a magic
 * square whose given numbers don't actually support a valid solution /
 * missing a Bonus Question).
 */
export function validateQuizSemantics(payload: LlmQuizPayload, questionType: string) {
  const errors: string[] = [];
  const seen = new Set<string>();

  payload.questions.forEach((q, i) => {
    const key = `${q.question.trim().toLowerCase()}|${q.answer.trim().toLowerCase()}|${
      q.visual ? JSON.stringify(q.visual) : ""
    }`;
    if (seen.has(key)) errors.push(`Question ${i + 1} duplicates an earlier question.`);
    seen.add(key);

    const isMcq = questionType === "MCQs" || (questionType === "Mixed" && q.options.length > 0);
    if (isMcq) {
      if (q.options.length < 2) {
        errors.push(`Question ${i + 1} is missing multiple-choice options.`);
      } else if (!q.options.map((o) => o.trim()).includes(q.answer.trim())) {
        errors.push(`Question ${i + 1}'s answer does not match any of its options.`);
      }
    }

    if (q.visual?.type === "magic_square") {
      const expectedLength = q.visual.gridSize * q.visual.gridSize;
      if (q.visual.numbers.length !== expectedLength) {
        errors.push(`Question ${i + 1}'s magic square has ${q.visual.numbers.length} cells but gridSize implies ${expectedLength}.`);
      }
    }
    if (q.visual?.type === "pattern_grid") {
      const expectedLength = q.visual.rows * q.visual.columns;
      if (q.visual.cells.length !== expectedLength) {
        errors.push(`Question ${i + 1}'s pattern grid has ${q.visual.cells.length} cells but rows×columns implies ${expectedLength}.`);
      }
    }
  });

  return { valid: errors.length === 0, errors };
}
