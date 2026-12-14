import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="graph-paper flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="font-display text-6xl text-indigo">404</div>
      <h1 className="font-display text-2xl font-semibold">That page doesn&apos;t add up</h1>
      <p className="max-w-sm text-ink-soft">The page you&apos;re looking for doesn&apos;t exist, or has moved.</p>
      <Button variant="primary" asChild>
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
