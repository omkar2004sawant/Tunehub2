import { api } from '@/lib/api';
import type { Report, Pagination } from '@/types';

export const adminApi = {
  // Users
  getUsers: async (params?: { page?: number; limit?: number; q?: string; role?: string; isActive?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.q) query.set('q', params.q);
    if (params?.role) query.set('role', params.role);
    if (params?.isActive) query.set('isActive', params.isActive);
    const res = await api.get<{
      users: Array<{
        _id: string;
        username: string;
        email: string;
        displayName: string;
        avatar: string | null;
        role: 'user' | 'admin';
        isVerified: boolean;
        isActive: boolean;
        followersCount: number;
        followingCount: number;
        createdAt: string;
      }>;
      pagination: Pagination;
    }>(`/admin/users?${query}`);
    return res.data!;
  },

  getUserDetail: async (id: string) => {
    const res = await api.get<{ user: Record<string, unknown> }>(`/admin/users/${id}`);
    return res.data!.user;
  },

  updateUserStatus: async (id: string, isActive: boolean) => {
    const res = await api.patch<{ user: { _id: string; username: string; isActive: boolean } }>(
      `/admin/users/${id}/status`,
      { isActive }
    );
    return res.data!.user;
  },

  updateUserRole: async (id: string, role: 'user' | 'admin') => {
    const res = await api.patch<{ user: { _id: string; username: string; role: string } }>(
      `/admin/users/${id}/role`,
      { role }
    );
    return res.data!.user;
  },

  // Announcements
  sendAnnouncement: async (message: string, audience?: string) => {
    const res = await api.post<{ recipientCount: number }>('/admin/announcements', {
      message,
      audience,
    });
    return res.data!.recipientCount;
  },

  // Reports
  getReports: async (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    const res = await api.get<{ reports: Report[]; pagination: Pagination }>(`/admin/reports?${query}`);
    return res.data!;
  },

  resolveReport: async (id: string, status: 'resolved' | 'dismissed', resolutionNote?: string, deleteComment?: boolean) => {
    await api.patch(`/admin/reports/${id}/resolve`, { status, resolutionNote, deleteComment });
  },
};
