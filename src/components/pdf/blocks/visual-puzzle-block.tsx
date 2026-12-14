import { Text, View, StyleSheet, Svg, Polygon } from "@react-pdf/renderer";
import { PuzzleVisual } from "@/types/quiz";
import { PdfTheme } from "../theme";
import { FONT, FontTriplet } from "../typography";

function makeGridStyles(theme: PdfTheme, font: FontTriplet) {
  return StyleSheet.create({
    wrap: { marginLeft: 24, marginTop: 8, marginBottom: 4 },
    row: { flexDirection: "row" },
    cell: {
      width: 30,
      height: 30,
      border: `0.75pt solid ${theme.line}`,
      alignItems: "center",
      justifyContent: "center",
      fontSize: 10,
      fontFamily: font.bold,
      color: theme.ink,
    },
    cellBlank: { color: theme.accent },
  });
}

function GridVisual({
  cells,
  columns,
  theme,
  font,
}: {
  cells: (number | string | null)[];
  columns: number;
  theme: PdfTheme;
  font: FontTriplet;
}) {
  const s = makeGridStyles(theme, font);
  const rows: (number | string | null)[][] = [];
  for (let i = 0; i < cells.length; i += columns) rows.push(cells.slice(i, i + columns));

  return (
    <View style={s.wrap}>
      {rows.map((row, ri) => (
        <View key={ri} style={s.row}>
          {row.map((cell, ci) => (
            <View key={ci} style={s.cell}>
              <Text style={cell === null ? s.cellBlank : undefined}>{cell === null ? "?" : String(cell)}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function GeometryVisual({ angles, theme, font }: { angles?: Record<string, number>; theme: PdfTheme; font: FontTriplet }) {
  const labelPos: Record<string, { x: number; y: number }> = {
    A: { x: 70, y: 22 },
    B: { x: 22, y: 108 },
    C: { x: 118, y: 108 },
  };
  return (
    <View style={{ marginLeft: 24, marginTop: 8, marginBottom: 4 }}>
      <Svg width={140} height={120} viewBox="0 0 140 120">
        <Polygon points="70,10 10,110 130,110" fill={`${theme.accent}14`} stroke={theme.accent} strokeWidth={1.5} />
        {["A", "B", "C"].map((l) => (
          <Text key={l} x={labelPos[l].x} y={labelPos[l].y} style={{ fontSize: 9, fontFamily: font.bold }}>
            {l}{angles?.[l] !== undefined ? ` (${angles[l]} deg)` : " (?)"}
          </Text>
        ))}
      </Svg>
    </View>
  );
}

export function VisualPuzzleBlock({
  visual,
  theme,
  font = FONT,
}: {
  visual: PuzzleVisual;
  theme: PdfTheme;
  font?: FontTriplet;
}) {
  if (visual.type === "magic_square") return <GridVisual cells={visual.numbers} columns={visual.gridSize} theme={theme} font={font} />;
  if (visual.type === "pattern_grid") return <GridVisual cells={visual.cells} columns={visual.columns} theme={theme} font={font} />;
  if (visual.type === "geometry") return <GeometryVisual angles={visual.angles} theme={theme} font={font} />;
  return null;
}
