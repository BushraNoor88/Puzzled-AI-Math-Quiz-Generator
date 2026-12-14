"use client";

import { motion } from "framer-motion";
import { FileText, ListChecks, Download, Flame, Heart, Gauge } from "lucide-react";
import { AnimatedCounter } from "./animated-counter";
import { Sparkline } from "./sparkline";
import { DashboardStats } from "@/lib/dashboard-stats";

const gradients = {
  indigo: "from-indigo/15 via-indigo/5 to-transparent",
  amber: "from-amber/20 via-amber/5 to-transparent",
  green: "from-green/20 via-green/5 to-transparent",
};

export function StatsGrid({ stats }: { stats: DashboardStats }) {
  const cards = [
    {
      label: "Worksheets generated",
      value: stats.worksheetsGenerated,
      icon: FileText,
      grad: gradients.indigo,
      iconColor: "text-indigo",
      chart: <Sparkline data={stats.last7Days} color="var(--indigo)" />,
    },
    {
      label: "Questions generated",
      value: stats.questionsGenerated,
      icon: ListChecks,
      grad: gradients.amber,
      iconColor: "text-amber",
      chart: <Sparkline data={stats.last7Days.map((n) => n * 8)} color="var(--amber)" />,
    },
    {
      label: "Documents downloaded",
      value: stats.documentsDownloaded,
      icon: Download,
      grad: gradients.green,
      iconColor: "text-green",
      chart: <Sparkline data={stats.last7Days} color="var(--green)" />,
    },
  ];

  const textCards = [
    { label: "Current streak", value: `${stats.currentStreak} ${stats.currentStreak === 1 ? "day" : "days"}`, icon: Flame, iconColor: "text-amber" },
    { label: "Favorite category", value: stats.favoriteCategory, icon: Heart, iconColor: "text-indigo" },
    { label: "Typical difficulty", value: stats.averageDifficulty, icon: Gauge, iconColor: "text-green" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06, duration: 0.4 }}
          whileHover={{ y: -3 }}
          className={`relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${c.grad} bg-paper-raised p-5 shadow-sm transition-shadow hover:shadow-md`}
        >
          <div className="mb-4 flex items-center justify-between">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-paper-raised ${c.iconColor}`}>
              <c.icon className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="font-display text-3xl font-semibold tracking-tight">
            <AnimatedCounter value={c.value} />
          </div>
          <div className="mt-1 text-sm text-ink-soft">{c.label}</div>
          <div className="mt-3">{c.chart}</div>
        </motion.div>
      ))}

      {textCards.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: (i + 3) * 0.06, duration: 0.4 }}
          whileHover={{ y: -3 }}
          className="flex items-center gap-4 rounded-2xl border border-border bg-paper-raised p-5 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-soft ${c.iconColor}`}>
            <c.icon className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-xl font-semibold capitalize">{c.value}</div>
            <div className="text-sm text-ink-soft">{c.label}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
