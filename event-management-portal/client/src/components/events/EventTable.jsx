import { Link } from 'react-router-dom';
import DataTable from '../common/DataTable';
import StatusBadge from '../common/StatusBadge';
import { formatDate } from '../../utils/formatDate';

export default function EventTable({
  events,
  loading,
  pagination,
  onPageChange,
  basePath = '/admin/events',
  renderActions,
}) {
  const columns = [
    {
      key: 'title',
      label: 'Event',
      render: (row) => (
        <div>
          <Link
            to={`${basePath}/${row.id}`}
            className="font-medium text-slate-900 dark:text-slate-100 hover:text-primary"
          >
            {row.title}
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.category_name}</p>
        </div>
      ),
    },
    {
      key: 'event_date',
      label: 'Date',
      render: (row) => formatDate(row.event_date),
    },
    {
      key: 'venue',
      label: 'Venue',
    },
    {
      key: 'capacity',
      label: 'Seats',
      render: (row) => (
        <span>
          {row.active_registrations ?? 0} / {row.max_participants}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    ...(renderActions
      ? [
          {
            key: 'actions',
            label: 'Actions',
            render: renderActions,
          },
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      data={events}
      loading={loading}
      pagination={pagination}
      onPageChange={onPageChange}
      emptyTitle="No events found"
      emptyDescription="Try adjusting your filters or create a new event."
    />
  );
}
