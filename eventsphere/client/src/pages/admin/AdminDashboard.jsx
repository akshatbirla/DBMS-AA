import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle, IndianRupee, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import StatCard from '../../components/StatCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import QuickActionCard from '../../components/QuickActionCard';
import ProgressBar from '../../components/ProgressBar';
import { formatCurrency } from '../../utils/format';

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/insights/overview').catch(() => ({ data: { data: {} } })),
      api.get('/insights/sales-by-event').catch(() => ({ data: { data: [] } })),
    ])
      .then(([oRes, sRes]) => {
        setOverview(oRes.data.data || {});
        setSales(sRes.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <MainLayout title="Admin Dashboard">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Portal Overview</h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              Live SQL metrics across all campus events, bookings, and check-ins.
            </p>
          </div>
          <Link
            to="/admin/events/new"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white"
          >
            + Create Event
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard title="Total Events" value={overview?.total_events ?? 0} subtitle={`${overview?.active_events ?? 0} active`} icon={CalendarDays} />
              <StatCard title="Total Bookings" value={overview?.total_bookings ?? 0} icon={Ticket} />
              <StatCard title="Paid Revenue" value={formatCurrency(overview?.total_revenue ?? 0)} icon={IndianRupee} />
              <StatCard title="Active Users" value={overview?.total_users ?? 0} icon={Users} />
              <StatCard title="Checked In" value={overview?.total_checked_in ?? 0} icon={CheckCircle} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <QuickActionCard title="Create Event" description="Launch a new campus event & tickets" to="/admin/events/new" icon={CalendarDays} />
              <QuickActionCard title="Manage Orders" description="Mark offline payments or issue refunds" to="/admin/orders" icon={IndianRupee} />
              <QuickActionCard title="View Insights" description="Revenue, turnout, and promo analytics" to="/admin/insights" icon={Ticket} />
            </div>

            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Top Events by Revenue & Bookings</h3>
                <Link to="/admin/insights" className="text-xs font-medium text-[#4F46E5]">
                  Full Insights
                </Link>
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
                {sales.slice(0, 6).map((ev) => (
                  <div key={ev.event_id} className="py-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{ev.title}</p>
                        <p className="text-xs text-[#64748B]">
                          {ev.booked_count}/{ev.capacity} seats • {ev.order_count} orders
                        </p>
                      </div>
                      <span className="text-sm font-semibold">{formatCurrency(ev.revenue)}</span>
                    </div>
                    <ProgressBar value={ev.booked_count} max={ev.capacity} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
