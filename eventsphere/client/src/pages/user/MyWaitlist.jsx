import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Breadcrumb from '../../components/Breadcrumb';
import WaitlistCard from '../../components/WaitlistCard';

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
              <WaitlistCard key={w.id} entry={w} onAccept={handleAccept} onLeave={handleLeave} />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
