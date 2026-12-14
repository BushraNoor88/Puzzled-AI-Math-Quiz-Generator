import { Quiz } from "@/types/quiz";
import { QuizRepository } from "./types";
import { uid } from "@/lib/utils";

const STORAGE_KEY = "mathquiz.quizzes.v1";

function readAll(): Quiz[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Quiz[]) : [];
  } catch {
    return [];
  }
}

function writeAll(quizzes: Quiz[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(quizzes));
}

/**
 * Client-side repository used so the Dashboard works with zero backend
 * configured. In production, swap `getQuizRepository()` (see index.ts) to
 * `PrismaQuizRepository` and this file can be deleted or kept as an offline
 * cache layer.
 */
export class LocalStorageQuizRepository implements QuizRepository {
  async list(ownerId: string): Promise<Quiz[]> {
    return readAll()
      .filter((q) => q.ownerId === ownerId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async get(id: string): Promise<Quiz | null> {
    return readAll().find((q) => q.id === id) ?? null;
  }

  async save(quiz: Quiz): Promise<Quiz> {
    const all = readAll();
    const idx = all.findIndex((q) => q.id === quiz.id);
    const updated = { ...quiz, updatedAt: new Date().toISOString() };
    if (idx >= 0) all[idx] = updated;
    else all.unshift(updated);
    writeAll(all);
    return updated;
  }

  async remove(id: string): Promise<void> {
    writeAll(readAll().filter((q) => q.id !== id));
  }

  async duplicate(id: string): Promise<Quiz> {
    const original = await this.get(id);
    if (!original) throw new Error("Quiz not found");
    const copy: Quiz = {
      ...original,
      id: uid(),
      quizTitle: `${original.quizTitle} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return this.save(copy);
  }
}
