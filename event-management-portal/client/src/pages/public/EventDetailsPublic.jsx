import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, Tag, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import PublicLayout from '../../components/layout/PublicLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';
import RegisterEventModal from '../../components/modals/RegisterEventModal';
import CancelRegistrationModal from '../../components/modals/CancelRegistrationModal';
import eventService from '../../services/eventService';
import registrationService from '../../services/registrationService';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatDate';

export default function EventDetailsPublic() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [myReg, setMyReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [successReg, setSuccessReg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const evRes = await eventService.getEventById(id);
      setEvent(evRes.data);

      if (isAuthenticated && user?.role === 'student') {
        const myRes = await registrationService.getMyRegistrations({ limit: 100 });
        const found = (myRes.data || []).find(
          (r) => r.event_id === id && r.registration_status !== 'cancelled'
        );
        setMyReg(found || null);
      } else {
        setMyReg(null);
      }
    } catch (err) {
      setError(err.message || 'Event not found');
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, user?.role]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleConfirmRegister = async () => {
    setSubmitting(true);
    try {
      const res = await registrationService.registerForEvent(id);
      setRegisterModalOpen(false);
      setSuccessReg(res.data);
      toast.success('Registration confirmed!');
      await loadDetails();
    } catch (err) {
      toast.error(err.message || 'Could not complete registration');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!myReg) return;
    setSubmitting(true);
    try {
      await registrationService.cancelRegistration(myReg.id);
      setCancelModalOpen(false);
      toast.success('Registration cancelled');
      await loadDetails();
    } catch (err) {
      toast.error(err.message || 'Could not cancel registration');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10">
          <LoadingSkeleton rows={5} type="table" />
        </div>
      </PublicLayout>
    );
  }

  if (error || !event) {
    return (
      <PublicLayout>
        <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-16 text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Event Not Found</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{error}</p>
          <Link
            to="/events"
            className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Events
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const availableSeats = Number(event.available_seats ?? 0);
  const deadlinePassed = new Date() > new Date(event.registration_deadline);
  const isOpenStatus = ['published', 'registration_open'].includes(event.status);

  const renderActionButton = () => {
    if (!isAuthenticated) {
      return (
        <button
          type="button"
          onClick={() => navigate(`/login?redirect=/events/${id}`)}
          className="w-full py-3 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors min-h-[44px]"
        >
          Register Now
        </button>
      );
    }

    if (user?.role !== 'student') {
      return (
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-2">
          Logged in as {user?.role}. Switch to a participant account to register.
        </p>
      );
    }

    if (myReg) {
      const canCancel =
        myReg.registration_status === 'registered' &&
        !['ongoing', 'completed', 'cancelled'].includes(event.status);
      return (
        <div className="space-y-2.5">
          <div className="w-full py-2.5 px-4 rounded-lg bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 text-sm font-medium flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Registered ✓
          </div>
          <Link
            to="/user/my-events"
            className="w-full py-2.5 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium flex items-center justify-center min-h-[44px]"
          >
            View in My Events
          </Link>
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 text-sm font-medium min-h-[44px]"
            >
              Cancel Registration
            </button>
          )}
        </div>
      );
    }

    if (event.status === 'cancelled') {
      return (
        <button
          type="button"
          disabled
          className="w-full py-3 px-4 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-sm font-medium cursor-not-allowed min-h-[44px]"
        >
          Event Cancelled
        </button>
      );
    }

    if (deadlinePassed || !isOpenStatus) {
      return (
        <button
          type="button"
          disabled
          className="w-full py-3 px-4 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-sm font-medium cursor-not-allowed min-h-[44px]"
        >
          Registration Closed
        </button>
      );
    }

    if (availableSeats <= 0) {
      return (
        <button
          type="button"
          disabled
          className="w-full py-3 px-4 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-sm font-medium cursor-not-allowed min-h-[44px]"
        >
          Event Full
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setRegisterModalOpen(true)}
        className="w-full py-3 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors min-h-[44px]"
      >
        Register Now
      </button>
    );
  };

  return (
    <PublicLayout>
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-primary mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Events
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                  <Tag className="w-3 h-3" />
                  {event.category_name}
                </span>
                <StatusBadge status={event.status} />
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
                {event.title}
              </h1>

              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            {event.organizers && event.organizers.length > 0 && (
              <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  Event Organizers
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {event.organizers.map((org) => (
                    <div
                      key={org.id}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700"
                    >
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {org.full_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {org.department || 'Organizer'} • {org.email}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 shadow-sm space-y-4 sticky top-24">
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {formatDate(event.event_date)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatTime(event.start_time)} – {formatTime(event.end_time)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <span>{event.venue}</span>
                </div>

                <div className="flex items-start gap-2.5">
                  <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <span>
                    <strong className="text-slate-900 dark:text-slate-100">{availableSeats}</strong> of{' '}
                    {event.max_participants} seats available
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Registration Deadline</p>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {formatDateTime(event.registration_deadline)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2">{renderActionButton()}</div>
            </div>
          </div>
        </div>
      </div>

      <RegisterEventModal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        onConfirm={handleConfirmRegister}
        event={event}
        loading={submitting}
      />

      <CancelRegistrationModal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={handleConfirmCancel}
        eventTitle={event.title}
        loading={submitting}
      />

      <Modal
        isOpen={Boolean(successReg)}
        onClose={() => setSuccessReg(null)}
        title="Registration Confirmed"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSuccessReg(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700"
            >
              Close
            </button>
            <Link
              to="/user/my-events"
              data-primary-action="true"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-primary text-white"
            >
              Go to My Events
            </Link>
          </>
        }
      >
        {successReg && (
          <div className="space-y-3">
            <p className="text-green-700 dark:text-green-400 font-medium">
              You are successfully registered!
            </p>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-4 space-y-1 text-xs">
              <p>
                <span className="text-slate-500">Registration ID:</span>{' '}
                <span className="font-mono font-medium">{successReg.id}</span>
              </p>
              <p>
                <span className="text-slate-500">Event:</span> {successReg.event_title}
              </p>
              <p>
                <span className="text-slate-500">Venue:</span> {successReg.venue}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </PublicLayout>
  );
}
