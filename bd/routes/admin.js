import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import {
  getAllSongs,
  getAllAlbums,
  featureItem,
  unfeatureItem,
  getStats,
  getAllUsers,
  getUserDetail,
  updateUserStatus,
  updateUserRole,
  sendAnnouncement,
  getReports,
  resolveReport,
} from '../controllers/adminController.js';

const router = Router();

router.use(protect, restrictTo('admin'));

router.get('/stats', getStats);

router.get('/songs', getAllSongs);
router.get('/albums', getAllAlbums);

router.get('/users', getAllUsers);
router.get('/users/:id', getUserDetail);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/users/:id/role', updateUserRole);

router.post('/feature/:type/:id', featureItem);
router.delete('/feature/:type/:id', unfeatureItem);

router.post('/announcements', sendAnnouncement);

router.get('/reports', getReports);
router.patch('/reports/:id/resolve', resolveReport);

export default router;
