"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DashboardEmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-3xl border border-dashed border-border p-16 text-center"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: `radial-gradient(40% 60% at 50% 0%, color-mix(in srgb, var(--indigo) 12%, transparent), transparent)`,
        }}
      />
      <div className="relative">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-soft text-indigo-deep">
          <Sparkles className="h-7 w-7" />
        </div>
        <h3 className="font-display text-2xl font-semibold tracking-tight">Let&apos;s generate your first worksheet</h3>
        <p className="mx-auto mt-2 max-w-sm text-ink-soft">
          Choose a category and difficulty, and let AI create something unique — ready to save and export in under a minute.
        </p>
        <Button size="lg" variant="primary" className="mt-7" asChild>
          <Link href="/generate">
            Generate a quiz <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </motion.div>
  );
}
