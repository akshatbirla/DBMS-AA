import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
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
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ChartCard from '../../components/dashboard/ChartCard';
import DashboardCard from '../../components/dashboard/DashboardCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import reportService from '../../services/reportService';
import { formatDate } from '../../utils/formatDate';

export default function Reports() {
  const [eventStats, setEventStats] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [popular, setPopular] = useState([]);
  const [categoryWise, setCategoryWise] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      reportService.getEventStatistics(),
      reportService.getAttendanceReport(),
      reportService.getMonthlyRegistrations(),
      reportService.getPopularEvents(),
      reportService.getCategoryWise(),
    ])
      .then(([evRes, attRes, monRes, popRes, catRes]) => {
        if (!active) return;
        setEventStats(evRes.data || []);
        setAttendance(attRes.data || []);
        setMonthly(monRes.data || []);
        setPopular(popRes.data || []);
        setCategoryWise(catRes.data || []);
      })
      .catch((err) => toast.error(err.message || 'Failed to load reports'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleExportEvents = async () => {
    try {
      await reportService.exportEventsCsv();
      toast.success('Events CSV downloaded');
    } catch (err) {
      toast.error(err.message || 'Export failed');
    }
  };

  const handleExportRegistrations = async () => {
    try {
      await reportService.exportRegistrationsCsv();
      toast.success('Registrations CSV downloaded');
    } catch (err) {
      toast.error(err.message || 'Export failed');
    }
  };

  const eventStatCols = [
    { key: 'title', label: 'Event' },
    { key: 'category', label: 'Category' },
    { key: 'event_date', label: 'Date', render: (r) => formatDate(r.event_date) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'active_registrations', label: 'Active' },
    { key: 'max_participants', label: 'Capacity' },
    {
      key: 'capacity_utilization_pct',
      label: 'Utilization',
      render: (r) => `${r.capacity_utilization_pct ?? 0}%`,
    },
  ];

  const attendanceCols = [
    { key: 'title', label: 'Event' },
    { key: 'total_registrations', label: 'Registered' },
    { key: 'present_count', label: 'Present' },
    { key: 'absent_count', label: 'Absent' },
    {
      key: 'attendance_pct',
      label: 'Attendance %',
      render: (r) => `${r.attendance_pct ?? 0}%`,
    },
  ];

  const categoryCols = [
    { key: 'category_name', label: 'Category' },
    { key: 'total_events', label: 'Events' },
    { key: 'total_registrations', label: 'Registrations' },
    { key: 'total_capacity', label: 'Total Capacity' },
  ];

  return (
    <DashboardLayout
      title="Reports & Analytics"
      subtitle="Aggregated SQL views and CSV exports across events, categories, and attendance."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Reports' },
      ]}
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportEvents}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Export Events CSV
          </button>
          <button
            type="button"
            onClick={handleExportRegistrations}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Export Registrations CSV
          </button>
        </div>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} type="cards" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Monthly Registrations" subtitle="Aggregated from monthly_registration_stats view">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly}>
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

            <ChartCard title="Most Popular Events" subtitle="Top events by active registrations">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={popular.slice(0, 6)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar
                    dataKey="active_registrations"
                    name="Registrations"
                    fill="#4F46E5"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <DashboardCard title="Event-Wise Capacity & Utilization">
            <DataTable columns={eventStatCols} data={eventStats} keyField="event_id" />
          </DashboardCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardCard title="Category-Wise Report">
              <DataTable columns={categoryCols} data={categoryWise} keyField="id" />
            </DashboardCard>

            <DashboardCard title="Attendance Summary Report">
              <DataTable columns={attendanceCols} data={attendance} keyField="event_id" />
            </DashboardCard>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
