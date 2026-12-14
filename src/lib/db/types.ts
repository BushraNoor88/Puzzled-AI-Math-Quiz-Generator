import { Quiz } from "@/types/quiz";

/**
 * Every place in the app that persists a quiz talks to this interface, never
 * to localStorage or Prisma directly. `local-storage-adapter.ts` implements
 * it for the zero-backend demo experience; `prisma-adapter.ts` implements it
 * for production once DATABASE_URL is configured. Swapping is a one-line
 * change in `index.ts`.
 */
export interface QuizRepository {
  list(ownerId: string): Promise<Quiz[]>;
  get(id: string): Promise<Quiz | null>;
  save(quiz: Quiz): Promise<Quiz>;
  remove(id: string): Promise<void>;
  duplicate(id: string): Promise<Quiz>;
}
