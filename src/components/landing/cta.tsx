import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Cta() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-ink px-8 py-16 text-center text-paper">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
          aria-hidden="true"
        />
        <h2 className="relative font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Your next worksheet is one seed away.
        </h2>
        <p className="relative mx-auto mt-3 max-w-md text-paper/70">
          Set your parameters once. Generate as many original quizzes as you need.
        </p>
        <Button size="lg" variant="primary" className="relative mt-8" asChild>
          <Link href="/generate">
            Start generating <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
