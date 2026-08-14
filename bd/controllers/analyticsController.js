import Song from '../models/Song.js';
import Album from '../models/Album.js';
import User from '../models/User.js';
import PlayHistory from '../models/PlayHistory.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// GET /api/analytics/overview — platform-wide stats (admin)
export const getOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalSongs,
    totalAlbums,
    totalPlaysAgg,
    totalLikesAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    Song.countDocuments({ status: 'published' }),
    Album.countDocuments(),
    PlayHistory.countDocuments(),
    Song.aggregate([{ $project: { likeCount: { $size: '$likedBy' } } }, { $group: { _id: null, total: { $sum: '$likeCount' } } }]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalUsers,
        activeUsers,
        totalSongs,
        totalAlbums,
        totalPlays: totalPlaysAgg,
        totalLikes: totalLikesAgg[0]?.total || 0,
      },
    },
  });
});

// GET /api/analytics/growth — daily/weekly/monthly growth (admin)
export const getGrowth = asyncHandler(async (req, res) => {
  const { period } = req.query; // 'daily', 'weekly', 'monthly'
  const groupFormat =
    period === 'daily'
      ? { year: { $year: '$playedAt' }, month: { $month: '$playedAt' }, day: { $dayOfMonth: '$playedAt' } }
      : period === 'weekly'
      ? { year: { $year: '$playedAt' }, week: { $week: '$playedAt' } }
      : { year: { $year: '$playedAt' }, month: { $month: '$playedAt' } };

  const [playsGrowth, userGrowth, songGrowth] = await Promise.all([
    PlayHistory.aggregate([
      {
        $match: {
          playedAt: { $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
        },
      },
      { $group: { _id: groupFormat, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.week': 1 } },
    ]),
    User.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
        },
      },
      { $group: { _id: groupFormat, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.week': 1 } },
    ]),
    Song.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
        },
      },
      { $group: { _id: groupFormat, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.week': 1 } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      growth: {
        plays: playsGrowth,
        users: userGrowth,
        songs: songGrowth,
      },
    },
  });
});

// GET /api/analytics/popular — most popular songs + artists (admin)
export const getPopular = asyncHandler(async (_req, res) => {
  const [popularSongs, popularArtists] = await Promise.all([
    Song.find({ status: 'published' })
      .sort({ plays: -1 })
      .limit(10)
      .select('title artist plays coverImage'),
    PlayHistory.aggregate([
      { $group: { _id: '$artist', totalPlays: { $sum: 1 } } },
      { $sort: { totalPlays: -1 } },
      { $limit: 10 },
    ]),
  ]);

  // Get like counts for popular songs
  const songIds = popularSongs.map((s) => s._id);
  const likeData = await Song.aggregate([
    { $match: { _id: { $in: songIds } } },
    { $project: { likeCount: { $size: '$likedBy' } } },
  ]);
  const likeMap = new Map(likeData.map((l) => [l._id.toString(), l.likeCount]));

  res.status(200).json({
    success: true,
    data: {
      popular: {
        songs: popularSongs.map((s) => ({
          _id: s._id,
          title: s.title,
          artist: s.artist,
          plays: s.plays,
          likes: likeMap.get(s._id.toString()) || 0,
          coverImage: s.coverImage,
        })),
        artists: popularArtists.map((a) => ({
          artist: a._id,
          totalPlays: a.totalPlays,
        })),
      },
    },
  });
});

// GET /api/analytics/songs/:id — per-song metrics (admin)
export const getSongAnalytics = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) throw new AppError('Song not found', 404);

  const [playStats, uniqueListeners, completionAgg] = await Promise.all([
    PlayHistory.countDocuments({ song: song._id }),
    PlayHistory.distinct('user', { song: song._id }),
    PlayHistory.aggregate([
      { $match: { song: song._id } },
      {
        $group: {
          _id: null,
          avgCompletion: { $avg: '$completionPercentage' },
          avgListenDuration: { $avg: '$listenedDuration' },
        },
      },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      analytics: {
        song: {
          _id: song._id,
          title: song.title,
          artist: song.artist,
          coverImage: song.coverImage,
        },
        plays: song.plays,
        likes: song.likedBy?.length || 0,
        uniqueListeners: uniqueListeners.length,
        completionRate: completionAgg[0]?.avgCompletion
          ? Math.round(completionAgg[0].avgCompletion)
          : 0,
        avgListenDuration: completionAgg[0]?.avgListenDuration || 0,
        recentPlays: playStats,
      },
    },
  });
});

// GET /api/analytics/me — current user's personal stats
export const getMyStats = asyncHandler(async (req, res) => {
  const matchStage = { user: req.user._id };

  const [totalListening, topSongs, topArtists, monthlyData, totalPlays] =
    await Promise.all([
      PlayHistory.aggregate([
        { $match: matchStage },
        { $group: { _id: null, totalSeconds: { $sum: '$listenedDuration' } } },
      ]),
      PlayHistory.aggregate([
        { $match: matchStage },
        { $group: { _id: '$song', playCount: { $sum: 1 } } },
        { $sort: { playCount: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'songs',
            localField: '_id',
            foreignField: '_id',
            as: 'song',
          },
        },
        { $unwind: '$song' },
        { $match: { 'song.status': 'published' } },
      ]),
      PlayHistory.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$artist',
            playCount: { $sum: 1 },
            totalSeconds: { $sum: '$listenedDuration' },
          },
        },
        { $sort: { playCount: -1 } },
        { $limit: 5 },
      ]),
      PlayHistory.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { year: { $year: '$playedAt' }, month: { $month: '$playedAt' } },
            playCount: { $sum: 1 },
            totalSeconds: { $sum: '$listenedDuration' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 6 },
      ]),
      PlayHistory.countDocuments(matchStage),
    ]);

  // Daily activity for last 7 days
  const dailyActivity = await PlayHistory.aggregate([
    {
      $match: {
        ...matchStage,
        playedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$playedAt' },
          month: { $month: '$playedAt' },
          day: { $dayOfMonth: '$playedAt' },
        },
        playCount: { $sum: 1 },
        totalSeconds: { $sum: '$listenedDuration' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalListeningTime: totalListening[0]?.totalSeconds || 0,
        totalPlays,
        topSongs: topSongs.map((s) => ({
          _id: s.song._id,
          title: s.song.title,
          artist: s.song.artist,
          coverImage: s.song.coverImage,
          playCount: s.playCount,
        })),
        topArtists: topArtists.map((a) => ({
          artist: a._id,
          playCount: a.playCount,
          totalSeconds: a.totalSeconds,
        })),
        monthlyData: monthlyData.map((m) => ({
          month: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          playCount: m.playCount,
          totalSeconds: m.totalSeconds,
        })),
        dailyActivity: dailyActivity.map((d) => ({
          date: `${d._id.year}-${String(d._id.month).padStart(2, '0')}-${String(d._id.day).padStart(2, '0')}`,
          playCount: d.playCount,
          totalSeconds: d.totalSeconds,
        })),
      },
    },
  });
});
