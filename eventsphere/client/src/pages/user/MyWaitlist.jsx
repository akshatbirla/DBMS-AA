import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Breadcrumb from '../../components/Breadcrumb';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function MyWaitlist() {
  const { currentPerson, refreshAlertsCount } = usePerson();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!currentPerson) return;
    setLoading(true);
    api
      .get('/waitlist/my')
      .then((r) => setEntries(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPerson]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (id) => {
    try {
      await api.post(`/waitlist/${id}/accept`);
      toast.success('Waitlist offer accepted! Pass created.');
      await refreshAlertsCount();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not accept offer');
    }
  };

  const handleLeave = async (id) => {
    try {
      await api.delete(`/waitlist/${id}`);
      toast.success('Removed from waitlist');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not leave waitlist');
    }
  };

  return (
    <MainLayout title="My Waitlist">
      <div className="space-y-6">
        <Breadcrumb items={[{ label: 'Dashboard', to: '/user/dashboard' }, { label: 'My Waitlist' }]} />

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : entries.length === 0 ? (
          <EmptyState title="No waitlist entries" description="When an event sells out, you can join its waitlist." />
        ) : (
          <div className="space-y-3">
            {entries.map((w) => (
              <div
                key={w.id}
                className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <StatusBadge value={w.state} />
                    <span className="text-xs text-[#64748B]">{formatDateTime(w.created_at)}</span>
                  </div>
                  <h3 className="text-base font-semibold">{w.event_title}</h3>
                  <p className="text-xs text-[#64748B]">
                    {w.ticket_name} ({formatCurrency(w.ticket_price)}) × {w.quantity}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {w.state === 'offered' && (
                    <button
                      type="button"
                      onClick={() => handleAccept(w.id)}
                      className="px-4 py-2 text-xs font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white"
                    >
                      Accept Offer
                    </button>
                  )}
                  {['waiting', 'offered'].includes(w.state) && (
                    <button
                      type="button"
                      onClick={() => handleLeave(w.id)}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155]"
                    >
                      Leave
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
