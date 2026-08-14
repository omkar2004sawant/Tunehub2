import mongoose from 'mongoose';

// Tracks every play event for analytics and history
const playHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    song: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Song',
      required: true,
    },
    artist: String,
    genre: String,
    duration: Number, // song duration
    playedAt: {
      type: Date,
      default: Date.now,
    },
    listenedDuration: {
      type: Number,
      default: 0, // how many seconds the user actually listened
    },
    completionPercentage: {
      type: Number,
      default: 0, // 0-100
    },
    source: {
      type: String,
      enum: ['browse', 'playlist', 'album', 'room', 'search', 'for_you', 'trending', 'featured'],
      default: 'browse',
    },
  },
  { timestamps: true }
);

// Indexes for analytics queries
playHistorySchema.index({ user: 1, playedAt: -1 });
playHistorySchema.index({ song: 1, playedAt: -1 });
playHistorySchema.index({ artist: 1, playedAt: -1 });

export default mongoose.model('PlayHistory', playHistorySchema);
