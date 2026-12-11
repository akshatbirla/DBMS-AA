import { useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, QrCode, Users } from 'lucide-react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function CheckIn() {
  const { id } = useParams();
  const [passCode, setPassCode] = useState('');
  const [data, setData] = useState({ summary: {}, guests: [] });
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get(`/events/${id}/checkins`)
      .then((r) => setData(r.data.data || { summary: {}, guests: [] }))
      .catch((err) => toast.error(err.response?.data?.message || 'Access denied'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!passCode.trim()) return;
    try {
      setScanning(true);
      const res = await api.post('/checkins', { pass_code: passCode.trim(), event_id: id });
      toast.success(res.data.message || 'Check-in updated');
      setPassCode('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    } finally {
      setScanning(false);
    }
  };

  const handleToggle = async (bookingId) => {
    try {
      await api.put(`/checkins/${bookingId}/toggle`, { event_id: id });
      toast.success('Check-in status toggled');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Toggle failed');
    }
  };

  const { summary, guests } = data;

  return (
    <MainLayout title="Door Check-In">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Expected Guests" value={summary.expected_count || 0} icon={Users} />
          <StatCard title="Currently IN" value={summary.in_count || 0} icon={LogIn} />
          <StatCard title="Checked OUT" value={summary.out_count || 0} icon={LogOut} />
        </div>

        <form
          onSubmit={handleScan}
          className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <QrCode className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={passCode}
              onChange={(e) => setPassCode(e.target.value)}
              placeholder="Enter or scan pass code (e.g. ES-4K7Q9X)"
              className="w-full pl-9 pr-3 py-2.5 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
          >
            {scanning ? 'Checking...' : 'Check In / Toggle'}
          </button>
        </form>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#334155]">
            {guests.map((g) => (
              <div key={g.booking_id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{g.guest_name}</span>
                    <span className="font-mono text-xs text-[#4F46E5]">{g.pass_code}</span>
                    {g.checkin_state && <StatusBadge value={g.checkin_state} />}
                  </div>
                  <p className="text-xs text-[#64748B]">
                    {g.guest_email} • {g.ticket_name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle(g.booking_id)}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg min-w-[90px] ${
                    g.checkin_state === 'in'
                      ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200 dark:bg-emerald-900/30 dark:border-emerald-800'
                      : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
                  }`}
                >
                  {g.checkin_state === 'in' ? 'IN (Tap OUT)' : 'Check IN'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
