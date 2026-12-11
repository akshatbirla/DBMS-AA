import { Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatCurrency, formatDateTime } from '../utils/format';

export default function WaitlistCard({ entry, onAccept, onLeave }) {
  const isOffered = entry.state === 'offered';
  return (
    <div
      className={`rounded-xl border p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm ${
        isOffered
          ? 'bg-indigo-50/40 dark:bg-indigo-900/15 border-indigo-200 dark:border-indigo-800'
          : 'bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155]'
      }`}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <StatusBadge value={entry.state} />
          <span className="text-xs text-[#64748B] flex items-center gap-1">
            <Clock className="w-3 h-3" /> {formatDateTime(entry.created_at)}
          </span>
        </div>
        <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{entry.event_title}</h3>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          {entry.ticket_name} ({formatCurrency(entry.ticket_price)}) × {entry.quantity}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {isOffered && (
          <button
            type="button"
            onClick={() => onAccept(entry.id)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-sm"
          >
            Accept Offer Now
          </button>
        )}
        {['waiting', 'offered'].includes(entry.state) && (
          <button
            type="button"
            onClick={() => onLeave(entry.id)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Leave
          </button>
        )}
      </div>
    </div>
  );
}
