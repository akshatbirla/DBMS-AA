import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SelectInput from '../../components/common/SelectInput';
import StatCard from '../../components/dashboard/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import eventService from '../../services/eventService';
import registrationService from '../../services/registrationService';

export default function AttendanceManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get('eventId') || '');

  const [participants, setParticipants] = useState([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, absent: 0, percentage: 0 });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    eventService
      .getEvents({ includeAll: 'true', limit: 100 })
      .then((res) => {
        const list = res.data || [];
        setEvents(list);
        if (!selectedEventId && list.length > 0) {
          setSelectedEventId(list[0].id);
        }
      })
      .catch(() => {});
  }, [selectedEventId]);

  const loadAttendance = useCallback(async () => {
    if (!selectedEventId) return;
    setLoading(true);
    try {
      const res = await registrationService.getEventAttendance(selectedEventId);
      setParticipants(res.data?.participants || []);
      setSummary(res.data?.summary || { total: 0, present: 0, absent: 0, percentage: 0 });
    } catch (err) {
      toast.error(err.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, [selectedEventId]);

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
      title="Attendance Management"
      subtitle="Select an event to mark and track participant attendance."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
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
      <div className="max-w-md mb-6">
        <SelectInput
          label="Select Event"
          name="event_id"
          value={selectedEventId}
          onChange={(e) => {
            setSelectedEventId(e.target.value);
            setSearchParams(e.target.value ? { eventId: e.target.value } : {});
          }}
          options={events.map((ev) => ({ value: ev.id, label: ev.title }))}
        />
      </div>

      {!selectedEventId ? (
        <EmptyState
          title="Select an event"
          description="Choose an event above to load its participant attendance sheet."
        />
      ) : (
        <>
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
            emptyDescription="No participants are currently registered for this event."
          />
        </>
      )}
    </DashboardLayout>
  );
}
