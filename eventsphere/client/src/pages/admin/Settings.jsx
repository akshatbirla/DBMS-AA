import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';

export default function Settings() {
  const { setAppName, setTaxPercent } = usePerson();
  const [form, setForm] = useState({ app_name: 'EventSphere', tax_percent: '5' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/settings').then((r) => {
      if (r.data.data) {
        setForm({
          app_name: r.data.data.app_name || 'EventSphere',
          tax_percent: r.data.data.tax_percent ?? '0',
        });
      }
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.put('/settings', form);
      setAppName(res.data.data.app_name);
      setTaxPercent(Number(res.data.data.tax_percent || 0));
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainLayout title="Portal Settings">
      <form onSubmit={handleSave} className="max-w-md bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1">Application Name</label>
          <input
            required
            value={form.app_name}
            onChange={(e) => setForm({ ...form, app_name: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Tax / Platform Fee (%)</label>
          <input
            type="number"
            min="0"
            max="50"
            step="0.5"
            value={form.tax_percent}
            onChange={(e) => setForm({ ...form, tax_percent: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </MainLayout>
  );
}
