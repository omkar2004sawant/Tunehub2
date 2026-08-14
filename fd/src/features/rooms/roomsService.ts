import { api } from '@/lib/api';
import type { ListeningRoom, RoomMessage } from '@/types';

export const roomsApi = {
  list: async () => {
    const res = await api.get<{ rooms: ListeningRoom[] }>('/rooms');
    return res.data!.rooms;
  },

  getById: async (id: string) => {
    const res = await api.get<{ room: ListeningRoom }>(`/rooms/${id}`);
    return res.data!.room;
  },

  create: async (data: { name: string; description?: string; isPrivate?: boolean }) => {
    const res = await api.post<{ room: ListeningRoom }>('/rooms', data);
    return res.data!.room;
  },

  delete: async (id: string) => {
    await api.delete(`/rooms/${id}`);
  },

  join: async (id: string) => {
    const res = await api.post<{ room: ListeningRoom }>(`/rooms/${id}/join`);
    return res.data!.room;
  },

  leave: async (id: string) => {
    await api.post(`/rooms/${id}/leave`);
  },

  addQueueSong: async (roomId: string, songId: string) => {
    const res = await api.post<{ queue: unknown }>(`/rooms/${roomId}/queue`, { songId });
    return res.data!.queue;
  },

  removeQueueSong: async (roomId: string, songId: string) => {
    const res = await api.delete<{ queue: unknown }>(`/rooms/${roomId}/queue/${songId}`);
    return res.data!.queue;
  },

  syncPlayback: async (roomId: string, data: { action: string; position?: number; songId?: string }) => {
    await api.patch(`/rooms/${roomId}/playback`, data);
  },

  getMessages: async (roomId: string) => {
    const res = await api.get<{ messages: RoomMessage[] }>(`/rooms/${roomId}/messages`);
    return res.data!.messages;
  },

  sendMessage: async (roomId: string, text: string) => {
    const res = await api.post<{ message: RoomMessage }>(`/rooms/${roomId}/messages`, { text });
    return res.data!.message;
  },
};
