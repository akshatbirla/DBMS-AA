import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import StatusBadge from '../../components/StatusBadge';

export default function Profile() {
  const { currentPerson, loadPersonas } = usePerson();
  const [form, setForm] = useState({ name: '', email: '', department: '', year_of_study: '', phone: '', organization: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!currentPerson) return;
    setForm({
      name: currentPerson.name || '',
      email: currentPerson.email || '',
      department: currentPerson.department || '',
      year_of_study: currentPerson.year_of_study || '',
      phone: currentPerson.phone || '',
      organization: currentPerson.organization || '',
    });
  }, [currentPerson]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.put(`/users/${currentPerson.id}`, {
        ...form,
        year_of_study: form.year_of_study ? Number(form.year_of_study) : null,
      });
      toast.success('Profile updated');
      await loadPersonas();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainLayout title="Profile">
      <div className="max-w-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{currentPerson?.name}</h2>
            <p className="text-xs text-[#64748B]">{currentPerson?.email}</p>
          </div>
          <StatusBadge value={currentPerson?.role} />
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Year of Study</label>
              <input
                type="number"
                min="1"
                max="6"
                value={form.year_of_study}
                onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Organization</label>
            <input
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </MainLayout>
  );
}
