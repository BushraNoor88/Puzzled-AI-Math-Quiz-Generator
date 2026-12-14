import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm text-ink-faint sm:flex-row">
        <p>© {new Date().getFullYear()} Puzzled. Every quiz, freshly solved for.</p>
        <div className="flex gap-6">
          <Link href="/generate" className="hover:text-ink">Generate</Link>
          <Link href="/dashboard" className="hover:text-ink">Dashboard</Link>
          <Link href="/login" className="hover:text-ink">Log in</Link>
        </div>
      </div>
    </footer>
  );
}
