import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import EventTable from '../../components/events/EventTable';
import eventService from '../../services/eventService';

export default function OrganizerEvents() {
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    eventService
      .getOrganizerEvents({ page, limit: 10 })
      .then((res) => {
        if (!active) return;
        setEvents(res.data || []);
        setPagination(res.pagination || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <DashboardLayout
      title="Assigned Events"
      subtitle="Events assigned to you by an administrator."
      breadcrumbs={[
        { label: 'Dashboard', to: '/organizer/dashboard' },
        { label: 'Assigned Events' },
      ]}
    >
      <EventTable
        events={events}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        basePath="/organizer/events"
        renderActions={(row) => (
          <div className="flex items-center gap-2">
            <Link
              to={`/organizer/events/${row.id}`}
              className="text-xs font-medium text-primary hover:underline"
            >
              Manage
            </Link>
            <Link
              to={`/organizer/events/${row.id}/participants`}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
            >
              Participants
            </Link>
            <Link
              to={`/organizer/events/${row.id}/attendance`}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
            >
              Attendance
            </Link>
          </div>
        )}
      />
    </DashboardLayout>
  );
}
