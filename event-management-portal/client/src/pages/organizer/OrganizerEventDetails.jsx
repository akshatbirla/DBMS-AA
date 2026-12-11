import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ClipboardCheck, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/dashboard/DashboardCard';
import StatusBadge from '../../components/common/StatusBadge';
import FormInput from '../../components/common/FormInput';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import eventService from '../../services/eventService';
import { formatDate } from '../../utils/formatDate';

export default function OrganizerEventDetails() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    description: '',
    venue: '',
    start_time: '',
    end_time: '',
    max_participants: 100,
  });

  const loadEvent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventService.getEventById(id);
      const ev = res.data;
      setEvent(ev);
      setForm({
        description: ev.description || '',
        venue: ev.venue || '',
        start_time: String(ev.start_time || '').slice(0, 5),
        end_time: String(ev.end_time || '').slice(0, 5),
        max_participants: ev.max_participants || 100,
      });
    } catch (err) {
      toast.error(err.message || 'Failed to load event');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.end_time <= form.start_time) {
      toast.error('End time must be after start time');
      return;
    }
    setSaving(true);
    try {
      await eventService.updateEvent(id, {
        ...form,
        max_participants: parseInt(form.max_participants, 10),
      });
      toast.success('Event details updated');
      await loadEvent();
    } catch (err) {
      toast.error(err.message || 'Failed to update event');
    } finally {
      setSaving(false);
    }
  };

  const handleLifecycle = async (action) => {
    try {
      if (action === 'start') await eventService.startEvent(id);
      if (action === 'complete') await eventService.completeEvent(id);
      toast.success('Event status updated');
      await loadEvent();
    } catch (err) {
      toast.error(err.message || 'Status update failed');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Event Details" breadcrumbs={[{ label: 'Assigned Events', to: '/organizer/events' }]}>
        <LoadingSkeleton rows={5} type="table" />
      </DashboardLayout>
    );
  }

  if (!event) return null;

  const hasRegistrations = Number(event.stats?.active || 0) > 0;

  return (
    <DashboardLayout
      title={event.title}
      subtitle={`${event.category_name} • ${formatDate(event.event_date)}`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/organizer/dashboard' },
        { label: 'Assigned Events', to: '/organizer/events' },
        { label: 'Details' },
      ]}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/organizer/events/${id}/participants`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium"
          >
            <Users className="w-4 h-4" />
            Participants
          </Link>
          <Link
            to={`/organizer/events/${id}/attendance`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
          >
            <ClipboardCheck className="w-4 h-4" />
            Mark Attendance
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DashboardCard title="Update Permitted Event Details">
            <form onSubmit={handleSave} className="space-y-4">
              <FormInput
                label="Venue"
                name="venue"
                value={form.venue}
                onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormInput
                  label="Start Time"
                  name="start_time"
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm((p) => ({ ...p, start_time: e.target.value }))}
                  required
                />
                <FormInput
                  label="End Time"
                  name="end_time"
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm((p) => ({ ...p, end_time: e.target.value }))}
                  required
                />
                <FormInput
                  label="Max Participants"
                  name="max_participants"
                  type="number"
                  min={1}
                  max={5000}
                  value={form.max_participants}
                  disabled={hasRegistrations}
                  onChange={(e) => setForm((p) => ({ ...p, max_participants: e.target.value }))}
                />
              </div>
              {hasRegistrations && (
                <p className="text-xs text-slate-500">
                  Max participants cannot be modified once registrations exist.
                </p>
              )}

              <FormInput
                label="Description"
                name="description"
                as="textarea"
                rows={4}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                required
              />

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Permitted Changes'}
              </button>
            </form>
          </DashboardCard>
        </div>

        <div className="space-y-4">
          <DashboardCard title="Event Status & Capacity">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={event.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Active Registrations</span>
                <span className="font-semibold">{event.stats?.active ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Available Seats</span>
                <span className="font-semibold">{event.available_seats}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Utilization</span>
                <span className="font-semibold">{event.stats?.utilization ?? 0}%</span>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
                {['published', 'registration_open', 'registration_closed'].includes(event.status) && (
                  <button
                    type="button"
                    onClick={() => handleLifecycle('start')}
                    className="w-full py-2 rounded-lg bg-primary text-white text-sm font-medium"
                  >
                    Start Event
                  </button>
                )}
                {event.status === 'ongoing' && (
                  <button
                    type="button"
                    onClick={() => handleLifecycle('complete')}
                    className="w-full py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium"
                  >
                    Complete Event
                  </button>
                )}
              </div>
            </div>
          </DashboardCard>
        </div>
      </div>
    </DashboardLayout>
  );
}
