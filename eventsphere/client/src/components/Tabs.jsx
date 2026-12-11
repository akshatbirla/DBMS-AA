export default function Tabs({ tabs = [], active, onChange }) {
  return (
    <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] w-fit">
      {tabs.map((t) => {
        const isActive = active === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              isActive
                ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
