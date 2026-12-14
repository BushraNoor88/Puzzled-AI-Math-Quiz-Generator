import { Wand2, FileDown, LayoutGrid, ShieldCheck, Gauge, Palette } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const features = [
  {
    icon: Wand2,
    title: "Original by construction",
    description: "Every generation uses a fresh random seed, so questions, numbers, and phrasing never repeat.",
  },
  {
    icon: ShieldCheck,
    title: "Validated, not just generated",
    description: "Answers are schema-checked and cross-verified against options before a quiz ever reaches you.",
  },
  {
    icon: LayoutGrid,
    title: "13 puzzle categories",
    description: "Arithmetic to Olympiad-level number theory — mix categories or focus on just one.",
  },
  {
    icon: FileDown,
    title: "Print-ready PDFs",
    description: "Cover page, answer key, and full solutions, in Minimal, Academic, Modern, or Exam Style.",
  },
  {
    icon: Gauge,
    title: "Built for the classroom",
    description: "Timers, mark totals, and age-appropriate phrasing from Kids through Adult learners.",
  },
  {
    icon: Palette,
    title: "Editable before you export",
    description: "Tweak any question, option, or answer in the live preview before generating the worksheet.",
  },
];

export function Features() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="mb-12 max-w-lg">
        <h2 className="font-display text-3xl font-semibold tracking-tight">Everything a worksheet needs, nothing it doesn't.</h2>
        <p className="mt-3 text-ink-soft">Built for teachers, tutors, and anyone who's tired of reusing the same ten problems.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title} className="transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-soft text-indigo-deep">
                <f.icon className="h-5 w-5" />
              </div>
              <CardTitle>{f.title}</CardTitle>
              <CardDescription>{f.description}</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        ))}
      </div>
    </section>
  );
}
