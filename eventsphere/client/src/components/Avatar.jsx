import { getInitials } from '../utils/format';

const ROLE_RING = {
  admin: 'bg-indigo-600 text-white',
  organizer: 'bg-teal-600 text-white',
  student: 'bg-slate-700 text-white dark:bg-slate-600',
};

export default function Avatar({ name, role = 'student', size = 'md' }) {
  const dims = size === 'sm' ? 'w-7 h-7 text-[11px]' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-8 h-8 text-xs';
  const color = ROLE_RING[role] || ROLE_RING.student;
  return (
    <div className={`${dims} ${color} rounded-full font-semibold flex items-center justify-center shrink-0 shadow-sm`}>
      {getInitials(name)}
    </div>
  );
}
