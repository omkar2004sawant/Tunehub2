import mongoose from 'mongoose';

const albumSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    artist: {
      type: String,
      required: true,
      trim: true,
    },
    releaseYear: {
      type: Number,
      required: true,
    },
    genre: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    coverImage: {
      type: String,
      required: true,
    },
    coverPublicId: String,
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    isFeatured: {
      type: Boolean,
      default: false,
    },
    featuredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

albumSchema.index({ title: 'text', artist: 'text' });

export default mongoose.model('Album', albumSchema);
