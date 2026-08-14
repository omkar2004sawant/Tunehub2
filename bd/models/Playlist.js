import mongoose from 'mongoose';

const playlistSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      maxlength: 500,
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    isPublic: {
      type: Boolean,
      default: false,
    },
    isCollaborative: {
      type: Boolean,
      default: false,
    },
    collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    coverImage: {
      type: String,
      default: '',
    },
    shareId: {
      type: String,
      unique: true,
      sparse: true, // only set when shared
    },
  },
  { timestamps: true }
);

playlistSchema.index({ name: 'text' });

export default mongoose.model('Playlist', playlistSchema);
