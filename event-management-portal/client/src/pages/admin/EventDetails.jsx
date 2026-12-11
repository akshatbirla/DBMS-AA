import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BarChart3, ClipboardCheck, Edit, Trash2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/dashboard/DashboardCard';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import SelectInput from '../../components/common/SelectInput';
import DataTable from '../../components/common/DataTable';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import eventService from '../../services/eventService';
import registrationService from '../../services/registrationService';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatDate';

export default function EventDetails() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [organizers, setOrganizers] = useState([]);
  const [allOrganizers, setAllOrganizers] = useState([]);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [attSummary, setAttSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, orgUsersRes, partRes, attRes] = await Promise.all([
        eventService.getEventById(id),
        registrationService.getUsers({ role: 'organizer', limit: 100 }),
        registrationService.getEventRegistrations(id, { limit: 50 }),
        registrationService.getEventAttendance(id),
      ]);
      setEvent(evRes.data);
      setOrganizers(evRes.data?.organizers || []);
      setAllOrganizers(orgUsersRes.data || []);
      setParticipants(partRes.data || []);
      setAttSummary(attRes.data?.summary || null);
    } catch (err) {
      toast.error(err.message || 'Failed to load event details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAssignOrganizer = async () => {
    if (!selectedOrgId) {
      toast.error('Select an organizer first');
      return;
    }
    try {
      await eventService.assignOrganizer(id, selectedOrgId);
      setSelectedOrgId('');
      toast.success('Organizer assigned');
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to assign organizer');
    }
  };

  const handleRemoveOrganizer = async (orgId) => {
    try {
      await eventService.removeOrganizer(id, orgId);
      toast.success('Organizer removed');
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to remove organizer');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Event Details" breadcrumbs={[{ label: 'Events', to: '/admin/events' }]}>
        <LoadingSkeleton rows={5} type="table" />
      </DashboardLayout>
    );
  }

  if (!event) return null;

  const assignedIds = new Set(organizers.map((o) => o.id));
  const unassignedOrganizers = allOrganizers.filter((o) => !assignedIds.has(o.id));

  const participantCols = [
    { key: 'full_name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'department', label: 'Department' },
    {
      key: 'registration_status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.registration_status} />,
    },
  ];

  return (
    <DashboardLayout
      title={event.title}
      subtitle={`${event.category_name} • ${formatDate(event.event_date)}`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Events', to: '/admin/events' },
        { label: 'Details' },
      ]}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/events/${id}/edit`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium"
          >
            <Edit className="w-4 h-4" />
            Edit
          </Link>
          <Link
            to={`/admin/attendance?eventId=${id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
          >
            <ClipboardCheck className="w-4 h-4" />
            Attendance
          </Link>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium"
          >
            <BarChart3 className="w-4 h-4" />
            Reports
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Active Registrations" value={event.stats?.active ?? 0} />
          <StatCard title="Available Seats" value={event.available_seats ?? 0} />
          <StatCard title="Utilization" value={`${event.stats?.utilization ?? 0}%`} />
          <StatCard
            title="Attendance Rate"
            value={`${attSummary?.percentage ?? 0}%`}
            subtitle={`${attSummary?.present ?? 0} present / ${attSummary?.absent ?? 0} absent`}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <DashboardCard title="Event Information" className="lg:col-span-2">
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Status:</span>
                <StatusBadge status={event.status} />
              </div>
              <p className="text-slate-700 dark:text-slate-300">{event.description}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-600 dark:text-slate-300">
                <p>
                  <strong>Venue:</strong> {event.venue}
                </p>
                <p>
                  <strong>Time:</strong> {formatTime(event.start_time)} – {formatTime(event.end_time)}
                </p>
                <p>
                  <strong>Deadline:</strong> {formatDateTime(event.registration_deadline)}
                </p>
              </div>
            </div>
          </DashboardCard>

          <DashboardCard title="Assigned Organizers">
            <div className="space-y-3">
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <SelectInput
                    name="organizer_id"
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    placeholder="Select organizer..."
                    options={unassignedOrganizers.map((o) => ({
                      value: o.id,
                      label: `${o.full_name} (${o.department || 'Staff'})`,
                    }))}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAssignOrganizer}
                  className="px-3 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-medium inline-flex items-center gap-1 min-h-[42px]"
                >
                  <UserPlus className="w-4 h-4" />
                  Assign
                </button>
              </div>

              <div className="space-y-2 pt-2">
                {organizers.length === 0 ? (
                  <p className="text-xs text-slate-500">No organizers assigned yet.</p>
                ) : (
                  organizers.map((org) => (
                    <div
                      key={org.id}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {org.full_name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{org.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveOrganizer(org.id)}
                        aria-label={`Remove ${org.full_name}`}
                        className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </DashboardCard>
        </div>

        <DashboardCard title={`Registered Participants (${participants.length})`}>
          <DataTable
            columns={participantCols}
            data={participants}
            keyField="registration_id"
            emptyTitle="No participants yet"
            emptyDescription="No students have registered for this event."
          />
        </DashboardCard>
      </div>
    </DashboardLayout>
  );
}
