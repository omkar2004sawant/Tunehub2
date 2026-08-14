import Song from '../models/Song.js';
import PlayHistory from '../models/PlayHistory.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// GET /api/songs/foryou — rule-based recommendations
export const getForYou = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 12, 24);

  // If not authenticated, return popular + featured songs
  if (!req.user) {
    const songs = await Song.find({ status: 'published' })
      .sort({ plays: -1, isFeatured: -1 })
      .limit(limit)
      .select('-likedBy');

    return res.status(200).json({
      success: true,
      data: {
        recommendations: songs.map((s) => ({
          _id: s._id,
          title: s.title,
          artist: s.artist,
          album: s.album,
          genre: s.genre,
          duration: s.duration,
          audioUrl: s.audioUrl,
          coverImage: s.coverImage,
          plays: s.plays,
          likes: s.likedBy?.length || 0,
          isFeatured: s.isFeatured,
          reason: 'Popular on TuneHub',
        })),
      },
    });
  }

  // Get user's listening history for analysis
  const [topArtists, topGenres, likedSongIds, recentSongIds] = await Promise.all([
    PlayHistory.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$artist', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 3 },
    ]),
    PlayHistory.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$genre', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 3 },
    ]),
    Song.find({ likedBy: req.user._id }).select('_id'),
    PlayHistory.find({ user: req.user._id })
      .sort({ playedAt: -1 })
      .limit(20)
      .select('song'),
  ]);

  const excludeIds = [
    ...likedSongIds.map((s) => s._id),
    ...recentSongIds.map((h) => h.song),
  ];

  const recommendations = [];

  // Strategy 1: Based on top artists
  if (topArtists.length > 0) {
    const topArtist = topArtists[0]._id;
    const artistSongs = await Song.find({
      status: 'published',
      artist: { $regex: topArtist, $options: 'i' },
      _id: { $nin: excludeIds },
    })
      .sort({ plays: -1 })
      .limit(6)
      .select('-likedBy');

    recommendations.push(
      ...artistSongs.map((s) => ({
        _id: s._id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        genre: s.genre,
        duration: s.duration,
        audioUrl: s.audioUrl,
        coverImage: s.coverImage,
        plays: s.plays,
        likes: s.likedBy?.length || 0,
        isFeatured: s.isFeatured,
        reason: `Because you listened to ${topArtist}`,
      }))
    );
  }

  // Strategy 2: Based on top genres
  if (topGenres.length > 0 && recommendations.length < limit) {
    const topGenre = topGenres[0]._id;
    const genreSongs = await Song.find({
      status: 'published',
      genre: topGenre,
      _id: { $nin: [...excludeIds, ...recommendations.map((r) => r._id)] },
    })
      .sort({ plays: -1 })
      .limit(limit - recommendations.length)
      .select('-likedBy');

    recommendations.push(
      ...genreSongs.map((s) => ({
        _id: s._id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        genre: s.genre,
        duration: s.duration,
        audioUrl: s.audioUrl,
        coverImage: s.coverImage,
        plays: s.plays,
        likes: s.likedBy?.length || 0,
        isFeatured: s.isFeatured,
        reason: `More ${topGenre} music for you`,
      }))
    );
  }

  // Strategy 3: Fill remaining with popular songs
  if (recommendations.length < limit) {
    const popularSongs = await Song.find({
      status: 'published',
      _id: { $nin: [...excludeIds, ...recommendations.map((r) => r._id)] },
    })
      .sort({ plays: -1 })
      .limit(limit - recommendations.length)
      .select('-likedBy');

    recommendations.push(
      ...popularSongs.map((s) => ({
        _id: s._id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        genre: s.genre,
        duration: s.duration,
        audioUrl: s.audioUrl,
        coverImage: s.coverImage,
        plays: s.plays,
        likes: s.likedBy?.length || 0,
        isFeatured: s.isFeatured,
        reason: 'Popular on TuneHub',
      }))
    );
  }

  res.status(200).json({
    success: true,
    data: { recommendations: recommendations.slice(0, limit) },
  });
});
