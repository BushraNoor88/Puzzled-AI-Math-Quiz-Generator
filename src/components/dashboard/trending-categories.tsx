"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus,
  Variable,
  Triangle,
  Hash,
  Puzzle,
  Dices,
  BarChart3,
  Brain,
  BookOpen,
  Sparkles,
  Grid3x3,
  ListOrdered,
  Shapes,
} from "lucide-react";
import { PuzzleCategory } from "@/types/quiz";

const categories: { name: PuzzleCategory; icon: typeof Plus; color: string; blurb: string }[] = [
  { name: "Arithmetic", icon: Plus, color: "var(--indigo)", blurb: "Fast-paced number practice" },
  { name: "Algebra", icon: Variable, color: "var(--amber)", blurb: "Solve for the unknown" },
  { name: "Geometry", icon: Triangle, color: "var(--green)", blurb: "Shapes, area & angles" },
  { name: "Number Theory", icon: Hash, color: "var(--indigo)", blurb: "Primes, factors & more" },
  { name: "Logic", icon: Brain, color: "var(--amber)", blurb: "Pure reasoning puzzles" },
  { name: "Probability", icon: Dices, color: "var(--green)", blurb: "Chance & likelihood" },
  { name: "Statistics", icon: BarChart3, color: "var(--indigo)", blurb: "Data & distributions" },
  { name: "Brain Teasers", icon: Puzzle, color: "var(--amber)", blurb: "Lateral thinking" },
  { name: "Word Problems", icon: BookOpen, color: "var(--green)", blurb: "Real-world scenarios" },
  { name: "Pattern Recognition", icon: Grid3x3, color: "var(--indigo)", blurb: "Spot what's next" },
  { name: "Sudoku Style", icon: Shapes, color: "var(--amber)", blurb: "Grid-based logic" },
  { name: "Sequence Problems", icon: ListOrdered, color: "var(--green)", blurb: "Find the next term" },
  { name: "Mixed", icon: Sparkles, color: "var(--indigo)", blurb: "A bit of everything" },
];

export function TrendingCategories() {
  return (
    <div id="categories" className="scroll-mt-20">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">Browse by category</h2>
          <p className="text-sm text-ink-soft">Jump straight into a topic with one click.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c, i) => (
          <motion.div
            key={c.name}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: (i % 4) * 0.05, duration: 0.35 }}
            whileHover={{ y: -3 }}
          >
            <Link
              href={`/generate?category=${encodeURIComponent(c.name)}`}
              className="group flex h-full flex-col rounded-2xl border border-border bg-paper-raised p-4 transition-shadow hover:shadow-md"
            >
              <div
                className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl"
                style={{ background: `color-mix(in srgb, ${c.color} 14%, transparent)`, color: c.color }}
              >
                <c.icon className="h-4.5 w-4.5" />
              </div>
              <p className="font-display text-sm font-semibold">{c.name}</p>
              <p className="mt-0.5 text-xs text-ink-faint">{c.blurb}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
