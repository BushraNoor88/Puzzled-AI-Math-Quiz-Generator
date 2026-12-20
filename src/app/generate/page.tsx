"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { GeneratorForm } from "@/components/quiz/generator-form";
import { QuizPreview } from "@/components/quiz/quiz-preview";
import { QuizSkeleton } from "@/components/quiz/quiz-skeleton";
import { Button } from "@/components/ui/button";
import { useQuizStore } from "@/store/quiz-store";
import { API_URL, getAuthToken } from "@/lib/api-client";
import { GenerateQuizResponse, PuzzleCategory } from "@/types/quiz";
import { sanitizeQuiz } from "@/lib/sanitize-math-text";

function GeneratePageInner() {
  const { settings, setSettings, currentQuiz, setCurrentQuiz, isGenerating, setIsGenerating, generationError, setGenerationError } =
    useQuizStore();
  const [attempt, setAttempt] = useState(0);
  const searchParams = useSearchParams();

  useEffect(() => {
    const category = searchParams.get("category") as PuzzleCategory | null;
    if (category) setSettings({ categories: [category] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function handleGenerate() {
    setIsGenerating(true);
    setGenerationError(null);
    setCurrentQuiz(null);

    try {
      // Signed-in users send their Clerk token (so the backend can log their usage);
      // guests send none. The owner is never sent by the client: the backend derives it.
      const token = await getAuthToken();
      let res: Response;
      try {
        res = await fetch(`${API_URL}/api/v1/generations`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ settings }),
        });
      } catch {
        throw new Error("Cannot reach the server. Please check that the backend is running.");
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail ? `${data.error} ${data.detail}` : data.error ?? "Quiz generation failed.");
      }

      const { quiz } = data as GenerateQuizResponse;
      setCurrentQuiz(sanitizeQuiz(quiz));
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsGenerating(false);
      setAttempt((a) => a + 1);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-paper">
        <div className="mx-auto max-w-3xl px-6 py-12">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-semibold tracking-tight">Generate a quiz</h1>
            <p className="mt-2 text-ink-soft">Set your parameters, then let the model write an original set of questions.</p>
          </div>

          {!currentQuiz && !isGenerating && <GeneratorForm onGenerate={handleGenerate} />}

          {isGenerating && <QuizSkeleton />}

          {generationError && !isGenerating && (
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-red/30 bg-red-soft p-5 text-red">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4" /> {generationError}
              </div>
              <Button variant="destructive" size="sm" onClick={handleGenerate}>
                <RotateCcw className="h-4 w-4" /> Try again
              </Button>
            </div>
          )}

          {currentQuiz && !isGenerating && (
            <QuizPreview
              key={attempt}
              onRegenerate={() => {
                setCurrentQuiz(null);
                setGenerationError(null);
              }}
            />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense fallback={null}>
      <GeneratePageInner />
    </Suspense>
  );
}
