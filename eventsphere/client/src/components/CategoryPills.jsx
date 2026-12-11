export default function CategoryPills({ categories = [], selected, onSelect }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        onClick={() => onSelect('')}
        className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
          !selected
            ? 'bg-[#4F46E5] text-white shadow-sm'
            : 'bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] hover:border-[#4F46E5]'
        }`}
      >
        All Events
      </button>
      {categories.map((c) => {
        const active = selected === c.id;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(active ? '' : c.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              active
                ? 'bg-[#4F46E5] text-white shadow-sm'
                : 'bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] hover:border-[#4F46E5]'
            }`}
          >
            {c.name}
          </button>
        );
      })}
    </div>
  );
}
