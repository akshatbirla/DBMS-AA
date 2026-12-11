import { Link, NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarCheck,
  ClipboardCheck,
  Compass,
  FolderKanban,
  LayoutDashboard,
  Settings,
  User,
  Users,
  X,
} from 'lucide-react';
import { APP_NAME } from '../../config/app';
import { useAuth } from '../../hooks/useAuth';

const NAV_BY_ROLE = {
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/events', label: 'Events', icon: Calendar },
    { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/registrations', label: 'Registrations', icon: CalendarCheck },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
  organizer: [
    { to: '/organizer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/organizer/events', label: 'Assigned Events', icon: Calendar },
    { to: '/organizer/profile', label: 'Profile', icon: User },
  ],
  student: [
    { to: '/user/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/events', label: 'Explore Events', icon: Compass },
    { to: '/user/my-events', label: 'My Events', icon: CalendarCheck },
    { to: '/user/notifications', label: 'Notifications', icon: Bell },
    { to: '/user/profile', label: 'Profile', icon: User },
  ],
};

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const items = NAV_BY_ROLE[user?.role] || [];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-700">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-slate-900 dark:text-slate-100">
            <span className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center text-sm font-bold">
              E
            </span>
            <span>{APP_NAME}</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                    isActive
                      ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
