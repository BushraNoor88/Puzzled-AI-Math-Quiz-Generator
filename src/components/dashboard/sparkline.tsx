export function Sparkline({ data, color = "var(--indigo)" }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1);
  const points = data
    .map((v, i) => `${(i / Math.max(data.length - 1, 1)) * 100},${28 - (v / max) * 24}`)
    .join(" ");

  return (
    <svg viewBox="0 0 100 30" className="h-8 w-full" preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((v, i) => (
        <circle
          key={i}
          cx={(i / Math.max(data.length - 1, 1)) * 100}
          cy={28 - (v / max) * 24}
          r="1.6"
          fill={color}
        />
      ))}
    </svg>
  );
}
