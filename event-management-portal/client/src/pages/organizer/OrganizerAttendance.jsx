import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import registrationService from '../../services/registrationService';
import eventService from '../../services/eventService';

export default function OrganizerAttendance() {
  const { id } = useParams();
  const [eventTitle, setEventTitle] = useState('Attendance');
  const [participants, setParticipants] = useState([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, absent: 0, percentage: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, attRes] = await Promise.all([
        eventService.getEventById(id),
        registrationService.getEventAttendance(id),
      ]);
      setEventTitle(evRes.data?.title || 'Attendance');
      setParticipants(attRes.data?.participants || []);
      setSummary(attRes.data?.summary || { total: 0, present: 0, absent: 0, percentage: 0 });
    } catch (err) {
      toast.error(err.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handleMark = async (registrationId, status) => {
    setSaving(true);
    try {
      await registrationService.markAttendance({
        registration_id: registrationId,
        attendance_status: status,
      });
      toast.success(`Marked ${status}`);
      await loadAttendance();
    } catch (err) {
      toast.error(err.message || 'Failed to mark attendance');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAllPresent = async () => {
    if (participants.length === 0) return;
    setSaving(true);
    try {
      await registrationService.markAttendance({
        records: participants.map((p) => ({
          registration_id: p.registration_id,
          attendance_status: 'present',
        })),
      });
      toast.success('All participants marked present');
      await loadAttendance();
    } catch (err) {
      toast.error(err.message || 'Bulk update failed');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'full_name', label: 'Participant' },
    { key: 'email', label: 'Email' },
    { key: 'department', label: 'Department' },
    {
      key: 'attendance_status',
      label: 'Attendance',
      render: (r) =>
        r.attendance_status ? (
          <StatusBadge status={r.attendance_status} />
        ) : (
          <span className="text-xs text-slate-400">Unmarked</span>
        ),
    },
    {
      key: 'actions',
      label: 'Mark',
      render: (r) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleMark(r.registration_id, 'present')}
            className={`px-3 py-1 rounded-lg text-xs font-medium border ${
              r.attendance_status === 'present'
                ? 'bg-green-600 text-white border-green-600'
                : 'border-slate-200 dark:border-slate-700 hover:bg-green-50 dark:hover:bg-green-900/20'
            }`}
          >
            Present
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleMark(r.registration_id, 'absent')}
            className={`px-3 py-1 rounded-lg text-xs font-medium border ${
              r.attendance_status === 'absent'
                ? 'bg-red-600 text-white border-red-600'
                : 'border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-900/20'
            }`}
          >
            Absent
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      title={`Attendance — ${eventTitle}`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/organizer/dashboard' },
        { label: 'Assigned Events', to: '/organizer/events' },
        { label: 'Event', to: `/organizer/events/${id}` },
        { label: 'Attendance' },
      ]}
      actions={
        participants.length > 0 && (
          <button
            type="button"
            disabled={saving}
            onClick={handleMarkAllPresent}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium disabled:opacity-50"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Present
          </button>
        )
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Registered" value={summary.total} />
        <StatCard title="Present" value={summary.present} />
        <StatCard title="Absent" value={summary.absent} />
        <StatCard title="Attendance %" value={`${summary.percentage}%`} />
      </div>

      <DataTable
        columns={columns}
        data={participants}
        loading={loading}
        keyField="registration_id"
        emptyTitle="No active registrations"
        emptyDescription="There are no participants to mark attendance for."
      />
    </DashboardLayout>
  );
}
