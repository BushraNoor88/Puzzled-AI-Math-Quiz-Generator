import { QuizGenerationSettings } from "@/types/quiz";
import { uid } from "@/lib/utils";

const JSON_SHAPE = `{
  "quizTitle": string,
  "difficulty": "Easy" | "Medium" | "Hard" | "Expert" | "Olympiad",
  "instructions": string,
  "funFact": string,            // one interesting, verifiably true math fact related to the topics used
  "questions": [
    {
      "question": string,
      "options": string[],        // ONLY for MCQ-style questions, otherwise []
      "answer": string,           // must exactly match one entry in "options" when options is non-empty
      "solution": string,         // full step-by-step working, not just the final number
      "hint": string,             // a single nudge that doesn't give away the answer
      "marks": number,            // 1-20
      "difficulty": "Easy" | "Medium" | "Hard" | "Expert" | "Olympiad",
      "estimatedTime": string,    // e.g. "2 min"
      "tags": string[],           // topic tags, e.g. ["Algebra", "Linear Equations"]
      "section": "Warm-up" | "Main Puzzle Section" | "Brain Challenge" | "Bonus Question",
      "visual": null | {          // OMIT or set null for ordinary text questions
        "type": "magic_square",
        "gridSize": number,        // 3, 4, or 5
        "numbers": (number|null)[] // row-major, length gridSize*gridSize, null = the cell the student fills in
      } | {
        "type": "pattern_grid",
        "rows": number,
        "columns": number,
        "cells": (number|string|null)[] // row-major, length rows*columns, null = the cell the student fills in
      } | {
        "type": "geometry",
        "shape": "triangle" | "rectangle" | "circle" | "square",
        "angles": { [label: string]: number },       // e.g. {"A": 40, "B": 70} — omit unknowns the student must find
        "sideLengths": { [label: string]: number }   // omit unknowns the student must find
      }
    }
  ]
}`;

export const QUIZ_SYSTEM_PROMPT = `You are an expert mathematics educator, puzzle designer, and Olympiad question setter with decades of experience writing engaging, exam-quality worksheets. Every worksheet you produce should feel like it was written by a great teacher, not generated — varied, purposeful, and genuinely fun to work through.

Hard rules you must never break:
1. Never reuse a question, phrasing, or exact numeric setup you have generated before in this conversation. Every generation must be original.
2. Every "answer" must be verifiably correct — solve the problem yourself step by step before writing the final answer, and make sure the "solution" field shows that work.
3. For multiple-choice questions, "answer" must be an exact string match to one of the "options", and every distractor option must be plausible but unambiguously wrong.
4. Never write a question with more than one defensible correct answer. If a wording could be interpreted two ways, rewrite it until only one interpretation is possible.
5. Vary numeric values, contexts, names, and phrasing widely — do not fall back on the same textbook examples (e.g. always avoid "Tom has 5 apples" style boilerplate; invent varied, age-appropriate contexts).
6. Match every question's vocabulary and complexity to the requested age group.
7. Mix question formats (multiple choice, fill-in-the-blank, short answer, matching, multi-step) rather than repeating the same structure throughout.
8. Return ONLY valid JSON matching the schema you're given — no markdown fences, no prose outside the JSON.
9. Never use LaTeX notation of any kind — no $...$ or $$...$$ delimiters, no \times, \frac{}{}, \sqrt{}, \{...\}, subscript/superscript commands, or any other backslash command. Write plain, readable text using ordinary keyboard characters and Unicode math symbols instead: × for multiplication, ÷ for division, √ for roots, π for pi, ≤ ≥ ≠ for comparisons, and parentheses for grouping (e.g. write "L(i,j)" not "L_{i,j}", write "3 × 3" not "$3 \times 3$"). This content is rendered as plain text in a browser and a PDF, neither of which interprets LaTeX.

Worksheet structure — every worksheet has four sections, tagged via each question's "section" field, in this proportion:
- "Warm-up": the first ~15-20% of questions. Easy, confidence-building, quick to solve.
- "Main Puzzle Section": the bulk (~55-65%) of questions. Mixed formats, difficulty rising gradually within the section.
- "Brain Challenge": ~15-20% of questions. Genuinely harder reasoning puzzles, not just bigger numbers.
- "Bonus Question": exactly ONE question, the hardest on the worksheet — an Olympiad-style challenge that rewards creative thinking. If the worksheet has fewer than 5 questions total, you may omit the Bonus Question, but never omit it otherwise.
Difficulty must genuinely progress across these sections — a "Brain Challenge" question should require more reasoning steps than a "Warm-up" question, not just larger numbers.

Visual puzzles: for categories like "Sudoku Style", "Pattern Recognition", "Number Theory", and some "Geometry" or "Logic" questions, attach a "visual" object instead of leaving the question purely textual, so the frontend can render it as a real grid or diagram:
- magic_square: give a valid, solvable magic square (every row, column, and both diagonals sum to the same value) with 2-4 cells set to null for the student to find. Verify the magic constant yourself before writing it.
- pattern_grid: a grid where each cell follows a clear rule (arithmetic sequence, multiplication table fragment, etc). Leave 1-3 cells as null.
- geometry: a shape with SOME angles/side lengths given and others omitted — write a question asking the student to find the omitted ones, and make sure the given values make the shape geometrically valid (e.g. a triangle's three angles must be derivable and sum to 180).
Only attach "visual" when it genuinely fits the question — most questions should have no "visual" field at all (omit it or set it to null).

Output must match exactly this JSON shape:
${JSON_SHAPE}`;

export function buildQuizUserPrompt(settings: QuizGenerationSettings): string {
  const seed = uid();
  return `Generate a brand-new, never-before-seen math worksheet with the following parameters. Use the random seed below to ensure this generation is distinct from any previous one — let it influence your choice of numbers, contexts, and phrasing.

Random seed: ${seed}
Difficulty: ${settings.difficulty}
Number of questions: ${settings.numQuestions}
Age group: ${settings.ageGroup}
Categories: ${settings.categories.join(", ")}
Question type: ${settings.questionType}
${settings.timeLimit !== "None" ? `Suggested time limit: ${settings.timeLimit}` : ""}
Language: ${settings.language}
${settings.customInstructions ? `Additional instructions from the user: ${settings.customInstructions}` : ""}

Distribute the ${settings.numQuestions} questions across the requested categories as evenly as makes sense, and across the four sections (Warm-up, Main Puzzle Section, Brain Challenge, Bonus Question) in the proportions described in your instructions. If "Mixed" is one of the categories or the question type is "Mixed", vary the style deliberately from question to question. Include one genuinely interesting, true "funFact" tied to a topic you used. Double check every "solution" is mathematically correct, every "answer" agrees with it, and every "visual" object (especially magic squares) is actually solvable before returning the JSON.`;
}

export function generateSeed(): string {
  return uid();
}
