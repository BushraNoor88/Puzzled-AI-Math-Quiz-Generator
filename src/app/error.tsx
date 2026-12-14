"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-soft text-red">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
      <p className="max-w-sm text-ink-soft">
        An unexpected error interrupted the page. You can try again, or head back to the homepage.
      </p>
      <div className="flex gap-3">
        <Button variant="primary" onClick={reset}>Try again</Button>
        <Button variant="outline" onClick={() => (window.location.href = "/")}>Go home</Button>
      </div>
    </div>
  );
}
