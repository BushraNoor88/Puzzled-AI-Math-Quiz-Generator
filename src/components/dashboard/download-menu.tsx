"use client";

import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { Packer } from "docx";
import { Download, Loader2, FileText, FileType } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { QuizPdfDocument } from "@/components/pdf/quiz-pdf-document";
import { buildQuizDocx } from "@/components/docx/quiz-docx-document";
import { Quiz } from "@/types/quiz";
import { useToast } from "@/components/ui/use-toast";
import { recordDownload } from "@/lib/dashboard-stats";
import { triggerBlobDownload, filenameStem } from "@/lib/trigger-download";

export function DownloadMenu({ quiz }: { quiz: Quiz }) {
  const [loading, setLoading] = useState<"pdf" | "docx" | null>(null);
  const { toast } = useToast();

  async function handleDownload(format: "pdf" | "docx") {
    setLoading(format);
    try {
      if (format === "pdf") {
        const blob = await pdf(<QuizPdfDocument quiz={quiz} />).toBlob();
        triggerBlobDownload(blob, `${filenameStem(quiz.quizTitle)}.pdf`);
      } else {
        const blob = await Packer.toBlob(buildQuizDocx(quiz));
        triggerBlobDownload(blob, `${filenameStem(quiz.quizTitle)}.docx`);
      }
      recordDownload(quiz.ownerId, format);
      toast({ title: `${format === "pdf" ? "PDF" : "Word document"} ready`, description: "Your worksheet has been downloaded." });
    } catch {
      toast({ title: "Export failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setLoading(null);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="primary" size="sm" disabled={loading !== null}>
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Download
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => handleDownload("pdf")}>
          <FileText /> Download as PDF
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => handleDownload("docx")}>
          <FileType /> Download as Word
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
