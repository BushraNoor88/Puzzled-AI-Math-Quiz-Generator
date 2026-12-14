import { Paragraph, Table, TableRow, TableCell, TextRun, BorderStyle, WidthType, AlignmentType, HeadingLevel } from "docx";
import { QuizQuestion } from "@/types/quiz";
import { PdfTheme } from "@/components/pdf/theme";
import { sanitizeMathText } from "@/lib/sanitize-math-text";
import { DOCX_FONT, DOCX_TYPE_SCALE, hex } from "../typography";

const CELL_BORDER = (color: string) => ({ style: BorderStyle.SINGLE, size: 4, color: hex(color) });

export function buildAnswerKeySection(
  questions: QuizQuestion[],
  theme: PdfTheme,
  fontFamily: string = DOCX_FONT,
  startOnNewPage: boolean = true
) {
  const DOCX_FONT = fontFamily;
  const heading = new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: startOnNewPage,
    spacing: { after: 200 },
    children: [new TextRun({ text: "Answer Key", font: DOCX_FONT, size: DOCX_TYPE_SCALE.sectionHeading, bold: true, color: hex(theme.accent) })],
  });

  const headerRow = new TableRow({
    children: [
      new TableCell({
        width: { size: 900, type: WidthType.DXA },
        shading: { fill: hex(theme.accentSoft) },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: "#", font: DOCX_FONT, size: DOCX_TYPE_SCALE.meta, bold: true, color: hex(theme.accent) })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 8000, type: WidthType.DXA },
        shading: { fill: hex(theme.accentSoft) },
        children: [
          new Paragraph({
            children: [new TextRun({ text: "Correct Answer", font: DOCX_FONT, size: DOCX_TYPE_SCALE.meta, bold: true, color: hex(theme.accent) })],
          }),
        ],
      }),
    ],
  });

  const rows = questions.map(
    (q, i) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 900, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: String(i + 1), font: DOCX_FONT, size: DOCX_TYPE_SCALE.answerKey })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 8000, type: WidthType.DXA },
            children: [
              new Paragraph({
                children: [new TextRun({ text: sanitizeMathText(q.answer), font: DOCX_FONT, size: DOCX_TYPE_SCALE.answerKey })],
              }),
            ],
          }),
        ],
      })
  );

  const table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: CELL_BORDER(theme.line),
      bottom: CELL_BORDER(theme.line),
      left: CELL_BORDER(theme.line),
      right: CELL_BORDER(theme.line),
      insideHorizontal: CELL_BORDER(theme.line),
      insideVertical: CELL_BORDER(theme.line),
    },
    rows: [headerRow, ...rows],
  });

  return [heading, table];
}
