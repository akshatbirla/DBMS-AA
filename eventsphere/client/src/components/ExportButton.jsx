import { useState } from 'react';
import { Download } from 'lucide-react';

export default function ExportButton({ onExport, label = 'Export CSV' }) {
  const [downloading, setDownloading] = useState(false);

  const handleClick = async () => {
    try {
      setDownloading(true);
      await onExport();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
    >
      <Download className="w-4 h-4" />
      <span>{downloading ? 'Exporting...' : label}</span>
    </button>
  );
}
