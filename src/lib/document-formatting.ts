import {
  PdfPageSize,
  PageOrientation,
  MarginPreset,
  QuestionNumberingStyle,
  McqMarkerStyle,
  AnswerKeyPlacement,
  PdfFontStyle,
  DocxFontFamily,
} from "@/types/quiz";

/**
 * The single settings object the formatting panel edits and both exporters
 * (QuizPdfDocument, buildQuizDocx) consume. Centralizing it here — rather
 * than letting each format define its own drifting options shape — is what
 * makes this a real "Configuration Manager" rather than two loosely
 * related option bags: add a field once, both formats can read it.
 *
 * Not every field affects every format equally (e.g. watermark rotation
 * looks different in each; docxFontFamily is ignored by the PDF exporter
 * and vice versa) — each exporter picks the fields relevant to it and
 * documents any gap inline rather than silently ignoring something.
 */
export interface DocumentFormattingOptions {
  // Page layout
  pageSize: PdfPageSize;
  orientation: PageOrientation;
  marginPreset: MarginPreset;
  customMarginPt?: number;
  watermarkText?: string;

  // Student info fields
  studentNameField: boolean;
  classField: boolean;
  rollNumberField: boolean;
  teacherNameField: boolean;
  schoolNameField: boolean;

  // Typography
  pdfFontStyle: PdfFontStyle;
  docxFontFamily: DocxFontFamily;

  // Question formatting
  questionNumberingStyle: QuestionNumberingStyle;
  mcqMarkerStyle: McqMarkerStyle;

  // Answer key
  includeAnswerKey: boolean;
  includeSolutions: boolean;
  answerKeyPlacement: AnswerKeyPlacement;
}

export const DEFAULT_FORMATTING_OPTIONS: DocumentFormattingOptions = {
  pageSize: "A4",
  orientation: "Portrait",
  marginPreset: "Normal",
  watermarkText: "",
  studentNameField: true,
  classField: false,
  rollNumberField: true,
  teacherNameField: false,
  schoolNameField: false,
  pdfFontStyle: "Sans-serif",
  docxFontFamily: "Calibri",
  questionNumberingStyle: "1.",
  mcqMarkerStyle: "A)",
  includeAnswerKey: true,
  includeSolutions: true,
  answerKeyPlacement: "End of Document",
};

/** Margin sizes in points (pt). "Normal" (42pt) matches the exporters' original fixed margin. */
const MARGIN_PT: Record<Exclude<MarginPreset, "Custom">, number> = {
  Narrow: 28,
  Normal: 42,
  Wide: 64,
};

export function resolveMarginPt(options: Pick<DocumentFormattingOptions, "marginPreset" | "customMarginPt">): number {
  if (options.marginPreset === "Custom") {
    return options.customMarginPt && options.customMarginPt > 0 ? options.customMarginPt : MARGIN_PT.Normal;
  }
  return MARGIN_PT[options.marginPreset];
}

/** Formats a 1-based question number according to the chosen numbering style. */
export function formatQuestionNumber(n: number, style: QuestionNumberingStyle): string {
  switch (style) {
    case "1.":
      return `${n}.`;
    case "Q1":
      return `Q${n}`;
    case "Question 1":
      return `Question ${n}`;
    case "①": {
      // Circled digits exist natively in Unicode only for 1-20 (U+2460-2473).
      // Beyond that, fall back to a plain numeral so very long worksheets
      // don't silently produce a missing-glyph box.
      if (n >= 1 && n <= 20) return String.fromCodePoint(0x2460 + (n - 1));
      return `${n}.`;
    }
    default:
      return `${n}.`;
  }
}

/** Formats an option index (0-based) according to the chosen MCQ marker style. */
export function formatMcqMarker(index: number, style: McqMarkerStyle): string {
  const letter = String.fromCharCode(65 + index);
  switch (style) {
    case "A)":
      return `${letter})`;
    case "A.":
      return `${letter}.`;
    case "(A)":
      return `(${letter})`;
    case "□":
    case "☐":
    case "○":
    case "●":
      // Bullet-style markers don't encode the letter; the letter is still
      // useful for referring to "option B" etc. in solutions, so it's kept
      // alongside the glyph rather than replaced by it.
      return `${style} ${letter}.`;
    default:
      return `${letter})`;
  }
}
