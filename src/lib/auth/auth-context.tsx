"use client";

import * as React from "react";
import { useUser, useClerk } from "@clerk/nextjs";

export interface AppUser {
  id: string;
  email: string;
  name: string;
  institution?: string;
  preferredDifficulty: string;
  defaultPdfTemplate: string;
  theme: string;
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  logout: () => void;
  updateProfile: (patch: Partial<AppUser>) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

const PREFERENCE_DEFAULTS = {
  preferredDifficulty: "Medium",
  defaultPdfTemplate: "Modern Academic",
  theme: "Modern",
};

/**
 * Every other component in the app calls useAuth() exactly as it did
 * against the old localStorage-backed mock — this file is the ONLY place
 * that talks to Clerk directly. App-specific preferences that Clerk
 * doesn't natively model (institution, preferredDifficulty,
 * defaultPdfTemplate, theme) are stored in the user's `unsafeMetadata`,
 * which Clerk persists per-user for free — no separate database required
 * for this feature. If you later add Postgres (see prisma/schema.prisma's
 * `User` model), swap `updateProfile`'s body for a call to your own
 * `/api/profile` route instead, without touching any consuming component.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user: clerkUser, isLoaded } = useUser();
  const { signOut } = useClerk();

  const user: AppUser | null = React.useMemo(() => {
    if (!clerkUser) return null;
    const meta = (clerkUser.unsafeMetadata ?? {}) as Partial<AppUser>;
    return {
      id: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress ?? "",
      name: clerkUser.fullName || clerkUser.username || clerkUser.primaryEmailAddress?.emailAddress?.split("@")[0] || "there",
      institution: meta.institution,
      preferredDifficulty: meta.preferredDifficulty ?? PREFERENCE_DEFAULTS.preferredDifficulty,
      defaultPdfTemplate: meta.defaultPdfTemplate ?? PREFERENCE_DEFAULTS.defaultPdfTemplate,
      theme: meta.theme ?? PREFERENCE_DEFAULTS.theme,
    };
  }, [clerkUser]);

  const updateProfile = React.useCallback(
    async (patch: Partial<AppUser>) => {
      if (!clerkUser) return;
      const { name, ...metaPatch } = patch;
      if (name && name !== clerkUser.fullName) {
        const [firstName, ...rest] = name.trim().split(" ");
        await clerkUser.update({ firstName, lastName: rest.join(" ") || undefined });
      }
      await clerkUser.update({
        unsafeMetadata: { ...(clerkUser.unsafeMetadata ?? {}), ...metaPatch },
      });
    },
    [clerkUser]
  );

  const value: AuthContextValue = {
    user,
    loading: !isLoaded,
    logout: () => signOut(),
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
