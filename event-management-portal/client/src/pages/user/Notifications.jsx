import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import registrationService from '../../services/registrationService';
import { formatDateTime } from '../../utils/formatDate';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await registrationService.getMyNotifications({ limit: 50 });
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      toast.error(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id, isRead) => {
    if (isRead) return;
    try {
      await registrationService.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((c) => Math.max(c - 1, 0));
    } catch (err) {
      toast.error(err.message || 'Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await registrationService.markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(err.message || 'Failed to mark all as read');
    }
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle={`You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}.`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/user/dashboard' },
        { label: 'Notifications' },
      ]}
      actions={
        unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <CheckCheck className="w-4 h-4 text-primary" />
            Mark All Read
          </button>
        )
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} type="table" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You are all caught up."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleMarkRead(n.id, n.is_read)}
              className={`w-full text-left rounded-xl p-4 border transition-colors ${
                n.is_read
                  ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  : 'bg-primary/5 dark:bg-primary/10 border-primary/30'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  {formatDateTime(n.created_at)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
