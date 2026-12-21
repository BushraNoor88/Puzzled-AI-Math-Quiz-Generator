// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AttemptDetail, SharedQuiz } from "@/types/student";

vi.mock("next/navigation", () => ({ useParams: () => ({ code: "abc123" }) }));
vi.mock("@/components/layout/navbar", () => ({ Navbar: () => null }));
vi.mock("@/components/layout/footer", () => ({ Footer: () => null }));
vi.mock("@/lib/student-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/student-api")>("@/lib/student-api");
  return { ...actual, getSharedQuiz: vi.fn(), submitAttempt: vi.fn() };
});

import TakeQuizPage from "@/app/take/[code]/page";
import { getSharedQuiz, submitAttempt } from "@/lib/student-api";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const QUIZ: SharedQuiz = {
  quizTitle: "Algebra Warm-up",
  instructions: "Show your work.",
  difficulty: "Medium",
  totalMarks: 3,
  estimatedTotalTime: "10 min",
  questions: [
    { id: "q1", question: "What is 2 + 2?", options: ["3", "4", "5", "6"], marks: 1, difficulty: "Easy", section: "Warm-up", hint: "Count on your fingers." },
    { id: "q2", question: "Solve for x: 3x = 12", options: [], marks: 2, difficulty: "Medium", section: "Main Puzzle Section" },
  ],
};

const RESULT: AttemptDetail = {
  id: "a1", quizId: "z", quizTitle: "Algebra Warm-up", studentName: "Sara Khan", score: 1, totalMarks: 3, percentage: 33.3,
  grade: "F", correctCount: 1, questionCount: 2, timeTakenSeconds: 42, submittedAt: "2026-12-20T10:00:00Z",
  results: [
    { questionId: "q1", question: "What is 2 + 2?", studentAnswer: "4", correctAnswer: "4", solution: "2 + 2 = 4", answered: true, correct: true, marks: 1, marksAwarded: 1 },
    { questionId: "q2", question: "Solve for x: 3x = 12", studentAnswer: "5", correctAnswer: "4", solution: "Divide both sides by 3.", answered: true, correct: false, marks: 2, marksAwarded: 0 },
  ],
};

let container: HTMLDivElement;
let root: Root;

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

function typeInto(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const button = (text: string) => Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes(text)) as HTMLButtonElement | undefined;

beforeEach(() => {
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("student quiz page", () => {
  it("shows a friendly message for an invalid or stopped link", async () => {
    vi.mocked(getSharedQuiz).mockRejectedValue(new Error("This quiz link is invalid or is no longer active."));
    act(() => root.render(<TakeQuizPage />));
    await flush();
    expect(container.textContent).toContain("This quiz is not available");
    expect(container.textContent).toContain("no longer active");
  });

  it("does not start until the student has entered a name", async () => {
    vi.mocked(getSharedQuiz).mockResolvedValue(QUIZ);
    act(() => root.render(<TakeQuizPage />));
    await flush();
    expect(container.textContent).toContain("Algebra Warm-up");
    expect(container.textContent).toContain("2 questions");
    expect(button("Start quiz")!.disabled).toBe(true);
    typeInto(container.querySelector("#student-name") as HTMLInputElement, "   ");
    expect(button("Start quiz")!.disabled).toBe(true); // whitespace only is not a name
  });

  it("runs the whole flow: name -> answer -> submit -> graded result", async () => {
    vi.mocked(getSharedQuiz).mockResolvedValue(QUIZ);
    vi.mocked(submitAttempt).mockResolvedValue(RESULT);
    act(() => root.render(<TakeQuizPage />));
    await flush();

    typeInto(container.querySelector("#student-name") as HTMLInputElement, "Sara Khan");
    act(() => button("Start quiz")!.click());

    // questions are shown: an MCQ (radio options) and a typed answer
    expect(container.querySelectorAll('[role="radio"]')).toHaveLength(4);
    expect(container.textContent).toContain("0/2 answered");
    const four = Array.from(container.querySelectorAll('[role="radio"]')).find((r) => r.textContent === "4") as HTMLElement;
    act(() => four.click());
    expect(four.getAttribute("aria-checked")).toBe("true");
    typeInto(container.querySelector('input[aria-label="Answer to question 2"]') as HTMLInputElement, "5");
    expect(container.textContent).toContain("2/2 answered");

    // hint is hidden until asked for
    expect(container.textContent).not.toContain("Count on your fingers.");
    act(() => button("Show hint")!.click());
    expect(container.textContent).toContain("Count on your fingers.");

    // the page must never show the answers before submitting
    expect(container.textContent).not.toContain("Divide both sides by 3.");

    act(() => button("Submit answers")!.click());
    await flush();

    expect(submitAttempt).toHaveBeenCalledTimes(1);
    const [code, payload] = vi.mocked(submitAttempt).mock.calls[0];
    expect(code).toBe("abc123");
    expect(payload.studentName).toBe("Sara Khan");
    expect(payload.answers).toEqual(expect.arrayContaining([{ questionId: "q1", answer: "4" }, { questionId: "q2", answer: "5" }]));
    expect(typeof payload.timeTakenSeconds).toBe("number");

    // graded result + review with the solution revealed
    expect(container.textContent).toContain("33.3%");
    expect(container.textContent).toContain("Grade F");
    expect(container.textContent).toContain("1 / 3 marks");
    expect(container.textContent).toContain("Correct answer: 4");
    expect(container.textContent).toContain("Divide both sides by 3.");
  });

  it("keeps the answers and shows the error if submitting fails", async () => {
    vi.mocked(getSharedQuiz).mockResolvedValue(QUIZ);
    vi.mocked(submitAttempt).mockRejectedValue(new Error("Too many submissions. Please wait a moment and try again."));
    act(() => root.render(<TakeQuizPage />));
    await flush();
    typeInto(container.querySelector("#student-name") as HTMLInputElement, "Ali");
    act(() => button("Start quiz")!.click());
    typeInto(container.querySelector('input[aria-label="Answer to question 2"]') as HTMLInputElement, "4");
    act(() => button("Submit answers")!.click());
    await flush();
    expect(container.textContent).toContain("Too many submissions");
    expect((container.querySelector('input[aria-label="Answer to question 2"]') as HTMLInputElement).value).toBe("4");
    expect(button("Submit answers")!.disabled).toBe(false); // can try again
  });
});
