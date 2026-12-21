"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Check, Copy, Link2, Link2Off } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { disableShare, enableShare, getShare, shareUrl } from "@/lib/student-api";
import type { ShareInfo } from "@/types/student";
import type { Quiz } from "@/types/quiz";

/** Lets a teacher create / stop the public link that students use to take a quiz. */
export function ShareDialog({ quiz, onClose }: { quiz: Quiz | null; onClose: () => void }) {
  const { toast } = useToast();
  const [share, setShare] = useState<ShareInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const quizId = quiz?.id;

  useEffect(() => {
    if (!quizId) return;
    let cancelled = false;
    getShare(quizId)
      .then((s) => !cancelled && setShare(s))
      .catch(() => !cancelled && setShare(null));
    return () => {
      cancelled = true;
    };
  }, [quizId]);

  async function run(action: () => Promise<void>, failMessage: string) {
    setLoading(true);
    try {
      await action();
    } catch (err) {
      toast({ title: failMessage, description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  const link = share?.active ? shareUrl(share.shareCode) : "";

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <Dialog open={!!quiz} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share with students</DialogTitle>
          <DialogDescription>
            Students open the link, enter their name and take the quiz online. It is graded automatically and you see the results.
          </DialogDescription>
        </DialogHeader>

        {quiz && (
          <div className="space-y-4">
            <p className="text-sm font-medium">{quiz.quizTitle}</p>

            {share?.active ? (
              <>
                <div className="flex gap-2">
                  <Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Student link" />
                  <Button variant="outline" onClick={copy} aria-label="Copy link">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="subtle" asChild>
                    <Link href={`/results/${quiz.id}`}>
                      <BarChart3 className="h-4 w-4" /> View results
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-red hover:bg-red-soft"
                    disabled={loading}
                    onClick={() =>
                      run(async () => {
                        await disableShare(quiz.id);
                        setShare({ shareCode: share.shareCode, active: false });
                        toast({ title: "Sharing stopped", description: "The link no longer works. Past results are kept." });
                      }, "Could not stop sharing")
                    }
                  >
                    <Link2Off className="h-4 w-4" /> Stop sharing
                  </Button>
                </div>
              </>
            ) : (
              <Button
                variant="primary"
                disabled={loading}
                onClick={() =>
                  run(async () => {
                    setShare(await enableShare(quiz.id));
                  }, "Could not create the link")
                }
              >
                <Link2 className="h-4 w-4" /> {share ? "Turn the link back on" : "Create student link"}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
