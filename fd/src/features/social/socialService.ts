import { api } from '@/lib/api';
import type { UserProfile } from '@/types';

export const socialApi = {
  searchUsers: async (q: string) => {
    const res = await api.get<{ users: UserProfile[] }>(`/users/search?q=${encodeURIComponent(q)}`);
    return res.data!.users;
  },

  getProfile: async (id: string) => {
    const res = await api.get<{ user: UserProfile }>(`/users/${id}`);
    return res.data!.user;
  },

  updateProfile: async (data: { displayName?: string; bio?: string; avatar?: string }) => {
    const res = await api.patch<{ user: UserProfile }>('/users/me', data);
    return res.data!.user;
  },

  follow: async (id: string) => {
    const res = await api.post<{ isFollowing: boolean }>(`/users/${id}/follow`);
    return res.data!.isFollowing;
  },

  unfollow: async (id: string) => {
    const res = await api.delete<{ isFollowing: boolean }>(`/users/${id}/follow`);
    return res.data!.isFollowing;
  },

  getFollowers: async (id: string) => {
    const res = await api.get<{ users: UserProfile[] }>(`/users/${id}/followers`);
    return res.data!.users;
  },

  getFollowing: async (id: string) => {
    const res = await api.get<{ users: UserProfile[] }>(`/users/${id}/following`);
    return res.data!.users;
  },

  block: async (id: string) => {
    const res = await api.post<{ isBlocked: boolean }>(`/users/${id}/block`);
    return res.data!.isBlocked;
  },

  unblock: async (id: string) => {
    const res = await api.delete<{ isBlocked: boolean }>(`/users/${id}/block`);
    return res.data!.isBlocked;
  },

  getBlocked: async () => {
    const res = await api.get<{ users: UserProfile[] }>('/users/blocked');
    return res.data!.users;
  },

  getFriendsActivity: async () => {
    const res = await api.get<{ activities: Array<{
      _id: string;
      user: { _id: string; username: string; displayName: string; avatar: string | null };
      song: { _id: string; title: string; artist: string; coverImage: string; duration: number };
      playedAt: string;
    }> }>('/users/following/activity');
    return res.data!.activities;
  },
};
