import { Paragraph, TextRun, HeadingLevel, BorderStyle } from "docx";
import { QuizQuestion } from "@/types/quiz";
import { PdfTheme } from "@/components/pdf/theme";
import { sanitizeMathText } from "@/lib/sanitize-math-text";
import { DOCX_FONT, DOCX_TYPE_SCALE, hex } from "../typography";

export function buildSolutionsSection(questions: QuizQuestion[], theme: PdfTheme, fontFamily: string = DOCX_FONT): Paragraph[] {
  const DOCX_FONT = fontFamily;
  const heading = new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { after: 200 },
    children: [new TextRun({ text: "Solutions", font: DOCX_FONT, size: DOCX_TYPE_SCALE.sectionHeading, bold: true, color: hex(theme.accent) })],
  });

  const body = questions.flatMap((q, i) => {
    const nodes: Paragraph[] = [
      new Paragraph({
        spacing: { before: 200, after: 40 },
        children: [
          new TextRun({ text: `Question ${i + 1}`, font: DOCX_FONT, size: DOCX_TYPE_SCALE.options, bold: true, color: hex(theme.accent) }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [new TextRun({ text: sanitizeMathText(q.solution), font: DOCX_FONT, size: DOCX_TYPE_SCALE.options })],
      }),
    ];
    if (q.hint) {
      nodes.push(
        new Paragraph({
          shading: { fill: hex(theme.accentSoft) },
          border: { left: { style: BorderStyle.SINGLE, size: 12, color: hex(theme.accent) } },
          indent: { left: 120 },
          spacing: { before: 40, after: 40 },
          children: [
            new TextRun({ text: "Hint: ", font: DOCX_FONT, size: DOCX_TYPE_SCALE.meta, bold: true, color: hex(theme.accent) }),
            new TextRun({ text: sanitizeMathText(q.hint), font: DOCX_FONT, size: DOCX_TYPE_SCALE.meta, color: hex(theme.muted) }),
          ],
        })
      );
    }
    return nodes;
  });

  return [heading, ...body];
}
