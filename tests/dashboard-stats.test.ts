// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { computeDashboardStats, recordDownload } from "@/lib/dashboard-stats";
import { Quiz } from "@/types/quiz";

function makeQuiz(daysAgo: number): Quiz {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    id: `q-${daysAgo}`,
    quizTitle: "Test Quiz",
    instructions: "",
    difficulty: "Medium",
    settings: {
      difficulty: "Medium",
      numQuestions: 5,
      ageGroup: "Middle School",
      categories: ["Arithmetic"],
      questionType: "Mixed",
      timeLimit: "None",
      theme: "Modern",
      language: "English",
    },
    questions: [],
    totalMarks: 0,
    estimatedTotalTime: "10 min",
    seed: "seed",
    createdAt: d.toISOString(),
    updatedAt: d.toISOString(),
    ownerId: "user",
    pdfTemplate: "Modern Academic",
  };
}

describe("computeDashboardStats streak", () => {
  it("counts a streak that includes today", () => {
    const stats = computeDashboardStats([makeQuiz(0), makeQuiz(1), makeQuiz(2)], "user");
    expect(stats.currentStreak).toBe(3);
  });

  it("keeps the streak alive if the most recent activity was yesterday", () => {
    const stats = computeDashboardStats([makeQuiz(1), makeQuiz(2)], "user");
    expect(stats.currentStreak).toBe(2);
  });

  it("resets to 0 once a full day has been skipped", () => {
    const stats = computeDashboardStats([makeQuiz(3)], "user");
    expect(stats.currentStreak).toBe(0);
  });

  it("is 0 with no quizzes", () => {
    const stats = computeDashboardStats([], "user");
    expect(stats.currentStreak).toBe(0);
  });
});

describe("computeDashboardStats + recordDownload: per-owner isolation (regression)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("only counts downloads recorded for the requesting owner", () => {
    recordDownload("user-a");
    recordDownload("user-a");
    recordDownload("user-a");
    recordDownload("user-b"); // a different user's downloads on the same browser

    const statsA = computeDashboardStats([], "user-a");
    const statsB = computeDashboardStats([], "user-b");

    expect(statsA.documentsDownloaded).toBe(3);
    expect(statsB.documentsDownloaded).toBe(1);
  });

  it("does not attribute anonymous/pre-login downloads to a signed-in user", () => {
    recordDownload("anonymous");
    recordDownload("anonymous");
    recordDownload("real-user-id");

    const stats = computeDashboardStats([], "real-user-id");
    expect(stats.documentsDownloaded).toBe(1);
  });
});
