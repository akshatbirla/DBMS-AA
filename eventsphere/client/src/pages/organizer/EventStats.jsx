import { useEffect, useState } from 'react';
import { BarChart3, CheckCircle, Ticket, Users } from 'lucide-react';
import { useParams } from 'react-router-dom';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import StatCard from '../../components/StatCard';
import DataTable from '../../components/DataTable';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { formatCurrency } from '../../utils/format';

export default function EventStats() {
  const { id } = useParams();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/events/${id}/stats`)
      .then((r) => setStats(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <MainLayout title="Event Statistics">
        <LoadingSkeleton rows={4} />
      </MainLayout>
    );
  }

  const s = stats?.summary || {};
  const c = stats?.checkins || {};

  return (
    <MainLayout title="Event Statistics">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Booked Seats" value={`${s.booked_count || 0} / ${s.capacity || 0}`} icon={Users} />
          <StatCard title="Waitlisted" value={s.waitlisted_count || 0} icon={Ticket} />
          <StatCard title="Turnout" value={`${c.turnout_percentage || 0}%`} icon={CheckCircle} />
          <StatCard title="Paid Revenue" value={formatCurrency(s.total_revenue || 0)} icon={BarChart3} />
        </div>

        <DataTable
          columns={[
            { key: 'ticket_name', label: 'Ticket Type' },
            { key: 'kind', label: 'Kind' },
            { key: 'price', label: 'Price', render: (r) => formatCurrency(r.price) },
            { key: 'sold_count', label: 'Sold' },
            { key: 'remaining_count', label: 'Remaining' },
            { key: 'total_revenue', label: 'Revenue', render: (r) => formatCurrency(r.total_revenue) },
          ]}
          data={stats?.tickets || []}
          emptyTitle="No ticket types configured"
        />
      </div>
    </MainLayout>
  );
}
