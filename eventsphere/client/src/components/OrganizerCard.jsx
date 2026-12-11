import { Globe } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function OrganizerCard({ name, slug, bio, logo }) {
  return (
    <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 flex items-center justify-between gap-4 shadow-sm">
      <div className="flex items-center gap-3.5 min-w-0">
        {logo ? (
          <img src={logo} alt={name} className="w-11 h-11 rounded-xl object-cover shrink-0" />
        ) : (
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-[#4F46E5] flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">Hosted by</p>
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">{name}</p>
          {bio && <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate max-w-md">{bio}</p>}
        </div>
      </div>
      <Link
        to={`/organizers/${slug}`}
        className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] hover:border-[#4F46E5] hover:text-[#4F46E5] shrink-0"
      >
        View Page
      </Link>
    </div>
  );
}
