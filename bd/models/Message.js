import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for room messages
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ListeningRoom',
      default: null, // null for 1-to-1 messages
    },
    text: {
      type: String,
      required: true,
      maxlength: 1000,
      trim: true,
    },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

messageSchema.index({ recipient: 1, sender: 1, createdAt: -1 });
messageSchema.index({ room: 1, createdAt: -1 });

export default mongoose.model('Message', messageSchema);
