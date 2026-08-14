import { useEffect, useRef, useState, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAppSelector } from '@/app/hooks';
import type { ListeningActivity, Message, NotificationItem } from '@/types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

type TypingData = { senderId: string };

export function useSocket() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [listeningActivities, setListeningActivities] = useState<ListeningActivity[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true,
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    // Presence
    socket.on('presence:online', ({ userId }: { userId: string }) => {
      setOnlineUsers((prev) => prev.includes(userId) ? prev : [...prev, userId]);
    });
    socket.on('presence:offline', ({ userId }: { userId: string }) => {
      setOnlineUsers((prev) => prev.filter((id) => id !== userId));
    });
    socket.on('presence:onlineList', ({ onlineIds }: { onlineIds: string[] }) => {
      setOnlineUsers(onlineIds);
    });
    socket.emit('presence:request');

    // Live listening activity
    socket.on('activity:update', (activity: ListeningActivity) => {
      setListeningActivities((prev) => {
        const filtered = prev.filter((a) => a.userId !== activity.userId);
        return [activity, ...filtered];
      });
    });
    socket.on('activity:stopped', ({ userId }: { userId: string }) => {
      setListeningActivities((prev) => prev.filter((a) => a.userId !== userId));
    });

    // Notifications
    socket.on('notification:new', (notification: NotificationItem) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 50));
      setUnreadCount((prev) => prev + 1);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated]);

  const emitListening = useCallback((data: { songId: string; songTitle: string; artist: string; coverImage: string }) => {
    socketRef.current?.emit('activity:listening', data);
  }, []);

  const stopListening = useCallback(() => {
    socketRef.current?.emit('activity:stopped');
  }, []);

  const joinRoom = useCallback((roomId: string) => {
    socketRef.current?.emit('room:join', { roomId });
  }, []);

  const leaveRoom = useCallback((roomId: string) => {
    socketRef.current?.emit('room:leave', { roomId });
  }, []);

  const sendRoomChat = useCallback((roomId: string, text: string) => {
    socketRef.current?.emit('room:chat', { roomId, text });
  }, []);

  const joinPlaylist = useCallback((playlistId: string) => {
    socketRef.current?.emit('playlist:join', { playlistId });
  }, []);

  const leavePlaylist = useCallback((playlistId: string) => {
    socketRef.current?.emit('playlist:leave', { playlistId });
  }, []);

  const joinSongRoom = useCallback((songId: string) => {
    socketRef.current?.emit('comment:join', { songId });
  }, []);

  const leaveSongRoom = useCallback((songId: string) => {
    socketRef.current?.emit('comment:leave', { songId });
  }, []);

  const emitTyping = useCallback((recipientId: string) => {
    socketRef.current?.emit('message:typing', { recipientId });
  }, []);

  const emitStopTyping = useCallback((recipientId: string) => {
    socketRef.current?.emit('message:stopTyping', { recipientId });
  }, []);

  const markNotificationsRead = useCallback(() => {
    setUnreadCount(0);
  }, []);

  const onRoomEvent = useCallback((event: string, handler: (data: unknown) => void) => {
    const socket = socketRef.current;
    if (!socket) return () => {};
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, []);

  const onMessage = useCallback((event: string, handler: (data: Message | TypingData) => void) => {
    const socket = socketRef.current;
    if (!socket) return () => {};
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
    onlineUsers,
    listeningActivities,
    notifications,
    unreadCount,
    setUnreadCount,
    emitListening,
    stopListening,
    joinRoom,
    leaveRoom,
    sendRoomChat,
    joinPlaylist,
    leavePlaylist,
    joinSongRoom,
    leaveSongRoom,
    emitTyping,
    emitStopTyping,
    markNotificationsRead,
    onRoomEvent,
    onMessage,
  };
}
