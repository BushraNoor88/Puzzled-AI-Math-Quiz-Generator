import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PuzzleStack } from "./puzzle-stack";
import { HeroBackground } from "./hero-background";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <HeroBackground />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-paper-raised/80 px-3 py-1 text-xs font-medium text-ink-soft backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber" />
            No two quizzes are ever the same
          </div>
          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            A math worksheet the AI writes fresh,{" "}
            <span className="bg-gradient-to-r from-indigo via-indigo-deep to-amber bg-clip-text text-transparent">
              every single time.
            </span>
          </h1>
          <p className="mt-5 max-w-md text-base text-ink-soft">
            Pick a difficulty, an age group, and a category. Puzzled generates
            original questions, worked solutions, and hints — then exports a
            print-ready worksheet in seconds.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" variant="primary" asChild>
              <Link href="/generate">
                Generate a quiz <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#sample">See a sample</Link>
            </Button>
          </div>
          <div className="mt-10 flex items-center gap-6 text-sm text-ink-faint">
            <div>
              <div className="font-display text-2xl text-ink">13</div>
              puzzle categories
            </div>
            <div className="h-8 w-px bg-border" />
            <div>
              <div className="font-display text-2xl text-ink">5</div>
              difficulty tiers
            </div>
            <div className="h-8 w-px bg-border" />
            <div>
              <div className="font-display text-2xl text-ink">4</div>
              PDF templates
            </div>
          </div>
        </div>

        <div className="flex justify-center md:justify-end">
          <PuzzleStack />
        </div>
      </div>
    </section>
  );
}
