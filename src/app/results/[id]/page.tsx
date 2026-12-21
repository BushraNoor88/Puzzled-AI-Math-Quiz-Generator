"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ChevronDown, ChevronRight, Loader2, Share2, Trash2, XCircle } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShareDialog } from "@/components/dashboard/share-dialog";
import { useToast } from "@/components/ui/use-toast";
import { getQuizRepository } from "@/lib/db";
import { deleteAttempt, formatDuration, getAttempt, listAttempts } from "@/lib/student-api";
import { sanitizeMathText } from "@/lib/sanitize-math-text";
import type { Quiz } from "@/types/quiz";
import type { AttemptDetail, AttemptStats, AttemptSummary } from "@/types/student";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-xs uppercase tracking-wide text-ink-faint">{label}</p>
        <p className="mt-1 font-display text-3xl font-semibold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [stats, setStats] = useState<AttemptStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Record<string, AttemptDetail>>({});
  const [showShare, setShowShare] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getQuizRepository().get(id), listAttempts(id)])
      .then(([q, data]) => {
        if (cancelled) return;
        setQuiz(q);
        setAttempts(data.attempts);
        setStats(data.stats);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load results.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  async function toggle(attemptId: string) {
    if (openId === attemptId) {
      setOpenId(null);
      return;
    }
    setOpenId(attemptId);
    if (!detail[attemptId]) {
      try {
        const d = await getAttempt(id, attemptId);
        setDetail((prev) => ({ ...prev, [attemptId]: d }));
      } catch (err) {
        toast({ title: "Could not load the answers", description: err instanceof Error ? err.message : "", variant: "destructive" });
      }
    }
  }

  async function remove(attemptId: string) {
    try {
      await deleteAttempt(id, attemptId);
      toast({ title: "Result deleted" });
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast({ title: "Could not delete", description: err instanceof Error ? err.message : "", variant: "destructive" });
    }
  }

  const title = useMemo(() => (quiz ? sanitizeMathText(quiz.quizTitle) : "Results"), [quiz]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-paper">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <Button variant="ghost" size="sm" asChild className="mb-4">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </Link>
          </Button>

          <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-ink-soft">Student results</p>
              <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
            </div>
            {quiz && (
              <Button variant="primary" onClick={() => setShowShare(true)}>
                <Share2 className="h-4 w-4" /> Student link
              </Button>
            )}
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-2 py-24 text-ink-soft">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading results…
            </div>
          )}

          {!loading && error && (
            <Card>
              <CardContent className="space-y-3 p-8 text-center">
                <p className="text-ink-soft">{error}</p>
                <Button variant="outline" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {!loading && !error && stats && (
            <>
              <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Submissions" value={String(stats.count)} />
                <Stat label="Class average" value={`${stats.averagePercentage}%`} />
                <Stat label="Highest" value={`${stats.highestPercentage}%`} />
                <Stat label="Pass rate (≥ 50%)" value={`${stats.passRate}%`} />
              </div>

              {attempts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-16 text-center text-ink-soft">
                  No student has submitted this quiz yet. Share the link and results will appear here.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border bg-paper-raised">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-ink-faint">
                      <tr>
                        <th className="w-8 p-3" />
                        <th className="p-3">Student</th>
                        <th className="p-3">Score</th>
                        <th className="p-3">%</th>
                        <th className="p-3">Grade</th>
                        <th className="p-3">Time</th>
                        <th className="p-3">Submitted</th>
                        <th className="w-10 p-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {attempts.map((a) => {
                        const open = openId === a.id;
                        const d = detail[a.id];
                        return (
                          <Fragment key={a.id}>
                            <tr className="cursor-pointer border-b border-border last:border-0 hover:bg-paper" onClick={() => void toggle(a.id)}>
                              <td className="p-3 text-ink-faint">{open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</td>
                              <td className="p-3 font-medium">{a.studentName}</td>
                              <td className="p-3 font-mono-num">
                                {a.score}/{a.totalMarks}
                              </td>
                              <td className="p-3 font-mono-num">{a.percentage}%</td>
                              <td className="p-3">
                                <Badge variant={a.percentage >= 50 ? "green" : "red"}>{a.grade}</Badge>
                              </td>
                              <td className="p-3 text-ink-soft">{formatDuration(a.timeTakenSeconds)}</td>
                              <td className="p-3 text-ink-soft">{new Date(a.submittedAt).toLocaleString()}</td>
                              <td className="p-3">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Delete ${a.studentName}'s result`}
                                  className="h-8 w-8 text-red hover:bg-red-soft"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void remove(a.id);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </td>
                            </tr>
                            {open && (
                              <tr className="border-b border-border bg-paper">
                                <td colSpan={8} className="p-4">
                                  {!d ? (
                                    <p className="text-ink-soft">Loading answers…</p>
                                  ) : (
                                    <ul className="space-y-3">
                                      {d.results.map((r, i) => (
                                        <li key={r.questionId} className="flex items-start gap-2">
                                          {r.correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red" />}
                                          <div>
                                            <p>
                                              <span className="mr-1 font-mono-num text-ink-faint">{i + 1}.</span>
                                              {sanitizeMathText(r.question)}
                                            </p>
                                            <p className="text-xs text-ink-soft">
                                              Answered: <span className="font-medium">{r.answered ? sanitizeMathText(r.studentAnswer) : "(blank)"}</span>
                                              {!r.correct && (
                                                <>
                                                  {" "}
                                                  · Correct: <span className="font-medium">{sanitizeMathText(r.correctAnswer)}</span>
                                                </>
                                              )}{" "}
                                              · {r.marksAwarded}/{r.marks}
                                            </p>
                                          </div>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
      <ShareDialog quiz={showShare ? quiz : null} onClose={() => setShowShare(false)} />
    </div>
  );
}
