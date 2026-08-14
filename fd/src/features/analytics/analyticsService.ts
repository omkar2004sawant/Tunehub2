import { api } from '@/lib/api';
import type { UserStats, AnalyticsOverview, AdminStats } from '@/types';

export const analyticsApi = {
  myStats: async () => {
    const res = await api.get<{ stats: UserStats }>('/analytics/me');
    return res.data!.stats;
  },

  overview: async () => {
    const res = await api.get<{ overview: AnalyticsOverview }>('/analytics/overview');
    return res.data!.overview;
  },

  growth: async (period: 'daily' | 'weekly' | 'monthly') => {
    const res = await api.get<{
      growth: {
        plays: Array<{ _id: Record<string, number>; count: number }>;
        users: Array<{ _id: Record<string, number>; count: number }>;
        songs: Array<{ _id: Record<string, number>; count: number }>;
      };
    }>(`/analytics/growth?period=${period}`);
    return res.data!.growth;
  },

  popular: async () => {
    const res = await api.get<{
      popular: {
        songs: Array<{ _id: string; title: string; artist: string; plays: number; likes: number; coverImage: string }>;
        artists: Array<{ artist: string; totalPlays: number }>;
      };
    }>('/analytics/popular');
    return res.data!.popular;
  },

  songAnalytics: async (id: string) => {
    const res = await api.get<{
      analytics: {
        song: { _id: string; title: string; artist: string; coverImage: string };
        plays: number;
        likes: number;
        uniqueListeners: number;
        completionRate: number;
        avgListenDuration: number;
        recentPlays: number;
      };
    }>(`/analytics/songs/${id}`);
    return res.data!.analytics;
  },
};

export const adminStatsApi = {
  get: async () => {
    const res = await api.get<AdminStats>('/admin/stats');
    return res.data!;
  },
};
