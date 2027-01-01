export function CanvasSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Generating campaign plan"
      className="space-y-6 py-4"
    >
      {/* Summary bar skeleton */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4 animate-pulse">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="h-6 w-56 rounded bg-[var(--bg-subtle)]" />
          <div className="h-6 w-32 rounded-full bg-[var(--bg-subtle)]" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-20 rounded bg-[var(--bg-subtle)]" />
              <div className="h-7 w-28 rounded bg-[var(--bg-subtle)]" />
            </div>
          ))}
        </div>
      </div>

      {/* Creator rows skeleton */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)] animate-pulse">
        {[0, 1, 2].map((i) => (
          <div key={i} className="p-5 sm:p-6 space-y-4">
            <div className="flex justify-between gap-4">
              <div className="h-5 w-48 rounded bg-[var(--bg-subtle)]" />
              <div className="h-5 w-24 rounded bg-[var(--bg-subtle)]" />
            </div>
            <div className="h-16 w-full rounded-[var(--radius-control)] bg-[var(--bg-subtle)]" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-12 rounded bg-[var(--bg-subtle)]" />
              <div className="h-12 rounded bg-[var(--bg-subtle)]" />
              <div className="h-12 rounded bg-[var(--bg-subtle)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
