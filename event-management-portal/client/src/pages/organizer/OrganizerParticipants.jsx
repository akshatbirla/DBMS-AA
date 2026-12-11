import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import { useDebounce } from '../../hooks/useDebounce';
import registrationService from '../../services/registrationService';
import eventService from '../../services/eventService';
import { formatDateTime } from '../../utils/formatDate';
import { downloadCsv } from '../../utils/csvExport';

export default function OrganizerParticipants() {
  const { id } = useParams();
  const [eventTitle, setEventTitle] = useState('Event Participants');
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    eventService
      .getEventById(id)
      .then((res) => setEventTitle(res.data?.title || 'Event Participants'))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    registrationService
      .getEventRegistrations(id, { search: debouncedSearch || undefined, page, limit: 20 })
      .then((res) => {
        if (!active) return;
        setRows(res.data || []);
        setPagination(res.pagination || null);
      })
      .catch((err) => toast.error(err.message || 'Failed to load participants'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, debouncedSearch, page]);

  const handleExport = () => {
    downloadCsv(
      `participants_${id}.csv`,
      [
        { key: 'full_name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'department', label: 'Department' },
        { key: 'academic_year', label: 'Year' },
        { key: 'registration_status', label: 'Status' },
      ],
      rows
    );
  };

  const columns = [
    { key: 'full_name', label: 'Participant' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'department', label: 'Department' },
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
  ];

  return (
    <DashboardLayout
      title={`Participants — ${eventTitle}`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/organizer/dashboard' },
        { label: 'Assigned Events', to: '/organizer/events' },
        { label: 'Event', to: `/organizer/events/${id}` },
        { label: 'Participants' },
      ]}
      actions={
        <button
          type="button"
          onClick={handleExport}
          disabled={rows.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      }
    >
      <div className="mb-4 max-w-sm">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search participant name, email, department..."
        />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        keyField="registration_id"
        emptyTitle="No participants found"
        emptyDescription="No students have registered for this event yet."
      />
    </DashboardLayout>
  );
}
