import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  searchUsers,
  getUserProfile,
  updateProfile,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  blockUser,
  unblockUser,
  getBlockedUsers,
  getUserStats,
  getFriendsActivity,
} from '../controllers/userController.js';

const router = Router();

router.use(protect);

// Search and special routes first (before /:id)
router.get('/search', searchUsers);
router.get('/blocked', getBlockedUsers);
router.get('/following/activity', getFriendsActivity);
router.patch('/me', updateProfile);

router.get('/:id', getUserProfile);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);
router.get('/:id/stats', getUserStats);

router.post('/:id/follow', followUser);
router.delete('/:id/follow', unfollowUser);
router.post('/:id/block', blockUser);
router.delete('/:id/block', unblockUser);

export default router;
