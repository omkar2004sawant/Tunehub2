import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  getConversations,
  getConversation,
  sendMessage,
} from '../controllers/messageController.js';

const router = Router();

router.use(protect);

router.get('/conversations', getConversations);
router.get('/:userId', getConversation);
router.post('/', sendMessage);

export default router;
