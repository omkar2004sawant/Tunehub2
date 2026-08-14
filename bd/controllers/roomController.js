import ListeningRoom from '../models/ListeningRoom.js';
import Song from '../models/Song.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';

const transformRoom = (room) => ({
  _id: room._id,
  name: room.name,
  description: room.description,
  host: room.host
    ? {
        _id: room.host._id,
        username: room.host.username,
        displayName: room.host.displayName,
        avatar: room.host.avatar,
      }
    : room.host,
  members: (room.members || []).map((m) =>
    m._doc
      ? {
          _id: m._id,
          username: m.username,
          displayName: m.displayName,
          avatar: m.avatar,
        }
      : { _id: m }
  ),
  memberCount: room.members?.length || 0,
  queue: room.queue || [],
  currentSong: room.currentSong,
  currentPosition: room.currentPosition,
  isPlaying: room.isPlaying,
  isPrivate: room.isPrivate,
  createdAt: room.createdAt,
});

// GET /api/rooms — list public rooms
export const getRooms = asyncHandler(async (_req, res) => {
  const rooms = await ListeningRoom.find({ isPrivate: false })
    .populate('host', 'username displayName avatar')
    .populate('members', 'username displayName avatar')
    .sort({ lastActivity: -1 })
    .limit(50);

  res.status(200).json({
    success: true,
    data: { rooms: rooms.map(transformRoom) },
  });
});

// GET /api/rooms/:id — get room details
export const getRoomById = asyncHandler(async (req, res) => {
  const room = await ListeningRoom.findById(req.params.id)
    .populate('host', 'username displayName avatar')
    .populate('members', 'username displayName avatar')
    .populate('queue.song', 'title artist coverImage duration audioUrl');

  if (!room) throw new AppError('Room not found', 404);

  res.status(200).json({
    success: true,
    data: { room: transformRoom(room) },
  });
});

// POST /api/rooms — create room
export const createRoom = asyncHandler(async (req, res) => {
  const { name, description, isPrivate } = req.body;

  if (!name || !name.trim()) throw new AppError('Room name is required', 400);

  const room = await ListeningRoom.create({
    name: name.trim(),
    description: description || '',
    host: req.user._id,
    members: [req.user._id],
    isPrivate: isPrivate || false,
  });

  await room.populate('host', 'username displayName avatar');
  await room.populate('members', 'username displayName avatar');

  res.status(201).json({
    success: true,
    message: 'Room created',
    data: { room: transformRoom(room) },
  });
});

// DELETE /api/rooms/:id — host only
export const deleteRoom = asyncHandler(async (req, res) => {
  const room = await ListeningRoom.findById(req.params.id);
  if (!room) throw new AppError('Room not found', 404);

  if (room.host.toString() !== req.user._id.toString()) {
    throw new AppError('Only the host can delete this room', 403);
  }

  await room.deleteOne();

  try {
    const io = getIO();
    io.to(`room:${room._id}`).emit('room:deleted', { roomId: room._id });
    io.socketsLeave(`room:${room._id}`);
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Room deleted',
  });
});

// POST /api/rooms/:id/join — join room
export const joinRoom = asyncHandler(async (req, res) => {
  const room = await ListeningRoom.findById(req.params.id);
  if (!room) throw new AppError('Room not found', 404);

  const userId = req.user._id;

  if (!room.members.some((id) => id.toString() === userId.toString())) {
    room.members.push(userId);
    await room.save();
  }

  await room.populate('host', 'username displayName avatar');
  await room.populate('members', 'username displayName avatar');

  try {
    const io = getIO();
    io.to(`room:${room._id}`).emit('room:memberJoined', {
      roomId: room._id,
      user: {
        _id: req.user._id,
        username: req.user.username,
        displayName: req.user.displayName,
        avatar: req.user.avatar,
      },
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Joined room',
    data: { room: transformRoom(room) },
  });
});

// POST /api/rooms/:id/leave — leave room
export const leaveRoom = asyncHandler(async (req, res) => {
  const room = await ListeningRoom.findById(req.params.id);
  if (!room) throw new AppError('Room not found', 404);

  const userId = req.user._id;
  const isHost = room.host.toString() === userId.toString();

  room.members = room.members.filter((id) => id.toString() !== userId.toString());

  if (room.members.length === 0) {
    // Auto-delete empty rooms
    await room.deleteOne();
    return res.status(200).json({
      success: true,
      message: 'Room deleted (no members remaining)',
    });
  }

  // If host left, transfer host to next member
  if (isHost) {
    room.host = room.members[0];
  }

  await room.save();

  try {
    const io = getIO();
    io.to(`room:${room._id}`).emit('room:memberLeft', {
      roomId: room._id,
      userId: userId.toString(),
      newHost: isHost ? room.host.toString() : null,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Left room',
  });
});

// POST /api/rooms/:id/queue — add song to queue (members only)
export const addQueueSong = asyncHandler(async (req, res) => {
  const { songId } = req.body;
  if (!songId) throw new AppError('Song ID is required', 400);

  const [room, song] = await Promise.all([
    ListeningRoom.findById(req.params.id),
    Song.findById(songId),
  ]);

  if (!room) throw new AppError('Room not found', 404);
  if (!song) throw new AppError('Song not found', 404);

  const isMember = room.members.some((id) => id.toString() === req.user._id.toString());
  if (!isMember) {
    throw new AppError('You must be a member to add songs', 403);
  }

  room.queue.push({ song: songId, addedBy: req.user._id });

  // If no current song, set it
  if (!room.currentSong && room.queue.length === 1) {
    room.currentSong = songId;
    room.currentPosition = 0;
    room.isPlaying = true;
  }

  await room.save();

  try {
    const io = getIO();
    io.to(`room:${room._id}`).emit('room:queueUpdated', {
      roomId: room._id,
      queue: room.queue,
      currentSong: room.currentSong,
      isPlaying: room.isPlaying,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Song added to queue',
    data: { queue: room.queue },
  });
});

// DELETE /api/rooms/:id/queue/:songId — remove song from queue
export const removeQueueSong = asyncHandler(async (req, res) => {
  const room = await ListeningRoom.findById(req.params.id);
  if (!room) throw new AppError('Room not found', 404);

  const isMember = room.members.some((id) => id.toString() === req.user._id.toString());
  if (!isMember) {
    throw new AppError('You must be a member to modify the queue', 403);
  }

  room.queue = room.queue.filter((item) => item.song.toString() !== req.params.songId);
  await room.save();

  try {
    const io = getIO();
    io.to(`room:${room._id}`).emit('room:queueUpdated', {
      roomId: room._id,
      queue: room.queue,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Song removed from queue',
    data: { queue: room.queue },
  });
});

// PATCH /api/rooms/:id/playback — sync playback (host only)
export const syncPlayback = asyncHandler(async (req, res) => {
  const { action, position, songId } = req.body;
  const room = await ListeningRoom.findById(req.params.id);
  if (!room) throw new AppError('Room not found', 404);

  const isHost = room.host.toString() === req.user._id.toString();
  if (!isHost) {
    throw new AppError('Only the host can control playback', 403);
  }

  switch (action) {
    case 'play':
      room.isPlaying = true;
      if (position !== undefined) room.currentPosition = position;
      break;
    case 'pause':
      room.isPlaying = false;
      if (position !== undefined) room.currentPosition = position;
      break;
    case 'seek':
      if (position !== undefined) room.currentPosition = position;
      break;
    case 'next':
    case 'prev':
      if (songId) {
        room.currentSong = songId;
        room.currentPosition = 0;
        room.isPlaying = true;
      }
      break;
    default:
      throw new AppError('Invalid playback action', 400);
  }

  room.lastActivity = new Date();
  await room.save();

  try {
    const io = getIO();
    io.to(`room:${room._id}`).emit('room:playbackSync', {
      roomId: room._id,
      action,
      position: room.currentPosition,
      isPlaying: room.isPlaying,
      currentSong: room.currentSong,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Playback synced',
  });
});

// GET /api/rooms/:id/messages — room chat history (members only)
export const getRoomMessages = asyncHandler(async (req, res) => {
  const room = await ListeningRoom.findById(req.params.id);
  if (!room) throw new AppError('Room not found', 404);

  const isMember = room.members.some((id) => id.toString() === req.user._id.toString());
  if (!isMember) {
    throw new AppError('You must be a member to view messages', 403);
  }

  const messages = await Message.find({ room: room._id })
    .populate('sender', 'username displayName avatar')
    .sort({ createdAt: 1 })
    .limit(100);

  res.status(200).json({
    success: true,
    data: {
      messages: messages.map((m) => ({
        _id: m._id,
        sender: {
          _id: m.sender._id,
          username: m.sender.username,
          displayName: m.sender.displayName,
          avatar: m.sender.avatar,
        },
        text: m.text,
        createdAt: m.createdAt,
      })),
    },
  });
});

// POST /api/rooms/:id/messages — send room chat message (members only)
export const sendRoomMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) throw new AppError('Message text is required', 400);

  const room = await ListeningRoom.findById(req.params.id);
  if (!room) throw new AppError('Room not found', 404);

  const isMember = room.members.some((id) => id.toString() === req.user._id.toString());
  if (!isMember) {
    throw new AppError('You must be a member to send messages', 403);
  }

  const message = await Message.create({
    sender: req.user._id,
    room: room._id,
    text: text.trim(),
  });

  await message.populate('sender', 'username displayName avatar');

  try {
    const io = getIO();
    io.to(`room:${room._id}`).emit('room:message', {
      _id: message._id,
      sender: {
        _id: message.sender._id,
        username: message.sender.username,
        displayName: message.sender.displayName,
        avatar: message.sender.avatar,
      },
      text: message.text,
      createdAt: message.createdAt,
    });
  } catch {
    // non-fatal
  }

  res.status(201).json({
    success: true,
    message: 'Message sent',
    data: {
      message: {
        _id: message._id,
        sender: {
          _id: message.sender._id,
          username: message.sender.username,
          displayName: message.sender.displayName,
          avatar: message.sender.avatar,
        },
        text: message.text,
        createdAt: message.createdAt,
      },
    },
  });
});
