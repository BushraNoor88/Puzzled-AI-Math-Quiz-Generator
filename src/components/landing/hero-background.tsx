const motifs = [
  { symbol: "π", top: "8%", left: "6%", size: "text-4xl", color: "text-indigo", rotate: "-rotate-12", delay: "0s" },
  { symbol: "∑", top: "68%", left: "3%", size: "text-5xl", color: "text-amber", rotate: "rotate-6", delay: "0.4s" },
  { symbol: "√", top: "14%", left: "88%", size: "text-4xl", color: "text-green", rotate: "rotate-12", delay: "0.8s" },
  { symbol: "∞", top: "78%", left: "92%", size: "text-3xl", color: "text-indigo", rotate: "-rotate-6", delay: "1.2s" },
  { symbol: "Δ", top: "42%", left: "94%", size: "text-2xl", color: "text-amber", rotate: "rotate-3", delay: "1.6s" },
  { symbol: "%", top: "90%", left: "40%", size: "text-2xl", color: "text-green", rotate: "-rotate-12", delay: "0.6s" },
  { symbol: "÷", top: "4%", left: "42%", size: "text-2xl", color: "text-indigo", rotate: "rotate-12", delay: "1s" },
];

export function HeroBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Colorful gradient mesh wash */}
      <div
        className="absolute inset-0 opacity-100 dark:opacity-60"
        style={{
          backgroundImage: `
            radial-gradient(38% 45% at 12% 8%, color-mix(in srgb, var(--indigo) 38%, transparent), transparent),
            radial-gradient(40% 50% at 88% 15%, color-mix(in srgb, var(--amber) 38%, transparent), transparent),
            radial-gradient(45% 55% at 78% 85%, color-mix(in srgb, var(--green) 32%, transparent), transparent),
            radial-gradient(35% 45% at 8% 85%, color-mix(in srgb, var(--indigo) 26%, transparent), transparent)
          `,
        }}
      />

      {/* Subtle grid, fading toward the bottom so it doesn't fight the content below */}
      <div className="graph-paper graph-paper-fade absolute inset-0 opacity-70" />

      {/* Floating math motifs */}
      {motifs.map((m, i) => (
        <span
          key={i}
          className={`font-display absolute ${m.size} ${m.color} ${m.rotate} animate-float select-none opacity-40`}
          style={{ top: m.top, left: m.left, animationDelay: m.delay }}
        >
          {m.symbol}
        </span>
      ))}

      {/* Soft vignette so foreground text stays readable everywhere */}
      <div className="absolute inset-0 bg-gradient-to-b from-paper/10 via-paper/60 to-paper" />
    </div>
  );
}
