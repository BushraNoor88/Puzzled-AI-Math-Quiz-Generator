import { Paragraph, Table, TextRun, BorderStyle } from "docx";
import { QuizQuestion, QuestionNumberingStyle, McqMarkerStyle } from "@/types/quiz";
import { PdfTheme, categoryColor } from "@/components/pdf/theme";
import { allocateAnswerSpace } from "@/components/pdf/layout-utils";
import { sanitizeMathText } from "@/lib/sanitize-math-text";
import { formatQuestionNumber, formatMcqMarker } from "@/lib/document-formatting";
import { DOCX_FONT, DOCX_TYPE_SCALE, hex } from "../typography";
import { buildVisualPuzzleNodes } from "./visual-puzzle-table";

type DocxNode = Paragraph | Table;

const BOTTOM_LINE = (color: string) => ({ style: BorderStyle.SINGLE, size: 3, color: hex(color) });

function badgeRun(text: string, color: string, fontFamily: string) {
  return new TextRun({ text: `  ${text}  `, font: fontFamily, size: DOCX_TYPE_SCALE.meta, color: hex(color) });
}

export function buildQuestionNodes(
  question: QuizQuestion,
  number: number,
  theme: PdfTheme,
  fontFamily: string = DOCX_FONT,
  numberingStyle: QuestionNumberingStyle = "1.",
  markerStyle: McqMarkerStyle = "A)"
): DocxNode[] {
  const DOCX_FONT = fontFamily;
  const space = allocateAnswerSpace(question);
  const primaryTag = question.tags[0];
  const nodes: DocxNode[] = [];

  // Number + badges line
  nodes.push(
    new Paragraph({
      spacing: { before: 240, after: 60 },
      children: [
        new TextRun({
          text: `${formatQuestionNumber(number, numberingStyle)} `,
          font: DOCX_FONT,
          size: DOCX_TYPE_SCALE.question,
          bold: true,
          color: hex(theme.accent),
        }),
        badgeRun(question.difficulty, theme.accent, fontFamily),
        badgeRun(`${question.marks} ${question.marks === 1 ? "mark" : "marks"}`, theme.muted, fontFamily),
        badgeRun(sanitizeMathText(question.estimatedTime), theme.muted, fontFamily),
        ...(primaryTag ? [badgeRun(sanitizeMathText(primaryTag), categoryColor(primaryTag, theme), fontFamily)] : []),
      ],
    })
  );

  // Question text
  nodes.push(
    new Paragraph({
      spacing: { after: 120 },
      indent: { left: 360 },
      children: [new TextRun({ text: sanitizeMathText(question.question), font: DOCX_FONT, size: DOCX_TYPE_SCALE.question })],
    })
  );

  // Visual puzzle, if any
  if (question.visual) {
    nodes.push(...buildVisualPuzzleNodes(question.visual, theme, fontFamily));
    nodes.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
  }

  // Options (MCQ) or blank answer space
  if (space.kind === "mcq") {
    question.options.forEach((opt, i) => {
      nodes.push(
        new Paragraph({
          indent: { left: 540 },
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: `${formatMcqMarker(i, markerStyle)}  ${sanitizeMathText(opt)}`,
              font: DOCX_FONT,
              size: DOCX_TYPE_SCALE.options,
            }),
          ],
        })
      );
    });
  } else {
    const lineCount = space.kind === "half-page" ? 10 : space.lineCount ?? 3;
    for (let i = 0; i < lineCount; i++) {
      nodes.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { after: 200 },
          border: { bottom: BOTTOM_LINE(theme.line) },
          children: [new TextRun({ text: " " })],
        })
      );
    }
  }

  return nodes;
}
