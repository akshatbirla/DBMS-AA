import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FolderKanban,
  Plus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import DashboardCard from '../../components/dashboard/DashboardCard';
import ChartCard from '../../components/dashboard/ChartCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import reportService from '../../services/reportService';
import { formatDate } from '../../utils/formatDate';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    reportService
      .getDashboard()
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
  const recentEvents = data?.recentEvents || [];
  const recentRegs = data?.recentRegistrations || [];
  const monthlyTrend = data?.monthlyTrend || [];
  const categoryDist = data?.categoryDistribution || [];

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Real-time overview of events, registrations, users, and attendance."
      breadcrumbs={[{ label: 'Dashboard' }]}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/events/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </Link>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium"
          >
            <BarChart3 className="w-4 h-4" />
            View Reports
          </Link>
        </div>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} type="cards" />
      ) : (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard title="Total Events" value={totals.total_events ?? 0} icon={Calendar} />
            <StatCard title="Upcoming" value={totals.upcoming_events ?? 0} icon={Clock} />
            <StatCard title="Completed" value={totals.completed_events ?? 0} icon={CheckCircle2} />
            <StatCard title="Total Users" value={totals.total_users ?? 0} icon={Users} />
            <StatCard
              title="Registrations"
              value={totals.total_registrations ?? 0}
              icon={CalendarCheck}
            />
            <StatCard
              title="Avg Attendance"
              value={`${totals.avg_attendance_pct ?? 0}%`}
              icon={BarChart3}
            />
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/categories"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-primary/50"
            >
              <FolderKanban className="w-3.5 h-3.5 text-primary" />
              Manage Categories
            </Link>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-primary/50"
            >
              <Users className="w-3.5 h-3.5 text-primary" />
              View Users
            </Link>
            <Link
              to="/admin/registrations"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-primary/50"
            >
              <CalendarCheck className="w-3.5 h-3.5 text-primary" />
              All Registrations
            </Link>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Registration Trend" subtitle="Monthly registrations across events">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="total_registrations"
                    name="Registrations"
                    stroke="#4F46E5"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Category Distribution" subtitle="Number of events per category">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="category_name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="event_count" name="Events" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Recent Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardCard
              title="Recent Events"
              action={
                <Link to="/admin/events" className="text-xs font-medium text-primary hover:underline">
                  View all
                </Link>
              }
            >
              <div className="space-y-2.5">
                {recentEvents.length === 0 ? (
                  <p className="text-sm text-slate-500">No events created yet.</p>
                ) : (
                  recentEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/admin/events/${ev.id}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {ev.category_name} • {formatDate(ev.event_date)}
                        </p>
                      </div>
                      <StatusBadge status={ev.status} />
                    </Link>
                  ))
                )}
              </div>
            </DashboardCard>

            <DashboardCard
              title="Recent Registrations"
              action={
                <Link
                  to="/admin/registrations"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  View all
                </Link>
              }
            >
              <div className="space-y-2.5">
                {recentRegs.length === 0 ? (
                  <p className="text-sm text-slate-500">No registrations yet.</p>
                ) : (
                  recentRegs.map((r) => (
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
                  ))
                )}
              </div>
            </DashboardCard>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
