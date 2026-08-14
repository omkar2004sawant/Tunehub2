import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import {
  getOverview,
  getGrowth,
  getPopular,
  getSongAnalytics,
  getMyStats,
} from '../controllers/analyticsController.js';

const router = Router();

// Personal stats — any authenticated user
router.get('/me', protect, getMyStats);

// Admin analytics
router.get('/overview', protect, restrictTo('admin'), getOverview);
router.get('/growth', protect, restrictTo('admin'), getGrowth);
router.get('/popular', protect, restrictTo('admin'), getPopular);
router.get('/songs/:id', protect, restrictTo('admin'), getSongAnalytics);

export default router;
