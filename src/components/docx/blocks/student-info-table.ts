import { Paragraph, Table, TableRow, TableCell, TextRun, BorderStyle, WidthType } from "docx";
import { PdfTheme } from "@/components/pdf/theme";
import { DOCX_FONT, DOCX_TYPE_SCALE, hex } from "../typography";

export interface StudentInfoFields {
  studentName?: boolean;
  className?: boolean;
  rollNumber?: boolean;
  teacherName?: boolean;
  schoolName?: boolean;
}

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const BOTTOM_LINE = (color: string) => ({ style: BorderStyle.SINGLE, size: 4, color: hex(color) });

export function buildStudentInfoTable(
  fields: StudentInfoFields,
  theme: PdfTheme,
  fontFamily: string = DOCX_FONT
): Table | null {
  const DOCX_FONT = fontFamily;
  const rows: { key: keyof StudentInfoFields; label: string }[] = [
    { key: "studentName", label: "Student Name" },
    { key: "className", label: "Class" },
    { key: "rollNumber", label: "Roll Number" },
    { key: "teacherName", label: "Teacher" },
    { key: "schoolName", label: "School" },
  ];
  const active = rows.filter((r) => fields[r.key]);
  if (active.length === 0) return null;

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
    rows: active.map(
      (r) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 22, type: WidthType.PERCENTAGE },
              borders: { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER },
              children: [
                new Paragraph({
                  spacing: { before: 160, after: 160 },
                  children: [new TextRun({ text: r.label, font: DOCX_FONT, size: DOCX_TYPE_SCALE.meta, color: hex(theme.muted) })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 78, type: WidthType.PERCENTAGE },
              borders: {
                top: NO_BORDER,
                left: NO_BORDER,
                right: NO_BORDER,
                bottom: BOTTOM_LINE(theme.line),
              },
              children: [new Paragraph({ spacing: { before: 160, after: 160 }, children: [new TextRun({ text: " " })] })],
            }),
          ],
        })
    ),
  });
}
