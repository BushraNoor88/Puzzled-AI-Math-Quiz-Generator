"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const glyphs = [
  { symbol: "∑", label: "Sequences", detail: "12, 19, 26, __?", accent: "var(--indigo)" },
  { symbol: "√", label: "Number Theory", detail: "Is 91 prime?", accent: "var(--amber)" },
  { symbol: "π", label: "Geometry", detail: "Area of a circle, r = 7", accent: "var(--green)" },
  { symbol: "Δ", label: "Algebra", detail: "3x + 8 = 29", accent: "var(--indigo)" },
  { symbol: "∞", label: "Logic", detail: "If A > B and B > C…", accent: "var(--amber)" },
];

export function PuzzleStack() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % glyphs.length), 2200);
    return () => clearInterval(t);
  }, []);

  const active = glyphs[index];

  return (
    <div className="relative flex h-[380px] w-full max-w-sm items-center justify-center">
      {/* stacked background cards for depth */}
      {[2, 1].map((offset) => (
        <div
          key={offset}
          className="absolute h-72 w-56 rounded-2xl border border-border bg-paper-raised"
          style={{
            transform: `rotate(${offset * 4}deg) translateY(${offset * 6}px)`,
            opacity: 0.5,
          }}
        />
      ))}

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 24, rotate: -3 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, y: -24, rotate: 3 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="relative flex h-72 w-56 flex-col justify-between rounded-2xl border border-border bg-paper-raised p-5 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <span
              className="rounded-full px-2.5 py-1 text-[10px] font-mono-num uppercase tracking-wide"
              style={{ background: "color-mix(in srgb, var(--indigo) 12%, transparent)", color: active.accent }}
            >
              {active.label}
            </span>
            <span className="font-mono-num text-[10px] text-ink-faint">Q{index + 1}</span>
          </div>

          <div className="font-display text-6xl" style={{ color: active.accent }}>
            {active.symbol}
          </div>

          <div>
            <p className="font-mono-num text-sm text-ink-soft">{active.detail}</p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-indigo-soft">
              <motion.div
                key={index}
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 2.2, ease: "linear" }}
                className="h-full rounded-full"
                style={{ background: active.accent }}
              />
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
