import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function QuickActionCard({ title, description, to, icon: Icon }) {
  return (
    <Link
      to={to}
      className="group bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-4 hover:border-[#4F46E5] dark:hover:border-indigo-500 transition-all shadow-sm flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-[#4F46E5] dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#4F46E5] truncate">
            {title}
          </h4>
          {description && <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">{description}</p>}
        </div>
      </div>
      <ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#4F46E5] group-hover:translate-x-0.5 transition-transform shrink-0" />
    </Link>
  );
}
