import express from 'express';
import {
  getHostDashboard,
  getHostProfile,
  updateHostProfile,
  getAvailability,
  updateAvailability,
  getGallery,
  addGalleryImage,
  updateGalleryImage,
  deleteGalleryImage,
  likeGalleryImage,
  getHostMessages,
} from '../controllers/hostController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadScreenshot } from '../middleware/upload.js';

const router = express.Router();

router.get('/profile', getHostProfile);
router.get('/dashboard', protect, authorize('model', 'admin', 'host'), getHostDashboard);
router.get('/messages', protect, authorize('model', 'admin', 'host'), getHostMessages);
router.put(
  '/profile',
  protect,
  authorize('model', 'admin', 'host'),
  uploadScreenshot.fields([
    { name: 'qrScanner', maxCount: 1 },
    { name: 'heroImageFile', maxCount: 1 },
  ]),
  updateHostProfile
);
router.get('/availability', getAvailability);
router.post('/availability', protect, authorize('model', 'admin', 'host'), updateAvailability);

// Gallery Routes
router.get('/gallery', getGallery);
router.post('/gallery', protect, authorize('model', 'admin', 'host'), uploadScreenshot.single('image'), addGalleryImage);
router.put('/gallery/:imageId', protect, authorize('model', 'admin', 'host'), updateGalleryImage);
router.delete('/gallery/:imageId', protect, authorize('model', 'admin', 'host'), deleteGalleryImage);
router.post('/gallery/:imageId/like', likeGalleryImage);

export default router;
