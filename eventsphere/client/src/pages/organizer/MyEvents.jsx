import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { formatDate } from '../../utils/format';

export default function MyEvents() {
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

  const columns = [
    { key: 'title', label: 'Event', render: (r) => <span className="font-medium">{r.title}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { key: 'first_start', label: 'Date', render: (r) => formatDate(r.first_start) },
    { key: 'capacity', label: 'Booked / Cap', render: (r) => `${r.booked_count} / ${r.capacity}` },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Link to={`/organizer/events/${r.id}/attendees`} className="text-xs font-medium text-[#4F46E5]">
            Attendees
          </Link>
          <Link to={`/organizer/events/${r.id}/checkin`} className="text-xs font-medium text-[#16A34A]">
            Check-In
          </Link>
          <Link to={`/organizer/events/${r.id}/stats`} className="text-xs font-medium text-[#64748B]">
            Stats
          </Link>
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="My Assigned Events">
      {loading ? <LoadingSkeleton rows={4} /> : <DataTable columns={columns} data={events} emptyTitle="No assigned events" />}
    </MainLayout>
  );
}
