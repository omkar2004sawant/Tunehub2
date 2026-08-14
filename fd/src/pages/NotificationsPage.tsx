import { useEffect, useState, useCallback } from 'react';
import { Bell, Check, CheckCheck, Trash2, Loader2, AtSign, MessageCircle, Users, Megaphone } from 'lucide-react';
import { notificationsApi } from '@/features/notifications/notificationsService';
import { useSocket } from '@/hooks/useSocket';
import { Button } from '@/components/ui/Button';
import { cn, formatRelativeTime } from '@/utils/format';
import { Link } from 'react-router-dom';
import type { NotificationItem } from '@/types';

const iconMap: Record<NotificationItem['type'], typeof Bell> = {
  follow: Users,
  comment_reply: MessageCircle,
  playlist_collab: AtSign,
  announcement: Megaphone,
  room_invite: Bell,
};

export function NotificationsPage() {
  const { notifications: liveNotifications, unreadCount, setUnreadCount } = useSocket();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const fetchNotifications = useCallback(async (pageNum: number, reset: boolean) => {
    setLoading(true);
    try {
      const { notifications: data, pagination } = await notificationsApi.list(pageNum, filter === 'unread');
      setNotifications((prev) => reset ? data : [...prev, ...data]);
      setHasMore(pagination.page < pagination.pages);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    setPage(1);
    fetchNotifications(1, true);
  }, [fetchNotifications]);

  // Merge live notifications at the top
  const allNotifications = [...liveNotifications, ...notifications];
  const visible = filter === 'unread' ? allNotifications.filter((n) => !n.isRead) : allNotifications;

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    try {
      await notificationsApi.markAsRead(id);
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await notificationsApi.markAllAsRead();
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    try {
      await notificationsApi.delete(id);
    } catch {
      // ignore
    }
  };

  return (
    <div className="px-4 py-6 max-w-3xl mx-auto animate-fade-in-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Notifications</h1>
          <p className="text-sm text-gray-400">Follows, replies, playlist updates, and announcements.</p>
        </div>
        {visible.some((n) => !n.isRead) && (
          <Button variant="ghost" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck size={16} />
            Mark all read
          </Button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {(['all', 'unread'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-4 py-1.5 rounded-full text-sm font-medium transition-all',
              filter === f
                ? 'bg-primary-500 text-white'
                : 'bg-surface-100 text-gray-400 hover:text-white hover:bg-surface-200'
            )}
          >
            {f === 'all' ? 'All' : 'Unread'}
            {f === 'unread' && unreadCount > 0 && (
              <span className="ml-1.5 text-xs opacity-80">{unreadCount}</span>
            )}
          </button>
        ))}
      </div>

      {loading && page === 1 ? (
        <div className="flex justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary-400" />
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Bell size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 text-sm">
            {filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {visible.map((n) => {
            const Icon = iconMap[n.type] || Bell;
            const content = (
              <div
                key={n._id}
                className={cn(
                  'group flex items-start gap-3 p-4 rounded-xl border transition-all',
                  n.isRead
                    ? 'bg-surface-100/40 border-white/5'
                    : 'bg-primary-500/5 border-primary-500/20 hover:bg-primary-500/10'
                )}
              >
                <div className={cn(
                  'flex items-center justify-center w-10 h-10 rounded-full shrink-0',
                  n.type === 'announcement' ? 'bg-accent-500/10 text-accent-400' :
                  n.isRead ? 'bg-surface-200 text-gray-400' : 'bg-primary-500/10 text-primary-400'
                )}>
                  <Icon size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm', n.isRead ? 'text-gray-300' : 'text-white font-medium')}>
                    {n.message}
                  </p>
                  <p className="text-2xs text-gray-500 mt-1">{formatRelativeTime(n.createdAt)}</p>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkAsRead(n._id)}
                      className="p-1.5 rounded-md text-gray-400 hover:text-success-400 hover:bg-success-500/10 transition-all"
                      title="Mark as read"
                    >
                      <Check size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(n._id)}
                    className="p-1.5 rounded-md text-gray-400 hover:text-error-400 hover:bg-error-500/10 transition-all"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );

            return n.link ? (
              <Link key={n._id} to={n.link} className="block">
                {content}
              </Link>
            ) : content;
          })}

          {hasMore && !loading && (
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  fetchNotifications(next, false);
                }}
              >
                Load more
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
