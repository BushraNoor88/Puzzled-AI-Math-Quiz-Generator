/**
 * A single typographic scale shared by every theme, so "Title", "Section
 * Heading", "Question", etc. mean the same size everywhere — only color and
 * card treatment differ between themes. Values are in PDF points.
 */
export const TYPE_SCALE = {
  title: 27,
  subtitle: 12,
  sectionHeading: 15,
  question: 11.5,
  options: 10.5,
  meta: 9,
  footer: 8.5,
  answerKey: 11,
} as const;

export const FONT = {
  regular: "Helvetica",
  bold: "Helvetica-Bold",
  italic: "Helvetica-Oblique",
} as const;

export type FontTriplet = { regular: string; bold: string; italic: string };

/**
 * Maps the user-chosen PdfFontStyle to one of the 14 standard PDF fonts
 * @react-pdf/renderer ships with no network/embedding required (see the
 * comment on PdfFontStyle in types/quiz.ts for why the font CHOICES
 * offered for PDF are narrower than Word's). "Sans-serif" resolves to the
 * same triplet as the FONT constant above, so existing call sites that
 * still import FONT directly (rather than threading a resolved font
 * through) keep behaving exactly as before.
 */
export function resolveFont(style: import("@/types/quiz").PdfFontStyle): FontTriplet {
  switch (style) {
    case "Serif":
      return { regular: "Times-Roman", bold: "Times-Bold", italic: "Times-Italic" };
    case "Monospace":
      return { regular: "Courier", bold: "Courier-Bold", italic: "Courier-Oblique" };
    case "Sans-serif":
    default:
      return FONT;
  }
}

import { sanitizeMathText } from "@/lib/sanitize-math-text";

/**
 * @react-pdf/renderer's built-in "Helvetica" family only supports the
 * WinAnsi/Latin-1 glyph set. Several math symbols the AI may generate
 * (√, π, ∑, ∞, Δ, ≤, ≥, ≠, ≈, θ) fall outside that set and would render as
 * a missing-glyph box instead of the intended character. Rather than risk a
 * broken PDF, we substitute them with readable ASCII equivalents before any
 * text reaches the page. The live web preview is unaffected — browsers
 * render full Unicode fine — this only applies to the exported PDF.
 * (×, ÷, ±, ², ³, and … are all natively WinAnsi-safe, so they're left as-is.)
 * See README's "Future enhancements" note for the proper long-term fix
 * (embedding a Unicode font such as Noto Sans/DejaVu Sans via Font.register).
 */
const PDF_SAFE_SYMBOL_MAP: [RegExp, string][] = [
  [/√/g, "sqrt "],
  [/π/g, "pi"],
  [/∑/g, "sum"],
  [/∞/g, "infinity"],
  [/Δ/g, "delta"],
  [/≤/g, "<="],
  [/≥/g, ">="],
  [/≠/g, "!="],
  [/≈/g, "~="],
  [/θ/g, "theta"],
  [/·/g, "*"],
];

/**
 * Every PDF export path runs text through here — including the "Download
 * PDF" button on a saved dashboard card, which bypasses the sanitizeQuiz()
 * calls in generate/page.tsx and dashboard/page.tsx entirely. Running
 * sanitizeMathText() (the LaTeX -> plain text cleanup) as the first step
 * here, rather than relying only on those two choke points, means every
 * PDF export is covered regardless of how the quiz data arrived.
 */
export function pdfSafeText(text: string): string {
  let out = sanitizeMathText(text);
  for (const [pattern, replacement] of PDF_SAFE_SYMBOL_MAP) out = out.replace(pattern, replacement);
  return out;
}
