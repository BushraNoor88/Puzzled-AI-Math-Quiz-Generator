import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { QuizQuestion, QuestionNumberingStyle, McqMarkerStyle } from "@/types/quiz";
import { PdfTheme, categoryColor } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";
import { allocateAnswerSpace } from "../layout-utils";
import { formatQuestionNumber, formatMcqMarker } from "@/lib/document-formatting";
import { VisualPuzzleBlock } from "./visual-puzzle-block";

function makeStyles(theme: PdfTheme, font: FontTriplet) {
  const FONT = font;
  const isBoxed = theme.cardStyle !== "flat";
  return StyleSheet.create({
    card: {
      marginBottom: 18,
      padding: isBoxed ? 12 : 0,
      border: isBoxed ? `1pt solid ${theme.line}` : undefined,
      borderRadius: theme.cornerRadius,
      // "double-border" (Premium Workbook) gets a second inset rule for a bound-workbook feel.
      ...(theme.cardStyle === "double-border"
        ? { borderWidth: 1.5, borderColor: theme.line }
        : {}),
    },
    topRow: { flexDirection: "row", alignItems: "center", marginBottom: 6, flexWrap: "wrap" },
    numberBadge: {
      borderRadius: 10,
      backgroundColor: theme.accent,
      color: "#ffffff",
      fontSize: 10,
      fontFamily: FONT.bold,
      textAlign: "center",
      paddingVertical: 3,
      paddingHorizontal: 7,
      marginRight: 8,
    },
    badge: {
      fontSize: TYPE_SCALE.meta - 0.5,
      color: theme.muted,
      border: `0.75pt solid ${theme.line}`,
      borderRadius: 8,
      paddingVertical: 2,
      paddingHorizontal: 6,
      marginRight: 5,
    },
    spacer: { flexGrow: 1 },
    questionText: { fontSize: TYPE_SCALE.question, lineHeight: 1.45, color: theme.ink, marginBottom: 4, fontFamily: FONT.regular },
    optionsBox: { marginTop: 6, marginLeft: 28 },
    optionRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 5 },
    optionMarker: { fontSize: TYPE_SCALE.options, color: theme.muted, width: 30, fontFamily: FONT.regular },
    optionText: { fontSize: TYPE_SCALE.options, color: theme.ink, flex: 1, fontFamily: FONT.regular },
    answerLine: {
      marginLeft: 28,
      marginTop: 10,
      height: 1,
      borderBottom: `0.75pt dashed ${theme.line}`,
    },
    halfPageBox: {
      marginLeft: 28,
      marginTop: 10,
      height: 260,
      border: `0.75pt dashed ${theme.line}`,
      borderRadius: 4,
    },
  });
}

export function QuestionCard({
  question,
  number,
  theme,
  font = FONT,
  numberingStyle = "1.",
  markerStyle = "A)",
}: {
  question: QuizQuestion;
  number: number;
  theme: PdfTheme;
  font?: FontTriplet;
  numberingStyle?: QuestionNumberingStyle;
  markerStyle?: McqMarkerStyle;
}) {
  const s = makeStyles(theme, font);
  const space = allocateAnswerSpace(question);
  const primaryTag = question.tags[0];

  return (
    <View style={s.card} wrap={false}>
      <View style={s.topRow}>
        <Text style={s.numberBadge}>{formatQuestionNumber(number, numberingStyle)}</Text>
        <Text style={[s.badge, { color: theme.accent, borderColor: theme.accent }]}>{question.difficulty}</Text>
        <Text style={s.badge}>{question.marks} {question.marks === 1 ? "mark" : "marks"}</Text>
        <Text style={s.badge}>{pdfSafeText(question.estimatedTime)}</Text>
        {primaryTag && (
          <Text style={[s.badge, { color: categoryColor(primaryTag, theme), borderColor: categoryColor(primaryTag, theme) }]}>
            {pdfSafeText(primaryTag)}
          </Text>
        )}
        <View style={s.spacer} />
      </View>

      <Text style={s.questionText}>{pdfSafeText(question.question)}</Text>

      {question.visual && <VisualPuzzleBlock visual={question.visual} theme={theme} font={font} />}

      {space.kind === "mcq" ? (
        <View style={s.optionsBox}>
          {question.options.map((opt, i) => (
            <View key={i} style={s.optionRow}>
              <Text style={s.optionMarker}>{formatMcqMarker(i, markerStyle)}</Text>
              <Text style={s.optionText}>{pdfSafeText(opt)}</Text>
            </View>
          ))}
        </View>
      ) : space.kind === "half-page" ? (
        <View style={s.halfPageBox} />
      ) : (
        Array.from({ length: space.lineCount ?? 3 }).map((_, i) => <View key={i} style={s.answerLine} />)
      )}
    </View>
  );
}
