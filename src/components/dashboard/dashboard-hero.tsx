"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Wand2, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingWorksheets } from "./floating-worksheets";

export function DashboardHero({ userName }: { userName: string }) {
  return (
    <div className="relative mb-10 overflow-hidden rounded-3xl border border-border">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(45% 60% at 15% 10%, color-mix(in srgb, var(--indigo) 30%, transparent), transparent),
            radial-gradient(40% 55% at 90% 20%, color-mix(in srgb, var(--amber) 28%, transparent), transparent),
            radial-gradient(45% 60% at 75% 90%, color-mix(in srgb, var(--green) 22%, transparent), transparent)
          `,
        }}
      />
      <div className="graph-paper absolute inset-0 opacity-40" />

      <div className="relative grid gap-8 px-8 py-14 md:grid-cols-2 md:items-center md:px-12">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <p className="mb-2 text-sm font-medium text-ink-soft">Welcome back, {userName}</p>
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            Generate infinite{" "}
            <span className="bg-gradient-to-r from-indigo via-indigo-deep to-amber bg-clip-text text-transparent">
              AI math worksheets
            </span>
          </h1>
          <p className="mt-4 max-w-md text-ink-soft">
            Every worksheet is uniquely generated. Choose a topic, set the difficulty, and export a
            beautifully formatted PDF — never the same questions twice.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button size="lg" variant="primary" asChild>
              <Link href="/generate">
                <Wand2 className="h-4 w-4" /> Generate worksheet
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#categories">
                <LayoutGrid className="h-4 w-4" /> Browse categories
              </Link>
            </Button>
          </div>
        </motion.div>

        <div className="flex justify-center md:justify-end">
          <FloatingWorksheets />
        </div>
      </div>
    </div>
  );
}
