import { Quiz } from "@/types/quiz";

const DOWNLOAD_LOG_KEY = "mathquiz.downloads.v2";

interface DownloadEntry {
  ownerId: string;
  downloadedAt: string;
  format?: "pdf" | "docx";
}

/**
 * Called by PdfExportButton/DocxExportButton on every successful export so
 * the dashboard's download count is real. Scoped per-owner (same pattern as
 * LocalStorageQuizRepository) — an earlier version stored one flat,
 * unscoped log shared by every user of the browser, which meant switching
 * accounts (or testing anonymously before signing in) inflated everyone's
 * count. v2 fixes that; v1's old key is simply abandoned rather than
 * migrated, since it was never attributable to a specific user in the
 * first place. `format` is optional and purely informational (e.g. for a
 * future PDF-vs-Word breakdown chart) — the total count intentionally
 * counts both formats together, and the dashboard label says "Documents
 * downloaded" rather than "PDFs downloaded" to reflect that honestly.
 */
export function recordDownload(ownerId: string, format?: "pdf" | "docx") {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(DOWNLOAD_LOG_KEY);
    const log: DownloadEntry[] = raw ? JSON.parse(raw) : [];
    log.push({ ownerId, downloadedAt: new Date().toISOString(), format });
    window.localStorage.setItem(DOWNLOAD_LOG_KEY, JSON.stringify(log.slice(-2000)));
  } catch {
    /* best-effort */
  }
}

function getDownloadLog(ownerId: string): DownloadEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DOWNLOAD_LOG_KEY);
    const log: DownloadEntry[] = raw ? JSON.parse(raw) : [];
    return log.filter((entry) => entry.ownerId === ownerId);
  } catch {
    return [];
  }
}

export interface DashboardStats {
  worksheetsGenerated: number;
  questionsGenerated: number;
  documentsDownloaded: number;
  currentStreak: number;
  favoriteCategory: string;
  averageDifficulty: string;
  last7Days: number[];
}

export function computeDashboardStats(quizzes: Quiz[], ownerId: string): DashboardStats {
  const worksheetsGenerated = quizzes.length;
  const questionsGenerated = quizzes.reduce((sum, q) => sum + q.questions.length, 0);
  const documentsDownloaded = getDownloadLog(ownerId).length;

  const catCounts = new Map<string, number>();
  quizzes.forEach((q) => q.settings.categories.forEach((c) => catCounts.set(c, (catCounts.get(c) ?? 0) + 1)));
  const favoriteCategory = [...catCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";

  const diffCounts = new Map<string, number>();
  quizzes.forEach((q) => diffCounts.set(q.difficulty, (diffCounts.get(q.difficulty) ?? 0) + 1));
  const averageDifficulty = [...diffCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";

  const days = new Set(quizzes.map((q) => new Date(q.createdAt).toDateString()));
  let streak = 0;
  const cursor = new Date();
  // If nothing was generated today yet, the streak isn't broken until a full
  // day is skipped — start counting from yesterday instead of resetting to 0.
  if (!days.has(cursor.toDateString())) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(cursor.toDateString())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const last7Days: number[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toDateString();
    last7Days.push(quizzes.filter((q) => new Date(q.createdAt).toDateString() === key).length);
  }

  return {
    worksheetsGenerated,
    questionsGenerated,
    documentsDownloaded,
    currentStreak: streak,
    favoriteCategory,
    averageDifficulty,
    last7Days,
  };
}
