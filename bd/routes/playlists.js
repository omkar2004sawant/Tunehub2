import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  getMyPlaylists,
  createPlaylist,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist,
  reorderSongs,
  generateShareId,
  addCollaborator,
  removeCollaborator,
  endCollaboration,
} from '../controllers/playlistController.js';

const router = Router();

router.use(protect);

router.get('/', getMyPlaylists);
router.post('/', createPlaylist);

router.post('/:id/share', generateShareId);
router.get('/:id', getPlaylistById);
router.patch('/:id', updatePlaylist);
router.delete('/:id', deletePlaylist);

router.post('/:id/songs', addSongToPlaylist);
router.delete('/:id/songs/:songId', removeSongFromPlaylist);
router.patch('/:id/reorder', reorderSongs);

router.post('/:id/collaborators', addCollaborator);
router.delete('/:id/collaborators/:userId', removeCollaborator);
router.post('/:id/end-collaboration', endCollaboration);

export default router;
