import { API_URL, ApiRequestError, apiFetch, getAuthToken } from "@/lib/api-client";
import type { AttemptDetail, AttemptStats, AttemptSummary, ShareInfo, SharedQuiz } from "@/types/student";

async function authed(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAuthToken();
  if (!token) throw new ApiRequestError("Please sign in to continue.", 401);
  return apiFetch(path, token, init);
}

/** Public request (no login needed): used by students opening a shared link. */
async function publicFetch(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  } catch {
    throw new ApiRequestError("Cannot reach the server. Please check your connection and try again.", 0);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* not JSON */
    }
    throw new ApiRequestError(message, res.status);
  }
  return res;
}

// ------------------------------------------------------------------ student (public)
export async function getSharedQuiz(code: string): Promise<SharedQuiz> {
  const res = await publicFetch(`/api/v1/shared/${encodeURIComponent(code)}`);
  return (await res.json()).quiz as SharedQuiz;
}

export interface SubmitPayload {
  studentName: string;
  answers: { questionId: string; answer: string }[];
  timeTakenSeconds?: number;
}

/** Signed-in students send their token too, so the attempt shows up in "My results". */
export async function submitAttempt(code: string, payload: SubmitPayload): Promise<AttemptDetail> {
  const token = await getAuthToken();
  const res = await publicFetch(`/api/v1/shared/${encodeURIComponent(code)}/attempts`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(payload),
  });
  return (await res.json()).attempt as AttemptDetail;
}

export async function listMyAttempts(): Promise<AttemptSummary[]> {
  const res = await authed("/api/v1/attempts/mine");
  return (await res.json()).attempts as AttemptSummary[];
}

// ------------------------------------------------------------------ teacher
export async function getShare(quizId: string): Promise<ShareInfo | null> {
  const res = await authed(`/api/v1/quizzes/${encodeURIComponent(quizId)}/share`);
  return ((await res.json()).share as ShareInfo | undefined) ?? null;
}

export async function enableShare(quizId: string): Promise<ShareInfo> {
  const res = await authed(`/api/v1/quizzes/${encodeURIComponent(quizId)}/share`, { method: "POST" });
  return (await res.json()).share as ShareInfo;
}

export async function disableShare(quizId: string): Promise<void> {
  await authed(`/api/v1/quizzes/${encodeURIComponent(quizId)}/share`, { method: "DELETE" });
}

export async function listAttempts(quizId: string): Promise<{ attempts: AttemptSummary[]; stats: AttemptStats }> {
  const res = await authed(`/api/v1/quizzes/${encodeURIComponent(quizId)}/attempts`);
  return res.json();
}

export async function getAttempt(quizId: string, attemptId: string): Promise<AttemptDetail> {
  const res = await authed(`/api/v1/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}`);
  return (await res.json()).attempt as AttemptDetail;
}

export async function deleteAttempt(quizId: string, attemptId: string): Promise<void> {
  await authed(`/api/v1/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}`, { method: "DELETE" });
}

export function shareUrl(code: string): string {
  return `${typeof window === "undefined" ? "" : window.location.origin}/take/${code}`;
}

export function formatDuration(seconds?: number): string {
  if (seconds === undefined || seconds === null) return "–";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${s}s` : `${s}s`;
}
