import { create } from "zustand";
import { Quiz, QuizGenerationSettings } from "@/types/quiz";

export const DEFAULT_SETTINGS: QuizGenerationSettings = {
  difficulty: "Medium",
  numQuestions: 10,
  ageGroup: "Middle School",
  categories: ["Arithmetic"],
  questionType: "Mixed",
  timeLimit: "30 min",
  theme: "Modern",
  language: "English",
  customInstructions: "",
};

interface QuizStoreState {
  settings: QuizGenerationSettings;
  setSettings: (patch: Partial<QuizGenerationSettings>) => void;
  toggleCategory: (category: QuizGenerationSettings["categories"][number]) => void;

  currentQuiz: Quiz | null;
  setCurrentQuiz: (quiz: Quiz | null) => void;
  updateQuestion: (id: string, patch: Partial<Quiz["questions"][number]>) => void;

  isGenerating: boolean;
  setIsGenerating: (v: boolean) => void;
  generationError: string | null;
  setGenerationError: (v: string | null) => void;

  /**
   * Wipes any quiz content and in-flight generation state. Called whenever
   * the signed-in identity changes (sign-out, or switching accounts in the
   * same tab) — see src/components/layout/session-guard.tsx. Without this,
   * `currentQuiz` (Zustand's in-memory store, unrelated to Clerk's auth
   * state) would keep showing the previous user's quiz on /generate to
   * whoever looks at the screen next, signed in or not.
   */
  clearSession: () => void;
}

export const useQuizStore = create<QuizStoreState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  setSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
  toggleCategory: (category) => {
    const current = get().settings.categories;
    const next = current.includes(category)
      ? current.filter((c) => c !== category)
      : [...current, category];
    set({ settings: { ...get().settings, categories: next.length ? next : [category] } });
  },

  currentQuiz: null,
  setCurrentQuiz: (quiz) => set({ currentQuiz: quiz }),
  updateQuestion: (id, patch) => {
    const quiz = get().currentQuiz;
    if (!quiz) return;
    set({
      currentQuiz: {
        ...quiz,
        questions: quiz.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
      },
    });
  },

  isGenerating: false,
  setIsGenerating: (v) => set({ isGenerating: v }),
  generationError: null,
  setGenerationError: (v) => set({ generationError: v }),

  clearSession: () => set({ currentQuiz: null, isGenerating: false, generationError: null }),
}));
