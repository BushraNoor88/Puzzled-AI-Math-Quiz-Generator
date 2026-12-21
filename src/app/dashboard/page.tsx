"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, PlusCircle } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { QuizCard } from "@/components/dashboard/quiz-card";
import { ShareDialog } from "@/components/dashboard/share-dialog";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { StatsGrid } from "@/components/dashboard/stats-grid";
import { ActivityTimeline } from "@/components/dashboard/activity-timeline";
import { TrendingCategories } from "@/components/dashboard/trending-categories";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";
import { getQuizRepository } from "@/lib/db";
import { computeDashboardStats } from "@/lib/dashboard-stats";
import { useAuth } from "@/lib/auth/auth-context";
import { useQuizStore } from "@/store/quiz-store";
import { useToast } from "@/components/ui/use-toast";
import { Quiz, Difficulty } from "@/types/quiz";
import { sanitizeQuiz } from "@/lib/sanitize-math-text";

const DIFFICULTY_FILTERS: (Difficulty | "All")[] = ["All", "Easy", "Medium", "Hard", "Expert", "Olympiad"];

export default function DashboardPage() {
  const { user } = useAuth();
  const { setCurrentQuiz } = useQuizStore();
  const { toast } = useToast();
  const router = useRouter();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [query, setQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "All">("All");
  const [loading, setLoading] = useState(true);
  const [shareQuiz, setShareQuiz] = useState<Quiz | null>(null);

  const repo = useMemo(() => getQuizRepository(), []);
  const ownerId = user?.id ?? "anonymous";

  useEffect(() => {
    repo.list(ownerId).then((q) => {
      setQuizzes(q);
      setLoading(false);
    });
  }, [repo, ownerId]);

  const stats = useMemo(() => computeDashboardStats(quizzes, ownerId), [quizzes, ownerId]);

  const filtered = quizzes.filter((q) => {
    const matchesQuery = q.quizTitle.toLowerCase().includes(query.toLowerCase());
    const matchesDifficulty = difficultyFilter === "All" || q.difficulty === difficultyFilter;
    return matchesQuery && matchesDifficulty;
  });

  async function refresh() {
    setQuizzes(await repo.list(ownerId));
  }

  async function handleDuplicate(id: string) {
    await repo.duplicate(id);
    await refresh();
    toast({ title: "Duplicated", description: "A copy was added to your dashboard." });
  }

  async function handleDelete(id: string) {
    await repo.remove(id);
    await refresh();
    toast({ title: "Deleted", description: "The quiz was removed." });
  }

  function handleShare(quiz: Quiz) {
    if (!user) {
      toast({ title: "Sign in to share", description: "Quizzes are shared from your account. Please log in first.", variant: "destructive" });
      return;
    }
    setShareQuiz(quiz);
  }

  function handleEdit(quiz: Quiz) {
    setCurrentQuiz(sanitizeQuiz(quiz));
    router.push("/generate");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-paper">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <DashboardHero userName={user?.name ?? "there"} />

          {!loading && quizzes.length > 0 && (
            <div className="mb-10">
              <StatsGrid stats={stats} />
            </div>
          )}

          <div className="mb-10 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <TrendingCategories />
            </div>
            {!loading && quizzes.length > 0 && (
              <div className="lg:col-span-1">
                <ActivityTimeline quizzes={quizzes} />
              </div>
            )}
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight">Your worksheets</h2>
              <p className="text-sm text-ink-soft">{quizzes.length} saved</p>
            </div>
            <Button variant="primary" asChild>
              <Link href="/generate">
                <PlusCircle className="h-4 w-4" /> New quiz
              </Link>
            </Button>
          </div>

          {quizzes.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-3">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <Input placeholder="Search quizzes…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
              </div>
              <Select value={difficultyFilter} onValueChange={(v) => setDifficultyFilter(v as Difficulty | "All")}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DIFFICULTY_FILTERS.map((d) => (
                    <SelectItem key={d} value={d}>{d === "All" ? "All difficulties" : d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-56 animate-pulse rounded-2xl border border-border bg-paper-raised" />
              ))}
            </div>
          ) : quizzes.length === 0 ? (
            <DashboardEmptyState />
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-16 text-center text-ink-faint">
              No quizzes match your search.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((q) => (
                <QuizCard
                  key={q.id}
                  quiz={q}
                  onDuplicate={() => handleDuplicate(q.id)}
                  onDelete={() => handleDelete(q.id)}
                  onEdit={() => handleEdit(q)}
                  onShare={() => handleShare(q)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
      <ShareDialog quiz={shareQuiz} onClose={() => setShareQuiz(null)} />
    </div>
  );
}
