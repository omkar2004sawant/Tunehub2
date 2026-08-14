import { api } from '@/lib/api';
import type { Message, Conversation } from '@/types';

export const messagesApi = {
  getConversations: async () => {
    const res = await api.get<{ conversations: Conversation[] }>('/messages/conversations');
    return res.data!.conversations;
  },

  getConversation: async (userId: string, page = 1) => {
    const res = await api.get<{ messages: Message[]; pagination: { page: number; limit: number; total: number; pages: number } }>(
      `/messages/${userId}?page=${page}`
    );
    return res.data!;
  },

  send: async (recipientId: string, text: string) => {
    const res = await api.post<{ message: Message }>('/messages', { recipientId, text });
    return res.data!.message;
  },
};
