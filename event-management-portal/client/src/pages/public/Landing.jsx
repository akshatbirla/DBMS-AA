import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Layers, ShieldCheck, Users } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import EventCard from '../../components/events/EventCard';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import eventService from '../../services/eventService';
import { APP_NAME } from '../../config/app';

export default function Landing() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [evRes, catRes] = await Promise.all([
          eventService.getEvents({ limit: 6, sort: 'date_asc' }),
          eventService.getCategories(),
        ]);
        if (!active) return;
        setEvents(evRes.data || []);
        setTotalEvents(evRes.pagination?.total || (evRes.data || []).length);
        setCategories(catRes.data || []);
      } catch {
        // Keep empty state cleanly if backend/DB is not yet connected
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const totalSeats = events.reduce((acc, e) => acc + Number(e.max_participants || 0), 0);

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="bg-gradient-to-b from-indigo-50/80 via-white to-slate-50 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary mb-5">
            Campus Event Management Portal
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100 max-w-3xl mx-auto">
            Discover, Register, and Manage Campus Events with {APP_NAME}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            A unified platform for students, organizers, and administrators — featuring real-time seat availability, transactional registration, and live attendance tracking.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/events"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors min-h-[44px]"
            >
              Explore Events
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center px-6 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium transition-colors min-h-[44px]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* Live Stats Strip */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 -mt-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{totalEvents}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Published Events</p>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{categories.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Event Categories</p>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{totalSeats}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Featured Event Capacity</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-14">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Featured Events</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Upcoming and active events open across campus
            </p>
          </div>
          <Link
            to="/events"
            className="text-sm font-medium text-primary hover:text-primary-hover inline-flex items-center gap-1"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} type="cards" />
        ) : events.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No public events available yet. Connect your PostgreSQL database and run the seed script to see demo events.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-14">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-4">
            Browse by Category
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/events?category=${cat.id}`}
                className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 hover:border-primary/50 transition-colors"
              >
                <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                  {cat.category_name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                  {cat.event_count ?? 0} events
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Trust note */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-14">
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-primary shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                ACID-Compliant Seat Reservation
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Every registration runs inside a PostgreSQL row-locked transaction to prevent overbooking and duplicate entries.
              </p>
            </div>
          </div>
          <Link
            to="/events"
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium shrink-0 min-h-[40px] flex items-center"
          >
            Browse Catalog
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
