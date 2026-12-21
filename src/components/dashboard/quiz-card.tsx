"use client";

import Link from "next/link";
import { Copy, Trash2, Pencil, Share2, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DownloadMenu } from "./download-menu";
import { Quiz } from "@/types/quiz";
import { formatDate } from "@/lib/utils";

export function QuizCard({
  quiz,
  onDuplicate,
  onDelete,
  onEdit,
  onShare,
}: {
  quiz: Quiz;
  onDuplicate: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onShare: () => void;
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="line-clamp-2">{quiz.quizTitle}</CardTitle>
          <Badge variant="outline">{quiz.difficulty}</Badge>
        </div>
        <p className="text-xs text-ink-faint">Updated {formatDate(quiz.updatedAt)}</p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <Badge>{quiz.questions.length} questions</Badge>
          <Badge variant="amber">{quiz.totalMarks} marks</Badge>
          {quiz.settings.categories.slice(0, 2).map((c) => (
            <Badge key={c} variant="outline">{c}</Badge>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
          <Button variant="outline" size="sm" onClick={onDuplicate}>
            <Copy className="h-3.5 w-3.5" /> Duplicate
          </Button>
          <Button variant="outline" size="sm" onClick={onShare}>
            <Share2 className="h-3.5 w-3.5" /> Share
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/results/${quiz.id}`}>
              <BarChart3 className="h-3.5 w-3.5" /> Results
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete} className="text-red hover:bg-red-soft">
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
          <div className="ml-auto">
            <DownloadMenu quiz={quiz} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
