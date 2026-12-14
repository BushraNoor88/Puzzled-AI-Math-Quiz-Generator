import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { Quiz } from "@/types/quiz";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";
import { StudentInfoBox, StudentInfoFields } from "./student-info-box";
import { InstructionsBox } from "./instructions-box";
import { FunFactBox } from "./fun-fact-box";

export function CoverPage({
  quiz,
  theme,
  studentInfoFields,
  generatedDate,
  font = FONT,
}: {
  quiz: Quiz;
  theme: PdfTheme;
  studentInfoFields: StudentInfoFields;
  generatedDate: string;
  font?: FontTriplet;
}) {
  const FONT = font;
  const category = quiz.settings.categories.slice(0, 3).join(", ");

  const s = StyleSheet.create({
    eyebrow: { fontSize: TYPE_SCALE.meta, color: theme.muted, marginBottom: 6, textAlign: "center" },
    title: { fontSize: TYPE_SCALE.title, fontFamily: FONT.bold, color: theme.accent, textAlign: "center", marginBottom: 4 },
    subtitle: { fontSize: TYPE_SCALE.subtitle, color: theme.muted, textAlign: "center", marginBottom: 22 },
    metaGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      borderTop: `1pt solid ${theme.line}`,
      borderBottom: `1pt solid ${theme.line}`,
      paddingVertical: 14,
    },
    metaCell: { width: "50%", flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, paddingRight: 12 },
    metaLabel: { fontSize: TYPE_SCALE.meta + 0.5, color: theme.muted },
    metaValue: { fontSize: TYPE_SCALE.meta + 0.5, fontFamily: FONT.bold, color: theme.ink },
  });

  const metaItems = [
    { label: "Difficulty", value: quiz.difficulty },
    { label: "Age Group", value: quiz.settings.ageGroup },
    { label: "Category", value: category },
    { label: "Date Generated", value: generatedDate },
    { label: "Estimated Time", value: quiz.estimatedTotalTime },
    { label: "Total Marks", value: String(quiz.totalMarks) },
  ];

  return (
    <View>
      {quiz.institutionName && <Text style={s.eyebrow}>{quiz.institutionName}</Text>}
      <Text style={s.title}>{pdfSafeText(quiz.quizTitle)}</Text>
      <Text style={s.subtitle}>{quiz.questions.length} questions · {quiz.pdfTemplate} template</Text>

      <View style={s.metaGrid}>
        {metaItems.map((item) => (
          <View key={item.label} style={s.metaCell}>
            <Text style={s.metaLabel}>{item.label}</Text>
            <Text style={s.metaValue}>{item.value}</Text>
          </View>
        ))}
      </View>

      <InstructionsBox theme={theme} instructions={quiz.instructions} font={font} />
      {quiz.funFact && <FunFactBox theme={theme} funFact={quiz.funFact} font={font} />}
      <StudentInfoBox theme={theme} fields={studentInfoFields} font={font} />
    </View>
  );
}
