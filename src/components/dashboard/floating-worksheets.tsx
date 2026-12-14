const cards = [
  { title: "Algebra Worksheet", tag: "Algebra", color: "var(--indigo)", top: "6%", left: "10%", rotate: "-rotate-6", delay: "0s" },
  { title: "Geometry Quiz", tag: "Geometry", color: "var(--amber)", top: "30%", left: "48%", rotate: "rotate-3", delay: "0.6s" },
  { title: "Logic Puzzle", tag: "Logic", color: "var(--green)", top: "58%", left: "6%", rotate: "rotate-6", delay: "1.2s" },
];

export function FloatingWorksheets() {
  return (
    <div className="relative hidden h-64 w-full max-w-sm md:block">
      {cards.map((c) => (
        <div
          key={c.title}
          className={`animate-float absolute w-48 rounded-2xl border border-border bg-paper-raised p-4 shadow-lg ${c.rotate}`}
          style={{ top: c.top, left: c.left, animationDelay: c.delay }}
        >
          <span
            className="mb-3 inline-block rounded-full px-2 py-0.5 text-[10px] font-mono-num uppercase tracking-wide"
            style={{ background: `color-mix(in srgb, ${c.color} 15%, transparent)`, color: c.color }}
          >
            {c.tag}
          </span>
          <p className="font-display text-sm font-semibold">{c.title}</p>
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-border" />
            <div className="h-1.5 w-4/5 rounded-full bg-border" />
          </div>
        </div>
      ))}
    </div>
  );
}
