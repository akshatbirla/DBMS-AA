import { Calendar, MapPin, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import CopyButton from './CopyButton';
import { formatDateTime } from '../utils/format';

export default function PassCard({ booking, onCancel }) {
  return (
    <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl overflow-hidden shadow-sm flex flex-col">
      <div className="p-5 flex-1 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge value={booking.booking_state} />
              {booking.pay_state && <StatusBadge value={booking.pay_state} />}
              {booking.is_manual && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Manual
                </span>
              )}
            </div>
            <Link
              to={`/events/${booking.event_slug}`}
              className="block text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#4F46E5]"
            >
              {booking.event_title}
            </Link>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-[#4F46E5] dark:text-indigo-300 font-mono text-sm font-bold shrink-0">
            <QrCode className="w-4 h-4" />
            {booking.pass_code}
          </div>
        </div>

        <div className="space-y-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <div className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{booking.ticket_name}</div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{booking.venue_name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{formatDateTime(booking.starts_at)}</span>
          </div>
        </div>
      </div>

      <div className="px-5 py-3 bg-[#F8FAFC] dark:bg-[#0F172A]/60 border-t border-dashed border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between gap-2">
        <CopyButton text={booking.pass_code} label="Copy Code" />
        {booking.booking_state === 'booked' && onCancel && (
          <button
            type="button"
            onClick={() => onCancel(booking)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            Cancel Booking
          </button>
        )}
      </div>
    </div>
  );
}
