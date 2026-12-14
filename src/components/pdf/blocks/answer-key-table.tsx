import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { QuizQuestion } from "@/types/quiz";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";

export function AnswerKeyTable({
  questions,
  theme,
  font = FONT,
}: {
  questions: QuizQuestion[];
  theme: PdfTheme;
  font?: FontTriplet;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    title: { fontSize: TYPE_SCALE.sectionHeading, fontFamily: FONT.bold, color: theme.accent, marginBottom: 14 },
    table: { border: `1pt solid ${theme.line}`, borderRadius: theme.cornerRadius },
    headerRow: {
      flexDirection: "row",
      backgroundColor: theme.accentSoft,
      borderBottom: `1pt solid ${theme.line}`,
      paddingVertical: 6,
    },
    row: {
      flexDirection: "row",
      borderBottom: `0.5pt solid ${theme.line}`,
      paddingVertical: 6,
    },
    colNum: { width: 34, textAlign: "center", fontSize: TYPE_SCALE.answerKey, color: theme.ink },
    colNumHeader: { width: 34, textAlign: "center", fontSize: TYPE_SCALE.meta, fontFamily: FONT.bold, color: theme.accent },
    colAnswer: { flex: 1, fontSize: TYPE_SCALE.answerKey, color: theme.ink, paddingHorizontal: 6 },
    colAnswerHeader: { flex: 1, fontSize: TYPE_SCALE.meta, fontFamily: FONT.bold, color: theme.accent, paddingHorizontal: 6 },
  });

  return (
    <View>
      <Text style={s.title}>Answer Key</Text>
      <View style={s.table}>
        <View style={s.headerRow}>
          <Text style={s.colNumHeader}>#</Text>
          <Text style={s.colAnswerHeader}>Correct Answer</Text>
        </View>
        {questions.map((q, i) => (
          <View key={q.id} style={s.row} wrap={false}>
            <Text style={s.colNum}>{i + 1}</Text>
            <Text style={s.colAnswer}>{pdfSafeText(q.answer)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
