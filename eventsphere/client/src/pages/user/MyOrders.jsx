import { useEffect, useState } from 'react';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Breadcrumb from '../../components/Breadcrumb';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function MyOrders() {
  const { currentPerson } = usePerson();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentPerson) return;
    setLoading(true);
    api
      .get('/orders')
      .then((r) => setOrders(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPerson]);

  const columns = [
    { key: 'event_title', label: 'Event' },
    { key: 'promo_code', label: 'Promo', render: (r) => r.promo_code || '—' },
    { key: 'subtotal', label: 'Subtotal', render: (r) => formatCurrency(r.subtotal) },
    { key: 'discount_amount', label: 'Discount', render: (r) => formatCurrency(r.discount_amount) },
    { key: 'total', label: 'Total', render: (r) => <span className="font-semibold">{formatCurrency(r.total)}</span> },
    { key: 'pay_state', label: 'Payment', render: (r) => <StatusBadge value={r.pay_state} /> },
    { key: 'created_at', label: 'Date', render: (r) => formatDateTime(r.created_at) },
  ];

  return (
    <MainLayout title="My Orders">
      <div className="space-y-6">
        <Breadcrumb items={[{ label: 'Dashboard', to: '/user/dashboard' }, { label: 'My Orders' }]} />
        {loading ? <LoadingSkeleton rows={4} /> : <DataTable columns={columns} data={orders} emptyTitle="No orders yet" />}
      </div>
    </MainLayout>
  );
}
