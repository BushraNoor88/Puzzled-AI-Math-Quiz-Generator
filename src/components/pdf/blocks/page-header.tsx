import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";

export function PageHeader({
  theme,
  quizTitle,
  difficulty,
  category,
  font = FONT,
}: {
  theme: PdfTheme;
  quizTitle: string;
  difficulty: string;
  category: string;
  font?: FontTriplet;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      borderBottom: `1pt solid ${theme.line}`,
      paddingBottom: 8,
      marginBottom: 16,
    },
    title: { fontFamily: FONT.bold, fontSize: 13, color: theme.accent },
    meta: { fontSize: TYPE_SCALE.meta, color: theme.muted },
  });

  return (
    <View style={s.header} fixed>
      <Text style={s.title}>{pdfSafeText(quizTitle)}</Text>
      <Text style={s.meta}>{difficulty} · {category}</Text>
    </View>
  );
}
