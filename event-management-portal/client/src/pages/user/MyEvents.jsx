import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import CancelRegistrationModal from '../../components/modals/CancelRegistrationModal';
import registrationService from '../../services/registrationService';
import { formatDate } from '../../utils/formatDate';

export default function MyEvents() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReg, setSelectedReg] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadMyEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await registrationService.getMyRegistrations({ limit: 50 });
      setRegistrations(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load registrations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyEvents();
  }, [loadMyEvents]);

  const handleCancel = async () => {
    if (!selectedReg) return;
    setCancelling(true);
    try {
      await registrationService.cancelRegistration(selectedReg.id);
      toast.success('Registration cancelled');
      setSelectedReg(null);
      await loadMyEvents();
    } catch (err) {
      toast.error(err.message || 'Could not cancel registration');
    } finally {
      setCancelling(false);
    }
  };

  const columns = [
    {
      key: 'event_title',
      label: 'Event',
      render: (row) => (
        <div>
          <Link
            to={`/events/${row.event_id}`}
            className="font-medium text-slate-900 dark:text-slate-100 hover:text-primary"
          >
            {row.event_title}
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.category_name}</p>
        </div>
      ),
    },
    {
      key: 'event_date',
      label: 'Event Date',
      render: (row) => formatDate(row.event_date),
    },
    {
      key: 'venue',
      label: 'Venue',
    },
    {
      key: 'registration_status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.registration_status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => {
        const today = new Date().toISOString().slice(0, 10);
        const eventDate = String(row.event_date).slice(0, 10);
        const canCancel =
          row.registration_status === 'registered' &&
          !['ongoing', 'completed', 'cancelled'].includes(row.event_status) &&
          eventDate >= today;

        return canCancel ? (
          <button
            type="button"
            onClick={() => setSelectedReg(row)}
            className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 text-xs font-medium"
          >
            Cancel
          </button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      title="My Events"
      subtitle="All events you have registered for."
      breadcrumbs={[
        { label: 'Dashboard', to: '/user/dashboard' },
        { label: 'My Events' },
      ]}
      actions={
        <Link
          to="/events"
          className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
        >
          Browse Events
        </Link>
      }
    >
      <DataTable
        columns={columns}
        data={registrations}
        loading={loading}
        emptyTitle="No registrations yet"
        emptyDescription="Explore upcoming events and register to see them here."
      />

      <CancelRegistrationModal
        isOpen={Boolean(selectedReg)}
        onClose={() => setSelectedReg(null)}
        onConfirm={handleCancel}
        eventTitle={selectedReg?.event_title}
        loading={cancelling}
      />
    </DashboardLayout>
  );
}
