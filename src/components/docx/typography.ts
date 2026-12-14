import { PdfPageSize } from "@/types/quiz";
import { TYPE_SCALE as PDF_TYPE_SCALE } from "@/components/pdf/typography";

/**
 * docx measures font size in half-points (24 = 12pt). Rather than define a
 * second, independently-tuned scale, this doubles the PDF module's
 * TYPE_SCALE (points) so the two exported formats share the same visual
 * hierarchy — a "question" is the same relative size as a "section
 * heading" in both a downloaded PDF and a downloaded Word doc.
 */
export const DOCX_TYPE_SCALE = {
  title: PDF_TYPE_SCALE.title * 2,
  subtitle: PDF_TYPE_SCALE.subtitle * 2,
  sectionHeading: PDF_TYPE_SCALE.sectionHeading * 2,
  question: PDF_TYPE_SCALE.question * 2,
  options: PDF_TYPE_SCALE.options * 2,
  meta: PDF_TYPE_SCALE.meta * 2,
  footer: PDF_TYPE_SCALE.footer * 2,
  answerKey: PDF_TYPE_SCALE.answerKey * 2,
} as const;

/**
 * Calibri (Word's modern default) has much broader native Unicode coverage
 * than the PDF exporter's built-in Helvetica, so — unlike pdf/typography.ts
 * — no ASCII-fallback substitution pass is needed here. Quiz text only
 * needs the LaTeX -> plain-text cleanup (sanitizeMathText), which already
 * produces symbols like √, π, ≤, ≥ that Calibri renders natively.
 *
 * Kept as the default; the actual font used per export is now the user's
 * chosen DocxFontFamily (see DocumentFormattingOptions), threaded through
 * each block as a `fontFamily` parameter. Word takes ANY font name as
 * plain text — no embedding or registration needed like the PDF path — so
 * offering the full requested list (Calibri, Aptos, Times New Roman,
 * Cambria, Arial, Georgia) costs nothing extra here.
 */
export const DOCX_FONT = "Calibri";

/** Page dimensions in twips (1pt = 20 twips). No built-in A4/Letter/Legal preset ships with the docx library. */
export const PAGE_SIZE_TWIPS: Record<PdfPageSize, { width: number; height: number }> = {
  A4: { width: 11906, height: 16838 },
  Letter: { width: 12240, height: 15840 },
  Legal: { width: 12240, height: 20160 },
};

/** Matches the PDF module's PAGE_MARGIN (42pt) converted to twips. */
export const PAGE_MARGIN_TWIPS = 840;

/** Strips a leading "#" so theme colors (e.g. "#333f99") are safe to pass into docx's color/fill fields. */
export function hex(color: string): string {
  return color.replace(/^#/, "");
}
