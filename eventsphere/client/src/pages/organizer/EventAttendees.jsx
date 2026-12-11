import { useCallback, useEffect, useState } from 'react';
import { Download, Search, Send, UserPlus } from 'lucide-react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Modal from '../../components/Modal';
import { formatDateTime } from '../../utils/format';

export default function EventAttendees() {
  const { id } = useParams();
  const [attendees, setAttendees] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [manualOpen, setManualOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [manualForm, setManualForm] = useState({ user_id: '', ticket_type_id: '' });
  const [broadcastForm, setBroadcastForm] = useState({ title: '', message: '' });

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/events/${id}/attendees`, { params: { search } }),
      api.get(`/events/${id}/ticket-types`),
      api.get('/users/personas'),
    ])
      .then(([aRes, tRes, pRes]) => {
        setAttendees(aRes.data.data || []);
        setTickets(tRes.data.data || []);
        setPersonas(pRes.data.data || []);
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Access denied'))
      .finally(() => setLoading(false));
  }, [id, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExportCsv = async () => {
    const res = await api.get(`/events/${id}/attendees`, { params: { format: 'csv' }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendees-${id}.csv`;
    a.click();
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/bookings/manual', { event_id: id, ...manualForm });
      toast.success('Manual attendee added');
      setManualOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add attendee');
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/alerts/broadcast', { event_id: id, ...broadcastForm });
      toast.success(`Alert sent to ${res.data.data.sent_count} attendee(s)`);
      setBroadcastOpen(false);
      setBroadcastForm({ title: '', message: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Broadcast failed');
    }
  };

  const columns = [
    { key: 'pass_code', label: 'Pass Code', render: (r) => <span className="font-mono font-semibold text-[#4F46E5]">{r.pass_code}</span> },
    { key: 'guest_name', label: 'Name' },
    { key: 'guest_email', label: 'Email' },
    { key: 'ticket_name', label: 'Ticket' },
    { key: 'booking_state', label: 'Booking', render: (r) => <StatusBadge value={r.booking_state} /> },
    { key: 'checkin_state', label: 'Check-In', render: (r) => (r.checkin_state ? <StatusBadge value={r.checkin_state} /> : '—') },
    { key: 'booked_at', label: 'Booked At', render: (r) => formatDateTime(r.booked_at) },
  ];

  return (
    <MainLayout title="Event Attendees">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, pass code..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#4F46E5] text-white"
            >
              <UserPlus className="w-4 h-4" /> Manual Attendee
            </button>
            <button
              type="button"
              onClick={() => setBroadcastOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B]"
            >
              <Send className="w-4 h-4" /> Message Attendees
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B]"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>
        </div>

        {loading ? <LoadingSkeleton rows={4} /> : <DataTable columns={columns} data={attendees} emptyTitle="No attendees yet" />}
      </div>

      <Modal open={manualOpen} onClose={() => setManualOpen(false)} title="Add Manual Attendee">
        <form onSubmit={handleManualAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Person</label>
            <select
              required
              value={manualForm.user_id}
              onChange={(e) => setManualForm({ ...manualForm, user_id: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
            >
              <option value="">Select person</option>
              {personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Ticket Type</label>
            <select
              required
              value={manualForm.ticket_type_id}
              onChange={(e) => setManualForm({ ...manualForm, ticket_type_id: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
            >
              <option value="">Select ticket type</option>
              {tickets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setManualOpen(false)} className="px-4 py-2 text-sm rounded-lg border border-[#E2E8F0]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white">
              Add Attendee
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={broadcastOpen} onClose={() => setBroadcastOpen(false)} title="Send Alert to Attendees">
        <form onSubmit={handleBroadcast} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              required
              value={broadcastForm.title}
              onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Message</label>
            <textarea
              required
              rows={3}
              value={broadcastForm.message}
              onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBroadcastOpen(false)} className="px-4 py-2 text-sm rounded-lg border border-[#E2E8F0]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white">
              Send Alert
            </button>
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
