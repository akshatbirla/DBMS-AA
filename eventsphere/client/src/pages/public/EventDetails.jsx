import { useCallback, useEffect, useState } from 'react';
import { Calendar, Globe, MapPin, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import Breadcrumb from '../../components/Breadcrumb';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import TicketPanel from '../../components/TicketPanel';
import CheckoutModal from '../../components/CheckoutModal';
import { formatDateTime } from '../../utils/format';

export default function EventDetails() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutDraft, setCheckoutDraft] = useState(null);

  const loadEvent = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/events/${slug}`);
      const ev = res.data.data;
      setEvent(ev);
      setTickets(ev.ticket_types || []);
    } catch {
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleJoinWaitlist = async (ticketTypeId) => {
    if (!ticketTypeId) return toast.error('No ticket type available for waitlist');
    try {
      await api.post('/waitlist', {
        event_id: event.id,
        ticket_type_id: ticketTypeId,
        quantity: 1,
      });
      toast.success('Added to waitlist! Check My Waitlist for updates.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not join waitlist');
    }
  };

  if (loading) {
    return (
      <MainLayout title="Event Details">
        <LoadingSkeleton rows={5} />
      </MainLayout>
    );
  }

  if (!event) {
    return (
      <MainLayout title="Event Not Found">
        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-8 text-center">
          <h2 className="text-lg font-semibold">Event not found</h2>
          <Link to="/explore" className="mt-3 inline-block text-sm text-[#4F46E5] font-medium">
            Back to Explore
          </Link>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title={event.title}>
      <div className="space-y-6">
        <Breadcrumb items={[{ label: 'Explore', to: '/explore' }, { label: event.title }]} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl overflow-hidden shadow-sm">
              {event.banner_url && (
                <img src={event.banner_url} alt={event.title} className="w-full h-64 object-cover" />
              )}
              <div className="p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge value={event.status} />
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-[#4F46E5] dark:bg-indigo-900/30 dark:text-indigo-300">
                    {event.category_name}
                  </span>
                  {event.is_multi_date && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Multi-date Event
                    </span>
                  )}
                </div>

                <h2 className="text-2xl font-bold">{event.title}</h2>
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">{event.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-sm">
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A]">
                    <MapPin className="w-4 h-4 text-[#4F46E5] mt-0.5 shrink-0" />
                    <div>
                      <div className="font-medium">{event.venue_name}</div>
                      <div className="text-xs text-[#64748B]">
                        {event.is_online ? event.meeting_link || 'Online Event' : `${event.venue_address || ''}, ${event.venue_city || ''}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A]">
                    <Users className="w-4 h-4 text-[#4F46E5] mt-0.5 shrink-0" />
                    <div>
                      <div className="font-medium">
                        {event.booked_count} / {event.capacity} Booked
                      </div>
                      <div className="text-xs text-[#64748B]">{event.free_seats} seats remaining</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {event.dates?.length > 0 && (
              <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-3">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#4F46E5]" /> Event Dates
                </h3>
                <div className="space-y-2">
                  {event.dates.map((d, i) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between text-sm p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A]"
                    >
                      <span className="font-medium">Session {i + 1}</span>
                      <span className="text-xs text-[#64748B]">
                        {formatDateTime(d.starts_at)} — {formatDateTime(d.ends_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(event.lineup || event.schedule) && (
              <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-4">
                {event.lineup && (
                  <div>
                    <h3 className="text-base font-semibold mb-1">Lineup & Speakers</h3>
                    <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{event.lineup}</p>
                  </div>
                )}
                {event.schedule && (
                  <div>
                    <h3 className="text-base font-semibold mb-1">Schedule</h3>
                    <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{event.schedule}</p>
                  </div>
                )}
              </div>
            )}

            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-[#4F46E5] flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Organized by</p>
                  <p className="text-sm font-semibold">{event.organizer_name}</p>
                </div>
              </div>
              <Link
                to={`/organizers/${event.organizer_slug}`}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                View Organizer
              </Link>
            </div>
          </div>

          <div>
            <TicketPanel
              event={event}
              tickets={tickets}
              setTickets={setTickets}
              addons={event.addons || []}
              onOpenCheckout={(draft) => setCheckoutDraft(draft)}
              onJoinWaitlist={handleJoinWaitlist}
            />
          </div>
        </div>
      </div>

      <CheckoutModal
        open={Boolean(checkoutDraft)}
        onClose={() => setCheckoutDraft(null)}
        event={event}
        draft={checkoutDraft}
        questions={event.questions || []}
        onSuccess={loadEvent}
      />
    </MainLayout>
  );
}
