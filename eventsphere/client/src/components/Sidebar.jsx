import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  Clock,
  Compass,
  FolderTree,
  LayoutDashboard,
  MapPin,
  Receipt,
  Settings,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import { usePerson } from '../context/PersonContext';

const MENU_BY_ROLE = {
  student: [
    { to: '/user/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/explore', label: 'Explore Events', icon: Compass },
    { to: '/user/passes', label: 'My Passes', icon: Ticket },
    { to: '/user/orders', label: 'My Orders', icon: Receipt },
    { to: '/user/waitlist', label: 'My Waitlist', icon: Clock },
    { to: '/user/notifications', label: 'Notifications', icon: Bell },
    { to: '/user/profile', label: 'Profile', icon: User },
  ],
  organizer: [
    { to: '/organizer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/organizer/events', label: 'My Events', icon: CalendarDays },
    { to: '/explore', label: 'Explore Events', icon: Compass },
    { to: '/organizer/notifications', label: 'Notifications', icon: Bell },
    { to: '/organizer/profile', label: 'Profile', icon: User },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/explore', label: 'Explore Events', icon: Compass },
    { to: '/admin/events', label: 'Manage Events', icon: CalendarDays },
    { to: '/admin/orders', label: 'All Orders', icon: Receipt },
    { to: '/admin/insights', label: 'Insights', icon: BarChart3 },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    { to: '/admin/venues', label: 'Venues', icon: MapPin },
    { to: '/admin/activity-log', label: 'Activity Log', icon: Activity },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell },
    { to: '/admin/profile', label: 'Profile', icon: User },
  ],
};

export default function Sidebar({ open, onClose }) {
  const { currentPerson, appName } = usePerson();
  const role = currentPerson?.role || 'student';
  const items = MENU_BY_ROLE[role] || MENU_BY_ROLE.student;

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed top-0 left-0 z-40 h-full w-60 bg-white dark:bg-[#1E293B] border-r border-[#E2E8F0] dark:border-[#334155] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#334155]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center font-bold text-sm">
              ES
            </div>
            <span className="font-semibold text-base text-[#0F172A] dark:text-[#F1F5F9]">{appName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[40px] ${
                    isActive
                      ? 'bg-indigo-50 text-[#4F46E5] dark:bg-indigo-900/30 dark:text-indigo-400'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8F0] dark:border-[#334155] text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          Campus DBMS Portal • No Login Mode
        </div>
      </aside>
    </>
  );
}
