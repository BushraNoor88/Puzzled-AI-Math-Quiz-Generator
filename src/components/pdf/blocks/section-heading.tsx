import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, FontTriplet } from "../typography";

export function SectionHeading({
  title,
  blurb,
  theme,
  font = FONT,
}: {
  title: string;
  blurb: string;
  theme: PdfTheme;
  font?: FontTriplet;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    wrap: { marginTop: 14, marginBottom: 10 },
    title: {
      fontSize: TYPE_SCALE.sectionHeading,
      fontFamily: FONT.bold,
      color: theme.accent,
      borderBottom: `1pt solid ${theme.line}`,
      paddingBottom: 4,
      marginBottom: 2,
    },
    blurb: { fontSize: TYPE_SCALE.meta, color: theme.muted },
  });

  return (
    <View style={s.wrap} wrap={false}>
      <Text style={s.title}>{title}</Text>
      <Text style={s.blurb}>{blurb}</Text>
    </View>
  );
}
