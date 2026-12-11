const STATUS_MAP = {
  // Event statuses
  draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200' },
  published: { label: 'Published', cls: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  registration_open: { label: 'Registration Open', cls: 'bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  registration_closed: { label: 'Registration Closed', cls: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  ongoing: { label: 'Ongoing', cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
  completed: { label: 'Completed', cls: 'bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300' },

  // Registration statuses
  registered: { label: 'Registered', cls: 'bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  waitlisted: { label: 'Waitlisted', cls: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  attended: { label: 'Attended', cls: 'bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' },
  absent: { label: 'Absent', cls: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300' },

  // Attendance statuses
  present: { label: 'Present', cls: 'bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-300' },

  // Account status
  active: { label: 'Active', cls: 'bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  inactive: { label: 'Inactive', cls: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const config = STATUS_MAP[key] || {
    label: status || 'Unknown',
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${config.cls}`}
    >
      {config.label}
    </span>
  );
}
