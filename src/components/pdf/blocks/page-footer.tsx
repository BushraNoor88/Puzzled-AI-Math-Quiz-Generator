import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, pdfSafeText, FontTriplet } from "../typography";
import { PAGE_MARGIN } from "../layout-utils";

export function PageFooter({
  theme,
  quizTitle,
  generatedDate,
  institutionName,
  font = FONT,
  marginPt = PAGE_MARGIN,
}: {
  theme: PdfTheme;
  quizTitle: string;
  generatedDate: string;
  institutionName?: string;
  font?: FontTriplet;
  marginPt?: number;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    footer: {
      position: "absolute",
      bottom: 20,
      left: marginPt,
      right: marginPt,
      flexDirection: "row",
      justifyContent: "space-between",
      fontSize: TYPE_SCALE.footer,
      color: theme.muted,
      borderTop: `0.5pt solid ${theme.line}`,
      paddingTop: 6,
      fontFamily: FONT.regular,
    },
  });

  const left = pdfSafeText([institutionName, quizTitle].filter(Boolean).join(" · "));

  return (
    <View style={s.footer} fixed>
      <Text>{left} · {generatedDate}</Text>
      <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
}
