import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { formatDate, formatTime } from '../../utils/formatDate';

export default function EventCard({ event }) {
  return (
    <Link
      to={`/events/${event.id}`}
      className="group rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 shadow-sm hover:border-primary/50 transition-all flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
            {event.category_name || 'Event'}
          </span>
          <StatusBadge status={event.status} />
        </div>

        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors line-clamp-2">
          {event.title}
        </h3>

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
          {event.description}
        </p>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/70 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>
            {formatDate(event.event_date)} • {formatTime(event.start_time)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">{event.venue}</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Users className="w-3.5 h-3.5" />
            {event.available_seats ?? event.max_participants} seats left
          </span>
          <span className="font-medium text-primary">View Details →</span>
        </div>
      </div>
    </Link>
  );
}
