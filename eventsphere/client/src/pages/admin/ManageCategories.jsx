import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function ManageCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', description: '' });

  const load = useCallback(() => {
    setLoading(true);
    api.get('/categories').then((r) => setCategories(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', form);
      toast.success('Category added');
      setForm({ name: '', description: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      toast.success('Category deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Category is in use');
    }
  };

  return (
    <MainLayout title="Manage Categories">
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
          <input required placeholder="Category name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
          <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
          <button type="submit" className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white">Add Category</button>
        </form>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <DataTable
            columns={[
              { key: 'name', label: 'Name', render: (r) => <span className="font-medium">{r.name}</span> },
              { key: 'description', label: 'Description' },
              { key: 'event_count', label: 'Events' },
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
            data={categories}
          />
        )}
      </div>
    </MainLayout>
  );
}
