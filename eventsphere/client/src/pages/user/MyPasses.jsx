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
import PassCard from '../../components/PassCard';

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
              <PassCard key={b.booking_id} booking={b} onCancel={setCancelTarget} />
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
