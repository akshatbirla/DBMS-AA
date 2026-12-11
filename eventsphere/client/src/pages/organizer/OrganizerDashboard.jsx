import { useEffect, useState } from 'react';
import { CalendarDays, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { formatDate } from '../../utils/format';

export default function OrganizerDashboard() {
  const { currentPerson } = usePerson();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentPerson) return;
    setLoading(true);
    api
      .get('/events', { params: { mine: 'true', limit: 50 } })
      .then((r) => setEvents(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPerson]);

  const totalBooked = events.reduce((s, e) => s + Number(e.booked_count || 0), 0);

  return (
    <MainLayout title="Organizer Dashboard">
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold">Welcome, {currentPerson?.name}</h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            Manage your assigned events, attendees, and live door check-in.
          </p>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard title="Assigned Events" value={events.length} icon={CalendarDays} />
              <StatCard title="Total Attendees Across Assigned" value={totalBooked} icon={Users} />
            </div>

            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Assigned Events</h3>
                <Link to="/organizer/events" className="text-xs font-medium text-[#4F46E5]">
                  View all
                </Link>
              </div>
              {events.length === 0 ? (
                <p className="text-sm text-[#64748B]">No events assigned to you yet.</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
                  {events.map((ev) => (
                    <div key={ev.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{ev.title}</span>
                          <StatusBadge value={ev.status} />
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {formatDate(ev.first_start)} • {ev.booked_count}/{ev.capacity} booked
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/organizer/events/${ev.id}/attendees`}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155]"
                        >
                          Attendees
                        </Link>
                        <Link
                          to={`/organizer/events/${ev.id}/checkin`}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#4F46E5] text-white"
                        >
                          Check-In
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
