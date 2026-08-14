import Song from '../models/Song.js';
import Album from '../models/Album.js';
import PlayHistory from '../models/PlayHistory.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import cloudinary from '../config/cloudinary.js';

// Transform song for API response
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
  likedBy: song.likedBy,
  lyrics: song.lyrics,
  createdAt: song.createdAt,
  updatedAt: song.updatedAt,
});

// GET /api/songs — browse published songs with pagination + filters
export const getSongs = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 24;
  const skip = (page - 1) * limit;
  const { genre, sort, q } = req.query;

  const filter = { status: 'published' };
  if (genre && genre !== 'all') filter.genre = genre.toLowerCase();

  let sortOption = { createdAt: -1 }; // default: newest
  if (sort === 'trending') sortOption = { plays: -1 };
  if (sort === 'popular') sortOption = { plays: -1, likes: -1 };
  if (sort === 'oldest') sortOption = { createdAt: 1 };
  if (sort === 'title') sortOption = { title: 1 };

  if (q) {
    filter.$text = { $search: q };
  }

  const songs = await Song.find(filter)
    .sort(sortOption)
    .skip(skip)
    .limit(limit)
    .populate('albumId', 'title artist coverImage');

  const total = await Song.countDocuments(filter);

  res.status(200).json({
    success: true,
    message: 'Songs fetched',
    data: {
      songs: songs.map(transformSong),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// GET /api/songs/featured
export const getFeaturedSongs = asyncHandler(async (_req, res) => {
  const songs = await Song.find({ status: 'published', isFeatured: true })
    .sort({ featuredAt: -1 })
    .limit(12);

  res.status(200).json({
    success: true,
    message: 'Featured songs',
    data: { songs: songs.map(transformSong) },
  });
});

// GET /api/songs/trending — auto-calculated trending based on recent activity
// Algorithm: weighted score = recentPlays * 3 + recentLikes * 2 + completionRate * 0.1
// Recent = last 7 days, ensures trending reflects current activity not all-time
export const getTrendingSongs = asyncHandler(async (_req, res) => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Aggregate recent plays per song
  const recentPlayStats = await PlayHistory.aggregate([
    { $match: { playedAt: { $gte: sevenDaysAgo } } },
    {
      $group: {
        _id: '$song',
        recentPlays: { $sum: 1 },
        avgCompletion: { $avg: '$completionPercentage' },
        uniqueListeners: { $addToSet: '$user' },
      },
    },
    { $sort: { recentPlays: -1 } },
    { $limit: 30 },
  ]);

  const songIds = recentPlayStats.map((s) => s._id);
  const songs = await Song.find({
    _id: { $in: songIds },
    status: 'published',
  }).select('-lyrics');

  // Create a map for quick lookup
  const songMap = new Map(songs.map((s) => [s._id.toString(), s]));
  const statsMap = new Map(recentPlayStats.map((s) => [s._id.toString(), s]));

  // Calculate trending score and sort
  const scored = recentPlayStats
    .map((stat) => {
      const song = songMap.get(stat._id.toString());
      if (!song) return null;
      const recentLikes = song.likedBy.filter(() => true).length; // total likes as proxy
      const completionRate = stat.avgCompletion || 0;
      const uniqueCount = stat.uniqueListeners.length;
      // Weighted: recent plays (3x), unique listeners (2x), completion rate (1x), total likes (0.5x)
      const score =
        stat.recentPlays * 3 +
        uniqueCount * 2 +
        completionRate * 0.1 +
        recentLikes * 0.5;
      return { song, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  // If not enough recent activity, fall back to all-time popular
  if (scored.length < 6) {
    const fallback = await Song.find({
      status: 'published',
      _id: { $nin: scored.map((s) => s.song._id) },
    })
      .sort({ plays: -1 })
      .limit(12 - scored.length)
      .select('-lyrics');

    fallback.forEach((song) => scored.push({ song, score: 0 }));
  }

  res.status(200).json({
    success: true,
    message: 'Trending songs',
    data: { songs: scored.map((s) => transformSong(s.song)) },
  });
});

// GET /api/songs/new-releases
export const getNewReleases = asyncHandler(async (_req, res) => {
  const songs = await Song.find({ status: 'published' })
    .sort({ createdAt: -1 })
    .limit(12);

  res.status(200).json({
    success: true,
    message: 'New releases',
    data: { songs: songs.map(transformSong) },
  });
});

// GET /api/songs/genres
export const getGenres = asyncHandler(async (_req, res) => {
  const genres = await Song.distinct('genre', { status: 'published' });
  res.status(200).json({
    success: true,
    message: 'Available genres',
    data: { genres: genres.sort() },
  });
});

// GET /api/songs/search?q=...
export const searchSongs = asyncHandler(async (req, res) => {
  const { q, limit } = req.query;
  if (!q || q.trim().length < 1) {
    return res.status(200).json({
      success: true,
      message: 'Search results',
      data: { songs: [], albums: [] },
    });
  }

  const maxLimit = parseInt(limit) || 10;

  const [songs, albums] = await Promise.all([
    Song.find({
      status: 'published',
      $text: { $search: q },
    })
      .sort({ score: { $meta: 'textScore' } })
      .limit(maxLimit),
    Album.find({ $text: { $search: q } })
      .sort({ score: { $meta: 'textScore' } })
      .limit(maxLimit)
      .populate({
        path: 'songs',
        match: { status: 'published' },
        select: '_id title duration audioUrl coverImage',
      }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Search results',
    data: {
      songs: songs.map(transformSong),
      albums: albums.map((a) => ({
        _id: a._id,
        title: a.title,
        artist: a.artist,
        releaseYear: a.releaseYear,
        genre: a.genre,
        coverImage: a.coverImage,
        songs: (a.songs || []).map((s) => ({
          _id: s._id,
          title: s.title,
          duration: s.duration,
          audioUrl: s.audioUrl,
          coverImage: s.coverImage,
        })),
        isFeatured: a.isFeatured,
      })),
    },
  });
});

// GET /api/songs/:id
export const getSongById = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id).populate('albumId', 'title artist coverImage');
  if (!song) throw new AppError('Song not found', 404);

  res.status(200).json({
    success: true,
    message: 'Song fetched',
    data: { song: transformSong(song) },
  });
});

// POST /api/songs — admin: create song (multipart form with audio + cover)
export const createSong = asyncHandler(async (req, res) => {
  const {
    title,
    artist,
    album,
    albumId,
    genre,
    lyrics,
    status,
    duration,
  } = req.body;

  if (!title || !artist || !genre) {
    throw new AppError('Title, artist, and genre are required', 400);
  }

  const audioFile = req.files?.audio?.[0];
  const coverFile = req.files?.coverImage?.[0];

  if (!audioFile) throw new AppError('Audio file is required', 400);
  if (!coverFile) throw new AppError('Cover image is required', 400);

  const song = await Song.create({
    title,
    artist,
    album: album || 'Single',
    albumId: albumId || null,
    genre: genre.toLowerCase(),
    duration: parseInt(duration) || 0,
    audioUrl: audioFile.path,
    audioPublicId: audioFile.filename,
    coverImage: coverFile.path,
    coverPublicId: coverFile.filename,
    lyrics: lyrics || '',
    status: status || 'draft',
  });

  // If albumId provided, add song to album
  if (albumId) {
    await Album.findByIdAndUpdate(albumId, { $addToSet: { songs: song._id } });
  }

  res.status(201).json({
    success: true,
    message: 'Song created',
    data: { song: transformSong(song) },
  });
});

// PATCH /api/songs/:id — admin: edit song (optionally with new cover)
export const updateSong = asyncHandler(async (req, res) => {
  const { title, artist, album, albumId, genre, lyrics, duration } = req.body;

  const song = await Song.findById(req.params.id);
  if (!song) throw new AppError('Song not found', 404);

  const coverFile = req.files?.coverImage?.[0];

  // Delete old cover if replacing
  if (coverFile && song.coverPublicId) {
    try {
      await cloudinary.uploader.destroy(song.coverPublicId);
    } catch {
      // non-fatal
    }
  }

  song.title = title ?? song.title;
  song.artist = artist ?? song.artist;
  song.album = album ?? song.album;
  song.genre = genre ? genre.toLowerCase() : song.genre;
  song.lyrics = lyrics ?? song.lyrics;
  song.duration = duration ? parseInt(duration) : song.duration;

  if (coverFile) {
    song.coverImage = coverFile.path;
    song.coverPublicId = coverFile.filename;
  }

  // Handle album reassignment
  if (albumId !== undefined) {
    // Remove from old album
    if (song.albumId) {
      await Album.findByIdAndUpdate(song.albumId, { $pull: { songs: song._id } });
    }
    // Add to new album
    if (albumId) {
      await Album.findByIdAndUpdate(albumId, { $addToSet: { songs: song._id } });
      song.albumId = albumId;
    } else {
      song.albumId = null;
    }
  }

  await song.save();

  res.status(200).json({
    success: true,
    message: 'Song updated',
    data: { song: transformSong(song) },
  });
});

// PATCH /api/songs/:id/status — admin: publish/unpublish
export const updateSongStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['draft', 'published'].includes(status)) {
    throw new AppError('Status must be "draft" or "published"', 400);
  }

  const song = await Song.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );

  if (!song) throw new AppError('Song not found', 404);

  res.status(200).json({
    success: true,
    message: status === 'published' ? 'Song published' : 'Song unpublished',
    data: { song: transformSong(song) },
  });
});

// DELETE /api/songs/:id — admin: delete song (also deletes from Cloudinary + album)
export const deleteSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) throw new AppError('Song not found', 404);

  // Delete files from Cloudinary
  if (song.audioPublicId) {
    try {
      await cloudinary.uploader.destroy(song.audioPublicId, { resource_type: 'video' });
    } catch {
      // non-fatal
    }
  }
  if (song.coverPublicId) {
    try {
      await cloudinary.uploader.destroy(song.coverPublicId);
    } catch {
      // non-fatal
    }
  }

  // Remove from album if linked
  if (song.albumId) {
    await Album.findByIdAndUpdate(song.albumId, { $pull: { songs: song._id } });
  }

  await song.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Song deleted',
  });
});

// POST /api/songs/:id/like — toggle like (authenticated)
export const toggleLike = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) throw new AppError('Song not found', 404);

  const userId = req.user._id.toString();
  const isLiked = song.likedBy.some((id) => id.toString() === userId);

  if (isLiked) {
    song.likedBy = song.likedBy.filter((id) => id.toString() !== userId);
  } else {
    song.likedBy.push(req.user._id);
  }

  await song.save();

  res.status(200).json({
    success: true,
    message: isLiked ? 'Removed from liked' : 'Added to liked',
    data: {
      isLiked: !isLiked,
      likes: song.likedBy.length,
    },
  });
});

// POST /api/songs/:id/play — increment play count
export const incrementPlay = asyncHandler(async (req, res) => {
  const song = await Song.findByIdAndUpdate(
    req.params.id,
    { $inc: { plays: 1 } },
    { new: true }
  );

  if (!song) throw new AppError('Song not found', 404);

  // Record detailed play history for authenticated users
  if (req.user) {
    const { source = 'browse', listenedDuration = 0, completionPercentage = 0 } = req.body || {};

    await PlayHistory.create({
      user: req.user._id,
      song: song._id,
      artist: song.artist,
      genre: song.genre,
      duration: song.duration,
      source,
      listenedDuration,
      completionPercentage,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Play recorded',
  });
});

// ---- Liked songs ----

export const getLikedSongs = asyncHandler(async (req, res) => {
  const songs = await Song.find({
    likedBy: req.user._id,
    status: 'published',
  }).sort({ updatedAt: -1 });

  res.status(200).json({
    success: true,
    data: { songs },
  });
});

// ---- Play history ----

export const getPlayHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
  const skip = (page - 1) * limit;

  const [entries, total] = await Promise.all([
    PlayHistory.find({ user: req.user._id })
      .populate({ path: 'song', select: '-likedBy' })
      .sort({ playedAt: -1 })
      .skip(skip)
      .limit(limit),
    PlayHistory.countDocuments({ user: req.user._id }),
  ]);

  // Filter out entries where the song was deleted
  const history = entries.filter((e) => e.song);

  res.status(200).json({
    success: true,
    data: {
      history: history.map((e) => ({
        _id: e._id,
        song: e.song,
        playedAt: e.playedAt,
        source: e.source,
        listenedDuration: e.listenedDuration,
        completionPercentage: e.completionPercentage,
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});
