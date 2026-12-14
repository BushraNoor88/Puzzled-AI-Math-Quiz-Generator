import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";

export function InstructionsBox({
  theme,
  instructions,
  font = FONT,
}: {
  theme: PdfTheme;
  instructions: string;
  font?: FontTriplet;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    box: {
      marginTop: 22,
      padding: 12,
      border: `1pt solid ${theme.line}`,
      borderRadius: theme.cornerRadius,
      backgroundColor: theme.cardStyle === "flat" ? undefined : theme.accentSoft,
    },
    title: { fontFamily: FONT.bold, marginBottom: 6, color: theme.accent, fontSize: TYPE_SCALE.meta + 1 },
    bulletRow: { flexDirection: "row", marginBottom: 3 },
    bullet: { width: 10, color: theme.accent },
    text: { flex: 1, fontSize: TYPE_SCALE.options, lineHeight: 1.4, color: theme.ink },
  });

  // Split on sentence boundaries so a single instructions paragraph reads as
  // a clean bulleted list, matching the requested "bullet-point instructions" spec.
  const bullets = pdfSafeText(instructions)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <View style={s.box}>
      <Text style={s.title}>Instructions</Text>
      {bullets.map((b, i) => (
        <View key={i} style={s.bulletRow}>
          <Text style={s.bullet}>•</Text>
          <Text style={s.text}>{b}</Text>
        </View>
      ))}
    </View>
  );
}
