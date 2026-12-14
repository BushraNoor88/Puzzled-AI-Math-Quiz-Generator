"use client";

import { Trash2, Lightbulb, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuizQuestion } from "@/types/quiz";
import { useQuizStore } from "@/store/quiz-store";
import { VisualPuzzle } from "./visual-puzzle";

export function QuestionEditor({ question, index, onDelete }: { question: QuizQuestion; index: number; onDelete: () => void }) {
  const updateQuestion = useQuizStore((s) => s.updateQuestion);

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex items-start justify-between gap-3">
          <span className="font-mono-num text-sm font-semibold text-indigo">Q{index + 1}</span>
          <div className="flex flex-wrap items-center gap-2">
            {question.tags.map((t) => (
              <Badge key={t} variant="outline">{t}</Badge>
            ))}
            <Badge variant="amber">{question.marks} marks</Badge>
            <Badge>{question.estimatedTime}</Badge>
            <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Delete question">
              <Trash2 className="h-4 w-4 text-red" />
            </Button>
          </div>
        </div>

        <Textarea
          value={question.question}
          onChange={(e) => updateQuestion(question.id, { question: e.target.value })}
          className="font-medium"
        />

        {question.visual && <VisualPuzzle visual={question.visual} />}

        {question.options.length > 0 && (
          <div className="space-y-2">
            {question.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-5 font-mono-num text-xs text-ink-faint">{String.fromCharCode(65 + i)}</span>
                <Input
                  value={opt}
                  onChange={(e) => {
                    const next = [...question.options];
                    next[i] = e.target.value;
                    updateQuestion(question.id, { options: next });
                  }}
                />
                {opt.trim() === question.answer.trim() && <CheckCircle2 className="h-4 w-4 shrink-0 text-green" />}
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-faint">Correct answer</label>
            <Input
              value={question.answer}
              onChange={(e) => updateQuestion(question.id, { answer: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium text-ink-faint">
              <Lightbulb className="h-3 w-3" /> Hint
            </label>
            <Input
              value={question.hint}
              onChange={(e) => updateQuestion(question.id, { hint: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-faint">Full solution</label>
          <Textarea
            value={question.solution}
            onChange={(e) => updateQuestion(question.id, { solution: e.target.value })}
          />
        </div>
      </CardContent>
    </Card>
  );
}
