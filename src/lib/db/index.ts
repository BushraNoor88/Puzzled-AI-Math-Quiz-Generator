import { QuizRepository } from "./types";
import { LocalStorageQuizRepository } from "./local-storage-adapter";

/**
 * Client components import this. It currently always returns the
 * localStorage adapter so the Dashboard works with zero backend. Once auth +
 * Postgres are wired up, point this at API calls to `/api/quiz/*` (which
 * already use `PrismaQuizRepository` server-side) instead.
 */
export function getQuizRepository(): QuizRepository {
  return new LocalStorageQuizRepository();
}

export type { QuizRepository } from "./types";
