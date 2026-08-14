import { api } from '@/lib/api';
import type { Comment } from '@/types';

export const commentsApi = {
  getBySong: async (songId: string, page = 1) => {
    const res = await api.get<{
      comments: Comment[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/comments/song/${songId}?page=${page}`);
    return res.data!;
  },

  getReplies: async (commentId: string) => {
    const res = await api.get<{ replies: Comment[] }>(`/comments/${commentId}/replies`);
    return res.data!.replies;
  },

  add: async (songId: string, text: string, parentCommentId?: string) => {
    const res = await api.post<{ comment: Comment }>('/comments', {
      songId,
      text,
      parentCommentId,
    });
    return res.data!.comment;
  },

  delete: async (id: string) => {
    await api.delete(`/comments/${id}`);
  },

  toggleLike: async (id: string) => {
    const res = await api.post<{ isLiked: boolean; likeCount: number }>(`/comments/${id}/like`);
    return res.data!;
  },

  report: async (id: string, reason: string, description?: string) => {
    await api.post(`/comments/${id}/report`, { reason, description });
  },
};
