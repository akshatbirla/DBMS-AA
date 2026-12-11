import { useEffect, useState } from 'react';
import { Bell, Clock, Receipt, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { formatDate } from '../../utils/format';

export default function UserDashboard() {
  const { currentPerson, unreadAlerts } = usePerson();
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentPerson) return;
    setLoading(true);
    Promise.all([
      api.get('/bookings/my').catch(() => ({ data: { data: [] } })),
      api.get('/orders').catch(() => ({ data: { data: [] } })),
      api.get('/waitlist/my').catch(() => ({ data: { data: [] } })),
    ])
      .then(([bRes, oRes, wRes]) => {
        setBookings(bRes.data.data || []);
        setOrders(oRes.data.data || []);
        setWaitlist(wRes.data.data || []);
      })
      .finally(() => setLoading(false));
  }, [currentPerson]);

  const activePasses = bookings.filter((b) => b.booking_state !== 'cancelled');

  return (
    <MainLayout title="Participant Dashboard">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Welcome, {currentPerson?.name}</h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              {currentPerson?.department || 'Campus'} • View your passes, orders, and waitlist status.
            </p>
          </div>
          <Link
            to="/explore"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white"
          >
            Explore Events
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Active Passes" value={activePasses.length} icon={Ticket} />
              <StatCard title="Total Orders" value={orders.length} icon={Receipt} />
              <StatCard title="Waitlist Entries" value={waitlist.length} icon={Clock} />
              <StatCard title="Unread Alerts" value={unreadAlerts} icon={Bell} />
            </div>

            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Recent Passes</h3>
                <Link to="/user/passes" className="text-xs font-medium text-[#4F46E5]">
                  View all
                </Link>
              </div>
              {activePasses.length === 0 ? (
                <p className="text-sm text-[#64748B]">No passes yet. Explore events to book your first ticket!</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
                  {activePasses.slice(0, 5).map((b) => (
                    <div key={b.booking_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{b.event_title}</p>
                        <p className="text-xs text-[#64748B]">
                          {b.ticket_name} • {formatDate(b.starts_at)} • Code:{' '}
                          <span className="font-mono font-semibold text-[#4F46E5]">{b.pass_code}</span>
                        </p>
                      </div>
                      <StatusBadge value={b.booking_state} />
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
