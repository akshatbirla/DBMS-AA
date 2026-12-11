import { Calendar, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatDate } from '../utils/format';
import StatusBadge from './StatusBadge';
import VenueBadge from './VenueBadge';
import ProgressBar from './ProgressBar';

export default function EventCard({ event }) {
  const minPrice = event.min_price !== null && event.min_price !== undefined ? Number(event.min_price) : 0;

  return (
    <Link
      to={`/events/${event.slug}`}
      className="group bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
    >
      <div className="relative h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden">
        {event.banner_url ? (
          <img
            src={event.banner_url}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-sm text-[#64748B]">No banner</div>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5">
          <StatusBadge value={event.status} />
        </div>
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 dark:bg-[#0F172A]/90 text-[#0F172A] dark:text-[#F1F5F9]">
          {minPrice === 0 ? 'Free' : `From ${formatCurrency(minPrice)}`}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="text-xs font-medium text-[#4F46E5] dark:text-indigo-400 mb-1">{event.category_name}</div>
        <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] line-clamp-2 group-hover:text-[#4F46E5]">
          {event.title}
        </h3>

        <div className="mt-3 space-y-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              {formatDate(event.first_start)}
            </span>
            <VenueBadge isOnline={event.is_online} name={event.venue_name} />
          </div>
          <ProgressBar
            value={event.booked_count || 0}
            max={event.capacity || 1}
            label={`${event.free_seats} of ${event.capacity} seats left`}
          />
        </div>
      </div>
    </Link>
  );
}
