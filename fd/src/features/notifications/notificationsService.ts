import { api } from '@/lib/api';
import type { NotificationItem } from '@/types';

export const notificationsApi = {
  list: async (page = 1, unreadOnly = false) => {
    const res = await api.get<{
      notifications: NotificationItem[];
      pagination: { page: number; limit: number; total: number; pages: number };
      unreadCount: number;
    }>(`/notifications?page=${page}${unreadOnly ? '&unreadOnly=true' : ''}`);
    return res.data!;
  },

  unreadCount: async () => {
    const res = await api.get<{ count: number }>('/notifications/unread-count');
    return res.data!.count;
  },

  markAsRead: async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
  },

  markAllAsRead: async () => {
    await api.patch('/notifications/read-all');
  },

  delete: async (id: string) => {
    await api.delete(`/notifications/${id}`);
  },
};
