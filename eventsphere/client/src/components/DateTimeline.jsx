import { Calendar } from 'lucide-react';
import { formatDateTime } from '../utils/format';

export default function DateTimeline({ dates = [] }) {
  if (!dates.length) return null;
  return (
    <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-4">
      <h3 className="text-base font-semibold flex items-center gap-2">
        <Calendar className="w-4 h-4 text-[#4F46E5]" /> Event Schedule & Sessions
      </h3>
      <div className="space-y-3">
        {dates.map((d, i) => (
          <div
            key={d.id}
            className="flex items-start gap-3 p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0]/70 dark:border-[#334155]"
          >
            <div className="w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-[#4F46E5] text-xs font-bold flex items-center justify-center shrink-0">
              {i + 1}
            </div>
            <div className="flex-1 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">Session {i + 1}</span>
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {formatDateTime(d.starts_at)} — {formatDateTime(d.ends_at)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
