import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { formatDateTime } from '../../utils/format';

export default function Notifications() {
  const { currentPerson, refreshAlertsCount } = usePerson();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!currentPerson) return;
    setLoading(true);
    api
      .get('/alerts/my')
      .then((r) => setAlerts(r.data.data?.alerts || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPerson]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    await api.put(`/alerts/${id}/read`);
    await refreshAlertsCount();
    load();
  };

  const markAll = async () => {
    await api.put('/alerts/read-all');
    await refreshAlertsCount();
    toast.success('All notifications marked as read');
    load();
  };

  return (
    <MainLayout title="Notifications">
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={markAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <CheckCheck className="w-4 h-4" /> Mark all as read
          </button>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : alerts.length === 0 ? (
          <EmptyState title="No notifications" description="Booking confirmations and waitlist offers appear here." />
        ) : (
          <div className="space-y-2.5">
            {alerts.map((a) => (
              <div
                key={a.id}
                className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                  a.is_read
                    ? 'bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155]'
                    : 'bg-indigo-50/50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell className="w-4 h-4 text-[#4F46E5] mt-1 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">{a.message}</p>
                    <p className="text-[11px] text-[#64748B] mt-1">{formatDateTime(a.created_at)}</p>
                  </div>
                </div>
                {!a.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(a.id)}
                    className="text-xs font-medium text-[#4F46E5] shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
