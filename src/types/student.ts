import type { Difficulty, PuzzleVisual, WorksheetSection } from "@/types/quiz";

/** A question as a student sees it: there is no answer and no solution until they submit. */
export interface StudentQuestion {
  id: string;
  question: string;
  options: string[];
  hint?: string;
  marks: number;
  difficulty: Difficulty;
  estimatedTime?: string;
  section: WorksheetSection;
  visual?: PuzzleVisual;
}

export interface SharedQuiz {
  quizTitle: string;
  instructions: string;
  difficulty: Difficulty;
  totalMarks: number;
  estimatedTotalTime: string;
  timeLimitMinutes?: number;
  questions: StudentQuestion[];
}

export interface QuestionResult {
  questionId: string;
  question: string;
  studentAnswer: string;
  correctAnswer: string;
  solution: string;
  answered: boolean;
  correct: boolean;
  marks: number;
  marksAwarded: number;
}

export interface AttemptSummary {
  id: string;
  quizId: string;
  quizTitle: string;
  studentName: string;
  score: number;
  totalMarks: number;
  percentage: number;
  grade: string;
  correctCount: number;
  questionCount: number;
  timeTakenSeconds?: number;
  submittedAt: string;
}

export interface AttemptDetail extends AttemptSummary {
  results: QuestionResult[];
}

export interface AttemptStats {
  count: number;
  averagePercentage: number;
  highestPercentage: number;
  lowestPercentage: number;
  passRate: number;
}

export interface ShareInfo {
  shareCode: string;
  active: boolean;
}
