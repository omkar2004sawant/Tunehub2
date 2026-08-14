import User from '../models/User.js';
import PlayHistory from '../models/PlayHistory.js';
import Song from '../models/Song.js';
import Notification from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';

const transformUser = (user) => ({
  _id: user._id,
  username: user.username,
  displayName: user.displayName,
  avatar: user.avatar,
  bio: user.bio,
  role: user.role,
  isVerified: user.isVerified,
  followersCount: user.followers?.length || 0,
  followingCount: user.following?.length || 0,
  isFollowing: false,
  isBlocked: false,
  createdAt: user.createdAt,
});

const populateFollowStatus = (userObj, currentUser) => {
  if (!currentUser) return userObj;
  userObj.isFollowing = currentUser.following?.some(
    (id) => id.toString() === userObj._id.toString()
  ) || false;
  userObj.isBlocked = currentUser.blockedUsers?.some(
    (id) => id.toString() === userObj._id.toString()
  ) || false;
  return userObj;
};

// GET /api/users/search?q=...
export const searchUsers = asyncHandler(async (req, res) => {
  const { q, limit } = req.query;
  if (!q || q.trim().length < 1) {
    return res.status(200).json({
      success: true,
      data: { users: [] },
    });
  }

  const maxLimit = Math.min(parseInt(limit) || 10, 20);
  const users = await User.find({
    $or: [
      { username: { $regex: q, $options: 'i' } },
      { displayName: { $regex: q, $options: 'i' } },
    ],
  })
    .limit(maxLimit)
    .select('username displayName avatar bio role isVerified followers following');

  const results = users
    .filter((u) => u._id.toString() !== req.user._id.toString())
    .map((u) => populateFollowStatus(transformUser(u), req.user));

  res.status(200).json({
    success: true,
    data: { users: results },
  });
});

// GET /api/users/:id — public profile
export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(
    'username displayName avatar bio role isVerified followers following createdAt'
  );

  if (!user) throw new AppError('User not found', 404);

  const userObj = populateFollowStatus(transformUser(user), req.user);

  res.status(200).json({
    success: true,
    data: { user: userObj },
  });
});

// PATCH /api/users/me — update own profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { displayName, bio, avatar } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) throw new AppError('User not found', 404);

  if (displayName !== undefined) user.displayName = displayName;
  if (bio !== undefined) user.bio = bio;
  if (avatar !== undefined) user.avatar = avatar;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated',
    data: {
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        isVerified: user.isVerified,
        followers: user.followers,
        following: user.following,
        createdAt: user.createdAt,
      },
    },
  });
});

// POST /api/users/:id/follow
export const followUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const currentId = req.user._id.toString();

  if (targetId === currentId) {
    throw new AppError('You cannot follow yourself', 400);
  }

  const [target, current] = await Promise.all([
    User.findById(targetId),
    User.findById(currentId),
  ]);

  if (!target) throw new AppError('User not found', 404);

  // Check block restrictions
  if (
    target.blockedUsers?.some((id) => id.toString() === currentId) ||
    current.blockedUsers?.some((id) => id.toString() === targetId)
  ) {
    throw new AppError('Cannot follow this user due to block restrictions', 403);
  }

  // Prevent duplicate follows
  if (current.following.some((id) => id.toString() === targetId)) {
    return res.status(200).json({
      success: true,
      message: 'Already following',
      data: { isFollowing: true },
    });
  }

  current.following.push(targetId);
  target.followers.push(currentId);

  await Promise.all([current.save(), target.save()]);

  // Create notification for target user
  const notification = await Notification.create({
    recipient: targetId,
    sender: currentId,
    type: 'follow',
    message: `${current.displayName || current.username} started following you.`,
    link: `/users/${currentId}`,
    data: { userId: currentId },
  });

  // Emit real-time notification
  try {
    const io = getIO();
    io.to(`user:${targetId}`).emit('notification:new', {
      _id: notification._id,
      type: 'follow',
      message: notification.message,
      link: notification.link,
      createdAt: notification.createdAt,
      sender: {
        _id: current._id,
        username: current.username,
        displayName: current.displayName,
        avatar: current.avatar,
      },
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Followed successfully',
    data: { isFollowing: true },
  });
});

// DELETE /api/users/:id/follow — unfollow
export const unfollowUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const currentId = req.user._id.toString();

  const [target, current] = await Promise.all([
    User.findById(targetId),
    User.findById(currentId),
  ]);

  if (!target) throw new AppError('User not found', 404);

  current.following = current.following.filter(
    (id) => id.toString() !== targetId
  );
  target.followers = target.followers.filter(
    (id) => id.toString() !== currentId
  );

  await Promise.all([current.save(), target.save()]);

  res.status(200).json({
    success: true,
    message: 'Unfollowed successfully',
    data: { isFollowing: false },
  });
});

// GET /api/users/:id/followers
export const getFollowers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate('followers', 'username displayName avatar bio isVerified')
    .select('followers');

  if (!user) throw new AppError('User not found', 404);

  res.status(200).json({
    success: true,
    data: {
      users: user.followers.map((u) => populateFollowStatus(transformUser(u), req.user)),
    },
  });
});

// GET /api/users/:id/following
export const getFollowing = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate('following', 'username displayName avatar bio isVerified')
    .select('following');

  if (!user) throw new AppError('User not found', 404);

  res.status(200).json({
    success: true,
    data: {
      users: user.following.map((u) => populateFollowStatus(transformUser(u), req.user)),
    },
  });
});

// POST /api/users/:id/block
export const blockUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const currentId = req.user._id.toString();

  if (targetId === currentId) {
    throw new AppError('You cannot block yourself', 400);
  }

  const [target, current] = await Promise.all([
    User.findById(targetId),
    User.findById(currentId),
  ]);

  if (!target) throw new AppError('User not found', 404);

  // Prevent duplicate blocks
  if (current.blockedUsers.some((id) => id.toString() === targetId)) {
    return res.status(200).json({
      success: true,
      message: 'Already blocked',
      data: { isBlocked: true },
    });
  }

  current.blockedUsers.push(targetId);
  target.blockedBy.push(currentId);

  // Remove follow relationships in both directions
  current.following = current.following.filter((id) => id.toString() !== targetId);
  current.followers = current.followers.filter((id) => id.toString() !== targetId);
  target.following = target.following.filter((id) => id.toString() !== currentId);
  target.followers = target.followers.filter((id) => id.toString() !== currentId);

  await Promise.all([current.save(), target.save()]);

  res.status(200).json({
    success: true,
    message: 'User blocked',
    data: { isBlocked: true },
  });
});

// DELETE /api/users/:id/block — unblock
export const unblockUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const currentId = req.user._id.toString();

  const [target, current] = await Promise.all([
    User.findById(targetId),
    User.findById(currentId),
  ]);

  if (!target) throw new AppError('User not found', 404);

  current.blockedUsers = current.blockedUsers.filter(
    (id) => id.toString() !== targetId
  );
  target.blockedBy = target.blockedBy.filter(
    (id) => id.toString() !== currentId
  );

  await Promise.all([current.save(), target.save()]);

  res.status(200).json({
    success: true,
    message: 'User unblocked',
    data: { isBlocked: false },
  });
});

// GET /api/users/blocked — list blocked users
export const getBlockedUsers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('blockedUsers', 'username displayName avatar bio')
    .select('blockedUsers');

  if (!user) throw new AppError('User not found', 404);

  res.status(200).json({
    success: true,
    data: {
      users: user.blockedUsers.map((u) => ({
        _id: u._id,
        username: u.username,
        displayName: u.displayName,
        avatar: u.avatar,
        bio: u.bio,
      })),
    },
  });
});

// GET /api/users/:id/stats — user's listening statistics
export const getUserStats = asyncHandler(async (req, res) => {
  const userId = req.params.id;
  const isOwn = userId === req.user._id.toString();

  // Only allow viewing own stats or public stats
  const matchStage = { user: req.user._id };

  const [
    totalListening,
    topSongs,
    topArtists,
    monthlyData,
    recentPlays,
  ] = await Promise.all([
    // Total listening time
    PlayHistory.aggregate([
      { $match: matchStage },
      { $group: { _id: null, totalSeconds: { $sum: '$listenedDuration' } } },
    ]),

    // Most played songs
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

    // Most listened artists
    PlayHistory.aggregate([
      { $match: matchStage },
      { $group: { _id: '$artist', playCount: { $sum: 1 }, totalSeconds: { $sum: '$listenedDuration' } } },
      { $sort: { playCount: -1 } },
      { $limit: 5 },
    ]),

    // Monthly activity (last 6 months)
    PlayHistory.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            year: { $year: '$playedAt' },
            month: { $month: '$playedAt' },
          },
          playCount: { $sum: 1 },
          totalSeconds: { $sum: '$listenedDuration' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]),

    // Recent plays count
    PlayHistory.countDocuments({
      ...matchStage,
      playedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalListeningTime: totalListening[0]?.totalSeconds || 0,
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
        recentPlaysCount: recentPlays,
        totalPlays: topSongs.reduce((sum, s) => sum + s.playCount, 0),
      },
    },
  });
});

// GET /api/users/following/activity — friends' listening activity
export const getFriendsActivity = asyncHandler(async (req, res) => {
  const current = await User.findById(req.user._id).select('following blockedUsers');
  if (!current) throw new AppError('User not found', 404);

  const followingIds = current.following.map((id) => id.toString());
  const blockedIds = current.blockedUsers.map((id) => id.toString());

  // Get recent play history for followed users (last 24h)
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const activities = await PlayHistory.find({
    user: { $in: followingIds, $nin: blockedIds },
    playedAt: { $gte: since },
  })
    .populate('user', 'username displayName avatar')
    .populate('song', 'title artist coverImage duration')
    .sort({ playedAt: -1 })
    .limit(30);

  // Filter out deleted songs
  const validActivities = activities.filter((a) => a.song && a.user);

  res.status(200).json({
    success: true,
    data: {
      activities: validActivities.map((a) => ({
        _id: a._id,
        user: {
          _id: a.user._id,
          username: a.user.username,
          displayName: a.user.displayName,
          avatar: a.user.avatar,
        },
        song: {
          _id: a.song._id,
          title: a.song.title,
          artist: a.song.artist,
          coverImage: a.song.coverImage,
          duration: a.song.duration,
        },
        playedAt: a.playedAt,
      })),
    },
  });
});
