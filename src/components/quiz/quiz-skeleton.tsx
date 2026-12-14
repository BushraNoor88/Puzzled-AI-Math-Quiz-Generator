export function QuizSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-indigo-soft" />
      <div className="h-4 w-1/3 animate-pulse rounded-lg bg-indigo-soft" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-border p-5">
          <div className="h-4 w-1/4 animate-pulse rounded bg-indigo-soft" />
          <div className="h-4 w-full animate-pulse rounded bg-indigo-soft" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-indigo-soft" />
          <div className="grid grid-cols-2 gap-2 pt-2">
            {Array.from({ length: 4 }).map((__, j) => (
              <div key={j} className="h-8 animate-pulse rounded bg-indigo-soft/60" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
