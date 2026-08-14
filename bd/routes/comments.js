import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  getCommentsBySong,
  getReplies,
  addComment,
  deleteComment,
  toggleCommentLike,
  reportComment,
} from '../controllers/commentController.js';

const router = Router();

router.get('/song/:songId', protect, getCommentsBySong);
router.get('/:id/replies', protect, getReplies);

router.post('/', protect, addComment);
router.delete('/:id', protect, deleteComment);
router.post('/:id/like', protect, toggleCommentLike);
router.post('/:id/report', protect, reportComment);

export default router;
