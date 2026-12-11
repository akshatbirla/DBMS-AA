import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import EventTable from '../../components/events/EventTable';
import EventFilters from '../../components/events/EventFilters';
import DeleteConfirmModal from '../../components/modals/DeleteConfirmModal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import { useDebounce } from '../../hooks/useDebounce';
import eventService from '../../services/eventService';

export default function EventManagement() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [processing, setProcessing] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    eventService
      .getCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventService.getEvents({
        includeAll: 'true',
        search: debouncedSearch || undefined,
        category: category || undefined,
        status: status || undefined,
        sort,
        page,
        limit: 10,
      });
      setEvents(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, status, sort, page]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleLifecycle = async (id, action) => {
    try {
      if (action === 'publish') await eventService.publishEvent(id);
      if (action === 'open') await eventService.openRegistration(id);
      if (action === 'close') await eventService.closeRegistration(id);
      if (action === 'start') await eventService.startEvent(id);
      if (action === 'complete') await eventService.completeEvent(id);
      toast.success('Event status updated');
      await loadEvents();
    } catch (err) {
      toast.error(err.message || 'Could not update status');
    }
  };

  const handleCancelEvent = async () => {
    if (!cancelTarget) return;
    setProcessing(true);
    try {
      await eventService.cancelEvent(cancelTarget.id);
      toast.success('Event cancelled');
      setCancelTarget(null);
      await loadEvents();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel event');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setProcessing(true);
    try {
      const res = await eventService.deleteEvent(deleteTarget.id);
      toast.success(res.message || 'Event deleted');
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      toast.error(err.message || 'Failed to delete event');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardLayout
      title="Event Management"
      subtitle="Create, publish, and manage event lifecycles."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Events' },
      ]}
      actions={
        <Link
          to="/admin/events/create"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Create Event
        </Link>
      }
    >
      <EventFilters
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        category={category}
        onCategoryChange={(v) => {
          setCategory(v);
          setPage(1);
        }}
        status={status}
        onStatusChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        sort={sort}
        onSortChange={(v) => {
          setSort(v || 'date_desc');
          setPage(1);
        }}
        categories={categories}
        includeAllStatuses
      />

      <EventTable
        events={events}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        basePath="/admin/events"
        renderActions={(row) => (
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to={`/admin/events/${row.id}`}
              className="text-xs font-medium text-primary hover:underline"
            >
              View
            </Link>
            <Link
              to={`/admin/events/${row.id}/edit`}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
            >
              Edit
            </Link>
            {row.status === 'draft' && (
              <button
                type="button"
                onClick={() => handleLifecycle(row.id, 'publish')}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Publish
              </button>
            )}
            {(row.status === 'published' || row.status === 'registration_closed') && (
              <button
                type="button"
                onClick={() => handleLifecycle(row.id, 'open')}
                className="text-xs font-medium text-green-600 hover:underline"
              >
                Open Reg
              </button>
            )}
            {row.status === 'registration_open' && (
              <button
                type="button"
                onClick={() => handleLifecycle(row.id, 'close')}
                className="text-xs font-medium text-amber-600 hover:underline"
              >
                Close Reg
              </button>
            )}
            {['published', 'registration_open', 'registration_closed'].includes(row.status) && (
              <button
                type="button"
                onClick={() => handleLifecycle(row.id, 'start')}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                Start
              </button>
            )}
            {row.status === 'ongoing' && (
              <button
                type="button"
                onClick={() => handleLifecycle(row.id, 'complete')}
                className="text-xs font-medium text-teal-600 hover:underline"
              >
                Complete
              </button>
            )}
            {['draft', 'published', 'registration_open', 'registration_closed'].includes(row.status) && (
              <button
                type="button"
                onClick={() => setCancelTarget(row)}
                className="text-xs font-medium text-amber-600 hover:underline"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => setDeleteTarget(row)}
              className="text-xs font-medium text-red-600 hover:underline"
            >
              Delete
            </button>
          </div>
        )}
      />

      <ConfirmationDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelEvent}
        title="Cancel Event"
        message={`Are you sure you want to cancel "${cancelTarget?.title}"? Cancelled events cannot accept new registrations.`}
        confirmLabel="Yes, Cancel Event"
        variant="danger"
        loading={processing}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteEvent}
        title="Delete Event"
        message={`Delete "${deleteTarget?.title}"? Note: If registrations already exist, the event will be marked Cancelled instead of hard-deleted.`}
        loading={processing}
      />
    </DashboardLayout>
  );
}
