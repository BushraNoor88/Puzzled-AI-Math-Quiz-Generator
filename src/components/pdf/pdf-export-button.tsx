"use client";

import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuizPdfDocument, QuizPdfOptions } from "./quiz-pdf-document";
import { Quiz } from "@/types/quiz";
import { useToast } from "@/components/ui/use-toast";
import { recordDownload } from "@/lib/dashboard-stats";
import { triggerBlobDownload, filenameStem } from "@/lib/trigger-download";

export function PdfExportButton({
  quiz,
  options,
  label = "Download PDF",
}: {
  quiz: Quiz;
  options?: QuizPdfOptions;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function handleExport() {
    setLoading(true);
    try {
      const blob = await pdf(<QuizPdfDocument quiz={quiz} options={options} />).toBlob();
      triggerBlobDownload(blob, `${filenameStem(quiz.quizTitle)}.pdf`);
      recordDownload(quiz.ownerId, "pdf");
      toast({ title: "PDF ready", description: "Your worksheet has been downloaded." });
    } catch {
      toast({ title: "Export failed", description: "Could not generate the PDF. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="primary" onClick={handleExport} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <Download />}
      {loading ? "Preparing…" : label}
    </Button>
  );
}
