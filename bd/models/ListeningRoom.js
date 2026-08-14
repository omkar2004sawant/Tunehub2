import mongoose from 'mongoose';

const listeningRoomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      maxlength: 300,
      default: '',
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    queue: [{
      song: { type: mongoose.Schema.Types.ObjectId, ref: 'Song' },
      addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    }],
    currentSong: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Song',
      default: null,
    },
    currentPosition: {
      type: Number,
      default: 0, // seconds
    },
    isPlaying: {
      type: Boolean,
      default: false,
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    inviteCode: String,
    lastActivity: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('ListeningRoom', listeningRoomSchema);
