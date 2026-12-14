export type Difficulty = "Easy" | "Medium" | "Hard" | "Expert" | "Olympiad";

export type AgeGroup = "Kids" | "Middle School" | "High School" | "College" | "Adults";

export type PuzzleCategory =
  | "Arithmetic"
  | "Algebra"
  | "Geometry"
  | "Number Theory"
  | "Logic"
  | "Probability"
  | "Statistics"
  | "Brain Teasers"
  | "Word Problems"
  | "Pattern Recognition"
  | "Sudoku Style"
  | "Sequence Problems"
  | "Mixed";

export type QuestionType =
  | "MCQs"
  | "Fill in the Blank"
  | "Short Answer"
  | "Multi-step Problem"
  | "Mixed";

export type QuizTheme = "Classic" | "Modern" | "Minimal" | "Colorful" | "Dark";

export type PdfTemplate =
  | "Minimal"
  | "Modern Academic"
  | "Colorful Worksheet"
  | "School Examination"
  | "Premium Workbook"
  | "Classic School"
  | "Kids Theme"
  | "STEM & Olympiad";

export type PdfPageSize = "A4" | "Letter" | "Legal";

export type PageOrientation = "Portrait" | "Landscape";

export type MarginPreset = "Narrow" | "Normal" | "Wide" | "Custom";

/** How each question is numbered on the page. */
export type QuestionNumberingStyle = "1." | "Q1" | "Question 1" | "①";

/** The marker shown before each multiple-choice option. */
export type McqMarkerStyle = "A)" | "A." | "(A)" | "□" | "☐" | "○" | "●";

export type AnswerKeyPlacement = "End of Document" | "Separate Page" | "Hidden";

/**
 * Realistic PDF font choices: @react-pdf/renderer ships only the 14
 * standard PDF fonts (no network font embedding without a verified remote
 * font source — see docx/typography.ts for why that's out of scope), so
 * this offers the closest built-in equivalent of each style rather than
 * Word-native font names.
 */
export type PdfFontStyle = "Sans-serif" | "Serif" | "Monospace";

/**
 * docx has no such restriction — Word accepts any font name as plain text
 * and substitutes locally if the viewer doesn't have it installed, which
 * is standard, expected Word behavior. So the Word export gets the full
 * requested font list.
 */
export type DocxFontFamily = "Calibri" | "Aptos" | "Times New Roman" | "Cambria" | "Arial" | "Georgia";

export type TimeLimit = "None" | "10 min" | "20 min" | "30 min" | "45 min" | "60 min";

export type WorksheetSection = "Warm-up" | "Main Puzzle Section" | "Brain Challenge" | "Bonus Question";

export const SECTION_ORDER: WorksheetSection[] = [
  "Warm-up",
  "Main Puzzle Section",
  "Brain Challenge",
  "Bonus Question",
];

export const SECTION_BLURBS: Record<WorksheetSection, string> = {
  "Warm-up": "Quick, confidence-building questions to get started.",
  "Main Puzzle Section": "The core set — mixed formats, increasing difficulty.",
  "Brain Challenge": "Harder reasoning puzzles that take more thought.",
  "Bonus Question": "One Olympiad-style challenge for extra credit.",
};

export interface MagicSquareVisual {
  type: "magic_square";
  gridSize: number;
  /** Row-major, length gridSize*gridSize. `null` = the cell the student fills in. */
  numbers: (number | null)[];
}

export interface PatternGridVisual {
  type: "pattern_grid";
  rows: number;
  columns: number;
  /** Row-major, length rows*columns. `null` = the cell the student fills in. */
  cells: (number | string | null)[];
}

export interface GeometryVisual {
  type: "geometry";
  shape: "triangle" | "rectangle" | "circle" | "square";
  angles?: Record<string, number>;
  sideLengths?: Record<string, number>;
}

export type PuzzleVisual = MagicSquareVisual | PatternGridVisual | GeometryVisual;

export interface QuizGenerationSettings {
  difficulty: Difficulty;
  numQuestions: 5 | 10 | 15 | 20 | 25 | 50;
  ageGroup: AgeGroup;
  categories: PuzzleCategory[];
  questionType: QuestionType;
  timeLimit: TimeLimit;
  theme: QuizTheme;
  language: string;
  /** Free-text extra instructions the user can add, e.g. "focus on fractions". */
  customInstructions?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer: string;
  solution: string;
  hint: string;
  marks: number;
  difficulty: Difficulty;
  estimatedTime: string;
  tags: string[];
  section: WorksheetSection;
  visual?: PuzzleVisual;
}

export interface Quiz {
  id: string;
  quizTitle: string;
  instructions: string;
  difficulty: Difficulty;
  settings: QuizGenerationSettings;
  questions: QuizQuestion[];
  totalMarks: number;
  estimatedTotalTime: string;
  seed: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  pdfTemplate: PdfTemplate;
  institutionName?: string;
  funFact?: string;
}

export interface GenerateQuizRequest {
  settings: QuizGenerationSettings;
}

export interface GenerateQuizResponse {
  quiz: Quiz;
}
