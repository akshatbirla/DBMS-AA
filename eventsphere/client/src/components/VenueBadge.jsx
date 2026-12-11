import { Globe, MapPin } from 'lucide-react';

export default function VenueBadge({ isOnline, name }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
        isOnline
          ? 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300'
          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
      }`}
    >
      {isOnline ? <Globe className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
      <span>{name}</span>
    </span>
  );
}
