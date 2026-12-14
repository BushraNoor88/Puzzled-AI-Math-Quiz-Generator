import { describe, it, expect } from "vitest";
import { pdf } from "@react-pdf/renderer";
import { QuizPdfDocument } from "@/components/pdf/quiz-pdf-document";
import { Quiz, PdfTemplate } from "@/types/quiz";

function buildQuiz(pdfTemplate: PdfTemplate): Quiz {
  return {
    id: "quiz-1",
    quizTitle: "Sample Worksheet",
    instructions: "Read each question. Show your work. Circle your final answer.",
    difficulty: "Medium",
    funFact: "A 3x3 magic square always has a magic constant of 15 when using 1-9.",
    settings: {
      difficulty: "Medium",
      numQuestions: 5,
      ageGroup: "Middle School",
      categories: ["Arithmetic", "Geometry", "Sudoku Style"],
      questionType: "Mixed",
      timeLimit: "30 min",
      theme: "Modern",
      language: "English",
    },
    questions: [
      {
        id: "q1",
        question: "What is 12 + 15?",
        options: [],
        answer: "27",
        solution: "12 + 15 = 27.",
        hint: "Add the tens and ones separately.",
        marks: 1,
        difficulty: "Easy",
        estimatedTime: "1 min",
        tags: ["Arithmetic"],
        section: "Warm-up",
      },
      {
        id: "q2",
        question: "Solve for x: 3x + 8 = 29",
        options: ["5", "7", "9", "11"],
        answer: "7",
        solution: "3x = 21, so x = 7.",
        hint: "Isolate x.",
        marks: 2,
        difficulty: "Medium",
        estimatedTime: "2 min",
        tags: ["Algebra"],
        section: "Main Puzzle Section",
      },
      {
        id: "q3",
        question: "Complete the magic square so every row, column, and diagonal adds up to 15.",
        options: [],
        answer: "6, 7",
        solution: "The magic constant is 15.",
        hint: "Use the known cells first.",
        marks: 4,
        difficulty: "Hard",
        estimatedTime: "5 min",
        tags: ["Sudoku Style"],
        section: "Brain Challenge",
        visual: { type: "magic_square", gridSize: 3, numbers: [8, 1, null, 3, 5, 7, 4, null, 2] },
      },
      {
        id: "q4",
        question: "A triangle has angle A = 50° and angle B = 60°. What is angle C?",
        options: [],
        answer: "70°",
        solution: "180 - 50 - 60 = 70.",
        hint: "Angles in a triangle sum to 180°.",
        marks: 3,
        difficulty: "Medium",
        estimatedTime: "3 min",
        tags: ["Geometry"],
        section: "Main Puzzle Section",
        visual: { type: "geometry", shape: "triangle", angles: { A: 50, B: 60 } },
      },
      {
        id: "q5",
        question: "A bakery sells 144 cupcakes across 6 days, increasing sales by the same amount daily starting from 14. How many were sold on day 6?",
        options: [],
        answer: "39",
        solution: "This requires solving an arithmetic sequence for the 6th term.",
        hint: "Find the common difference first.",
        marks: 6,
        difficulty: "Olympiad",
        estimatedTime: "8 min",
        tags: ["Sequence Problems"],
        section: "Bonus Question",
      },
    ],
    totalMarks: 16,
    estimatedTotalTime: "30 min",
    seed: "seed-1",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ownerId: "user-1",
    pdfTemplate,
    institutionName: "Lincoln Middle School",
  };
}

const ALL_TEMPLATES: PdfTemplate[] = [
  "Minimal",
  "Modern Academic",
  "Colorful Worksheet",
  "School Examination",
  "Premium Workbook",
  "Classic School",
  "Kids Theme",
  "STEM & Olympiad",
];

describe("QuizPdfDocument runtime rendering", () => {
  it.each(ALL_TEMPLATES)("renders %s without throwing and produces a non-trivial PDF buffer", async (template) => {
    const quiz = buildQuiz(template);
    const buffer = await pdf(<QuizPdfDocument quiz={quiz} />).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    const bytes = Buffer.concat(chunks);
    expect(bytes.length).toBeGreaterThan(1000);
    expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("renders with all optional fields enabled (class, school, watermark, Letter size)", async () => {
    const quiz = buildQuiz("Premium Workbook");
    const buffer = await pdf(
      <QuizPdfDocument
        quiz={quiz}
        options={{
          studentNameField: true,
          classField: true,
          rollNumberField: true,
          teacherNameField: true,
          schoolNameField: true,
          watermarkText: "SAMPLE",
          pageSize: "Letter",
          includeAnswerKey: true,
          includeSolutions: true,
        }}
      />
    ).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    const bytes = Buffer.concat(chunks);
    expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("renders a worksheet with zero visual puzzles and zero MCQs (pure answer-line layout)", async () => {
    const quiz = buildQuiz("Minimal");
    quiz.questions = quiz.questions.map((q) => ({ ...q, options: [], visual: undefined }));
    const buffer = await pdf(<QuizPdfDocument quiz={quiz} />).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).length).toBeGreaterThan(1000);
  });
});

describe("QuizPdfDocument new formatting options", () => {
  it("renders Legal size in landscape orientation", async () => {
    const quiz = buildQuiz("Modern Academic");
    const buffer = await pdf(
      <QuizPdfDocument quiz={quiz} options={{ pageSize: "Legal", orientation: "Landscape" }} />
    ).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).subarray(0, 4).toString()).toBe("%PDF");
  });

  it.each(["Sans-serif", "Serif", "Monospace"] as const)("renders with %s font style", async (pdfFontStyle) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await pdf(<QuizPdfDocument quiz={quiz} options={{ pdfFontStyle }} />).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).length).toBeGreaterThan(1000);
  });

  it.each(["1.", "Q1", "Question 1", "①"] as const)("renders with %s numbering style", async (questionNumberingStyle) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await pdf(<QuizPdfDocument quiz={quiz} options={{ questionNumberingStyle }} />).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).length).toBeGreaterThan(1000);
  });

  it.each(["A)", "A.", "(A)", "□", "☐", "○", "●"] as const)("renders with %s MCQ marker style", async (mcqMarkerStyle) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await pdf(<QuizPdfDocument quiz={quiz} options={{ mcqMarkerStyle }} />).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).length).toBeGreaterThan(1000);
  });

  it.each(["Narrow", "Normal", "Wide"] as const)("renders with %s margin preset", async (marginPreset) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await pdf(<QuizPdfDocument quiz={quiz} options={{ marginPreset }} />).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).length).toBeGreaterThan(1000);
  });

  it("renders with a custom margin value", async () => {
    const quiz = buildQuiz("Minimal");
    const buffer = await pdf(<QuizPdfDocument quiz={quiz} options={{ marginPreset: "Custom", customMarginPt: 55 }} />).toBuffer();
    const chunks: Buffer[] = [];
    for await (const chunk of buffer) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).length).toBeGreaterThan(1000);
  });

  it("respects answerKeyPlacement: Hidden by omitting the answer key page entirely", async () => {
    const quiz = buildQuiz("Minimal");
    const withKey = await pdf(<QuizPdfDocument quiz={quiz} options={{ answerKeyPlacement: "End of Document" }} />).toBuffer();
    const withoutKey = await pdf(<QuizPdfDocument quiz={quiz} options={{ answerKeyPlacement: "Hidden" }} />).toBuffer();
    const chunksWith: Buffer[] = [];
    for await (const chunk of withKey) chunksWith.push(chunk as Buffer);
    const chunksWithout: Buffer[] = [];
    for await (const chunk of withoutKey) chunksWithout.push(chunk as Buffer);
    // Not a precise page-count assertion (PDF byte size isn't 1:1 with
    // content), but omitting a whole page of content should measurably
    // shrink the output.
    expect(Buffer.concat(chunksWithout).length).toBeLessThan(Buffer.concat(chunksWith).length);
  });
});
