export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <div className="flex items-center gap-3 text-ink-faint">
        <div className="h-2 w-2 animate-bounce rounded-full bg-indigo [animation-delay:-0.3s]" />
        <div className="h-2 w-2 animate-bounce rounded-full bg-indigo [animation-delay:-0.15s]" />
        <div className="h-2 w-2 animate-bounce rounded-full bg-indigo" />
      </div>
    </div>
  );
}
