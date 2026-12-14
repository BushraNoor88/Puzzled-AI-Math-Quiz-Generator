import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";

export function FunFactBox({
  theme,
  funFact,
  font = FONT,
}: {
  theme: PdfTheme;
  funFact: string;
  font?: FontTriplet;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    box: {
      marginTop: 14,
      padding: 12,
      backgroundColor: theme.accentSoft,
      border: `1pt solid ${theme.line}`,
      borderRadius: theme.cornerRadius,
    },
    title: { fontFamily: FONT.bold, marginBottom: 4, color: theme.accent, fontSize: TYPE_SCALE.meta },
    text: { fontSize: TYPE_SCALE.options, color: theme.ink, lineHeight: 1.4 },
  });

  return (
    <View style={s.box}>
      <Text style={s.title}>Fun Fact</Text>
      <Text style={s.text}>{pdfSafeText(funFact)}</Text>
    </View>
  );
}
