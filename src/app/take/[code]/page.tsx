"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Clock, Lightbulb, Loader2, XCircle } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { VisualPuzzle } from "@/components/quiz/visual-puzzle";
import { sanitizeMathText } from "@/lib/sanitize-math-text";
import { formatDuration, getSharedQuiz, submitAttempt } from "@/lib/student-api";
import { SECTION_BLURBS } from "@/types/quiz";
import type { AttemptDetail, SharedQuiz } from "@/types/student";

type Phase = "loading" | "error" | "intro" | "taking" | "done";

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TakeQuizPage() {
  const { code } = useParams<{ code: string }>();

  const [phase, setPhase] = useState<Phase>("loading");
  const [quiz, setQuiz] = useState<SharedQuiz | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<AttemptDetail | null>(null);

  const startedAt = useRef(0);
  const answersRef = useRef(answers);
  const nameRef = useRef(name);
  const submittingRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
    nameRef.current = name;
  }, [answers, name]);

  useEffect(() => {
    let cancelled = false;
    getSharedQuiz(code)
      .then((q) => {
        if (cancelled) return;
        setQuiz(q);
        setPhase("intro");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not open this quiz.");
        setPhase("error");
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const submit = useCallback(async () => {
    if (!quiz || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      const attempt = await submitAttempt(code, {
        studentName: nameRef.current.trim(),
        answers: Object.entries(answersRef.current).map(([questionId, answer]) => ({ questionId, answer })),
        timeTakenSeconds: Math.round((Date.now() - startedAt.current) / 1000),
      });
      setResult(attempt);
      setPhase("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not submit. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [quiz, code]);

  // countdown (only if the teacher set a time limit); auto-submits at 0
  useEffect(() => {
    if (phase !== "taking" || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      void submit();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => (s === null ? s : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft, submit]);

  function start() {
    if (!quiz || !name.trim()) return;
    startedAt.current = Date.now();
    setSecondsLeft(quiz.timeLimitMinutes ? quiz.timeLimitMinutes * 60 : null);
    setPhase("taking");
    window.scrollTo({ top: 0 });
  }

  function retry() {
    setAnswers({});
    setHints({});
    setResult(null);
    setSubmitError("");
    setPhase("intro");
  }

  const answered = useMemo(() => Object.values(answers).filter((a) => a.trim()).length, [answers]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-paper">
        <div className="mx-auto max-w-3xl px-6 py-10">
          {phase === "loading" && (
            <div className="flex items-center justify-center gap-2 py-24 text-ink-soft">
              <Loader2 className="h-5 w-5 animate-spin" /> Opening quiz…
            </div>
          )}

          {phase === "error" && (
            <Card>
              <CardHeader>
                <CardTitle>This quiz is not available</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-ink-soft">{error}</p>
                <Button variant="outline" asChild>
                  <Link href="/">Go to the home page</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {phase === "intro" && quiz && (
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-2xl">{sanitizeMathText(quiz.quizTitle)}</CardTitle>
                  <Badge variant="outline">{quiz.difficulty}</Badge>
                </div>
                <p className="text-sm text-ink-soft">{sanitizeMathText(quiz.instructions)}</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  <Badge>{quiz.questions.length} questions</Badge>
                  <Badge variant="amber">{quiz.totalMarks} marks</Badge>
                  <Badge variant="outline">{quiz.timeLimitMinutes ? `${quiz.timeLimitMinutes} min limit` : quiz.estimatedTotalTime}</Badge>
                </div>
                <div className="space-y-2">
                  <label htmlFor="student-name" className="text-sm font-medium">
                    Your name
                  </label>
                  <Input
                    id="student-name"
                    placeholder="e.g. Sara Khan"
                    value={name}
                    maxLength={80}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && start()}
                  />
                </div>
                {quiz.timeLimitMinutes && (
                  <p className="text-xs text-ink-faint">The timer starts when you press Start and the quiz is submitted automatically when time runs out.</p>
                )}
                <Button variant="primary" size="lg" disabled={!name.trim()} onClick={start}>
                  Start quiz
                </Button>
              </CardContent>
            </Card>
          )}

          {phase === "taking" && quiz && (
            <div className="space-y-6">
              <div className="sticky top-16 z-30 -mx-2 flex items-center justify-between gap-3 rounded-xl border border-border bg-paper/95 px-4 py-3 backdrop-blur">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{sanitizeMathText(quiz.quizTitle)}</p>
                  <p className="text-xs text-ink-faint">
                    {name.trim()} · {answered}/{quiz.questions.length} answered
                  </p>
                </div>
                {secondsLeft !== null && (
                  <Badge variant={secondsLeft <= 60 ? "red" : "outline"} className="gap-1 text-sm">
                    <Clock className="h-3.5 w-3.5" /> {formatClock(Math.max(secondsLeft, 0))}
                  </Badge>
                )}
              </div>

              {quiz.questions.map((q, i) => {
                const showSection = i === 0 || quiz.questions[i - 1].section !== q.section;
                const isMcq = q.options.length > 0;
                return (
                  <div key={q.id}>
                    {showSection && (
                      <div className="mb-3 mt-2">
                        <h2 className="font-display text-lg font-semibold">{q.section}</h2>
                        <p className="text-xs text-ink-faint">{SECTION_BLURBS[q.section]}</p>
                      </div>
                    )}
                    <Card>
                      <CardContent className="space-y-4 p-6">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-medium leading-relaxed">
                            <span className="mr-2 font-mono-num text-ink-faint">{i + 1}.</span>
                            {sanitizeMathText(q.question)}
                          </p>
                          <Badge variant="amber" className="shrink-0">
                            {q.marks} {q.marks === 1 ? "mark" : "marks"}
                          </Badge>
                        </div>

                        {q.visual && <VisualPuzzle visual={q.visual} />}

                        {isMcq ? (
                          <div role="radiogroup" aria-label={`Question ${i + 1} options`} className="grid gap-2 sm:grid-cols-2">
                            {q.options.map((opt) => {
                              const selected = answers[q.id] === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                                  className={`rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${
                                    selected ? "border-indigo bg-indigo-soft font-medium text-indigo-deep" : "border-border bg-paper hover:bg-paper-raised"
                                  }`}
                                >
                                  {sanitizeMathText(opt)}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <Input
                            aria-label={`Answer to question ${i + 1}`}
                            placeholder="Type your answer"
                            maxLength={500}
                            value={answers[q.id] ?? ""}
                            onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                          />
                        )}

                        {q.hint && (
                          <div>
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo hover:underline"
                              onClick={() => setHints((h) => ({ ...h, [q.id]: !h[q.id] }))}
                            >
                              <Lightbulb className="h-3.5 w-3.5" /> {hints[q.id] ? "Hide hint" : "Show hint"}
                            </button>
                            {hints[q.id] && <p className="mt-1 text-sm text-ink-soft">{sanitizeMathText(q.hint)}</p>}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
              })}

              {submitError && <p className="rounded-lg border border-red/30 bg-red-soft px-4 py-3 text-sm text-red">{submitError}</p>}

              <div className="flex items-center justify-between gap-3 pb-6">
                <p className="text-sm text-ink-soft">
                  {answered < quiz.questions.length ? `${quiz.questions.length - answered} question(s) still unanswered.` : "All questions answered."}
                </p>
                <Button variant="primary" size="lg" disabled={submitting} onClick={() => void submit()}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                    </>
                  ) : (
                    "Submit answers"
                  )}
                </Button>
              </div>
            </div>
          )}

          {phase === "done" && result && (
            <div className="space-y-6">
              <Card>
                <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
                  <p className="text-sm text-ink-soft">Well done, {result.studentName}!</p>
                  <p className="font-display text-6xl font-semibold tracking-tight">{result.percentage}%</p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Badge variant={result.percentage >= 50 ? "green" : "red"} className="text-sm">
                      Grade {result.grade}
                    </Badge>
                    <Badge variant="amber" className="text-sm">
                      {result.score} / {result.totalMarks} marks
                    </Badge>
                    <Badge variant="outline" className="text-sm">
                      {result.correctCount}/{result.questionCount} correct
                    </Badge>
                    <Badge variant="outline" className="text-sm">
                      {formatDuration(result.timeTakenSeconds)}
                    </Badge>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <Button variant="outline" onClick={retry}>
                      Try again
                    </Button>
                    <Button variant="ghost" asChild>
                      <Link href="/">Home</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <h2 className="font-display text-xl font-semibold">Review your answers</h2>
              {result.results.map((r, i) => (
                <Card key={r.questionId} className={r.correct ? "border-green/40" : "border-red/40"}>
                  <CardContent className="space-y-3 p-6">
                    <div className="flex items-start gap-3">
                      {r.correct ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red" />}
                      <div className="flex-1">
                        <p className="font-medium leading-relaxed">
                          <span className="mr-2 font-mono-num text-ink-faint">{i + 1}.</span>
                          {sanitizeMathText(r.question)}
                        </p>
                      </div>
                      <Badge variant={r.correct ? "green" : "red"}>
                        {r.marksAwarded}/{r.marks}
                      </Badge>
                    </div>
                    <div className="grid gap-1 pl-8 text-sm">
                      <p>
                        <span className="text-ink-faint">Your answer: </span>
                        <span className={r.correct ? "font-medium text-green" : "font-medium text-red"}>
                          {r.answered ? sanitizeMathText(r.studentAnswer) : "(not answered)"}
                        </span>
                      </p>
                      {!r.correct && (
                        <p>
                          <span className="text-ink-faint">Correct answer: </span>
                          <span className="font-medium">{sanitizeMathText(r.correctAnswer)}</span>
                        </p>
                      )}
                      {r.solution && <p className="mt-1 text-ink-soft">{sanitizeMathText(r.solution)}</p>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
