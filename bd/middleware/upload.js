import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary.js';
import { AUDIO_FOLDER, COVER_FOLDER } from '../config/cloudinary.js';

const audioStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: AUDIO_FOLDER,
    resource_type: 'video', // Cloudinary treats audio as 'video' resource type
    format: async (req, file) => {
      const ext = file.originalname.split('.').pop()?.toLowerCase();
      return ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(ext) ? ext : 'mp3';
    },
    public_id: (req, file) => `audio_${Date.now()}_${Math.round(Math.random() * 1e9)}`,
  },
});

const coverStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: COVER_FOLDER,
    resource_type: 'image',
    format: async (req, file) => {
      const ext = file.originalname.split('.').pop()?.toLowerCase();
      return ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ? ext : 'jpg';
    },
    public_id: (req, file) => `cover_${Date.now()}_${Math.round(Math.random() * 1e9)}`,
  },
});

const fileFilter = (req, file, cb) => {
  const audioExts = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'];
  const imageExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

  if (file.fieldname === 'audio') {
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    if (audioExts.includes(ext)) return cb(null, true);
    return cb(new Error(`Invalid audio format. Allowed: ${audioExts.join(', ')}`), false);
  }

  if (file.fieldname === 'coverImage' || file.fieldname === 'cover') {
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    if (imageExts.includes(ext)) return cb(null, true);
    return cb(new Error(`Invalid image format. Allowed: ${imageExts.join(', ')}`), false);
  }

  cb(null, true);
};

export const uploadAudio = multer({
  storage: audioStorage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for audio
});

export const uploadCover = multer({
  storage: coverStorage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB for images
});

// Combined upload — both audio + cover in one request
export const uploadSongFiles = multer({
  storage: audioStorage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
}).fields([
  { name: 'audio', maxCount: 1 },
  { name: 'coverImage', maxCount: 1 },
]);

// Cover-only upload (for albums or song edits)
export const uploadCoverOnly = multer({
  storage: coverStorage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
}).single('coverImage');
