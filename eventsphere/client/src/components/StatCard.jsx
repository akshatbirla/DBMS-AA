export default function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-[#4F46E5] dark:text-indigo-400">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
