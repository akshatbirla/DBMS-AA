import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/dashboard/DashboardCard';
import EventForm from '../../components/events/EventForm';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import eventService from '../../services/eventService';

export default function EventEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([eventService.getEventById(id), eventService.getCategories()])
      .then(([evRes, catRes]) => {
        if (!active) return;
        setEvent(evRes.data);
        setCategories(catRes.data || []);
      })
      .catch((err) => toast.error(err.message || 'Failed to load event'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      await eventService.updateEvent(id, payload);
      toast.success('Event updated successfully');
      navigate(`/admin/events/${id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Edit Event"
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Events', to: '/admin/events' },
        { label: 'Details', to: `/admin/events/${id}` },
        { label: 'Edit' },
      ]}
    >
      {loading ? (
        <LoadingSkeleton rows={5} type="table" />
      ) : (
        <DashboardCard>
          <EventForm
            initialData={event}
            categories={categories}
            onSubmit={handleSubmit}
            submitting={submitting}
            isEdit
          />
        </DashboardCard>
      )}
    </DashboardLayout>
  );
}
