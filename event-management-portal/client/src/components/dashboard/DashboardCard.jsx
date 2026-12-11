export default function DashboardCard({ title, action, children, className = '' }) {
  return (
    <div
      className={`rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 shadow-sm ${className}`}
    >
      {(title || action) && (
        <div className="flex items-center justify-between gap-2 mb-4">
          {title && (
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          )}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}
