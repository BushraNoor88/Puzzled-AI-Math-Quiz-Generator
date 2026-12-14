import { Paragraph, Table, TableRow, TableCell, TextRun, BorderStyle, WidthType, AlignmentType } from "docx";
import { PuzzleVisual } from "@/types/quiz";
import { PdfTheme } from "@/components/pdf/theme";
import { DOCX_FONT, DOCX_TYPE_SCALE, hex } from "../typography";

const CELL_BORDER = (color: string) => ({ style: BorderStyle.SINGLE, size: 4, color: hex(color) });

function buildGridTable(cells: (number | string | null)[], columns: number, theme: PdfTheme, fontFamily: string): Table {
  const DOCX_FONT = fontFamily;
  const rows: (number | string | null)[][] = [];
  for (let i = 0; i < cells.length; i += columns) rows.push(cells.slice(i, i + columns));

  return new Table({
    width: { size: columns * 900, type: WidthType.DXA },
    borders: {
      top: CELL_BORDER(theme.line),
      bottom: CELL_BORDER(theme.line),
      left: CELL_BORDER(theme.line),
      right: CELL_BORDER(theme.line),
      insideHorizontal: CELL_BORDER(theme.line),
      insideVertical: CELL_BORDER(theme.line),
    },
    rows: rows.map(
      (row) =>
        new TableRow({
          children: row.map(
            (cell) =>
              new TableCell({
                width: { size: 900, type: WidthType.DXA },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 120, after: 120 },
                    children: [
                      new TextRun({
                        text: cell === null ? "?" : String(cell),
                        font: DOCX_FONT,
                        size: DOCX_TYPE_SCALE.question,
                        bold: true,
                        color: cell === null ? hex(theme.accent) : hex(theme.ink),
                      }),
                    ],
                  }),
                ],
              })
          ),
        })
    ),
  });
}

/**
 * Returns docx nodes (Table and/or Paragraph) representing the visual
 * puzzle, to be spliced into the document's children array alongside the
 * question text. Geometry gets a text description rather than a drawn
 * diagram — docx has no simple SVG/shape API comparable to react-pdf's
 * <Svg>/<Polygon>, and rasterizing one client-side just for this would add
 * real complexity for one puzzle type. Documented as a known gap, not a
 * silent omission — see docx/README notes.
 */
export function buildVisualPuzzleNodes(
  visual: PuzzleVisual,
  theme: PdfTheme,
  fontFamily: string = DOCX_FONT
): (Table | Paragraph)[] {
  const DOCX_FONT = fontFamily;
  if (visual.type === "magic_square") {
    return [buildGridTable(visual.numbers, visual.gridSize, theme, fontFamily)];
  }
  if (visual.type === "pattern_grid") {
    return [buildGridTable(visual.cells, visual.columns, theme, fontFamily)];
  }
  if (visual.type === "geometry") {
    const angles = visual.angles ?? {};
    const parts = ["A", "B", "C"].map((label) => `angle ${label} = ${angles[label] !== undefined ? `${angles[label]}°` : "?"}`);
    return [
      new Paragraph({
        spacing: { before: 80, after: 80 },
        children: [
          new TextRun({
            text: `[${visual.shape}: ${parts.join(", ")}]`,
            font: DOCX_FONT,
            size: DOCX_TYPE_SCALE.options,
            italics: true,
            color: hex(theme.muted),
          }),
        ],
      }),
    ];
  }
  return [];
}
