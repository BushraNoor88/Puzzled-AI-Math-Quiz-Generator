import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { PdfTheme } from "../theme";
import { TYPE_SCALE, FONT, FontTriplet } from "../typography";

export interface StudentInfoFields {
  studentName?: boolean;
  className?: boolean;
  rollNumber?: boolean;
  teacherName?: boolean;
  schoolName?: boolean;
}

export function StudentInfoBox({
  theme,
  fields,
  font = FONT,
}: {
  theme: PdfTheme;
  fields: StudentInfoFields;
  font?: FontTriplet;
}) {
  const FONT = font;
  const s = StyleSheet.create({
    box: { marginTop: 20, borderTop: `1pt solid ${theme.line}`, paddingTop: 16 },
    line: { flexDirection: "row", marginBottom: 14 },
    label: { width: 110, color: theme.muted, fontSize: TYPE_SCALE.meta + 1, fontFamily: FONT.regular },
    underline: { flexGrow: 1, borderBottom: `1pt solid ${theme.line}` },
  });

  const rows: { key: keyof StudentInfoFields; label: string }[] = [
    { key: "studentName", label: "Student Name" },
    { key: "className", label: "Class" },
    { key: "rollNumber", label: "Roll Number" },
    { key: "teacherName", label: "Teacher" },
    { key: "schoolName", label: "School" },
  ];

  return (
    <View style={s.box}>
      {rows
        .filter((r) => fields[r.key])
        .map((r) => (
          <View key={r.key} style={s.line}>
            <Text style={s.label}>{r.label}</Text>
            <View style={s.underline} />
          </View>
        ))}
    </View>
  );
}
