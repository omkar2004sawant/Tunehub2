import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import { uploadCoverOnly } from '../middleware/upload.js';
import {
  getAlbums,
  getFeaturedAlbums,
  getAlbumById,
  createAlbum,
  updateAlbum,
  deleteAlbum,
} from '../controllers/albumController.js';

const router = Router();

// Public routes
router.get('/', getAlbums);
router.get('/featured', getFeaturedAlbums);
router.get('/:id', getAlbumById);

// Admin routes
router.post('/', protect, restrictTo('admin'), uploadCoverOnly, createAlbum);
router.patch('/:id', protect, restrictTo('admin'), uploadCoverOnly, updateAlbum);
router.delete('/:id', protect, restrictTo('admin'), deleteAlbum);

export default router;
