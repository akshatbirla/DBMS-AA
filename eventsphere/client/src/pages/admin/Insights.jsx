import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { formatCurrency } from '../../utils/format';

export default function Insights() {
  const [sales, setSales] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [promos, setPromos] = useState([]);
  const [turnout, setTurnout] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/insights/sales-by-event'),
      api.get('/insights/bookings-by-month'),
      api.get('/insights/promo-usage'),
      api.get('/insights/turnout'),
    ])
      .then(([sRes, mRes, pRes, tRes]) => {
        setSales(sRes.data.data || []);
        setMonthly(mRes.data.data || []);
        setPromos(pRes.data.data || []);
        setTurnout(tRes.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const exportSalesCsv = async () => {
    const res = await api.get('/insights/sales-by-event', { params: { format: 'csv' }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sales-by-event.csv';
    a.click();
  };

  if (loading) {
    return (
      <MainLayout title="Insights & Reports">
        <LoadingSkeleton rows={5} />
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Insights & Reports">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={exportSalesCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B]"
          >
            <Download className="w-4 h-4" /> Export Sales CSV
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5">
            <h3 className="text-base font-semibold mb-4">Bookings by Month</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month_label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="booking_count" name="Bookings" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5">
            <h3 className="text-base font-semibold mb-4">Revenue by Event (₹)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sales.slice(0, 6)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="title" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" name="Revenue (₹)" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-base font-semibold mb-3">Promo Code Usage</h3>
          <DataTable
            columns={[
              { key: 'code', label: 'Code', render: (r) => <span className="font-mono font-semibold">{r.code}</span> },
              { key: 'event_title', label: 'Event' },
              { key: 'times_used', label: 'Used', render: (r) => `${r.times_used} / ${r.max_uses}` },
              { key: 'total_discount_given', label: 'Discount Given', render: (r) => formatCurrency(r.total_discount_given) },
            ]}
            data={promos}
          />
        </div>

        <div>
          <h3 className="text-base font-semibold mb-3">Check-In Turnout</h3>
          <DataTable
            columns={[
              { key: 'title', label: 'Event' },
              { key: 'expected_count', label: 'Expected' },
              { key: 'in_count', label: 'Currently IN' },
              { key: 'attended_count', label: 'Attended' },
              { key: 'turnout_percentage', label: 'Turnout %', render: (r) => `${r.turnout_percentage}%` },
            ]}
            data={turnout}
          />
        </div>
      </div>
    </MainLayout>
  );
}
