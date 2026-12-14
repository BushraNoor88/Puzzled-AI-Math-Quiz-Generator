import { NextRequest, NextResponse } from "next/server";
import { PrismaQuizRepository } from "@/lib/db/prisma-adapter";
import { logger } from "@/lib/logger";

const repo = new PrismaQuizRepository();

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quiz = await repo.get(id);
  if (!quiz) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  return NextResponse.json({ quiz });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await repo.remove(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error("quiz delete failed", { error: String(err) });
    return NextResponse.json({ error: "Could not delete quiz." }, { status: 500 });
  }
}
