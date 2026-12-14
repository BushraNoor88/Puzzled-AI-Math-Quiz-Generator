"use client";

import { useState } from "react";
import { Packer } from "docx";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildQuizDocx, QuizDocxOptions } from "./quiz-docx-document";
import { Quiz } from "@/types/quiz";
import { useToast } from "@/components/ui/use-toast";
import { recordDownload } from "@/lib/dashboard-stats";
import { triggerBlobDownload, filenameStem } from "@/lib/trigger-download";

export function DocxExportButton({
  quiz,
  options,
  label = "Download Word",
}: {
  quiz: Quiz;
  options?: QuizDocxOptions;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function handleExport() {
    setLoading(true);
    try {
      const doc = buildQuizDocx(quiz, options);
      const blob = await Packer.toBlob(doc);
      triggerBlobDownload(blob, `${filenameStem(quiz.quizTitle)}.docx`);
      recordDownload(quiz.ownerId, "docx");
      toast({ title: "Word document ready", description: "Your worksheet has been downloaded." });
    } catch {
      toast({ title: "Export failed", description: "Could not generate the Word document. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" onClick={handleExport} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <Download />}
      {loading ? "Preparing…" : label}
    </Button>
  );
}
