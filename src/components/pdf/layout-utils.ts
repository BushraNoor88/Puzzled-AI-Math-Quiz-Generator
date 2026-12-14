import { PdfPageSize, QuizQuestion } from "@/types/quiz";

/** @react-pdf/renderer accepts these size names directly for the <Page> component. */
export const PAGE_SIZE_NAME: Record<PdfPageSize, "A4" | "LETTER" | "LEGAL"> = {
  A4: "A4",
  Letter: "LETTER",
  Legal: "LEGAL",
};

/** Kept for backward compatibility with any call site still using the old fixed margin. New code should use resolveMarginPt() from lib/document-formatting.ts instead. */
export const PAGE_MARGIN = 42;

export type AnswerSpaceKind = "mcq" | "lines" | "half-page";

export interface AnswerSpaceAllocation {
  kind: AnswerSpaceKind;
  /** For "lines": how many ruled lines to draw. */
  lineCount?: number;
}

/**
 * Decides how much blank working space a question gets in the PDF.
 * MCQs need none (the student circles an option). For everything else we
 * use marks as a proxy for expected answer length — a question worth few
 * marks is usually a one-line answer; a high-mark question usually needs
 * multi-step working. This keeps the allocation deterministic and avoids
 * adding a new field to the quiz schema just for PDF layout.
 */
export function allocateAnswerSpace(question: QuizQuestion): AnswerSpaceAllocation {
  if (question.options.length > 0) return { kind: "mcq" };
  if (question.visual) return { kind: "lines", lineCount: 2 }; // visual puzzle IS the workspace; a couple of lines for final answer

  if (question.marks <= 2) return { kind: "lines", lineCount: 3 };
  if (question.marks <= 4) return { kind: "lines", lineCount: 7 };
  return { kind: "half-page" };
}
