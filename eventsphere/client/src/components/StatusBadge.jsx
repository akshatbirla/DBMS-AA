const STATUS_STYLES = {
  // Event statuses
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  published: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  registration_open: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  registration_closed: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  ongoing: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  completed: 'bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  cancelled: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300',

  // Booking / Waitlist states
  booked: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  waitlisted: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  waiting: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  offered: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  converted: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  attended: 'bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  absent: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  in: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  out: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',

  // Payment states
  pending: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  paid: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  refunded: 'bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  partially_refunded: 'bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',

  // Roles
  admin: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  organizer: 'bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  student: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const LABELS = {
  student: 'Participant',
  registration_open: 'Registration Open',
  registration_closed: 'Registration Closed',
  partially_refunded: 'Partially Refunded',
};

export default function StatusBadge({ value }) {
  if (!value) return null;
  const key = String(value).toLowerCase();
  const cls = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  const label = LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}
