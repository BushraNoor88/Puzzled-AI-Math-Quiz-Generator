"use client";

import { useState } from "react";
import { Save, RefreshCw, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuestionEditor } from "./question-editor";
import { FormattingPanel } from "./formatting-panel";
import { PdfExportButton } from "@/components/pdf/pdf-export-button";
import { DocxExportButton } from "@/components/docx/docx-export-button";
import { useQuizStore } from "@/store/quiz-store";
import { PdfTemplate, SECTION_ORDER, SECTION_BLURBS, WorksheetSection } from "@/types/quiz";
import { DEFAULT_FORMATTING_OPTIONS, DocumentFormattingOptions } from "@/lib/document-formatting";
import { getQuizRepository } from "@/lib/db";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/use-toast";

export function QuizPreview({ onRegenerate }: { onRegenerate: () => void }) {
  const { currentQuiz, setCurrentQuiz } = useQuizStore();
  const { user } = useAuth();
  const { toast } = useToast();
  const [formatting, setFormatting] = useState<DocumentFormattingOptions>(DEFAULT_FORMATTING_OPTIONS);
  const [saving, setSaving] = useState(false);

  if (!currentQuiz) return null;

  function updateFormatting(patch: Partial<DocumentFormattingOptions>) {
    setFormatting((prev) => ({ ...prev, ...patch }));
  }

  async function handleDeleteQuestion(id: string) {
    setCurrentQuiz({
      ...currentQuiz!,
      questions: currentQuiz!.questions.filter((q) => q.id !== id),
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const repo = getQuizRepository();
      const saved = await repo.save({ ...currentQuiz!, ownerId: user?.id ?? "anonymous" });
      setCurrentQuiz(saved);
      toast({ title: "Saved", description: "This quiz now appears in your dashboard." });
    } catch {
      toast({ title: "Could not save", description: "Please try again.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Quiz details</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Badge>{currentQuiz.questions.length} questions</Badge>
              <Badge variant="amber">{currentQuiz.totalMarks} marks</Badge>
              <Badge variant="outline">{currentQuiz.estimatedTotalTime}</Badge>
              <Badge variant="green">{currentQuiz.difficulty}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={currentQuiz.quizTitle}
              onChange={(e) => setCurrentQuiz({ ...currentQuiz, quizTitle: e.target.value })}
              className="font-display text-base"
            />
          </div>
          <div className="space-y-2">
            <Label>Instructions</Label>
            <Textarea
              value={currentQuiz.instructions}
              onChange={(e) => setCurrentQuiz({ ...currentQuiz, instructions: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Institution name (optional)</Label>
            <Input
              placeholder="e.g. Lincoln Middle School"
              value={currentQuiz.institutionName ?? ""}
              onChange={(e) => setCurrentQuiz({ ...currentQuiz, institutionName: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      {currentQuiz.funFact && (
        <Card className="border-amber/30 bg-amber-soft">
          <CardContent className="flex items-start gap-3 pt-6">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper-raised text-amber">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber">Fun fact</p>
              <p className="mt-0.5 text-sm text-ink-soft">{currentQuiz.funFact}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {SECTION_ORDER.map((section) => {
        const questionsInSection = currentQuiz.questions.filter((q) => q.section === section);
        if (questionsInSection.length === 0) return null;
        return (
          <div key={section} className="space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold tracking-tight">{section}</h3>
              <p className="text-sm text-ink-faint">{SECTION_BLURBS[section as WorksheetSection]}</p>
            </div>
            {questionsInSection.map((q) => {
              const globalIndex = currentQuiz.questions.findIndex((item) => item.id === q.id);
              return (
                <QuestionEditor key={q.id} question={q} index={globalIndex} onDelete={() => handleDeleteQuestion(q.id)} />
              );
            })}
          </div>
        );
      })}

      <Card>
        <CardHeader>
          <CardTitle>Export &amp; formatting</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormattingPanel
            template={currentQuiz.pdfTemplate}
            onTemplateChange={(t: PdfTemplate) => setCurrentQuiz({ ...currentQuiz, pdfTemplate: t })}
            options={formatting}
            onChange={updateFormatting}
          />

          <div className="flex flex-wrap gap-3 border-t border-border pt-5">
            <PdfExportButton quiz={currentQuiz} options={formatting} />
            <DocxExportButton quiz={currentQuiz} options={formatting} />
            <Button variant="outline" onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save to dashboard"}
            </Button>
            <Button variant="ghost" onClick={onRegenerate}>
              <RefreshCw className="h-4 w-4" /> Generate a new one
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
