import mongoose from 'mongoose';

const songSchema = new mongoose.Schema(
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
    album: {
      type: String,
      default: 'Single',
      trim: true,
    },
    albumId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Album',
      default: null,
    },
    genre: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    duration: {
      type: Number,
      default: 0, // seconds — set from audio metadata
    },
    audioUrl: {
      type: String,
      required: true,
    },
    audioPublicId: {
      type: String, // Cloudinary public ID for deletion
    },
    coverImage: {
      type: String,
      required: true,
    },
    coverPublicId: String,
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    featuredAt: {
      type: Date,
      default: null,
    },
    plays: {
      type: Number,
      default: 0,
    },
    uniqueListeners: {
      type: Number,
      default: 0,
    },
    completionRate: {
      type: Number,
      default: 0, // 0-100 percentage
    },
    likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lyrics: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// Virtual for like count
songSchema.virtual('likeCount').get(function () {
  return this.likedBy?.length || 0;
});

// Text index for search
songSchema.index({ title: 'text', artist: 'text', genre: 'text' });

// Only published songs visible to users by default
songSchema.methods.isPublic = function () {
  return this.status === 'published';
};

export default mongoose.model('Song', songSchema);
