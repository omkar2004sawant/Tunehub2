import { Server } from 'socket.io';
import config from '../config/index.js';
import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';

let io;

// In-memory state for live listening activity: { userId -> { song, user, startedAt } }
const listeningActivity = new Map();

// In-memory online users: { userId -> Set<socketId> }
const onlineUsers = new Map();

export function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: config.socket.corsOrigin,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  // JWT authentication middleware — accepts token from auth handshake or httpOnly cookie
  io.use(async (socket, next) => {
    let token = socket.handshake.auth?.token;

    // Fall back to cookie-based auth (httpOnly cookies set by the REST API)
    if (!token && socket.handshake.headers?.cookie) {
      const cookies = socket.handshake.headers.cookie;
      const match = cookies.match(/(?:^|;\s*)token=([^;]+)/);
      if (match) token = decodeURIComponent(match[1]);
    }

    if (!token) {
      return next(new Error('Not authorized — no token'));
    }
    try {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select('username displayName avatar role');
      if (!user) {
        return next(new Error('Not authorized — user not found'));
      }
      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch {
      return next(new Error('Not authorized — invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;

    // Track online status
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    // Join personal room for notifications and messages
    socket.join(`user:${userId}`);

    // Broadcast online status to friends/followers
    io.emit('presence:online', { userId });

    // === LIVE LISTENING ACTIVITY ===
    socket.on('activity:listening', (data) => {
      const { songId, songTitle, artist, coverImage } = data;
      if (!songId) return;

      const activity = {
        userId,
        user: {
          _id: socket.user._id,
          username: socket.user.username,
          displayName: socket.user.displayName,
          avatar: socket.user.avatar,
        },
        song: { _id: songId, title: songTitle, artist, coverImage },
        startedAt: new Date(),
      };
      listeningActivity.set(userId, activity);

      // Broadcast to all users (friends will filter on frontend)
      io.emit('activity:update', activity);
    });

    socket.on('activity:stopped', () => {
      listeningActivity.delete(userId);
      io.emit('activity:stopped', { userId });
    });

    // === PRESENCE ===
    socket.on('presence:request', () => {
      const onlineIds = Array.from(onlineUsers.keys());
      socket.emit('presence:onlineList', { onlineIds });
    });

    // === 1-TO-1 MESSAGING ===
    socket.on('message:typing', (data) => {
      const { recipientId } = data;
      if (!recipientId) return;
      io.to(`user:${recipientId}`).emit('message:typing', {
        senderId: userId,
      });
    });

    socket.on('message:stopTyping', (data) => {
      const { recipientId } = data;
      if (!recipientId) return;
      io.to(`user:${recipientId}`).emit('message:stopTyping', {
        senderId: userId,
      });
    });

    // === LISTENING ROOMS ===
    socket.on('room:join', (data) => {
      const { roomId } = data;
      if (!roomId) return;
      socket.join(`room:${roomId}`);
      // Notify room members
      socket.to(`room:${roomId}`).emit('room:memberJoined', {
        roomId,
        user: {
          _id: socket.user._id,
          username: socket.user.username,
          displayName: socket.user.displayName,
          avatar: socket.user.avatar,
        },
      });
    });

    socket.on('room:leave', (data) => {
      const { roomId } = data;
      if (!roomId) return;
      socket.leave(`room:${roomId}`);
      socket.to(`room:${roomId}`).emit('room:memberLeft', {
        roomId,
        userId,
      });
    });

    socket.on('room:chat', (data) => {
      const { roomId, text } = data;
      if (!roomId || !text) return;
      io.to(`room:${roomId}`).emit('room:message', {
        _id: `temp_${Date.now()}`,
        sender: {
          _id: socket.user._id,
          username: socket.user.username,
          displayName: socket.user.displayName,
          avatar: socket.user.avatar,
        },
        text,
        createdAt: new Date(),
      });
    });

    // === COLLABORATIVE PLAYLISTS ===
    socket.on('playlist:join', (data) => {
      const { playlistId } = data;
      if (!playlistId) return;
      socket.join(`playlist:${playlistId}`);
    });

    socket.on('playlist:leave', (data) => {
      const { playlistId } = data;
      if (!playlistId) return;
      socket.leave(`playlist:${playlistId}`);
    });

    // === COMMENTS ===
    socket.on('comment:join', (data) => {
      const { songId } = data;
      if (!songId) return;
      socket.join(`song:${songId}`);
    });

    socket.on('comment:leave', (data) => {
      const { songId } = data;
      if (!songId) return;
      socket.leave(`song:${songId}`);
    });

    // === NOTIFICATIONS ===
    socket.on('notification:markRead', () => {
      // Handled by REST API, but we can ack here
    });

    // === DISCONNECT ===
    socket.on('disconnect', () => {
      // Remove from online tracking
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          listeningActivity.delete(userId);
          // Broadcast offline status
          io.emit('presence:offline', { userId });
          io.emit('activity:stopped', { userId });
        }
      }
    });
  });

  return io;
}

export function getIO() {
  if (!io) throw new Error('Socket.IO not initialized');
  return io;
}

export function getListeningActivity() {
  return Array.from(listeningActivity.values());
}

export function isUserOnline(userId) {
  return onlineUsers.has(userId.toString());
}
