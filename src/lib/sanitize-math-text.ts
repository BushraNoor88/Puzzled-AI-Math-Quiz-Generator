import type { Quiz } from "@/types/quiz";

/**
 * (\times, \frac{}{}, \{...\}, subscripts like L_{i,j}, inline $...$
 * delimiters). This app renders quiz text as plain strings in a browser
 * and in a PDF — neither is a LaTeX renderer — so raw LaTeX markup leaks
 * through to the reader verbatim instead of looking like math.
 *
 * The prompt (see src/lib/prompts/quiz-prompt.ts) explicitly instructs the
 * model to avoid LaTeX, so this is a defensive second layer, not the
 * primary fix — it converts the LaTeX constructs models reach for most
 * often into plain, readable text. It is NOT a full LaTeX parser (no
 * nested braces, no nested \frac, etc.) — that's a deliberate scope
 * decision: worksheet content rarely goes beyond one level of nesting, and
 * a full parser is a much bigger, riskier piece of code for marginal gain.
 *
 * Superscripts/subscripts deliberately convert to "x(2)" / "L(i,j)" style
 * rather than Unicode superscript/subscript characters: most of those
 * Unicode code points (e.g. subscript digits, U+2080-2089) fall outside
 * the PDF exporter's WinAnsi-safe glyph set (see pdf/typography.ts), so
 * using them here would just move the missing-glyph problem into the PDF.
 * ² and ³ are the one exception (they ARE WinAnsi-safe) and are special-cased.
 */
const LATEX_RULES: [RegExp, string][] = [
  // Strip math-mode delimiters entirely — the content inside still gets
  // processed by every rule below.
  [/\$\$(.*?)\$\$/g, "$1"],
  [/\$(.*?)\$/g, "$1"],

  // \left( \right) etc — drop the sizing commands, keep the bracket.
  [/\\left|\\right/g, ""],

  // \text{...} — keep only the inner content.
  [/\\text\{([^{}]*)\}/g, "$1"],

  // \frac{A}{B} -> (A)/(B)
  [/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)"],

  // \sqrt{X} -> √(X)
  [/\\sqrt\{([^{}]*)\}/g, "√($1)"],
  [/\\sqrt\s*([0-9]+)/g, "√$1"],

  // Escaped braces used for set notation: \{1, 2, 3\} -> {1, 2, 3}
  [/\\\{/g, "{"],
  [/\\\}/g, "}"],

  // Common operators and relations.
  [/\\times/g, "×"],
  [/\\div/g, "÷"],
  [/\\cdot/g, "·"],
  [/\\pm/g, "±"],
  [/\\le(q)?/g, "≤"],
  [/\\ge(q)?/g, "≥"],
  [/\\ne(q)?/g, "≠"],
  [/\\approx/g, "≈"],
  [/\\infty/g, "∞"],
  [/\\ldots|\\dots|\\cdots/g, "…"],
  [/\\pi/g, "π"],
  [/\\theta/g, "θ"],

  // Superscripts: special-case ^2 / ^3 (the only WinAnsi-safe superscript
  // digits), everything else falls back to a plain "^(...)" form.
  [/\^\{2\}|\^2(?!\d)/g, "²"],
  [/\^\{3\}|\^3(?!\d)/g, "³"],
  [/\^\{([^{}]*)\}/g, "^($1)"],
  [/\^([A-Za-z0-9])/g, "^($1)"],

  // Subscripts: X_{content} or X_c -> X(content)
  [/_\{([^{}]*)\}/g, "($1)"],
  [/_([A-Za-z0-9])/g, "($1)"],

  // Catch-all fallback: any remaining unrecognized "\command" -> "command"
  // (strip the backslash, keep the word) so stray LaTeX commands the rules
  // above don't cover don't show up as a literal backslash in the text.
  [/\\([A-Za-z]+)/g, "$1"],
];

export function sanitizeMathText(text: string): string {
  if (!text) return text;
  let out = text;
  for (const [pattern, replacement] of LATEX_RULES) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

/**
 * Runs sanitizeMathText() over every text field of a Quiz. Applied once at
 * each point quiz text enters the app (right after generation, and when
 * loading a saved quiz for editing) rather than scattered across every
 * rendering component — a single choke point is easier to reason about and
 * means the PDF/web preview never need their own separate pass beyond the
 * PDF's existing WinAnsi-safety step (see pdf/typography.ts).
 */
export function sanitizeQuiz(quiz: Quiz): Quiz {
  return {
    ...quiz,
    quizTitle: sanitizeMathText(quiz.quizTitle),
    instructions: sanitizeMathText(quiz.instructions),
    funFact: quiz.funFact ? sanitizeMathText(quiz.funFact) : quiz.funFact,
    questions: quiz.questions.map((q) => ({
      ...q,
      question: sanitizeMathText(q.question),
      options: q.options.map(sanitizeMathText),
      answer: sanitizeMathText(q.answer),
      solution: sanitizeMathText(q.solution),
      hint: sanitizeMathText(q.hint),
    })),
  };
}
