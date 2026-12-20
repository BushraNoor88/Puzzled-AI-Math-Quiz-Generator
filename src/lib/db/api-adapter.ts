import { Quiz } from "@/types/quiz";
import { QuizRepository } from "./types";
import { LocalStorageQuizRepository } from "./local-storage-adapter";
import { ApiRequestError, apiFetch, getAuthToken } from "@/lib/api-client";

/**
 * Repository backed by the FastAPI + PostgreSQL backend.
 *
 * Signed-in users: every call goes to /api/v1/quizzes with their Clerk token, so
 * quizzes are stored in PostgreSQL and tied to their account.
 * Guests (no session): fall back to browser localStorage so the product can still
 * be tried without an account.
 *
 * Every component keeps using the same QuizRepository interface, which is why
 * switching from localStorage to the real database only needed this one file.
 */
export class ApiQuizRepository implements QuizRepository {
  private local = new LocalStorageQuizRepository();

  async list(ownerId: string): Promise<Quiz[]> {
    const token = await getAuthToken();
    if (!token) return this.local.list(ownerId);
    const res = await apiFetch("/api/v1/quizzes?limit=200", token);
    return (await res.json()).quizzes as Quiz[];
  }

  async get(id: string): Promise<Quiz | null> {
    const token = await getAuthToken();
    if (!token) return this.local.get(id);
    try {
      const res = await apiFetch(`/api/v1/quizzes/${encodeURIComponent(id)}`, token);
      return (await res.json()).quiz as Quiz;
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 404) return null;
      throw err;
    }
  }

  async save(quiz: Quiz): Promise<Quiz> {
    const token = await getAuthToken();
    if (!token) return this.local.save(quiz);
    const res = await apiFetch(`/api/v1/quizzes/${encodeURIComponent(quiz.id)}`, token, {
      method: "PUT",
      body: JSON.stringify(quiz),
    });
    return (await res.json()).quiz as Quiz;
  }

  async remove(id: string): Promise<void> {
    const token = await getAuthToken();
    if (!token) return this.local.remove(id);
    await apiFetch(`/api/v1/quizzes/${encodeURIComponent(id)}`, token, { method: "DELETE" });
  }

  async duplicate(id: string): Promise<Quiz> {
    const token = await getAuthToken();
    if (!token) return this.local.duplicate(id);
    const res = await apiFetch(`/api/v1/quizzes/${encodeURIComponent(id)}/duplicate`, token, { method: "POST" });
    return (await res.json()).quiz as Quiz;
  }
}
