import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/dashboard/DashboardCard';
import EventForm from '../../components/events/EventForm';
import eventService from '../../services/eventService';

export default function EventCreate() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    eventService
      .getCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      await eventService.createEvent(payload);
      toast.success(
        payload.status === 'published'
          ? 'Event created and published!'
          : 'Event saved as draft!'
      );
      navigate('/admin/events');
    } catch (err) {
      toast.error(err.message || 'Failed to create event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Create Event"
      subtitle="Fill in event details and save as draft or publish immediately."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Events', to: '/admin/events' },
        { label: 'Create' },
      ]}
    >
      <DashboardCard>
        <EventForm categories={categories} onSubmit={handleSubmit} submitting={submitting} />
      </DashboardCard>
    </DashboardLayout>
  );
}
