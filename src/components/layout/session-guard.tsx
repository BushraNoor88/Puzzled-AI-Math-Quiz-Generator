"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { useQuizStore } from "@/store/quiz-store";

/**
 * Decides whether an identity transition should wipe in-memory quiz
 * content. `previous` is `undefined` only before the very first resolved
 * identity is known (ignore — nothing to leak yet). Deliberately only
 * clears when LEAVING a signed-in identity (sign-out, or switching to a
 * different account) — not when going from guest to signed-in, so an
 * anonymous visitor who generates a quiz and then signs up to save it
 * doesn't lose that not-yet-saved work just because they authenticated.
 * Exported standalone so it's unit-testable without rendering React.
 */
export function shouldClearOnIdentityChange(
  previous: string | null | undefined,
  current: string | null
): boolean {
  const wasSignedIn = previous !== undefined && previous !== null;
  const identityChanged = previous !== current;
  return wasSignedIn && identityChanged;
}

/**
 * Renders nothing. Mounted once near the app root (see layout.tsx) so it
 * runs on every route.
 *
 * `currentQuiz` lives in a Zustand store — plain in-memory JS state,
 * completely disconnected from Clerk's auth state. Without this guard,
 * signing out (or switching accounts in the same tab, without a full page
 * reload) would leave the previous user's quiz sitting in memory, visible
 * to whoever looks at /generate next — a real privacy leak, not just a
 * cosmetic issue.
 */
export function SessionGuard() {
  const { user, loading } = useAuth();
  const clearSession = useQuizStore((s) => s.clearSession);
  const previousIdentity = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (loading) return; // ignore the transient "not yet resolved" phase

    const identity = user?.id ?? null;

    if (shouldClearOnIdentityChange(previousIdentity.current, identity)) {
      clearSession();
    }

    previousIdentity.current = identity;
  }, [user, loading, clearSession]);

  return null;
}
