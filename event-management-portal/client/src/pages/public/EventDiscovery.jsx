import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import EventCard from '../../components/events/EventCard';
import EventFilters from '../../components/events/EventFilters';
import Pagination from '../../components/common/Pagination';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import FormInput from '../../components/common/FormInput';
import { useDebounce } from '../../hooks/useDebounce';
import eventService from '../../services/eventService';

export default function EventDiscovery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'date_asc');
  const [page, setPage] = useState(1);

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    eventService
      .getCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      setLoading(true);
      try {
        const res = await eventService.getEvents({
          search: debouncedSearch || undefined,
          category: category || undefined,
          status: status || undefined,
          date: date || undefined,
          sort,
          page,
          limit: 9,
        });
        if (!active) return;
        setEvents(res.data || []);
        setPagination(res.pagination || null);
      } catch {
        if (active) setEvents([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadEvents();
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, status, date, sort, page]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('');
    setStatus('');
    setDate('');
    setSort('date_asc');
    setPage(1);
    setSearchParams({});
  };

  return (
    <PublicLayout>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
              Explore Events
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Search and filter upcoming workshops, hackathons, seminars, and campus fests.
            </p>
          </div>
          <div className="w-full sm:w-48">
            <FormInput
              label="Filter by Date"
              name="date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <EventFilters
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          category={category}
          onCategoryChange={(val) => {
            setCategory(val);
            setPage(1);
          }}
          status={status}
          onStatusChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          sort={sort}
          onSortChange={(val) => {
            setSort(val || 'date_asc');
            setPage(1);
          }}
          categories={categories}
        />

        {loading ? (
          <LoadingSkeleton rows={3} type="cards" />
        ) : events.length === 0 ? (
          <EmptyState
            title="No events found"
            description="No events match your current search or filter settings."
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
            {pagination && (
              <div className="mt-8">
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
