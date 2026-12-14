import { PuzzleVisual } from "@/types/quiz";

export function VisualPuzzle({ visual }: { visual: PuzzleVisual }) {
  if (visual.type === "magic_square") return <GridPuzzle size={visual.gridSize} columns={visual.gridSize} cells={visual.numbers} />;
  if (visual.type === "pattern_grid") return <GridPuzzle size={visual.rows} columns={visual.columns} cells={visual.cells} />;
  if (visual.type === "geometry") return <TrianglePuzzle angles={visual.angles} />;
  return null;
}

function GridPuzzle({ columns, cells }: { size: number; columns: number; cells: (number | string | null)[] }) {
  return (
    <div
      className="mx-auto grid w-fit gap-1.5 rounded-xl border border-border bg-paper p-3"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {cells.map((cell, i) => (
        <div
          key={i}
          className={`flex h-12 w-12 items-center justify-center rounded-lg border font-mono-num text-sm font-semibold ${
            cell === null ? "border-dashed border-indigo/40 bg-indigo-soft text-indigo" : "border-border bg-paper-raised text-ink"
          }`}
        >
          {cell === null ? "?" : cell}
        </div>
      ))}
    </div>
  );
}

function TrianglePuzzle({ angles = {} }: { angles?: Record<string, number> }) {
  const labels = ["A", "B", "C"];
  // Fixed, visually-balanced triangle outline — the puzzle is the angle
  // values, not the exact geometry, so a stylized triangle is intentional.
  const points = "70,10 10,110 130,110";
  const labelPos: Record<string, { x: number; y: number }> = {
    A: { x: 70, y: 26 },
    B: { x: 26, y: 100 },
    C: { x: 114, y: 100 },
  };

  return (
    <div className="mx-auto w-fit rounded-xl border border-border bg-paper p-4">
      <svg viewBox="0 0 140 120" className="h-32 w-36">
        <polygon points={points} fill="color-mix(in srgb, var(--indigo) 8%, transparent)" stroke="var(--indigo)" strokeWidth="2" />
        {labels.map((l) => (
          <text key={l} x={labelPos[l].x} y={labelPos[l].y} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">
            {l}
            {angles[l] !== undefined ? ` (${angles[l]}°)` : " (?)"}
          </text>
        ))}
      </svg>
    </div>
  );
}
