import { NextRequest, NextResponse } from "next/server";
import { PrismaQuizRepository } from "@/lib/db/prisma-adapter";
import { logger } from "@/lib/logger";
import { Quiz } from "@/types/quiz";

const repo = new PrismaQuizRepository();

/**
 * NOTE: These routes require DATABASE_URL to be configured (see
 * prisma/schema.prisma and the README). The client-side Dashboard uses the
 * localStorage repository by default so the app runs without a database;
 * point the Dashboard at these routes instead once Postgres is provisioned.
 */
export async function GET(req: NextRequest) {
  const ownerId = req.nextUrl.searchParams.get("ownerId");
  if (!ownerId) return NextResponse.json({ error: "ownerId is required." }, { status: 400 });

  try {
    const quizzes = await repo.list(ownerId);
    return NextResponse.json({ quizzes });
  } catch (err) {
    logger.error("quiz list failed", { error: String(err) });
    return NextResponse.json({ error: "Could not load quizzes. Is DATABASE_URL configured?" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const quiz = (await req.json()) as Quiz;
    if (!quiz?.id || !quiz?.quizTitle) {
      return NextResponse.json({ error: "Invalid quiz payload." }, { status: 400 });
    }
    const saved = await repo.save(quiz);
    return NextResponse.json({ quiz: saved });
  } catch (err) {
    logger.error("quiz save failed", { error: String(err) });
    return NextResponse.json({ error: "Could not save quiz." }, { status: 500 });
  }
}
