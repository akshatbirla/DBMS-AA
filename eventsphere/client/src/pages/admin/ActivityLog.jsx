import { useEffect, useState } from 'react';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { formatDateTime } from '../../utils/format';

export default function ActivityLog() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/activity-log', { params: { page, limit: 20 } })
      .then((r) => {
        setLogs(r.data.data || []);
        setPagination(r.data.pagination || {});
      })
      .finally(() => setLoading(false));
  }, [page]);

  const columns = [
    { key: 'action', label: 'Action', render: (r) => <span className="font-mono text-xs font-semibold text-[#4F46E5]">{r.action}</span> },
    { key: 'entity_type', label: 'Entity' },
    { key: 'actor_name', label: 'Actor', render: (r) => r.actor_name || 'System' },
    { key: 'details', label: 'Details', render: (r) => <span className="text-xs text-[#64748B]">{JSON.stringify(r.details)}</span> },
    { key: 'created_at', label: 'Time', render: (r) => formatDateTime(r.created_at) },
  ];

  return (
    <MainLayout title="Activity Log">
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <DataTable columns={columns} data={logs} pagination={pagination} onPageChange={setPage} />
      )}
    </MainLayout>
  );
}
