import { useCallback, useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import Breadcrumb from '../../components/Breadcrumb';
import { formatDateTime } from '../../utils/format';

export default function MyPasses() {
  const { currentPerson } = usePerson();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    if (!currentPerson) return;
    setLoading(true);
    api
      .get('/bookings/my')
      .then((r) => setBookings(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPerson]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    try {
      setCancelling(true);
      await api.post(`/bookings/${cancelTarget.booking_id}/cancel`);
      toast.success('Booking cancelled');
      setCancelTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <MainLayout title="My Passes">
      <div className="space-y-6">
        <Breadcrumb items={[{ label: 'Dashboard', to: '/user/dashboard' }, { label: 'My Passes' }]} />

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : bookings.length === 0 ? (
          <EmptyState title="No passes yet" description="Book an event from Explore to get your EventSphere pass." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookings.map((b) => (
              <div
                key={b.booking_id}
                className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <StatusBadge value={b.booking_state} />
                      {b.pay_state && <StatusBadge value={b.pay_state} />}
                    </div>
                    <h3 className="text-base font-semibold">{b.event_title}</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {b.ticket_name} • {b.venue_name}
                    </p>
                    <p className="text-xs text-[#64748B]">{formatDateTime(b.starts_at)}</p>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-[#4F46E5] dark:text-indigo-300 font-mono text-sm font-bold">
                      <QrCode className="w-4 h-4" />
                      {b.pass_code}
                    </div>
                  </div>
                </div>

                {b.booking_state === 'booked' && (
                  <div className="flex justify-end pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
                    <button
                      type="button"
                      onClick={() => setCancelTarget(b)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      Cancel Booking
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={cancelling}
        title="Cancel Booking"
        message={`Cancel pass ${cancelTarget?.pass_code} for "${cancelTarget?.event_title}"? This will free your seat for waitlisted participants.`}
        confirmText="Yes, Cancel Booking"
      />
    </MainLayout>
  );
}
