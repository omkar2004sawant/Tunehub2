import { Router } from 'express';
import { protect, optionalAuth } from '../middleware/auth.js';
import { restrictTo } from '../middleware/auth.js';
import { uploadSongFiles, uploadCoverOnly } from '../middleware/upload.js';
import {
  getSongs,
  getFeaturedSongs,
  getTrendingSongs,
  getNewReleases,
  getGenres,
  searchSongs,
  getSongById,
  createSong,
  updateSong,
  updateSongStatus,
  deleteSong,
  toggleLike,
  incrementPlay,
  getLikedSongs,
  getPlayHistory,
} from '../controllers/songController.js';
import { getForYou } from '../controllers/forYouController.js';

const router = Router();

// Public routes (no auth required to browse)
router.get('/', getSongs);
router.get('/featured', getFeaturedSongs);
router.get('/trending', getTrendingSongs);
router.get('/new-releases', getNewReleases);
router.get('/genres', getGenres);
router.get('/search', searchSongs);
router.get('/foryou', optionalAuth, getForYou);
router.get('/liked', protect, getLikedSongs);
router.get('/history', protect, getPlayHistory);
router.get('/:id', getSongById);

// Authenticated routes
router.post('/:id/like', protect, toggleLike);
router.post('/:id/play', optionalAuth, incrementPlay);

// Admin routes — create, edit, delete, publish/unpublish
router.post('/', protect, restrictTo('admin'), uploadSongFiles, createSong);
router.patch('/:id', protect, restrictTo('admin'), uploadCoverOnly, updateSong);
router.patch('/:id/status', protect, restrictTo('admin'), updateSongStatus);
router.delete('/:id', protect, restrictTo('admin'), deleteSong);

export default router;
