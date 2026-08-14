import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  getRooms,
  getRoomById,
  createRoom,
  deleteRoom,
  joinRoom,
  leaveRoom,
  addQueueSong,
  removeQueueSong,
  syncPlayback,
  getRoomMessages,
  sendRoomMessage,
} from '../controllers/roomController.js';

const router = Router();

router.use(protect);

router.get('/', getRooms);
router.post('/', createRoom);
router.get('/:id', getRoomById);
router.delete('/:id', deleteRoom);
router.post('/:id/join', joinRoom);
router.post('/:id/leave', leaveRoom);
router.post('/:id/queue', addQueueSong);
router.delete('/:id/queue/:songId', removeQueueSong);
router.patch('/:id/playback', syncPlayback);
router.get('/:id/messages', getRoomMessages);
router.post('/:id/messages', sendRoomMessage);

export default router;
