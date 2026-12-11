import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Modal from '../../components/Modal';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function AllOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundForm, setRefundForm] = useState({ amount: '', reason: '' });

  const load = useCallback(() => {
    setLoading(true);
    api.get('/orders', { params: { limit: 50 } }).then((r) => setOrders(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkPaid = async (orderId) => {
    try {
      await api.post(`/orders/${orderId}/mark-paid`);
      toast.success('Order marked as paid');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleRefund = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/orders/${refundTarget.order_id}/refund`, {
        amount: Number(refundForm.amount),
        reason: refundForm.reason || 'Admin refund',
      });
      toast.success('Refund processed');
      setRefundTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Refund failed');
    }
  };

  const handleExportCsv = async () => {
    const res = await api.get('/orders', { params: { format: 'csv' }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orders.csv';
    a.click();
  };

  const columns = [
    { key: 'buyer_name', label: 'Buyer', render: (r) => <span className="font-medium">{r.buyer_name}</span> },
    { key: 'event_title', label: 'Event' },
    { key: 'total', label: 'Total', render: (r) => <span className="font-semibold">{formatCurrency(r.total)}</span> },
    { key: 'pay_state', label: 'Payment', render: (r) => <StatusBadge value={r.pay_state} /> },
    { key: 'created_at', label: 'Date', render: (r) => formatDateTime(r.created_at) },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          {r.pay_state === 'pending' && (
            <button type="button" onClick={() => handleMarkPaid(r.order_id)} className="text-xs font-medium text-[#16A34A]">
              Mark Paid
            </button>
          )}
          {['paid', 'partially_refunded'].includes(r.pay_state) && Number(r.total) > 0 && (
            <button
              type="button"
              onClick={() => {
                setRefundTarget(r);
                setRefundForm({ amount: r.total, reason: '' });
              }}
              className="text-xs font-medium text-[#4F46E5]"
            >
              Refund
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="All Orders">
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B]"
          >
            <Download className="w-4 h-4" /> Export Orders CSV
          </button>
        </div>
        {loading ? <LoadingSkeleton rows={5} /> : <DataTable columns={columns} data={orders} />}
      </div>

      <Modal open={Boolean(refundTarget)} onClose={() => setRefundTarget(null)} title="Issue Refund" preventBackdropClose>
        <form onSubmit={handleRefund} className="space-y-4">
          <p className="text-xs text-[#64748B]">
            Order for <strong>{refundTarget?.event_title}</strong> (Total: {formatCurrency(refundTarget?.total)})
          </p>
          <div>
            <label className="block text-xs font-medium mb-1">Refund Amount (₹)</label>
            <input
              type="number"
              step="0.01"
              required
              max={refundTarget?.total}
              value={refundForm.amount}
              onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Reason</label>
            <input
              required
              value={refundForm.reason}
              onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
              placeholder="e.g. Partial sponsorship adjustment"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRefundTarget(null)} className="px-4 py-2 text-sm rounded-lg border border-[#E2E8F0]">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white">Process Refund</button>
          </div>
        </form>
      </Modal>
    </MainLayout>
  );
}
