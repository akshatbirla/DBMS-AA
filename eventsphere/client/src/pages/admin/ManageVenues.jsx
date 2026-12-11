import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function ManageVenues() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', address: '', city: 'Indore', capacity: 200, is_online: false, meeting_link: '' });

  const load = useCallback(() => {
    setLoading(true);
    api.get('/venues').then((r) => setVenues(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/venues', form);
      toast.success('Venue added');
      setForm({ name: '', address: '', city: 'Indore', capacity: 200, is_online: false, meeting_link: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/venues/${id}`);
      toast.success('Venue deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Venue is in use');
    }
  };

  return (
    <MainLayout title="Manage Venues">
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-center">
          <input required placeholder="Venue name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
          <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
          <input type="number" min="1" required placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={form.is_online} onChange={(e) => setForm({ ...form, is_online: e.target.checked })} />
            Online Venue
          </label>
          <button type="submit" className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white">Add Venue</button>
        </form>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <DataTable
            columns={[
              { key: 'name', label: 'Name', render: (r) => <span className="font-medium">{r.name}</span> },
              { key: 'city', label: 'City', render: (r) => r.city || '—' },
              { key: 'capacity', label: 'Capacity' },
              { key: 'is_online', label: 'Type', render: (r) => (r.is_online ? 'Online' : 'In-person') },
              {
                key: 'actions',
                label: 'Actions',
                render: (r) => (
                  <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded hover:bg-red-50">
                    <Trash2 className="w-4 h-4 text-[#DC2626]" />
                  </button>
                ),
              },
            ]}
            data={venues}
          />
        )}
      </div>
    </MainLayout>
  );
}
