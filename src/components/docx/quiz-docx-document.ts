import {
  Document,
  Paragraph,
  Table,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Header,
  Footer,
  PageNumber,
  PageOrientation,
} from "docx";
import { Quiz, SECTION_ORDER, SECTION_BLURBS, WorksheetSection } from "@/types/quiz";
import { PDF_THEMES } from "@/components/pdf/theme";
import { sanitizeMathText } from "@/lib/sanitize-math-text";
import { DocumentFormattingOptions, DEFAULT_FORMATTING_OPTIONS, resolveMarginPt } from "@/lib/document-formatting";
import { DOCX_FONT, DOCX_TYPE_SCALE, PAGE_SIZE_TWIPS, hex } from "./typography";
import { buildStudentInfoTable, StudentInfoFields } from "./blocks/student-info-table";
import { buildQuestionNodes } from "./blocks/question-block";
import { buildAnswerKeySection } from "./blocks/answer-key-section";
import { buildSolutionsSection } from "./blocks/solutions-section";

/**
 * QuizDocxOptions is now just DocumentFormattingOptions with every field
 * optional, so existing callers passing a partial options object keep
 * working unchanged — defaults for every other field come from
 * DEFAULT_FORMATTING_OPTIONS.
 */
export type QuizDocxOptions = Partial<DocumentFormattingOptions>;

export function buildQuizDocx(quiz: Quiz, options: QuizDocxOptions = {}): Document {
  const theme = PDF_THEMES[quiz.pdfTemplate];
  const resolved: DocumentFormattingOptions = { ...DEFAULT_FORMATTING_OPTIONS, ...options };
  const fontFamily = resolved.docxFontFamily;
  const marginTwips = resolveMarginPt(resolved) * 20; // pt -> twips
  const isLandscape = resolved.orientation === "Landscape";
  const basePageSize = PAGE_SIZE_TWIPS[resolved.pageSize];
  const pageSize = isLandscape
    ? { width: basePageSize.height, height: basePageSize.width, orientation: PageOrientation.LANDSCAPE }
    : { width: basePageSize.width, height: basePageSize.height, orientation: PageOrientation.PORTRAIT };

  const studentInfoFields: StudentInfoFields = {
    studentName: resolved.studentNameField,
    className: resolved.classField,
    rollNumber: resolved.rollNumberField,
    teacherName: resolved.teacherNameField,
    schoolName: resolved.schoolNameField,
  };

  const generatedDate = new Date(quiz.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const category = quiz.settings.categories[0] ?? "Mixed";
  const sections = SECTION_ORDER.filter((section) => quiz.questions.some((q) => q.section === section));

  // --- Cover content ---
  const coverNodes: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({ text: sanitizeMathText(quiz.quizTitle), font: fontFamily, size: DOCX_TYPE_SCALE.title, bold: true, color: hex(theme.accent) }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
      children: [
        new TextRun({
          text: `${quiz.questions.length} questions · ${quiz.pdfTemplate} template`,
          font: fontFamily,
          size: DOCX_TYPE_SCALE.subtitle,
          color: hex(theme.muted),
        }),
      ],
    }),
  ];

  const metaItems: [string, string][] = [
    ["Difficulty", quiz.difficulty],
    ["Age Group", quiz.settings.ageGroup],
    ["Category", category],
    ["Date Generated", generatedDate],
    ["Estimated Time", quiz.estimatedTotalTime],
    ["Total Marks", String(quiz.totalMarks)],
  ];
  metaItems.forEach(([label, value]) => {
    coverNodes.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${label}:  `, font: fontFamily, size: DOCX_TYPE_SCALE.meta, color: hex(theme.muted) }),
          new TextRun({ text: value, font: fontFamily, size: DOCX_TYPE_SCALE.meta, bold: true, color: hex(theme.ink) }),
        ],
      })
    );
  });

  coverNodes.push(
    new Paragraph({
      spacing: { before: 300, after: 80 },
      children: [new TextRun({ text: "Instructions", font: fontFamily, size: DOCX_TYPE_SCALE.meta + 1, bold: true, color: hex(theme.accent) })],
    })
  );
  sanitizeMathText(quiz.instructions)
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean)
    .forEach((sentence) => {
      coverNodes.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: [new TextRun({ text: sentence, font: fontFamily, size: DOCX_TYPE_SCALE.options })],
        })
      );
    });

  if (quiz.funFact) {
    coverNodes.push(
      new Paragraph({
        shading: { fill: hex(theme.accentSoft) },
        spacing: { before: 200, after: 40 },
        children: [new TextRun({ text: "Fun Fact: ", font: fontFamily, size: DOCX_TYPE_SCALE.meta, bold: true, color: hex(theme.accent) })],
      }),
      new Paragraph({
        shading: { fill: hex(theme.accentSoft) },
        spacing: { after: 200 },
        children: [new TextRun({ text: sanitizeMathText(quiz.funFact), font: fontFamily, size: DOCX_TYPE_SCALE.options, color: hex(theme.ink) })],
      })
    );
  }

  const studentTable = buildStudentInfoTable(studentInfoFields, theme, fontFamily);
  if (studentTable) {
    coverNodes.push(new Paragraph({ spacing: { before: 200 }, children: [] }), studentTable);
  }

  // --- Question sections ---
  const questionNodes: (Paragraph | Table)[] = [
    new Paragraph({ pageBreakBefore: true, children: [] }),
  ];
  let counter = 0;
  sections.forEach((section) => {
    const questionsInSection = quiz.questions.filter((q) => q.section === section);
    questionNodes.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 20 },
        children: [new TextRun({ text: section, font: fontFamily, size: DOCX_TYPE_SCALE.sectionHeading, bold: true, color: hex(theme.accent) })],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: SECTION_BLURBS[section as WorksheetSection], font: fontFamily, size: DOCX_TYPE_SCALE.meta, color: hex(theme.muted) }),
        ],
      })
    );
    questionsInSection.forEach((q) => {
      counter += 1;
      questionNodes.push(...buildQuestionNodes(q, counter, theme, fontFamily, resolved.questionNumberingStyle, resolved.mcqMarkerStyle));
    });
  });

  // --- Answer key / solutions ---
  const showAnswerKey = resolved.includeAnswerKey && resolved.answerKeyPlacement !== "Hidden";
  const answerKeyStartsNewPage = resolved.answerKeyPlacement !== "End of Document";
  const tailNodes: (Paragraph | Table)[] = [];
  if (showAnswerKey) tailNodes.push(...buildAnswerKeySection(quiz.questions, theme, fontFamily, answerKeyStartsNewPage));
  if (resolved.includeSolutions) tailNodes.push(...buildSolutionsSection(quiz.questions, theme, fontFamily));

  // --- Header (hidden on the cover page via titlePage + empty `first` header) ---
  const titleLine = new Paragraph({
    children: [
      new TextRun({ text: sanitizeMathText(quiz.quizTitle), font: fontFamily, size: DOCX_TYPE_SCALE.meta + 1, bold: true, color: hex(theme.accent) }),
      new TextRun({ text: `   ${quiz.difficulty} · ${category}`, font: fontFamily, size: DOCX_TYPE_SCALE.meta, color: hex(theme.muted) }),
    ],
  });

  // Watermark approximation: docx has no simple diagonal-text rotation for
  // a TextRun (unlike the PDF exporter's absolute-positioned, rotated
  // watermark) without embedding a rasterized image. This renders large,
  // faint, horizontal watermark text at the top of every page (including
  // the cover) instead — a real, visible watermark, just not rotated 45°.
  // See README for the full explanation of this format gap.
  const watermarkParagraph = resolved.watermarkText
    ? new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: resolved.watermarkText,
            font: fontFamily,
            size: 96,
            bold: true,
            color: hex(theme.line),
          }),
        ],
      })
    : null;

  const emptyOrWatermarkHeader = new Header({
    children: watermarkParagraph ? [watermarkParagraph] : [new Paragraph({ children: [] })],
  });
  const runningHeaderWithWatermark = new Header({
    children: watermarkParagraph ? [watermarkParagraph, titleLine] : [titleLine],
  });

  const footerLeft = [quiz.institutionName, sanitizeMathText(quiz.quizTitle), generatedDate].filter(Boolean).join("  ·  ");
  const runningFooter = new Footer({
    children: [
      new Paragraph({
        children: [
          new TextRun({ text: footerLeft, font: fontFamily, size: DOCX_TYPE_SCALE.footer, color: hex(theme.muted) }),
          new TextRun({ text: "   Page ", font: fontFamily, size: DOCX_TYPE_SCALE.footer, color: hex(theme.muted) }),
          new TextRun({ children: [PageNumber.CURRENT], font: fontFamily, size: DOCX_TYPE_SCALE.footer, color: hex(theme.muted) }),
          new TextRun({ text: " of ", font: fontFamily, size: DOCX_TYPE_SCALE.footer, color: hex(theme.muted) }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], font: fontFamily, size: DOCX_TYPE_SCALE.footer, color: hex(theme.muted) }),
        ],
      }),
    ],
  });

  return new Document({
    title: quiz.quizTitle,
    sections: [
      {
        properties: {
          page: {
            size: pageSize,
            margin: { top: marginTwips, bottom: marginTwips, left: marginTwips, right: marginTwips },
          },
          titlePage: true,
        },
        headers: { default: runningHeaderWithWatermark, first: emptyOrWatermarkHeader },
        footers: { default: runningFooter, first: runningFooter },
        children: [...coverNodes, ...questionNodes, ...tailNodes],
      },
    ],
  });
}
