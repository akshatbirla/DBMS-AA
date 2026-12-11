import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CalendarCheck, Users } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import DashboardCard from '../../components/dashboard/DashboardCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import reportService from '../../services/reportService';
import { formatDate } from '../../utils/formatDate';

export default function OrganizerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    reportService
      .getOrganizerDashboard()
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totals = data?.totals || {};
  const upcoming = data?.upcomingEvents || [];
  const recentRegs = data?.recentRegistrations || [];

  return (
    <DashboardLayout
      title="Organizer Dashboard"
      subtitle="Overview of events assigned to you."
      breadcrumbs={[{ label: 'Dashboard' }]}
      actions={
        <Link
          to="/organizer/events"
          className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
        >
          View Assigned Events
        </Link>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} type="cards" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Assigned Events"
              value={totals.assigned_events ?? 0}
              icon={Calendar}
            />
            <StatCard
              title="Upcoming Assigned"
              value={totals.upcoming_events ?? 0}
              icon={CalendarCheck}
            />
            <StatCard
              title="Total Registrations"
              value={totals.total_registrations ?? 0}
              icon={Users}
            />
            <StatCard
              title="Total Capacity"
              value={totals.total_capacity ?? 0}
              icon={Users}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardCard
              title="My Assigned Events"
              action={
                <Link to="/organizer/events" className="text-xs font-medium text-primary hover:underline">
                  View all
                </Link>
              }
            >
              {upcoming.length === 0 ? (
                <EmptyState
                  title="No assigned events"
                  description="An administrator has not assigned any events to you yet."
                />
              ) : (
                <div className="space-y-3">
                  {upcoming.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/organizer/events/${ev.id}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(ev.event_date)} • {ev.available_seats} / {ev.max_participants} seats left
                        </p>
                      </div>
                      <StatusBadge status={ev.status} />
                    </Link>
                  ))}
                </div>
              )}
            </DashboardCard>

            <DashboardCard title="Recent Registrations">
              {recentRegs.length === 0 ? (
                <EmptyState
                  title="No registrations yet"
                  description="Registrations for your assigned events will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {recentRegs.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-700"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {r.full_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {r.event_title}
                        </p>
                      </div>
                      <StatusBadge status={r.registration_status} />
                    </div>
                  ))}
                </div>
              )}
            </DashboardCard>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
