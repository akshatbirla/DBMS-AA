import { useCallback, useEffect, useState } from 'react';
import { Copy, Edit, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import { formatDate } from '../../utils/format';

const STATUSES = ['draft', 'published', 'registration_open', 'registration_closed', 'ongoing', 'completed', 'cancelled'];

export default function ManageEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/events', { params: { limit: 50 } })
      .then((r) => setEvents(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDuplicate = async (id) => {
    try {
      await api.post(`/events/${id}/duplicate`);
      toast.success('Event duplicated as draft');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Duplicate failed');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await api.put(`/events/${id}/status`, { status });
      toast.success(`Status updated to ${status}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/events/${deleteTarget.id}`);
      toast.success('Event deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete event (it may have orders)');
    }
  };

  const columns = [
    { key: 'title', label: 'Title', render: (r) => <span className="font-medium">{r.title}</span> },
    { key: 'category_name', label: 'Category' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <div className="flex items-center gap-2">
          <StatusBadge value={r.status} />
          <select
            value={r.status}
            onChange={(e) => handleStatusChange(r.id, e.target.value)}
            className="text-xs rounded border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-1.5 py-1"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      ),
    },
    { key: 'first_start', label: 'Date', render: (r) => formatDate(r.first_start) },
    { key: 'capacity', label: 'Booked / Cap', render: (r) => `${r.booked_count} / ${r.capacity}` },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Link to={`/admin/events/${r.id}/edit`} title="Edit" className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <Edit className="w-4 h-4 text-[#4F46E5]" />
          </Link>
          <Link to={`/admin/events/${r.id}/attendees`} className="text-xs font-medium text-[#4F46E5]">
            Attendees
          </Link>
          <Link to={`/admin/events/${r.id}/checkin`} className="text-xs font-medium text-[#16A34A]">
            Check-In
          </Link>
          <button type="button" onClick={() => handleDuplicate(r.id)} title="Duplicate" className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <Copy className="w-4 h-4 text-[#64748B]" />
          </button>
          <button type="button" onClick={() => setDeleteTarget(r)} title="Delete" className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20">
            <Trash2 className="w-4 h-4 text-[#DC2626]" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="Manage Events">
      <div className="space-y-4">
        <div className="flex justify-end">
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white"
          >
            <Plus className="w-4 h-4" /> Create Event
          </Link>
        </div>
        {loading ? <LoadingSkeleton rows={5} /> : <DataTable columns={columns} data={events} />}
      </div>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Event"
        message={`Delete "${deleteTarget?.title}"? Events with existing orders cannot be deleted.`}
        confirmText="Delete"
      />
    </MainLayout>
  );
}
