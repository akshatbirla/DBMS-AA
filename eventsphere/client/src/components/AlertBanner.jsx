import { Info } from 'lucide-react';

const TONES = {
  info: 'bg-indigo-50/70 border-indigo-200 text-indigo-900 dark:bg-indigo-900/20 dark:border-indigo-800 dark:text-indigo-200',
  warning: 'bg-amber-50/70 border-amber-200 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-200',
  success: 'bg-emerald-50/70 border-emerald-200 text-emerald-900 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-200',
};

export default function AlertBanner({ title, message, tone = 'info' }) {
  return (
    <div className={`rounded-xl border p-4 flex items-start gap-3 ${TONES[tone] || TONES.info}`}>
      <Info className="w-4 h-4 mt-0.5 shrink-0" />
      <div className="text-xs space-y-0.5">
        {title && <p className="font-semibold text-sm">{title}</p>}
        {message && <p className="opacity-90">{message}</p>}
      </div>
    </div>
  );
}
