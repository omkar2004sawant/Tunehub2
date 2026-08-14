import Song from '../models/Song.js';
import Album from '../models/Album.js';
import User from '../models/User.js';
import Report from '../models/Report.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';

const transformSong = (song) => ({
  _id: song._id,
  title: song.title,
  artist: song.artist,
  album: song.album,
  albumId: song.albumId,
  genre: song.genre,
  duration: song.duration,
  audioUrl: song.audioUrl,
  coverImage: song.coverImage,
  status: song.status,
  isFeatured: song.isFeatured,
  plays: song.plays,
  likes: song.likedBy?.length || 0,
  lyrics: song.lyrics,
  createdAt: song.createdAt,
  updatedAt: song.updatedAt,
});

const transformAlbum = (album) => ({
  _id: album._id,
  title: album.title,
  artist: album.artist,
  releaseYear: album.releaseYear,
  genre: album.genre,
  coverImage: album.coverImage,
  isFeatured: album.isFeatured,
  songCount: album.songs?.length || 0,
  createdAt: album.createdAt,
  updatedAt: album.updatedAt,
});

// GET /api/admin/songs — all songs including drafts
export const getAllSongs = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { status, genre, q } = req.query;

  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (genre && genre !== 'all') filter.genre = genre.toLowerCase();
  if (q) filter.$text = { $search: q };

  const songs = await Song.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('albumId', 'title');

  const total = await Song.countDocuments(filter);

  res.status(200).json({
    success: true,
    message: 'All songs (admin)',
    data: {
      songs: songs.map(transformSong),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// GET /api/admin/albums — all albums
export const getAllAlbums = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { q } = req.query;

  const filter = {};
  if (q) filter.$text = { $search: q };

  const albums = await Album.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate({
      path: 'songs',
      select: '_id status',
    });

  const total = await Album.countDocuments(filter);

  res.status(200).json({
    success: true,
    message: 'All albums (admin)',
    data: {
      albums: albums.map(transformAlbum),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// POST /api/admin/feature/:type/:id — feature a song or album
export const featureItem = asyncHandler(async (req, res) => {
  const { type, id } = req.params;

  if (type === 'song') {
    const song = await Song.findById(id);
    if (!song) throw new AppError('Song not found', 404);
    song.isFeatured = true;
    song.featuredAt = new Date();
    await song.save();
    return res.status(200).json({
      success: true,
      message: 'Song featured',
      data: { song: transformSong(song) },
    });
  }

  if (type === 'album') {
    const album = await Album.findById(id);
    if (!album) throw new AppError('Album not found', 404);
    album.isFeatured = true;
    album.featuredAt = new Date();
    await album.save();
    return res.status(200).json({
      success: true,
      message: 'Album featured',
      data: { album: transformAlbum(album) },
    });
  }

  throw new AppError('Type must be "song" or "album"', 400);
});

// DELETE /api/admin/feature/:type/:id — unfeature a song or album
export const unfeatureItem = asyncHandler(async (req, res) => {
  const { type, id } = req.params;

  if (type === 'song') {
    const song = await Song.findById(id);
    if (!song) throw new AppError('Song not found', 404);
    song.isFeatured = false;
    song.featuredAt = null;
    await song.save();
    return res.status(200).json({
      success: true,
      message: 'Song unfeatured',
      data: { song: transformSong(song) },
    });
  }

  if (type === 'album') {
    const album = await Album.findById(id);
    if (!album) throw new AppError('Album not found', 404);
    album.isFeatured = false;
    album.featuredAt = null;
    await album.save();
    return res.status(200).json({
      success: true,
      message: 'Album unfeatured',
      data: { album: transformAlbum(album) },
    });
  }

  throw new AppError('Type must be "song" or "album"', 400);
});

// GET /api/admin/stats — dashboard stats
export const getStats = asyncHandler(async (_req, res) => {
  const [totalSongs, publishedSongs, totalAlbums, totalUsers, totalPlays] =
    await Promise.all([
      Song.countDocuments(),
      Song.countDocuments({ status: 'published' }),
      Album.countDocuments(),
      User.countDocuments(),
      Song.aggregate([{ $group: { _id: null, total: { $sum: '$plays' } } }]),
    ]);

  res.status(200).json({
    success: true,
    message: 'Admin stats',
    data: {
      stats: {
        totalSongs,
        publishedSongs,
        draftSongs: totalSongs - publishedSongs,
        totalAlbums,
        totalUsers,
        totalPlays: totalPlays[0]?.total || 0,
      },
    },
  });
});

// GET /api/admin/users — search and list users
export const getAllUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { q, role, isActive } = req.query;

  const filter = {};
  if (q) {
    filter.$or = [
      { username: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { displayName: { $regex: q, $options: 'i' } },
    ];
  }
  if (role && role !== 'all') filter.role = role;
  if (isActive !== undefined && isActive !== 'all') {
    filter.isActive = isActive === 'true';
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password -verificationToken -passwordResetToken')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: 'All users (admin)',
    data: {
      users: users.map((u) => ({
        _id: u._id,
        username: u.username,
        email: u.email,
        displayName: u.displayName,
        avatar: u.avatar,
        role: u.role,
        isVerified: u.isVerified,
        isActive: u.isActive,
        followersCount: u.followers?.length || 0,
        followingCount: u.following?.length || 0,
        createdAt: u.createdAt,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// GET /api/admin/users/:id — user profile detail
export const getUserDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(
    '-password -verificationToken -passwordResetToken'
  );
  if (!user) throw new AppError('User not found', 404);

  res.status(200).json({
    success: true,
    data: {
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        isVerified: user.isVerified,
        isActive: user.isActive,
        followers: user.followers?.length || 0,
        following: user.following?.length || 0,
        createdAt: user.createdAt,
      },
    },
  });
});

// PATCH /api/admin/users/:id/status — activate/deactivate user
export const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive },
    { new: true, runValidators: true }
  ).select('-password');
  if (!user) throw new AppError('User not found', 404);

  res.status(200).json({
    success: true,
    message: isActive ? 'User activated' : 'User deactivated',
    data: {
      user: {
        _id: user._id,
        username: user.username,
        isActive: user.isActive,
      },
    },
  });
});

// PATCH /api/admin/users/:id/role — change user role
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    throw new AppError('Role must be "user" or "admin"', 400);
  }
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true }
  ).select('-password');
  if (!user) throw new AppError('User not found', 404);

  res.status(200).json({
    success: true,
    message: 'User role updated',
    data: {
      user: { _id: user._id, username: user.username, role: user.role },
    },
  });
});

// POST /api/admin/announcements — send platform announcement
export const sendAnnouncement = asyncHandler(async (req, res) => {
  const { message, audience } = req.body;

  if (!message || !message.trim()) {
    throw new AppError('Announcement message is required', 400);
  }

  // Determine audience — default to all users
  let recipients;
  if (audience === 'admins') {
    recipients = await User.find({ role: 'admin' }).select('_id');
  } else {
    recipients = await User.find({ isActive: true }).select('_id');
  }

  if (recipients.length === 0) {
    return res.status(200).json({
      success: true,
      message: 'No recipients found',
    });
  }

  // Create notifications for each recipient
  const notifications = await Notification.insertMany(
    recipients.map((r) => ({
      recipient: r._id,
      sender: req.user._id,
      type: 'announcement',
      message: message.trim(),
      link: '',
      data: { audience: audience || 'all' },
    }))
  );

  // Emit real-time notifications
  try {
    const io = getIO();
    const announcementData = {
      type: 'announcement',
      message: message.trim(),
      createdAt: new Date(),
    };
    recipients.forEach((r) => {
      io.to(`user:${r._id}`).emit('notification:new', announcementData);
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: `Announcement sent to ${recipients.length} users`,
    data: { recipientCount: recipients.length },
  });
});

// GET /api/admin/reports — list reported comments
export const getReports = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { status } = req.query;

  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate('reporter', 'username displayName avatar')
      .populate({
        path: 'comment',
        populate: { path: 'author', select: 'username displayName avatar' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Report.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      reports: reports.map((r) => ({
        _id: r._id,
        reporter: r.reporter
          ? {
              _id: r.reporter._id,
              username: r.reporter.username,
              displayName: r.reporter.displayName,
            }
          : null,
        comment: r.comment
          ? {
              _id: r.comment._id,
              text: r.comment.text,
              author: r.comment.author
                ? {
                    _id: r.comment.author._id,
                    username: r.comment.author.username,
                    displayName: r.comment.author.displayName,
                  }
                : null,
            }
          : null,
        reason: r.reason,
        description: r.description,
        status: r.status,
        createdAt: r.createdAt,
        resolvedAt: r.resolvedAt,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// PATCH /api/admin/reports/:id/resolve — resolve or dismiss a report
export const resolveReport = asyncHandler(async (req, res) => {
  const { status, resolutionNote, deleteComment } = req.body;

  if (!['resolved', 'dismissed'].includes(status)) {
    throw new AppError('Status must be "resolved" or "dismissed"', 400);
  }

  const report = await Report.findById(req.params.id);
  if (!report) throw new AppError('Report not found', 404);

  report.status = status;
  report.resolvedBy = req.user._id;
  report.resolvedAt = new Date();
  if (resolutionNote) report.resolutionNote = resolutionNote;
  await report.save();

  // If resolving and deleteComment is true, soft-delete the comment
  if (status === 'resolved' && deleteComment && report.comment) {
    const comment = await Comment.findById(report.comment);
    if (comment) {
      comment.isDeleted = true;
      comment.text = '';
      comment.isReported = false;
      await comment.save();
    }
  } else if (report.comment) {
    // Clear the reported flag if dismissed
    await Comment.findByIdAndUpdate(report.comment, { isReported: false });
  }

  res.status(200).json({
    success: true,
    message: `Report ${status}`,
  });
});
