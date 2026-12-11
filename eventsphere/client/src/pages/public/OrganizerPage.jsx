import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { useParams } from 'react-router-dom';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import EventCard from '../../components/EventCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Breadcrumb from '../../components/Breadcrumb';

export default function OrganizerPage() {
  const { slug } = useParams();
  const [organizer, setOrganizer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/organizers/${slug}`)
      .then((res) => setOrganizer(res.data.data))
      .catch(() => setOrganizer(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <MainLayout title="Organizer">
        <LoadingSkeleton rows={4} />
      </MainLayout>
    );
  }

  if (!organizer) {
    return (
      <MainLayout title="Organizer Not Found">
        <p className="text-sm text-[#64748B]">Organizer profile not found.</p>
      </MainLayout>
    );
  }

  return (
    <MainLayout title={organizer.name}>
      <div className="space-y-6">
        <Breadcrumb items={[{ label: 'Explore', to: '/explore' }, { label: organizer.name }]} />

        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {organizer.logo_url && (
            <img src={organizer.logo_url} alt={organizer.name} className="w-16 h-16 rounded-xl object-cover" />
          )}
          <div className="space-y-1 flex-1">
            <h2 className="text-xl font-bold">{organizer.name}</h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{organizer.bio}</p>
            {organizer.contact_email && (
              <p className="text-xs text-[#64748B] flex items-center gap-1.5 pt-1">
                <Mail className="w-3.5 h-3.5" /> {organizer.contact_email}
              </p>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-base font-semibold mb-4">Events by {organizer.name}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(organizer.events || []).map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
