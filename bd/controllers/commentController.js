import Comment from '../models/Comment.js';
import Song from '../models/Song.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Report from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';

const transformComment = (comment) => ({
  _id: comment._id,
  song: comment.song,
  author: comment.author
    ? {
        _id: comment.author._id,
        username: comment.author.username,
        displayName: comment.author.displayName,
        avatar: comment.author.avatar,
      }
    : null,
  text: comment.text,
  parentComment: comment.parentComment,
  replyCount: comment.replies?.length || 0,
  likeCount: comment.likes?.length || 0,
  isDeleted: comment.isDeleted,
  createdAt: comment.createdAt,
  updatedAt: comment.updatedAt,
});

const transformReply = (reply) => ({
  _id: reply._id,
  song: reply.song,
  author: reply.author
    ? {
        _id: reply.author._id,
        username: reply.author.username,
        displayName: reply.author.displayName,
        avatar: reply.author.avatar,
      }
    : null,
  text: reply.text,
  parentComment: reply.parentComment,
  likeCount: reply.likes?.length || 0,
  isDeleted: reply.isDeleted,
  createdAt: reply.createdAt,
});

// GET /api/comments/song/:songId — comments for a song (top-level only)
export const getCommentsBySong = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 50);
  const skip = (page - 1) * limit;

  const [comments, total] = await Promise.all([
    Comment.find({ song: songId, parentComment: null, isDeleted: false })
      .populate('author', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Comment.countDocuments({ song: songId, parentComment: null, isDeleted: false }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      comments: comments.map(transformComment),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// GET /api/comments/:id/replies — replies for a comment
export const getReplies = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const replies = await Comment.find({ parentComment: id, isDeleted: false })
    .populate('author', 'username displayName avatar')
    .sort({ createdAt: 1 })
    .limit(50);

  res.status(200).json({
    success: true,
    data: {
      replies: replies.map(transformReply),
    },
  });
});

// POST /api/comments — add comment
export const addComment = asyncHandler(async (req, res) => {
  const { songId, text, parentCommentId } = req.body;

  if (!songId) throw new AppError('Song ID is required', 400);
  if (!text || !text.trim()) throw new AppError('Comment text is required', 400);

  const song = await Song.findById(songId);
  if (!song) throw new AppError('Song not found', 404);

  let parentComment = null;
  if (parentCommentId) {
    parentComment = await Comment.findById(parentCommentId);
    if (!parentComment) throw new AppError('Parent comment not found', 404);
  }

  const comment = await Comment.create({
    song: songId,
    author: req.user._id,
    text: text.trim(),
    parentComment: parentCommentId || null,
  });

  // If reply, add to parent's replies array
  if (parentComment) {
    parentComment.replies.push(comment._id);
    await parentComment.save();

    // Notify the parent comment's author (if not self-reply)
    if (parentComment.author.toString() !== req.user._id.toString()) {
      const notification = await Notification.create({
        recipient: parentComment.author,
        sender: req.user._id,
        type: 'comment_reply',
        message: `${req.user.displayName || req.user.username} replied to your comment.`,
        link: `/songs/${songId}`,
        data: { commentId: comment._id, songId },
      });

      try {
        const io = getIO();
        io.to(`user:${parentComment.author}`).emit('notification:new', {
          _id: notification._id,
          type: 'comment_reply',
          message: notification.message,
          link: notification.link,
          createdAt: notification.createdAt,
        });
      } catch {
        // non-fatal
      }
    }
  }

  await comment.populate('author', 'username displayName avatar');

  // Emit real-time comment to song room
  try {
    const io = getIO();
    const eventData = parentCommentId
      ? { type: 'reply', comment: transformReply(comment), parentCommentId }
      : { type: 'comment', comment: transformComment(comment) };
    io.to(`song:${songId}`).emit('comment:new', eventData);
  } catch {
    // non-fatal
  }

  res.status(201).json({
    success: true,
    message: 'Comment added',
    data: {
      comment: parentCommentId ? transformReply(comment) : transformComment(comment),
    },
  });
});

// DELETE /api/comments/:id — delete own comment (or admin)
export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new AppError('Comment not found', 404);

  const isOwner = comment.author.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError('Not authorized to delete this comment', 403);
  }

  // Soft delete — preserve replies
  comment.isDeleted = true;
  comment.text = '';
  await comment.save();

  // If has parent, remove from parent's replies array
  if (comment.parentComment) {
    await Comment.findByIdAndUpdate(comment.parentComment, {
      $pull: { replies: comment._id },
    });
  }

  // Emit deletion
  try {
    const io = getIO();
    io.to(`song:${comment.song}`).emit('comment:deleted', {
      commentId: comment._id,
      parentCommentId: comment.parentComment,
    });
  } catch {
    // non-fatal
  }

  res.status(200).json({
    success: true,
    message: 'Comment deleted',
  });
});

// POST /api/comments/:id/like — toggle like
export const toggleCommentLike = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new AppError('Comment not found', 404);

  const userId = req.user._id.toString();
  const isLiked = comment.likes.some((id) => id.toString() === userId);

  if (isLiked) {
    comment.likes = comment.likes.filter((id) => id.toString() !== userId);
  } else {
    comment.likes.push(req.user._id);
  }

  await comment.save();

  res.status(200).json({
    success: true,
    data: {
      isLiked: !isLiked,
      likeCount: comment.likes.length,
    },
  });
});

// POST /api/comments/:id/report — report comment
export const reportComment = asyncHandler(async (req, res) => {
  const { reason, description } = req.body;
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new AppError('Comment not found', 404);

  // Prevent duplicate reports by same user
  const existingReport = await Report.findOne({
    reporter: req.user._id,
    comment: comment._id,
    status: 'pending',
  });

  if (existingReport) {
    return res.status(200).json({
      success: true,
      message: 'Comment already reported',
    });
  }

  await Report.create({
    reporter: req.user._id,
    comment: comment._id,
    reason: reason || 'other',
    description: description || '',
  });

  comment.isReported = true;
  await comment.save();

  res.status(200).json({
    success: true,
    message: 'Comment reported. Admin will review it.',
  });
});
