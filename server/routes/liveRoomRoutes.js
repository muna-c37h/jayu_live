import express from 'express';
import {
  getLiveRooms,
  getLiveRoomById,
  createLiveRoom,
  joinLiveRoom,
  updateRoomStatus,
  getRoomMessages,
} from '../controllers/liveRoomController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getLiveRooms);
router.post('/', protect, authorize('admin', 'host'), createLiveRoom);
router.get('/:id', protect, getLiveRoomById);
router.post('/:id/join', protect, joinLiveRoom);
router.put('/:id/status', protect, authorize('admin', 'host'), updateRoomStatus);
router.get('/:id/messages', protect, getRoomMessages);

export default router;
