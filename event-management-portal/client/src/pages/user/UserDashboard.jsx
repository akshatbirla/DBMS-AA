import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CalendarCheck, Compass, User } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import DashboardCard from '../../components/dashboard/DashboardCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import registrationService from '../../services/registrationService';
import { formatDate } from '../../utils/formatDate';

export default function UserDashboard() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [regRes, notifRes] = await Promise.all([
          registrationService.getMyRegistrations({ limit: 50 }),
          registrationService.getMyNotifications({ limit: 5 }),
        ]);
        if (!active) return;
        setRegistrations(regRes.data || []);
        setNotifications(notifRes.data || []);
        setUnreadCount(notifRes.unreadCount || 0);
      } catch {
        // Handled cleanly
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const activeRegs = registrations.filter((r) => r.registration_status !== 'cancelled');
  const upcomingRegs = activeRegs.filter(
    (r) => !['completed', 'cancelled'].includes(r.event_status)
  );

  return (
    <DashboardLayout
      title={`Welcome, ${user?.full_name || 'Participant'}`}
      subtitle="Track your event registrations, upcoming schedule, and notifications."
      breadcrumbs={[{ label: 'Dashboard' }]}
      actions={
        <Link
          to="/events"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium min-h-[40px]"
        >
          <Compass className="w-4 h-4" />
          Explore Events
        </Link>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} type="cards" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              title="My Registrations"
              value={activeRegs.length}
              subtitle="Active & attended"
              icon={CalendarCheck}
            />
            <StatCard
              title="Upcoming Events"
              value={upcomingRegs.length}
              subtitle="Scheduled ahead"
              icon={Compass}
            />
            <StatCard
              title="Unread Notifications"
              value={unreadCount}
              subtitle="Recent updates"
              icon={Bell}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardCard
              title="My Upcoming Events"
              action={
                <Link to="/user/my-events" className="text-xs font-medium text-primary hover:underline">
                  View all
                </Link>
              }
            >
              {upcomingRegs.length === 0 ? (
                <EmptyState
                  title="No upcoming events"
                  description="Browse the event catalog to register for upcoming campus events."
                  actionLabel="Explore Events"
                  actionTo="/events"
                />
              ) : (
                <div className="space-y-3">
                  {upcomingRegs.slice(0, 4).map((reg) => (
                    <Link
                      key={reg.id}
                      to={`/events/${reg.event_id}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {reg.event_title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(reg.event_date)} • {reg.venue}
                        </p>
                      </div>
                      <StatusBadge status={reg.registration_status} />
                    </Link>
                  ))}
                </div>
              )}
            </DashboardCard>

            <DashboardCard
              title="Recent Notifications"
              action={
                <Link to="/user/notifications" className="text-xs font-medium text-primary hover:underline">
                  View all
                </Link>
              }
            >
              {notifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="No notifications yet"
                  description="Registration confirmations and updates will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-lg border ${
                        n.is_read
                          ? 'border-slate-100 dark:border-slate-700'
                          : 'border-primary/30 bg-primary/5 dark:bg-primary/10'
                      }`}
                    >
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </DashboardCard>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/user/my-events"
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Manage My Events
            </Link>
            <Link
              to="/user/profile"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <User className="w-4 h-4" />
              Edit Profile
            </Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
