import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const sample = [
  {
    q: "A rectangle has length 14 cm and width 9 cm. What is its perimeter?",
    tag: "Geometry",
    marks: 2,
  },
  {
    q: "What is the next number in the sequence: 3, 7, 15, 31, __?",
    tag: "Sequence Problems",
    marks: 3,
  },
  {
    q: "Solve for x: 5x − 12 = 33",
    tag: "Algebra",
    marks: 2,
  },
];

export function SamplePreview() {
  return (
    <section id="sample" className="border-t border-border bg-paper-raised/40 py-20">
      <div className="mx-auto max-w-3xl px-6">
        <div className="mb-8 text-center">
          <h2 className="font-display text-3xl font-semibold tracking-tight">A quiz, moments after generating</h2>
          <p className="mt-3 text-ink-soft">Medium difficulty · Middle School · Mixed categories</p>
        </div>
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Mixed Practice Set — Sample</CardTitle>
            <Badge>10 questions · 22 marks</Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            {sample.map((item, i) => (
              <div key={i} className="rounded-xl border border-border p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono-num text-xs text-ink-faint">Q{i + 1}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{item.tag}</Badge>
                    <Badge variant="amber">{item.marks} marks</Badge>
                  </div>
                </div>
                <p className="text-sm text-ink">{item.q}</p>
              </div>
            ))}
            <p className="text-center text-xs text-ink-faint">…and 7 more, plus hints, full solutions, and an answer key.</p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
