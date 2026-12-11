import { Bell, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePerson } from '../context/PersonContext';
import ThemeToggle from './ThemeToggle';
import PersonSwitcher from './PersonSwitcher';

export default function Navbar({ onMenuClick, title = 'EventSphere' }) {
  const { currentPerson, unreadAlerts } = usePerson();
  const notifPath =
    currentPerson?.role === 'admin'
      ? '/admin/notifications'
      : currentPerson?.role === 'organizer'
      ? '/organizer/notifications'
      : '/user/notifications';

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur border-b border-[#E2E8F0] dark:border-[#334155] px-4 lg:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-[#64748B]"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-2.5">
        <ThemeToggle />
        <Link
          to={notifPath}
          className="relative p-2 rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadAlerts > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4F46E5] text-white text-[10px] font-semibold flex items-center justify-center">
              {unreadAlerts > 9 ? '9+' : unreadAlerts}
            </span>
          )}
        </Link>
        <PersonSwitcher />
      </div>
    </header>
  );
}
