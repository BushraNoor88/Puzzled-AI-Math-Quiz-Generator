"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/auth-context";
import { formatDuration, listMyAttempts } from "@/lib/student-api";
import { sanitizeMathText } from "@/lib/sanitize-math-text";
import type { AttemptSummary } from "@/types/student";

export default function MyResultsPage() {
  const { user, loading: authLoading } = useAuth();
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading || !user) return;
    let cancelled = false;
    listMyAttempts()
      .then((a) => !cancelled && setAttempts(a))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load your results."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const average = attempts.length ? Math.round((attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) * 10) / 10 : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-paper">
        <div className="mx-auto max-w-4xl px-6 py-10">
          <h1 className="font-display text-3xl font-semibold tracking-tight">My results</h1>
          <p className="mb-8 mt-1 text-ink-soft">Quizzes you took with a link from your teacher while signed in.</p>

          {!authLoading && !user && (
            <Card>
              <CardContent className="space-y-3 p-8 text-center">
                <p className="text-ink-soft">Please sign in to see your quiz history.</p>
                <Button variant="primary" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {user && loading && (
            <div className="flex items-center justify-center gap-2 py-24 text-ink-soft">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading…
            </div>
          )}

          {user && !loading && error && <p className="rounded-lg border border-red/30 bg-red-soft px-4 py-3 text-sm text-red">{error}</p>}

          {user && !loading && !error && attempts.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border p-16 text-center text-ink-soft">
              Nothing here yet. Open a quiz link from your teacher while signed in and your result will be saved here.
            </div>
          )}

          {user && !loading && attempts.length > 0 && (
            <>
              <p className="mb-4 text-sm text-ink-soft">
                {attempts.length} quiz{attempts.length === 1 ? "" : "zes"} taken · average <span className="font-semibold text-ink">{average}%</span>
              </p>
              <div className="space-y-3">
                {attempts.map((a) => (
                  <Card key={a.id}>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
                      <div>
                        <p className="font-medium">{sanitizeMathText(a.quizTitle)}</p>
                        <p className="text-xs text-ink-faint">
                          {new Date(a.submittedAt).toLocaleString()} · {formatDuration(a.timeTakenSeconds)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="amber">
                          {a.score}/{a.totalMarks}
                        </Badge>
                        <Badge variant={a.percentage >= 50 ? "green" : "red"}>
                          {a.percentage}% · {a.grade}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
