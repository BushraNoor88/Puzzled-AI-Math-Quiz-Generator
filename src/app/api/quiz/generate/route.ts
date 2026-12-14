import { NextRequest, NextResponse } from "next/server";
import { getLlmProvider, runTwoStageGeneration } from "@/lib/llm";
import { generateSeed } from "@/lib/prompts/quiz-prompt";
import { llmQuizSchema, validateQuizSemantics } from "@/lib/validation/quiz-schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { uid } from "@/lib/utils";
import { Quiz, QuizGenerationSettings } from "@/types/quiz";

export const runtime = "nodejs";

const MAX_RETRIES = 2;

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anonymous";
  const rl = checkRateLimit(`generate:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment before generating another quiz." },
      { status: 429 }
    );
  }

  let body: { settings?: QuizGenerationSettings; ownerId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const settings = body.settings;
  if (!settings || !settings.categories?.length) {
    return NextResponse.json({ error: "Missing or invalid quiz settings." }, { status: 400 });
  }

  const provider = getLlmProvider();

  let lastError: string | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const { raw, stagesRun } = await runTwoStageGeneration(
        provider,
        settings,
        0.9 + attempt * 0.05 // nudge temperature up on retry for more variety
      );

      const parsedJson = safeJsonParse(raw);
      if (!parsedJson) {
        lastError = "Model returned malformed JSON.";
        logger.warn("quiz-generate: malformed JSON, retrying", { attempt, provider: provider.name });
        continue;
      }

      const validated = llmQuizSchema.safeParse(parsedJson);
      if (!validated.success) {
        lastError = "Model output failed schema validation.";
        logger.warn("quiz-generate: schema validation failed", {
          attempt,
          provider: provider.name,
          issues: validated.error.issues.slice(0, 5),
        });
        continue;
      }

      const semantics = validateQuizSemantics(validated.data, settings.questionType);
      if (!semantics.valid) {
        lastError = semantics.errors.join(" ");
        logger.warn("quiz-generate: semantic validation failed", { attempt, errors: semantics.errors });
        continue;
      }

      const now = new Date().toISOString();
      const totalMarks = validated.data.questions.reduce((sum, q) => sum + q.marks, 0);

      const quiz: Quiz = {
        id: uid(),
        quizTitle: validated.data.quizTitle,
        instructions: validated.data.instructions,
        difficulty: validated.data.difficulty,
        funFact: validated.data.funFact,
        settings,
        questions: validated.data.questions.map((q) => ({ ...q, id: uid(), visual: q.visual ?? undefined })),
        totalMarks,
        estimatedTotalTime: settings.timeLimit !== "None" ? settings.timeLimit : `${settings.numQuestions * 2} min`,
        seed: generateSeed(),
        createdAt: now,
        updatedAt: now,
        ownerId: body.ownerId ?? "anonymous",
        pdfTemplate: "Modern Academic",
      };

      logger.info("quiz-generate: success", {
        provider: provider.name,
        attempt,
        stagesRun,
        questions: quiz.questions.length,
      });
      return NextResponse.json({ quiz }, { status: 200 });
    } catch (err) {
      const causeMessage =
        err instanceof Error && "cause" in err && err.cause instanceof Error ? err.cause.message : undefined;
      lastError = causeMessage ?? (err instanceof Error ? err.message : "Unknown generation error.");
      logger.error("quiz-generate: provider error", { attempt, error: lastError, provider: provider.name });
    }
  }

  const isDev = process.env.NODE_ENV !== "production";
  return NextResponse.json(
    {
      error: `Quiz generation failed after ${MAX_RETRIES + 1} attempts.`,
      // Full detail only in development — production keeps this generic so
      // raw provider errors (which can include request internals) never
      // reach end users.
      ...(isDev ? { detail: lastError } : {}),
    },
    { status: 502 }
  );
}

function safeJsonParse(raw: string): unknown | null {
  try {
    return JSON.parse(raw);
  } catch {
    // Some models occasionally wrap JSON in stray text despite instructions;
    // try to salvage the outermost {...} block before giving up.
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}
