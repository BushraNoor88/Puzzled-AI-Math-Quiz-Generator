import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer";
import { Quiz, SECTION_ORDER, SECTION_BLURBS, WorksheetSection } from "@/types/quiz";
import { PDF_THEMES } from "./theme";
import { TYPE_SCALE, resolveFont } from "./typography";
import { PAGE_SIZE_NAME } from "./layout-utils";
import { DocumentFormattingOptions, DEFAULT_FORMATTING_OPTIONS, resolveMarginPt } from "@/lib/document-formatting";
import { PageHeader } from "./blocks/page-header";
import { PageFooter } from "./blocks/page-footer";
import { CoverPage } from "./blocks/cover-page";
import { SectionHeading } from "./blocks/section-heading";
import { QuestionCard } from "./blocks/question-card";
import { AnswerKeyTable } from "./blocks/answer-key-table";
import { SolutionBlock } from "./blocks/solution-block";
import { StudentInfoFields } from "./blocks/student-info-box";

// Falls back to Helvetica (built into @react-pdf/renderer) if custom fonts
// aren't registered — kept dependency-free so PDF export works offline.
// See typography.ts's `pdfSafeText` for why math symbols are ASCII-substituted.
Font.registerHyphenationCallback((word) => [word]);

/**
 * QuizPdfOptions is now just DocumentFormattingOptions with every field
 * optional, so existing callers passing a partial options object (e.g.
 * only { watermarkText }) keep working unchanged — defaults for every
 * other field come from DEFAULT_FORMATTING_OPTIONS.
 */
export type QuizPdfOptions = Partial<DocumentFormattingOptions>;

export function QuizPdfDocument({ quiz, options = {} }: { quiz: Quiz; options?: QuizPdfOptions }) {
  const theme = PDF_THEMES[quiz.pdfTemplate];
  const resolved: DocumentFormattingOptions = { ...DEFAULT_FORMATTING_OPTIONS, ...options };
  const pageSize = PAGE_SIZE_NAME[resolved.pageSize];
  const font = resolveFont(resolved.pdfFontStyle);
  const marginPt = resolveMarginPt(resolved);
  const orientation = resolved.orientation === "Landscape" ? "landscape" : "portrait";
  const watermarkText = resolved.watermarkText;
  // "Hidden" always wins over includeAnswerKey; PDF already puts the answer
  // key on its own <Page>, so "Separate Page" and "End of Document" render
  // identically here — the distinction matters more for the Word exporter,
  // which flows content continuously rather than one section per page.
  const showAnswerKey = resolved.includeAnswerKey && resolved.answerKeyPlacement !== "Hidden";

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

  const s = StyleSheet.create({
    page: { padding: marginPt, fontSize: TYPE_SCALE.question, fontFamily: font.regular, color: theme.ink },
    watermark: {
      position: "absolute",
      top: "45%",
      left: "20%",
      fontSize: 60,
      color: theme.line,
      opacity: 0.35,
      transform: "rotate(-30deg)",
    },
    solutionTitle: { fontSize: TYPE_SCALE.sectionHeading + 3, fontFamily: font.bold, color: theme.accent, marginBottom: 12 },
  });

  return (
    <Document title={quiz.quizTitle}>
      {/* --- Cover page --- */}
      <Page size={pageSize} orientation={orientation} style={s.page}>
        {watermarkText && <Text style={s.watermark}>{watermarkText}</Text>}
        <CoverPage quiz={quiz} theme={theme} studentInfoFields={studentInfoFields} generatedDate={generatedDate} font={font} />
        <PageFooter
          theme={theme}
          quizTitle={quiz.quizTitle}
          generatedDate={generatedDate}
          institutionName={quiz.institutionName}
          font={font}
          marginPt={marginPt}
        />
      </Page>

      {/* --- Question pages, grouped by section, auto page-breaking --- */}
      <Page size={pageSize} orientation={orientation} style={s.page} wrap>
        {watermarkText && <Text style={s.watermark}>{watermarkText}</Text>}
        <PageHeader theme={theme} quizTitle={quiz.quizTitle} difficulty={quiz.difficulty} category={category} font={font} />

        {(() => {
          let counter = 0;
          return sections.map((section) => {
            const questionsInSection = quiz.questions.filter((q) => q.section === section);
            return (
              <View key={section}>
                <SectionHeading title={section} blurb={SECTION_BLURBS[section as WorksheetSection]} theme={theme} font={font} />
                {questionsInSection.map((q) => {
                  counter += 1;
                  return (
                    <QuestionCard
                      key={q.id}
                      question={q}
                      number={counter}
                      theme={theme}
                      font={font}
                      numberingStyle={resolved.questionNumberingStyle}
                      markerStyle={resolved.mcqMarkerStyle}
                    />
                  );
                })}
              </View>
            );
          });
        })()}

        <PageFooter
          theme={theme}
          quizTitle={quiz.quizTitle}
          generatedDate={generatedDate}
          institutionName={quiz.institutionName}
          font={font}
          marginPt={marginPt}
        />
      </Page>

      {/* --- Answer key --- */}
      {showAnswerKey && (
        <Page size={pageSize} orientation={orientation} style={s.page}>
          {watermarkText && <Text style={s.watermark}>{watermarkText}</Text>}
          <AnswerKeyTable questions={quiz.questions} theme={theme} font={font} />
          <PageFooter
            theme={theme}
            quizTitle={quiz.quizTitle}
            generatedDate={generatedDate}
            institutionName={quiz.institutionName}
            font={font}
            marginPt={marginPt}
          />
        </Page>
      )}

      {/* --- Full solutions --- */}
      {resolved.includeSolutions && (
        <Page size={pageSize} orientation={orientation} style={s.page} wrap>
          {watermarkText && <Text style={s.watermark}>{watermarkText}</Text>}
          <Text style={s.solutionTitle}>Solutions</Text>
          {quiz.questions.map((q, i) => (
            <SolutionBlock key={q.id} question={q} number={i + 1} theme={theme} font={font} />
          ))}
          <PageFooter
            theme={theme}
            quizTitle={quiz.quizTitle}
            generatedDate={generatedDate}
            institutionName={quiz.institutionName}
            font={font}
            marginPt={marginPt}
          />
        </Page>
      )}
    </Document>
  );
}
