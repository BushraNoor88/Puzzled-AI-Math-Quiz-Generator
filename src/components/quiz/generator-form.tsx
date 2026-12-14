"use client";

import { Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useQuizStore } from "@/store/quiz-store";
import {
  AgeGroup,
  Difficulty,
  PuzzleCategory,
  QuestionType,
  QuizTheme,
  TimeLimit,
} from "@/types/quiz";

const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard", "Expert", "Olympiad"];
const QUESTION_COUNTS = [5, 10, 15, 20, 25, 50] as const;
const AGE_GROUPS: AgeGroup[] = ["Kids", "Middle School", "High School", "College", "Adults"];
const CATEGORIES: PuzzleCategory[] = [
  "Arithmetic",
  "Algebra",
  "Geometry",
  "Number Theory",
  "Logic",
  "Probability",
  "Statistics",
  "Brain Teasers",
  "Word Problems",
  "Pattern Recognition",
  "Sudoku Style",
  "Sequence Problems",
  "Mixed",
];
const QUESTION_TYPES: QuestionType[] = ["MCQs", "Fill in the Blank", "Short Answer", "Multi-step Problem", "Mixed"];
const TIME_LIMITS: TimeLimit[] = ["None", "10 min", "20 min", "30 min", "45 min", "60 min"];
const THEMES: QuizTheme[] = ["Classic", "Modern", "Minimal", "Colorful", "Dark"];

export function GeneratorForm({ onGenerate }: { onGenerate: () => void }) {
  const { settings, setSettings, toggleCategory, isGenerating } = useQuizStore();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Difficulty &amp; length</CardTitle>
          <CardDescription>How hard, and how many questions.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Difficulty level</Label>
            <Select value={settings.difficulty} onValueChange={(v) => setSettings({ difficulty: v as Difficulty })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {DIFFICULTIES.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Number of questions</Label>
            <Select
              value={String(settings.numQuestions)}
              onValueChange={(v) => setSettings({ numQuestions: Number(v) as typeof settings.numQuestions })}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {QUESTION_COUNTS.map((n) => (
                  <SelectItem key={n} value={String(n)}>{n} questions</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Age group</Label>
            <Select value={settings.ageGroup} onValueChange={(v) => setSettings({ ageGroup: v as AgeGroup })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {AGE_GROUPS.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Time limit</Label>
            <Select value={settings.timeLimit} onValueChange={(v) => setSettings({ timeLimit: v as TimeLimit })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIME_LIMITS.map((t) => (
                  <SelectItem key={t} value={t}>{t === "None" ? "No limit" : t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Puzzle categories</CardTitle>
          <CardDescription>Select one or more. "Mixed" blends styles within the quiz.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <label key={c} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2.5 text-sm hover:bg-paper">
                <Checkbox checked={settings.categories.includes(c)} onCheckedChange={() => toggleCategory(c)} />
                {c}
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Question type</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={settings.questionType}
            onValueChange={(v) => setSettings({ questionType: v as QuestionType })}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          >
            {QUESTION_TYPES.map((t) => (
              <label key={t} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2.5 text-sm hover:bg-paper">
                <RadioGroupItem value={t} />
                {t}
              </label>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Look &amp; feel</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Theme</Label>
            <Select value={settings.theme} onValueChange={(v) => setSettings({ theme: v as QuizTheme })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {THEMES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Language</Label>
            <Select value={settings.language} onValueChange={(v) => setSettings({ language: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="English">English</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-ink-faint">More languages coming — the prompt layer already supports any locale string.</p>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Custom instructions (optional)</Label>
            <Textarea
              placeholder="e.g. Focus on fractions and decimals, avoid negative numbers…"
              value={settings.customInstructions}
              onChange={(e) => setSettings({ customInstructions: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <Button size="lg" variant="primary" className="w-full" onClick={onGenerate} disabled={isGenerating}>
        {isGenerating ? <Loader2 className="animate-spin" /> : <Wand2 />}
        {isGenerating ? "Generating your quiz…" : "Generate quiz"}
      </Button>
    </div>
  );
}
