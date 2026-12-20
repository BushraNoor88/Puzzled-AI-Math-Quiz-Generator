/**
 * Shared helpers for talking to the FastAPI backend.
 *
 * - API_URL comes from NEXT_PUBLIC_API_URL (see .env.local).
 * - getAuthToken() returns the signed-in user's Clerk session token (or null for
 *   guests). The backend verifies this token on every protected request.
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

type ClerkWindow = { Clerk?: { session?: { getToken: () => Promise<string | null> } | null } };

export async function getAuthToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    return (await (window as unknown as ClerkWindow).Clerk?.session?.getToken()) ?? null;
  } catch {
    return null;
  }
}

export class ApiRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiRequestError";
  }
}

/** fetch() against the backend with the auth header attached and errors turned into ApiRequestError. */
export async function apiFetch(path: string, token: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiRequestError("Cannot reach the server. Please check that the backend is running.", 0);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* body was not JSON */
    }
    throw new ApiRequestError(message, res.status);
  }
  return res;
}
