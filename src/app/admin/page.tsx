"use client";

import { useEffect, useState } from "react";
import { Users, FileText, Zap, Activity } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getQuizRepository } from "@/lib/db";
import { useAuth } from "@/lib/auth/auth-context";

/**
 * Bonus admin panel. `quizzesGenerated` is read from the real local
 * repository; user count / API usage / token consumption are illustrative
 * placeholders — in production these come from `GenerationLog` rows
 * (see prisma/schema.prisma) aggregated with `prisma.generationLog.groupBy()`.
 */
export default function AdminPage() {
  const { user } = useAuth();
  const [quizCount, setQuizCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    getQuizRepository().list(user.id).then((qs) => setQuizCount(qs.length));
  }, [user]);

  const stats = [
    { label: "Total users", value: "1", icon: Users, hint: "This device only (demo mode)" },
    { label: "Quizzes generated", value: String(quizCount), icon: FileText, hint: "From local storage" },
    { label: "API calls (30d)", value: "—", icon: Zap, hint: "Wire up GenerationLog to populate" },
    { label: "Avg. generation time", value: "—", icon: Activity, hint: "Wire up GenerationLog to populate" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-paper">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h1 className="mb-2 font-display text-3xl font-semibold tracking-tight">Admin</h1>
          <p className="mb-8 text-ink-soft">
            Monitoring overview. This demo build reads what it can from local storage; connect{" "}
            <code className="rounded bg-indigo-soft px-1 py-0.5 text-indigo-deep">GenerationLog</code> in Postgres for
            real usage and token metrics.
          </p>

          <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <Card key={s.label}>
                <CardContent className="space-y-2 pt-6">
                  <div className="flex items-center justify-between">
                    <s.icon className="h-5 w-5 text-indigo" />
                  </div>
                  <div className="font-display text-3xl">{s.value}</div>
                  <div className="text-sm font-medium text-ink-soft">{s.label}</div>
                  <div className="text-xs text-ink-faint">{s.hint}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Wiring this up in production</CardTitle>
              <CardDescription>Three additions turn this into a real admin panel.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-ink-soft">
              <p>1. Log every generation attempt from <code>/api/quiz/generate</code> into the <code>GenerationLog</code> table (provider, model, token counts, success/failure).</p>
              <p>2. Add an <code>isAdmin</code> check (Clerk organization role, or the <code>Role</code> enum in the Prisma schema) guarding this route in middleware.</p>
              <p>3. Replace the placeholder cards with <code>prisma.generationLog.groupBy()</code> / <code>prisma.user.count()</code> queries called from a server component.</p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
