import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { QuizQuestion } from "@/types/quiz";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";

export function SolutionBlock({
  question,
  number,
  theme,
  font = FONT,
}: {
  question: QuizQuestion;
  number: number;
  theme: PdfTheme;
  font?: FontTriplet;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    block: { marginBottom: 16 },
    label: { fontFamily: FONT.bold, color: theme.accent, fontSize: TYPE_SCALE.options + 0.5, marginBottom: 3 },
    text: { fontSize: TYPE_SCALE.options, color: theme.ink, lineHeight: 1.45 },
    hintBox: {
      marginTop: 6,
      padding: 8,
      backgroundColor: theme.accentSoft,
      borderLeft: `2pt solid ${theme.accent}`,
      borderRadius: 3,
    },
    hintLabel: { fontFamily: FONT.bold, fontSize: TYPE_SCALE.meta, color: theme.accent, marginBottom: 2 },
    hintText: { fontSize: TYPE_SCALE.meta + 0.5, color: theme.muted },
  });

  return (
    <View style={s.block} wrap={false}>
      <Text style={s.label}>Question {number}</Text>
      <Text style={s.text}>{pdfSafeText(question.solution)}</Text>
      {question.hint && (
        <View style={s.hintBox}>
          <Text style={s.hintLabel}>Hint</Text>
          <Text style={s.hintText}>{pdfSafeText(question.hint)}</Text>
        </View>
      )}
    </View>
  );
}
