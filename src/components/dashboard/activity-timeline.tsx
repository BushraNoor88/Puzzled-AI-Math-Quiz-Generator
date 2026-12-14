"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Quiz } from "@/types/quiz";

function groupLabel(date: Date) {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

export function ActivityTimeline({ quizzes }: { quizzes: Quiz[] }) {
  const sorted = [...quizzes].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 12);

  const groups = new Map<string, Quiz[]>();
  sorted.forEach((q) => {
    const label = groupLabel(new Date(q.createdAt));
    groups.set(label, [...(groups.get(label) ?? []), q]);
  });

  if (sorted.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {[...groups.entries()].map(([label, items]) => (
          <div key={label}>
            <div className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</div>
            <div className="space-y-3">
              {items.map((q, i) => (
                <motion.div
                  key={q.id}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-3 rounded-xl border border-border p-3"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-soft text-indigo-deep">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">Generated &ldquo;{q.quizTitle}&rdquo;</p>
                    <p className="text-xs text-ink-faint">
                      {new Date(q.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    </p>
                  </div>
                  <Badge variant="outline">{q.difficulty}</Badge>
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
