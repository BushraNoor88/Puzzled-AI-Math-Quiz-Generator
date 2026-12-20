import { QuizRepository } from "./types";
import { ApiQuizRepository } from "./api-adapter";

/**
 * Client components import this. Signed-in users get the FastAPI/PostgreSQL
 * repository; guests transparently fall back to localStorage (see api-adapter.ts).
 */
export function getQuizRepository(): QuizRepository {
  return new ApiQuizRepository();
}

export type { QuizRepository } from "./types";
