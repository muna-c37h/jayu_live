import express from 'express';
import {
  getBookings,
  getBookingById,
  createBooking,
  submitBookingPayment,
  verifyBookingPayment,
  cancelBooking,
  endCallSession,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadScreenshot } from '../middleware/upload.js';

const router = express.Router();

router.get('/', protect, getBookings);
router.post('/', protect, createBooking);
router.get('/:id', protect, getBookingById);

// Submit UPI screenshot & UTR number
router.post(
  '/:id/submit-payment',
  protect,
  uploadScreenshot.single('screenshot'),
  submitBookingPayment
);

// Manual verification by Jayu (Model/Admin)
router.post(
  '/:id/verify-payment',
  protect,
  authorize('model', 'admin', 'host'),
  verifyBookingPayment
);

router.post('/:id/cancel', protect, cancelBooking);
router.post('/:id/end-call', protect, endCallSession);

export default router;
