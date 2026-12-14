import { Quiz } from "@/types/quiz";
import { QuizRepository } from "./types";
import { prisma } from "./prisma-client";

/**
 * Production repository, backed by Postgres via Prisma. Activate it by
 * setting DATABASE_URL and switching `getQuizRepository()` in `index.ts`
 * (or by running the app on the server routes in `src/app/api/quiz/*`,
 * which already use this adapter directly).
 */
export class PrismaQuizRepository implements QuizRepository {
  async list(ownerId: string): Promise<Quiz[]> {
    const rows = await prisma.quiz.findMany({
      where: { ownerId },
      orderBy: { updatedAt: "desc" },
    });
    return rows.map(rowToQuiz);
  }

  async get(id: string): Promise<Quiz | null> {
    const row = await prisma.quiz.findUnique({ where: { id } });
    return row ? rowToQuiz(row) : null;
  }

  async save(quiz: Quiz): Promise<Quiz> {
    const row = await prisma.quiz.upsert({
      where: { id: quiz.id },
      create: quizToRow(quiz),
      update: quizToRow(quiz),
    });
    return rowToQuiz(row);
  }

  async remove(id: string): Promise<void> {
    await prisma.quiz.delete({ where: { id } });
  }

  async duplicate(id: string): Promise<Quiz> {
    const original = await prisma.quiz.findUniqueOrThrow({ where: { id } });
    const { id: _drop, ...rest } = original;
    const row = await prisma.quiz.create({
      data: { ...rest, quizTitle: `${original.quizTitle} (Copy)` },
    });
    return rowToQuiz(row);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToQuiz(row: any): Quiz {
  return {
    id: row.id,
    quizTitle: row.quizTitle,
    instructions: row.instructions,
    difficulty: row.difficulty,
    settings: row.settings,
    questions: row.questions,
    totalMarks: row.totalMarks,
    estimatedTotalTime: row.estimatedTotalTime,
    seed: row.seed,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ownerId: row.ownerId,
    pdfTemplate: row.pdfTemplate,
    institutionName: row.institutionName ?? undefined,
  };
}

function quizToRow(quiz: Quiz) {
  return {
    id: quiz.id,
    quizTitle: quiz.quizTitle,
    instructions: quiz.instructions,
    difficulty: quiz.difficulty,
    settings: quiz.settings as object,
    questions: quiz.questions as unknown as object,
    totalMarks: quiz.totalMarks,
    estimatedTotalTime: quiz.estimatedTotalTime,
    seed: quiz.seed,
    pdfTemplate: quiz.pdfTemplate,
    institutionName: quiz.institutionName,
    ownerId: quiz.ownerId,
  };
}
