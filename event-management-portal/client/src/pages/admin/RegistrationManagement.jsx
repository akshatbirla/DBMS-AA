import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import StatusBadge from '../../components/common/StatusBadge';
import CancelRegistrationModal from '../../components/modals/CancelRegistrationModal';
import { useDebounce } from '../../hooks/useDebounce';
import registrationService from '../../services/registrationService';
import eventService from '../../services/eventService';
import reportService from '../../services/reportService';
import { formatDateTime } from '../../utils/formatDate';

const REG_STATUSES = [
  { value: 'registered', label: 'Registered' },
  { value: 'attended', label: 'Attended' },
  { value: 'absent', label: 'Absent' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function RegistrationManagement() {
  const [rows, setRows] = useState([]);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [eventId, setEventId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    eventService
      .getEvents({ includeAll: 'true', limit: 100 })
      .then((res) => setEvents(res.data || []))
      .catch(() => {});
  }, []);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await registrationService.getAllRegistrations({
        search: debouncedSearch || undefined,
        eventId: eventId || undefined,
        status: status || undefined,
        page,
        limit: 10,
      });
      setRows(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Failed to load registrations');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, eventId, status, page]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await registrationService.cancelRegistration(cancelTarget.registration_id);
      toast.success('Registration cancelled');
      setCancelTarget(null);
      await loadRegistrations();
    } catch (err) {
      toast.error(err.message || 'Could not cancel registration');
    } finally {
      setCancelling(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await reportService.exportRegistrationsCsv();
      toast.success('Registrations CSV downloaded');
    } catch (err) {
      toast.error(err.message || 'CSV export failed');
    }
  };

  const columns = [
    { key: 'full_name', label: 'Participant' },
    { key: 'email', label: 'Email' },
    { key: 'event_title', label: 'Event' },
    {
      key: 'registration_status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.registration_status} />,
    },
    {
      key: 'registration_date',
      label: 'Registered At',
      render: (r) => formatDateTime(r.registration_date),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        r.registration_status === 'registered' ? (
          <button
            type="button"
            onClick={() => setCancelTarget(r)}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Cancel
          </button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  return (
    <DashboardLayout
      title="Registration Management"
      subtitle="View, filter, and export all participant registrations."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Registrations' },
      ]}
      actions={
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search participant or event..."
        />
        <FilterDropdown
          value={eventId}
          onChange={(v) => {
            setEventId(v);
            setPage(1);
          }}
          allLabel="All Events"
          options={events.map((e) => ({ value: e.id, label: e.title }))}
        />
        <FilterDropdown
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          allLabel="All Statuses"
          options={REG_STATUSES}
        />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        keyField="registration_id"
        emptyTitle="No registrations found"
      />

      <CancelRegistrationModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        eventTitle={cancelTarget?.event_title}
        loading={cancelling}
      />
    </DashboardLayout>
  );
}
