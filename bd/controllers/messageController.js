import Message from '../models/Message.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';

const transformMessage = (msg) => ({
  _id: msg._id,
  sender: msg.sender
    ? {
        _id: msg.sender._id,
        username: msg.sender.username,
        displayName: msg.sender.displayName,
        avatar: msg.sender.avatar,
      }
    : msg.sender,
  recipient: msg.recipient,
  room: msg.room,
  text: msg.text,
  readBy: msg.readBy,
  createdAt: msg.createdAt,
});

// Check if either user blocked the other
const checkBlockStatus = async (userIdA, userIdB) => {
  const [userA, userB] = await Promise.all([
    User.findById(userIdA).select('blockedUsers blockedBy'),
    User.findById(userIdB).select('blockedUsers blockedBy'),
  ]);

  if (!userA || !userB) return true; // treat missing users as blocked

  const aBlockedB = userA.blockedUsers?.some((id) => id.toString() === userIdB.toString());
  const bBlockedA = userB.blockedUsers?.some((id) => id.toString() === userIdA.toString());

  return aBlockedB || bBlockedA;
};

// GET /api/messages/conversations — list conversations for current user
export const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Find all users the current user has exchanged messages with
  const messages = await Message.find({
    $or: [{ sender: userId }, { recipient: userId }],
    room: null,
  })
    .sort({ createdAt: -1 })
    .populate('sender', 'username displayName avatar')
    .populate('recipient', 'username displayName avatar');

  // Group by conversation partner
  const conversationMap = new Map();
  const unreadMap = new Map();

  for (const msg of messages) {
    const partnerId =
      msg.sender._id.toString() === userId.toString()
        ? msg.recipient?._id?.toString()
        : msg.sender?._id?.toString();

    if (!partnerId) continue;

    if (!conversationMap.has(partnerId)) {
      const partner =
        msg.sender._id.toString() === userId.toString()
          ? msg.recipient
          : msg.sender;

      conversationMap.set(partnerId, {
        partner: {
          _id: partner._id,
          username: partner.username,
          displayName: partner.displayName,
          avatar: partner.avatar,
        },
        lastMessage: {
          _id: msg._id,
          text: msg.text,
          createdAt: msg.createdAt,
          senderId: msg.sender._id.toString(),
        },
      });
    }
  }

  // Get unread counts per conversation
  const unreadAgg = await Message.aggregate([
    {
      $match: {
        recipient: userId,
        room: null,
        readBy: { $ne: userId },
      },
    },
    { $group: { _id: '$sender', count: { $sum: 1 } } },
  ]);

  for (const item of unreadAgg) {
    unreadMap.set(item._id.toString(), item.count);
  }

  const conversations = Array.from(conversationMap.values()).map((conv) => ({
    ...conv,
    unreadCount: unreadMap.get(conv.partner._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    data: { conversations },
  });
});

// GET /api/messages/:userId — get conversation with a specific user
export const getConversation = asyncHandler(async (req, res) => {
  const partnerId = req.params.userId;
  const currentId = req.user._id;
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 50, 100);
  const skip = (page - 1) * limit;

  if (partnerId === currentId.toString()) {
    throw new AppError('Cannot message yourself', 400);
  }

  const messages = await Message.find({
    $or: [
      { sender: currentId, recipient: partnerId },
      { sender: partnerId, recipient: currentId },
    ],
    room: null,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('sender', 'username displayName avatar');

  // Mark received messages as read
  await Message.updateMany(
    { sender: partnerId, recipient: currentId, readBy: { $ne: currentId } },
    { $addToSet: { readBy: currentId } }
  );

  res.status(200).json({
    success: true,
    data: {
      messages: messages.reverse().map(transformMessage),
      pagination: { page, limit, total: messages.length, pages: 1 },
    },
  });
});

// POST /api/messages — send a message
export const sendMessage = asyncHandler(async (req, res) => {
  const { recipientId, text } = req.body;

  if (!recipientId) throw new AppError('Recipient ID is required', 400);
  if (!text || !text.trim()) throw new AppError('Message text is required', 400);

  if (recipientId === req.user._id.toString()) {
    throw new AppError('Cannot message yourself', 400);
  }

  // Check block status
  const isBlocked = await checkBlockStatus(req.user._id, recipientId);
  if (isBlocked) {
    throw new AppError('You cannot send messages to this user', 403);
  }

  const recipient = await User.findById(recipientId);
  if (!recipient) throw new AppError('Recipient not found', 404);

  const message = await Message.create({
    sender: req.user._id,
    recipient: recipientId,
    text: text.trim(),
    readBy: [req.user._id],
  });

  await message.populate('sender', 'username displayName avatar');

  // Emit real-time message
  try {
    const io = getIO();
    io.to(`user:${recipientId}`).emit('message:new', transformMessage(message));
  } catch {
    // non-fatal
  }

  res.status(201).json({
    success: true,
    message: 'Message sent',
    data: { message: transformMessage(message) },
  });
});
