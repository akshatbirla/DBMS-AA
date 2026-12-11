import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import EventCard from '../../components/EventCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import Breadcrumb from '../../components/Breadcrumb';

export default function ExploreEvents() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [sort, setSort] = useState('date_asc');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/events', { params: { search, category, price, sort, page, limit: 9 } })
      .then((res) => {
        if (!active) return;
        setEvents(res.data.data || []);
        setPagination(res.data.pagination || {});
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [search, category, price, sort, page]);

  return (
    <MainLayout title="Explore Events">
      <div className="space-y-6">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Explore Events' }]} />

        <div className="rounded-xl bg-gradient-to-r from-[#4F46E5] to-indigo-700 text-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-2xl font-bold">Discover Campus Events</h2>
          <p className="mt-1 text-sm text-indigo-100 max-w-2xl">
            Hackathons, workshops, cultural nights, and sports tournaments — browse tickets, apply promo codes, and grab your pass.
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search events or venues..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
          >
            <option value="">Any Price</option>
            <option value="free">Free Only</option>
            <option value="paid">Paid Only</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
          >
            <option value="date_asc">Date: Soonest</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : events.length === 0 ? (
          <EmptyState
            title="No events found"
            description="Try adjusting your search or filters."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('');
                  setPrice('');
                }}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </MainLayout>
  );
}
