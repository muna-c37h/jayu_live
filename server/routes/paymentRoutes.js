import express from 'express';
import {
  getUpiInfo,
  getPackages,
  submitUpiPayment,
  approveUpiPayment,
  rejectUpiPayment,
  getPendingUpiPayments,
  getPaymentHistory,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadScreenshot } from '../middleware/upload.js';

const router = express.Router();

router.get('/upi-info', getUpiInfo);
router.get('/packages', getPackages);

// Submit UPI payment with screenshot file
router.post(
  '/submit-upi',
  protect,
  uploadScreenshot.single('screenshot'),
  submitUpiPayment
);

// Admin / Host payment approvals
router.get('/pending-upi', protect, authorize('admin', 'host'), getPendingUpiPayments);
router.post('/:id/approve-upi', protect, authorize('admin', 'host'), approveUpiPayment);
router.post('/:id/reject-upi', protect, authorize('admin', 'host'), rejectUpiPayment);

// Payment history
router.get('/history', protect, getPaymentHistory);

export default router;
