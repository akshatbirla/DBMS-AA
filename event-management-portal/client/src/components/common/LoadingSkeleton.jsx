export default function LoadingSkeleton({ rows = 4, type = 'table' }) {
  if (type === 'cards') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 animate-pulse"
          >
            <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-3" />
            <div className="h-7 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 bg-slate-100 dark:bg-slate-700/60 rounded-lg" />
      ))}
    </div>
  );
}
