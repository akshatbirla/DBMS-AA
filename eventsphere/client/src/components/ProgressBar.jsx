export default function ProgressBar({ value = 0, max = 100, label, showPercent = true }) {
  const pct = max > 0 ? Math.min(100, Math.round((Number(value) / Number(max)) * 100)) : 0;
  const barColor =
    pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-[#4F46E5]';

  return (
    <div className="space-y-1">
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          <span>{label}</span>
          {showPercent && <span className="font-medium">{pct}%</span>}
        </div>
      )}
      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
