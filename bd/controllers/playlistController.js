import Playlist from '../models/Playlist.js';
import Song from '../models/Song.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';
import crypto from 'crypto';

// Check if user is owner or collaborator of a playlist
const canModify = (playlist, userId) => {
  const uid = userId.toString();
  if (playlist.owner.toString() === uid) return true;
  if (playlist.isCollaborative && playlist.collaborators?.some((c) => c.toString() === uid)) {
    return true;
  }
  return false;
};

// Transform playlist for API response
const transformPlaylist = (playlist, includeSongs = true) => {
  const base = {
    _id: playlist._id,
    name: playlist.name,
    description: playlist.description,
    owner: playlist.owner
      ? {
          _id: playlist.owner._id,
          username: playlist.owner.username,
          displayName: playlist.owner.displayName,
          avatar: playlist.owner.avatar,
        }
      : playlist.owner,
    isPublic: playlist.isPublic,
    isCollaborative: playlist.isCollaborative || false,
    collaborators: (playlist.collaborators || []).map((c) =>
      c._doc
        ? {
            _id: c._id,
            username: c.username,
            displayName: c.displayName,
            avatar: c.avatar,
          }
        : { _id: c }
    ),
    coverImage: playlist.coverImage,
    songCount: playlist.songs?.length || 0,
    shareId: playlist.shareId,
    createdAt: playlist.createdAt,
    updatedAt: playlist.updatedAt,
  };

  if (includeSongs && playlist.populatedSongs) {
    base.songs = playlist.populatedSongs;
  }

  return base;
};

// GET /api/playlists — current user's playlists
export const getMyPlaylists = asyncHandler(async (req, res) => {
  const playlists = await Playlist.find({ owner: req.user._id })
    .sort({ updatedAt: -1 })
    .populate('owner', 'username displayName avatar');

  res.status(200).json({
    success: true,
    message: 'Your playlists',
    data: {
      playlists: playlists.map((p) => transformPlaylist(p, false)),
    },
  });
});

// POST /api/playlists — create playlist
export const createPlaylist = asyncHandler(async (req, res) => {
  const { name, description, isPublic, coverImage } = req.body;

  if (!name || !name.trim()) {
    throw new AppError('Playlist name is required', 400);
  }

  const playlist = await Playlist.create({
    name: name.trim(),
    description: description || '',
    owner: req.user._id,
    isPublic: isPublic ?? false,
    coverImage: coverImage || '',
    songs: [],
  });

  await playlist.populate('owner', 'username displayName avatar');

  res.status(201).json({
    success: true,
    message: 'Playlist created',
    data: { playlist: transformPlaylist(playlist, false) },
  });
});

// GET /api/playlists/:id — get playlist by ID (owner, collaborator, or public)
export const getPlaylistById = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id)
    .populate('owner', 'username displayName avatar')
    .populate('collaborators', 'username displayName avatar');

  if (!playlist) throw new AppError('Playlist not found', 404);

  const isOwner =
    req.user && playlist.owner && playlist.owner._id.toString() === req.user._id.toString();
  const isCollaborator = playlist.collaborators?.some(
    (c) => c._id.toString() === req.user._id.toString()
  );

  if (!playlist.isPublic && !isOwner && !isCollaborator) {
    throw new AppError('Playlist not found', 404);
  }

  // Fetch populated songs
  const songs = await Song.find({ _id: { $in: playlist.songs } })
    .sort({ status: 1 })
    .lean();

  // Maintain the order from playlist.songs
  const songMap = new Map(songs.map((s) => [s._id.toString(), s]));
  const orderedSongs = playlist.songs
    .map((id) => songMap.get(id.toString()))
    .filter(Boolean)
    .map((s) => ({
      _id: s._id,
      title: s.title,
      artist: s.artist,
      album: s.album,
      genre: s.genre,
      duration: s.duration,
      audioUrl: s.audioUrl,
      coverImage: s.coverImage,
      status: s.status,
      isFeatured: s.isFeatured,
      plays: s.plays,
      likes: s.likedBy?.length || 0,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));

  const result = playlist.toObject();
  result.populatedSongs = orderedSongs;

  res.status(200).json({
    success: true,
    message: 'Playlist fetched',
    data: { playlist: transformPlaylist(result, true) },
  });
});

// PATCH /api/playlists/:id — update playlist (owner only)
export const updatePlaylist = asyncHandler(async (req, res) => {
  const { name, description, coverImage, isPublic } = req.body;

  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized — you do not own this playlist', 403);
  }

  if (name !== undefined) {
    if (!name.trim()) throw new AppError('Playlist name cannot be empty', 400);
    playlist.name = name.trim();
  }
  if (description !== undefined) playlist.description = description;
  if (coverImage !== undefined) playlist.coverImage = coverImage;
  if (isPublic !== undefined) playlist.isPublic = isPublic;

  await playlist.save();
  await playlist.populate('owner', 'username displayName avatar');

  res.status(200).json({
    success: true,
    message: 'Playlist updated',
    data: { playlist: transformPlaylist(playlist, false) },
  });
});

// DELETE /api/playlists/:id — delete playlist (owner only)
export const deletePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized — you do not own this playlist', 403);
  }

  await playlist.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Playlist deleted',
  });
});

// POST /api/playlists/:id/songs — add song to playlist
export const addSongToPlaylist = asyncHandler(async (req, res) => {
  const { songId } = req.body;
  if (!songId) throw new AppError('Song ID is required', 400);

  const [playlist, song] = await Promise.all([
    Playlist.findById(req.params.id),
    Song.findById(songId),
  ]);

  if (!playlist) throw new AppError('Playlist not found', 404);
  if (!song) throw new AppError('Song not found', 404);

  if (!canModify(playlist, req.user._id)) {
    throw new AppError('Not authorized — you cannot modify this playlist', 403);
  }

  // Prevent duplicates
  const exists = playlist.songs.some(
    (id) => id.toString() === songId.toString()
  );
  if (exists) {
    return res.status(200).json({
      success: true,
      message: 'Song already in playlist',
      data: { songCount: playlist.songs.length },
    });
  }

  playlist.songs.push(songId);
  await playlist.save();

  // Emit real-time update to playlist room
  try {
    const io = getIO();
    io.to(`playlist:${playlist._id}`).emit('playlist:songAdded', {
      playlistId: playlist._id,
      songId,
      addedBy: req.user._id,
      songs: playlist.songs,
    });
  } catch {
    // non-fatal
  }

  // Notify collaborators if someone other than owner added a song
  if (playlist.isCollaborative && playlist.owner.toString() !== req.user._id.toString()) {
    const notification = await Notification.create({
      recipient: playlist.owner,
      sender: req.user._id,
      type: 'playlist_collab',
      message: `${req.user.displayName || req.user.username} added a song to "${playlist.name}".`,
      link: `/playlists/${playlist._id}`,
      data: { playlistId: playlist._id, songId },
    });
    try {
      const io = getIO();
      io.to(`user:${playlist.owner}`).emit('notification:new', {
        _id: notification._id,
        type: 'playlist_collab',
        message: notification.message,
        link: notification.link,
        createdAt: notification.createdAt,
      });
    } catch {
      // non-fatal
    }
  }

  res.status(200).json({
    success: true,
    message: 'Song added to playlist',
    data: { songCount: playlist.songs.length },
  });
});

// DELETE /api/playlists/:id/songs/:songId — remove song from playlist
export const removeSongFromPlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);

  if (!canModify(playlist, req.user._id)) {
    throw new AppError('Not authorized — you cannot modify this playlist', 403);
  }

  playlist.songs = playlist.songs.filter(
    (id) => id.toString() !== req.params.songId.toString()
  );
  await playlist.save();

  try {
    const io = getIO();
    io.to(`playlist:${playlist._id}`).emit('playlist:songRemoved', {
      playlistId: playlist._id,
      songId: req.params.songId,
      songs: playlist.songs,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Song removed from playlist',
    data: { songCount: playlist.songs.length },
  });
});

// PATCH /api/playlists/:id/reorder — reorder songs
export const reorderSongs = asyncHandler(async (req, res) => {
  const { from, to } = req.body;

  if (
    typeof from !== 'number' ||
    typeof to !== 'number' ||
    from < 0 ||
    to < 0
  ) {
    throw new AppError('Valid from and to indices are required', 400);
  }

  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);

  if (!canModify(playlist, req.user._id)) {
    throw new AppError('Not authorized — you cannot modify this playlist', 403);
  }

  if (from >= playlist.songs.length || to >= playlist.songs.length) {
    throw new AppError('Index out of range', 400);
  }

  const [moved] = playlist.songs.splice(from, 1);
  playlist.songs.splice(to, 0, moved);
  await playlist.save();

  try {
    const io = getIO();
    io.to(`playlist:${playlist._id}`).emit('playlist:reordered', {
      playlistId: playlist._id,
      songs: playlist.songs,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Songs reordered',
    data: { songCount: playlist.songs.length },
  });
});

// POST /api/playlists/:id/share — generate share link
export const generateShareId = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized — you do not own this playlist', 403);
  }

  if (!playlist.shareId) {
    playlist.shareId = crypto.randomBytes(8).toString('hex');
    playlist.isPublic = true;
    await playlist.save();
  }

  res.status(200).json({
    success: true,
    message: 'Share link generated',
    data: { shareId: playlist.shareId },
  });
});

// POST /api/playlists/:id/collaborators — add collaborator (owner only)
export const addCollaborator = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  if (!userId) throw new AppError('User ID is required', 400);

  const [playlist, user] = await Promise.all([
    Playlist.findById(req.params.id),
    User.findById(userId).select('username displayName avatar'),
  ]);

  if (!playlist) throw new AppError('Playlist not found', 404);
  if (!user) throw new AppError('User not found', 404);

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new AppError('Only the owner can manage collaborators', 403);
  }

  if (playlist.owner.toString() === userId) {
    throw new AppError('Owner is already a collaborator', 400);
  }

  if (playlist.collaborators?.some((c) => c.toString() === userId)) {
    return res.status(200).json({
      success: true,
      message: 'Already a collaborator',
    });
  }

  playlist.isCollaborative = true;
  playlist.collaborators.push(userId);
  await playlist.save();

  // Notify the new collaborator
  const notification = await Notification.create({
    recipient: userId,
    sender: req.user._id,
    type: 'playlist_collab',
    message: `${req.user.displayName || req.user.username} added you as a collaborator on "${playlist.name}".`,
    link: `/playlists/${playlist._id}`,
    data: { playlistId: playlist._id },
  });

  try {
    const io = getIO();
    io.to(`user:${userId}`).emit('notification:new', {
      _id: notification._id,
      type: 'playlist_collab',
      message: notification.message,
      link: notification.link,
      createdAt: notification.createdAt,
    });
    io.to(`playlist:${playlist._id}`).emit('playlist:collaboratorAdded', {
      playlistId: playlist._id,
      collaborator: { _id: user._id, username: user.username, displayName: user.displayName, avatar: user.avatar },
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Collaborator added',
    data: {
      collaborator: {
        _id: user._id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
      },
    },
  });
});

// DELETE /api/playlists/:id/collaborators/:userId — remove collaborator (owner only)
export const removeCollaborator = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new AppError('Only the owner can manage collaborators', 403);
  }

  playlist.collaborators = playlist.collaborators.filter(
    (c) => c.toString() !== req.params.userId
  );

  if (playlist.collaborators.length === 0) {
    playlist.isCollaborative = false;
  }

  await playlist.save();

  try {
    const io = getIO();
    io.to(`playlist:${playlist._id}`).emit('playlist:collaboratorRemoved', {
      playlistId: playlist._id,
      userId: req.params.userId,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Collaborator removed',
  });
});

// POST /api/playlists/:id/end-collaboration — end collaboration (owner only)
export const endCollaboration = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new AppError('Only the owner can end collaboration', 403);
  }

  playlist.isCollaborative = false;
  playlist.collaborators = [];
  await playlist.save();

  try {
    const io = getIO();
    io.to(`playlist:${playlist._id}`).emit('playlist:collaborationEnded', {
      playlistId: playlist._id,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Collaboration ended',
  });
});
