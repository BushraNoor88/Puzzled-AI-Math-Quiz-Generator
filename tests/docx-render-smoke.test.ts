import { describe, it, expect } from "vitest";
import { Packer } from "docx";
import { buildQuizDocx } from "@/components/docx/quiz-docx-document";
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
        question: "A bakery sells cupcakes, increasing sales by the same amount daily starting from 14. How many were sold on day 6?",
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

// .docx files are ZIP archives — every valid one starts with the ZIP local
// file header signature "PK\x03\x04" (bytes 0x50 0x4B 0x03 0x04).
function isValidZipHeader(bytes: Buffer): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

describe("buildQuizDocx runtime packing", () => {
  it.each(ALL_TEMPLATES)("packs %s without throwing and produces a valid docx (zip) buffer", async (template) => {
    const quiz = buildQuiz(template);
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz));
    expect(buffer.length).toBeGreaterThan(1000);
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it("packs with all optional fields enabled (class, school, Letter size)", async () => {
    const quiz = buildQuiz("Premium Workbook");
    const buffer = await Packer.toBuffer(
      buildQuizDocx(quiz, {
        studentNameField: true,
        classField: true,
        rollNumberField: true,
        teacherNameField: true,
        schoolNameField: true,
        pageSize: "Letter",
        includeAnswerKey: true,
        includeSolutions: true,
      })
    );
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it("packs a worksheet with zero visual puzzles and zero MCQs (pure answer-line layout)", async () => {
    const quiz = buildQuiz("Minimal");
    quiz.questions = quiz.questions.map((q) => ({ ...q, options: [], visual: undefined }));
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz));
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it("packs with answer key and solutions both disabled", async () => {
    const quiz = buildQuiz("Modern Academic");
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { includeAnswerKey: false, includeSolutions: false }));
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it("packs with no student info fields at all", async () => {
    const quiz = buildQuiz("School Examination");
    const buffer = await Packer.toBuffer(
      buildQuizDocx(quiz, { studentNameField: false, rollNumberField: false, classField: false, teacherNameField: false, schoolNameField: false })
    );
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it("cleans LaTeX out of question text before it reaches the document (same sanitizer as the PDF path)", async () => {
    const quiz = buildQuiz("Minimal");
    quiz.questions[0].question = "Consider a $3 \\times 3$ Latin square on the set $\\{1, 2, 3\\}$.";
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz));
    expect(isValidZipHeader(buffer)).toBe(true);
    // We can't easily unzip in this test without adding a new dependency,
    // but sanitizeMathText itself is covered directly in
    // tests/sanitize-math-text.test.ts — this test's job is just to prove
    // buildQuizDocx doesn't choke on LaTeX-contaminated input.
  });
});

describe("buildQuizDocx new formatting options", () => {
  it("packs Legal size in landscape orientation", async () => {
    const quiz = buildQuiz("Modern Academic");
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { pageSize: "Legal", orientation: "Landscape" }));
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it.each(["Calibri", "Aptos", "Times New Roman", "Cambria", "Arial", "Georgia"] as const)(
    "packs with %s font family",
    async (docxFontFamily) => {
      const quiz = buildQuiz("Minimal");
      const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { docxFontFamily }));
      expect(isValidZipHeader(buffer)).toBe(true);
    }
  );

  it.each(["1.", "Q1", "Question 1", "①"] as const)("packs with %s numbering style", async (questionNumberingStyle) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { questionNumberingStyle }));
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it.each(["A)", "A.", "(A)", "□", "☐", "○", "●"] as const)("packs with %s MCQ marker style", async (mcqMarkerStyle) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { mcqMarkerStyle }));
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it.each(["Narrow", "Normal", "Wide", "Custom"] as const)("packs with %s margin preset", async (marginPreset) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { marginPreset, customMarginPt: 50 }));
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it("packs with a watermark", async () => {
    const quiz = buildQuiz("Minimal");
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { watermarkText: "DRAFT" }));
    expect(isValidZipHeader(buffer)).toBe(true);
  });

  it.each(["End of Document", "Separate Page", "Hidden"] as const)("packs with answerKeyPlacement=%s", async (answerKeyPlacement) => {
    const quiz = buildQuiz("Minimal");
    const buffer = await Packer.toBuffer(buildQuizDocx(quiz, { answerKeyPlacement }));
    expect(isValidZipHeader(buffer)).toBe(true);
  });
});
