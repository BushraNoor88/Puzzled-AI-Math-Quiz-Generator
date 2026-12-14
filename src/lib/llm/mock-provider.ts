import { LlmProvider } from "./types";

/**
 * Generates worksheet JSON locally using randomized templates instead of
 * calling a real model — see `getLlmProvider()`. Produces the same sectioned
 * structure (Warm-up / Main / Brain Challenge / Bonus) and the same visual
 * puzzle metadata (magic squares, pattern grids, geometry) a real LLM is
 * instructed to produce, so the demo experience matches production.
 */
export class MockProvider implements LlmProvider {
  readonly name = "mock";

  async generateJson({ userPrompt }: { systemPrompt: string; userPrompt: string }): Promise<string> {
    const params = extractParams(userPrompt);
    const sections = buildSectionPlan(params.numQuestions);

    const questions = sections.map((section) => buildQuestion(params, section));

    const payload = {
      quizTitle: `${params.difficulty} ${params.categories[0] ?? "Math"} Worksheet`,
      difficulty: params.difficulty,
      instructions:
        "Read each question carefully, show all working in the space provided, and circle your final answer.",
      funFact: FUN_FACTS[rand(0, FUN_FACTS.length - 1)],
      questions,
    };

    return JSON.stringify(payload);
  }
}

const FUN_FACTS = [
  "Zero is the only number that can't be represented in Roman numerals.",
  "A 'googol' is 1 followed by 100 zeros — and it's smaller than the number of atoms some physicists estimate exist in the observable universe.",
  "The symbol for pi (π) was first used by Welsh mathematician William Jones in 1706.",
  "Every whole number greater than 1 is either prime, or can be written as a unique product of primes.",
  "A 3×3 magic square using the numbers 1–9 always has a magic constant of 15.",
  "The Fibonacci sequence appears in the spiral patterns of sunflower seeds and pinecones.",
];

function extractParams(prompt: string) {
  const numMatch = prompt.match(/Number of questions:\s*(\d+)/i);
  const diffMatch = prompt.match(/Difficulty:\s*([A-Za-z]+)/i);
  const catMatch = prompt.match(/Categories:\s*(.+)/i);
  const typeMatch = prompt.match(/Question type:\s*(.+)/i);

  return {
    numQuestions: numMatch ? parseInt(numMatch[1], 10) : 10,
    difficulty: (diffMatch?.[1] as string) || "Medium",
    categories: catMatch ? catMatch[1].split(",").map((c) => c.trim()) : ["Arithmetic"],
    questionType: typeMatch?.[1]?.trim() || "Mixed",
  };
}

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type Section = "Warm-up" | "Main Puzzle Section" | "Brain Challenge" | "Bonus Question";

/** Distributes N questions across the four sections in the proportions the real prompt asks for. */
function buildSectionPlan(numQuestions: number): Section[] {
  const hasBonus = numQuestions >= 5;
  const bonusCount = hasBonus ? 1 : 0;
  const remaining = numQuestions - bonusCount;
  const warmupCount = Math.max(1, Math.round(remaining * 0.18));
  const brainCount = Math.max(hasBonus ? 1 : 0, Math.round(remaining * 0.18));
  const mainCount = Math.max(1, remaining - warmupCount - brainCount);

  const plan: Section[] = [
    ...Array(warmupCount).fill("Warm-up"),
    ...Array(mainCount).fill("Main Puzzle Section"),
    ...Array(brainCount).fill("Brain Challenge"),
    ...Array(bonusCount).fill("Bonus Question"),
  ];
  return plan.slice(0, numQuestions);
}

const DIFFICULTY_LADDER = ["Easy", "Medium", "Hard", "Expert", "Olympiad"];

function difficultyForSection(base: string, section: Section): string {
  const baseIndex = Math.max(DIFFICULTY_LADDER.indexOf(base), 0);
  if (section === "Warm-up") return DIFFICULTY_LADDER[Math.max(baseIndex - 1, 0)];
  if (section === "Brain Challenge") return DIFFICULTY_LADDER[Math.min(baseIndex + 1, DIFFICULTY_LADDER.length - 1)];
  if (section === "Bonus Question") return "Olympiad";
  return base;
}

function marksForSection(section: Section): number {
  switch (section) {
    case "Warm-up":
      return 1;
    case "Brain Challenge":
      return 4;
    case "Bonus Question":
      return 6;
    default:
      return 2;
  }
}

/** Base valid 3x3 magic square (magic constant 15). Adding a constant offset to every cell keeps it valid. */
const BASE_MAGIC_3X3 = [8, 1, 6, 3, 5, 7, 4, 9, 2];

function buildMagicSquareVisual() {
  const offset = rand(0, 40);
  const full = BASE_MAGIC_3X3.map((n) => n + offset);
  const magicConstant = 15 + offset * 3;
  const missingCount = rand(2, 4);
  const missingIndices = shuffle([...Array(9).keys()]).slice(0, missingCount).sort((a, b) => a - b);
  const numbers: (number | null)[] = full.map((n, i) => (missingIndices.includes(i) ? null : n));

  return {
    visual: { type: "magic_square" as const, gridSize: 3, numbers },
    question: `Complete the magic square so every row, column, and diagonal adds up to ${magicConstant}.`,
    answer: missingIndices.map((i) => full[i]).join(", "),
    solution: `Every row, column, and diagonal must sum to the magic constant, ${magicConstant}. Reading the blanks left-to-right, top-to-bottom: ${missingIndices
      .map((i) => `cell ${i + 1} = ${full[i]}`)
      .join("; ")}.`,
  };
}

function buildPatternGridVisual() {
  const rows = 2;
  const columns = 3;
  const start = rand(1, 10);
  const step = rand(2, 6);
  const full = Array.from({ length: rows * columns }, (_, i) => start + i * step);
  const missingCount = rand(1, 2);
  const missingIndices = shuffle([...Array(rows * columns).keys()]).slice(0, missingCount).sort((a, b) => a - b);
  const cells: (number | string | null)[] = full.map((n, i) => (missingIndices.includes(i) ? null : n));

  return {
    visual: { type: "pattern_grid" as const, rows, columns, cells },
    question: `Fill in the missing cell(s). Each cell follows the same pattern: start at ${start}, add ${step} each time.`,
    answer: missingIndices.map((i) => full[i]).join(", "),
    solution: `The grid increases by ${step} at each step, reading left-to-right then top-to-bottom, starting from ${start}. ${missingIndices
      .map((i) => `Cell ${i + 1} = ${start} + ${i} × ${step} = ${full[i]}`)
      .join("; ")}.`,
  };
}

function buildTriangleVisual() {
  const angleA = rand(30, 80);
  const angleB = rand(30, 80);
  const angleC = 180 - angleA - angleB;

  return {
    visual: { type: "geometry" as const, shape: "triangle" as const, angles: { A: angleA, B: angleB } },
    question: `A triangle has angle A = ${angleA}° and angle B = ${angleB}°. What is angle C?`,
    answer: `${angleC}°`,
    solution: `The angles of a triangle always sum to 180°. Angle C = 180° − ${angleA}° − ${angleB}° = ${angleC}°.`,
  };
}

type BuiltQuestion = { visual?: unknown; question: string; answer: string; solution: string };

// --- Arithmetic ---
function buildAddSub(): BuiltQuestion {
  const a = rand(12, 98);
  const b = rand(4, 47);
  const op = Math.random() > 0.5 ? "+" : "-";
  const answer = op === "+" ? a + b : a - b;
  return {
    question: `Compute: ${a} ${op} ${b}`,
    answer: String(answer),
    solution: `${a} ${op} ${b} = ${answer}. Line up the digits by place value and ${op === "+" ? "add" : "subtract"} carefully.`,
  };
}
function buildMultiplication(): BuiltQuestion {
  const a = rand(6, 24);
  const b = rand(3, 12);
  return {
    question: `Compute: ${a} × ${b}`,
    answer: String(a * b),
    solution: `${a} × ${b} = ${a * b}.`,
  };
}
function buildDivisionExact(): BuiltQuestion {
  const divisor = rand(3, 12);
  const quotient = rand(4, 15);
  const dividend = divisor * quotient;
  return {
    question: `Compute: ${dividend} ÷ ${divisor}`,
    answer: String(quotient),
    solution: `${dividend} ÷ ${divisor} = ${quotient} (since ${divisor} × ${quotient} = ${dividend}).`,
  };
}

// --- Algebra ---
function buildLinearEquation(): BuiltQuestion {
  const x = rand(2, 12);
  const b = rand(1, 20);
  const m = rand(2, 9);
  const rhs = m * x + b;
  return {
    question: `Solve for x: ${m}x + ${b} = ${rhs}`,
    answer: String(x),
    solution: `Subtract ${b} from both sides to get ${m}x = ${rhs - b}, then divide by ${m} to get x = ${x}.`,
  };
}
function buildExpressionEval(): BuiltQuestion {
  const x = rand(2, 10);
  const m = rand(2, 8);
  const b = rand(1, 15);
  return {
    question: `Evaluate ${m}x − ${b} when x = ${x}.`,
    answer: String(m * x - b),
    solution: `Substitute x = ${x}: ${m} × ${x} − ${b} = ${m * x} − ${b} = ${m * x - b}.`,
  };
}

// --- Geometry (non-visual variants; buildTriangleVisual covers the visual case) ---
function buildRectangleQuestion(): BuiltQuestion {
  const l = rand(4, 20);
  const w = rand(3, 15);
  const askArea = Math.random() > 0.5;
  return askArea
    ? {
        question: `A rectangle has length ${l} cm and width ${w} cm. What is its area?`,
        answer: `${l * w} cm²`,
        solution: `Area = length × width = ${l} × ${w} = ${l * w} cm².`,
      }
    : {
        question: `A rectangle has length ${l} cm and width ${w} cm. What is its perimeter?`,
        answer: `${2 * (l + w)} cm`,
        solution: `Perimeter = 2 × (length + width) = 2 × (${l} + ${w}) = ${2 * (l + w)} cm.`,
      };
}
function buildCircleQuestion(): BuiltQuestion {
  const r = rand(3, 12);
  const askArea = Math.random() > 0.5;
  return askArea
    ? {
        question: `A circle has radius ${r} cm. What is its area, in terms of π?`,
        answer: `${r * r}π cm²`,
        solution: `Area = πr² = π × ${r}² = ${r * r}π cm².`,
      }
    : {
        question: `A circle has radius ${r} cm. What is its circumference, in terms of π?`,
        answer: `${2 * r}π cm`,
        solution: `Circumference = 2πr = 2 × π × ${r} = ${2 * r}π cm.`,
      };
}
function buildSquareQuestion(): BuiltQuestion {
  const side = rand(3, 18);
  return {
    question: `A square has side length ${side} cm. What is its area?`,
    answer: `${side * side} cm²`,
    solution: `Area of a square = side² = ${side}² = ${side * side} cm².`,
  };
}

// --- Number Theory ---
function buildPrimeCheck(): BuiltQuestion {
  const n = rand(20, 90);
  const isPrime = (x: number) => {
    for (let i = 2; i <= Math.sqrt(x); i++) if (x % i === 0) return false;
    return x > 1;
  };
  return {
    question: `Is ${n} a prime number? Answer "Yes" or "No".`,
    answer: isPrime(n) ? "Yes" : "No",
    solution: `Check divisibility by every integer up to √${n} ≈ ${Math.floor(Math.sqrt(n))}. ${
      isPrime(n) ? `${n} has no divisors other than 1 and itself, so it is prime.` : `${n} has a factor other than 1 and itself, so it is not prime.`
    }`,
  };
}
function buildFactorCount(): BuiltQuestion {
  const candidates = [12, 16, 18, 20, 24, 28, 30, 36, 40, 45];
  const n = candidates[rand(0, candidates.length - 1)];
  const factors: number[] = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) factors.push(i);
  return {
    question: `How many factors does ${n} have?`,
    answer: String(factors.length),
    solution: `The factors of ${n} are ${factors.join(", ")} — that's ${factors.length} factors in total.`,
  };
}
function buildGcdQuestion(): BuiltQuestion {
  const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
  const a = rand(12, 60);
  const b = rand(12, 60);
  const g = gcd(a, b);
  return {
    question: `What is the greatest common divisor (GCD) of ${a} and ${b}?`,
    answer: String(g),
    solution: `Using the Euclidean algorithm on ${a} and ${b}, the greatest common divisor is ${g}.`,
  };
}

// --- Logic ---
const LOGIC_NAMES = ["Amara", "Kian", "Priya", "Oscar", "Layla", "Diego"];
function buildOrderingLogic(): BuiltQuestion {
  const names = shuffle(LOGIC_NAMES).slice(0, 3);
  return {
    question: `${names[0]} is older than ${names[1]}. ${names[1]} is older than ${names[2]}. Who is the youngest?`,
    answer: names[2],
    solution: `Since ${names[0]} > ${names[1]} > ${names[2]} in age, ${names[2]} must be the youngest.`,
  };
}
const LOGIC_STATEMENTS: [string, boolean][] = [
  ["Every square is a rectangle.", true],
  ["Every rectangle is a square.", false],
  ["An even number is always divisible by 2.", true],
  ["The sum of two odd numbers is always odd.", false],
  ["A prime number greater than 2 is always odd.", true],
];
function buildTrueFalseLogic(): BuiltQuestion {
  const [statement, isTrue] = LOGIC_STATEMENTS[rand(0, LOGIC_STATEMENTS.length - 1)];
  return {
    question: `True or False: "${statement}"`,
    answer: isTrue ? "True" : "False",
    solution: isTrue
      ? `This statement holds in every case, so it is True.`
      : `This statement fails for at least one example, so it is False.`,
  };
}

// --- Probability ---
function buildDiceProbability(): BuiltQuestion {
  const type = rand(0, 1);
  if (type === 0) {
    const target = rand(1, 6);
    return {
      question: `A standard six-sided die is rolled once. What is the probability of rolling a ${target}?`,
      answer: "1/6",
      solution: `There is exactly one favorable outcome (rolling a ${target}) out of 6 equally likely outcomes, so the probability is 1/6.`,
    };
  }
  return {
    question: `A standard six-sided die is rolled once. What is the probability of rolling an even number?`,
    answer: "1/2",
    solution: `The even outcomes are 2, 4, and 6 — 3 out of 6 equally likely outcomes, so the probability is 3/6 = 1/2.`,
  };
}
function buildCoinProbability(): BuiltQuestion {
  return {
    question: `A fair coin is flipped twice. What is the probability of getting two heads?`,
    answer: "1/4",
    solution: `Each flip has 2 outcomes, so there are 2 × 2 = 4 equally likely outcomes total, and only 1 (heads, heads) matches. Probability = 1/4.`,
  };
}

// --- Statistics ---
function buildMeanQuestion(): BuiltQuestion {
  const data = Array.from({ length: 5 }, () => rand(2, 20));
  const mean = data.reduce((a, b) => a + b, 0) / data.length;
  return {
    question: `Find the mean of this data set: ${data.join(", ")}`,
    answer: mean.toFixed(mean % 1 === 0 ? 0 : 2),
    solution: `Mean = sum ÷ count = ${data.join(" + ")} = ${data.reduce((a, b) => a + b, 0)} ÷ ${data.length} = ${mean.toFixed(2)}.`,
  };
}
function buildModeQuestion(): BuiltQuestion {
  const repeated = rand(2, 15);
  const data = shuffle([repeated, repeated, rand(1, 20), rand(1, 20), rand(1, 20)]);
  return {
    question: `Find the mode of this data set: ${data.join(", ")}`,
    answer: String(repeated),
    solution: `${repeated} appears more often than any other value in the data set, so it is the mode.`,
  };
}

// --- Brain Teasers ---
function buildAgeRiddle(): BuiltQuestion {
  const years = rand(3, 10);
  const futureAge = rand(20, 40);
  const currentAge = futureAge - years;
  return {
    question: `In ${years} years, Sam will be ${futureAge} years old. How old is Sam now?`,
    answer: String(currentAge),
    solution: `Current age = future age − years passed = ${futureAge} − ${years} = ${currentAge}.`,
  };
}
function buildNumberRiddle(): BuiltQuestion {
  const n = rand(3, 20);
  const doubled = n * 2;
  const plus = rand(2, 10);
  const result = doubled + plus;
  return {
    question: `I am thinking of a number. If you double it and add ${plus}, you get ${result}. What is the number?`,
    answer: String(n),
    solution: `Working backward: ${result} − ${plus} = ${doubled}, then ${doubled} ÷ 2 = ${n}.`,
  };
}

// --- Word Problems ---
function buildShoppingWordProblem(): BuiltQuestion {
  const price = rand(3, 15);
  const qty = rand(2, 9);
  const total = price * qty;
  return {
    question: `Each notebook costs $${price}. How much do ${qty} notebooks cost in total?`,
    answer: `$${total}`,
    solution: `Total cost = price × quantity = $${price} × ${qty} = $${total}.`,
  };
}
function buildDistanceWordProblem(): BuiltQuestion {
  const speed = rand(20, 80);
  const hours = rand(2, 6);
  return {
    question: `A car travels at ${speed} km/h for ${hours} hours. How far does it travel?`,
    answer: `${speed * hours} km`,
    solution: `Distance = speed × time = ${speed} × ${hours} = ${speed * hours} km.`,
  };
}

// --- Sequences (non-visual variants; buildPatternGridVisual covers the visual case) ---
function buildArithmeticSequenceText(): BuiltQuestion {
  const start = rand(1, 15);
  const step = rand(2, 9);
  const terms = Array.from({ length: 4 }, (_, i) => start + i * step);
  const next = start + 4 * step;
  return {
    question: `What is the next number in the sequence: ${terms.join(", ")}, ...?`,
    answer: String(next),
    solution: `Each term increases by ${step}. The next term is ${terms[3]} + ${step} = ${next}.`,
  };
}
function buildGeometricSequenceText(): BuiltQuestion {
  const start = rand(1, 5);
  const ratio = rand(2, 3);
  const terms = Array.from({ length: 4 }, (_, i) => start * ratio ** i);
  const next = start * ratio ** 4;
  return {
    question: `What is the next number in the sequence: ${terms.join(", ")}, ...?`,
    answer: String(next),
    solution: `Each term is multiplied by ${ratio}. The next term is ${terms[3]} × ${ratio} = ${next}.`,
  };
}

/**
 * Every requested category maps to 2-3 different generator functions, and
 * a different one is picked at random each time a question in that category
 * is built — this is what actually produces varied worksheets even when the
 * user selects only one category. Categories with a visual-puzzle option
 * (Geometry, Pattern Recognition, Sequence Problems) mix visual and
 * text-only variants rather than always using the visual one.
 */
const CATEGORY_GENERATORS: Record<string, Array<() => BuiltQuestion>> = {
  Arithmetic: [buildAddSub, buildMultiplication, buildDivisionExact],
  Algebra: [buildLinearEquation, buildExpressionEval],
  Geometry: [buildRectangleQuestion, buildCircleQuestion, buildSquareQuestion, buildTriangleVisual, buildTriangleVisual],
  "Number Theory": [buildPrimeCheck, buildFactorCount, buildGcdQuestion],
  Logic: [buildOrderingLogic, buildTrueFalseLogic],
  Probability: [buildDiceProbability, buildCoinProbability],
  Statistics: [buildMeanQuestion, buildModeQuestion],
  "Brain Teasers": [buildAgeRiddle, buildNumberRiddle],
  "Word Problems": [buildShoppingWordProblem, buildDistanceWordProblem],
  "Pattern Recognition": [buildPatternGridVisual, buildArithmeticSequenceText],
  "Sudoku Style": [buildMagicSquareVisual],
  "Sequence Problems": [buildPatternGridVisual, buildArithmeticSequenceText, buildGeometricSequenceText],
};

const ALL_CONCRETE_CATEGORIES = Object.keys(CATEGORY_GENERATORS);

function resolveCategory(requested: string[]): string {
  const pick = requested[rand(0, requested.length - 1)] || "Arithmetic";
  if (pick === "Mixed" || !CATEGORY_GENERATORS[pick]) {
    return ALL_CONCRETE_CATEGORIES[rand(0, ALL_CONCRETE_CATEGORIES.length - 1)];
  }
  return pick;
}

function buildQuestion(
  params: { difficulty: string; categories: string[]; questionType: string },
  section: Section
) {
  const category = resolveCategory(params.categories);
  const generators = CATEGORY_GENERATORS[category] ?? CATEGORY_GENERATORS.Arithmetic;
  const built = generators[rand(0, generators.length - 1)]();
  const visual = "visual" in built ? built.visual : undefined;

  const wantsMcq =
    !visual && (params.questionType === "MCQs" || (params.questionType === "Mixed" && Math.random() > 0.5));
  let options: string[] = [];
  if (wantsMcq) {
    const numericAnswer = parseFloat(built.answer.replace(/[^0-9.-]/g, ""));
    const distractors = Number.isFinite(numericAnswer)
      ? [numericAnswer + rand(1, 5), numericAnswer - rand(1, 5), numericAnswer + rand(6, 12)]
      : ["Option B", "Option C", "Option D"];
    options = [built.answer, ...distractors.map(String)].sort(() => Math.random() - 0.5);
  }

  const difficulty = difficultyForSection(params.difficulty, section);

  return {
    question: built.question,
    options,
    answer: built.answer,
    solution: built.solution,
    hint: "Break the problem into smaller steps and double-check your work.",
    marks: marksForSection(section),
    difficulty,
    estimatedTime: section === "Bonus Question" ? "8 min" : section === "Brain Challenge" ? "5 min" : "2 min",
    tags: [category],
    section,
    ...(visual ? { visual } : {}),
  };
}
