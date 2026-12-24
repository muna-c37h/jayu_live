import express from 'express';
import {
  getMembershipPlans,
  subscribeToPlan,
  getMySubscription,
} from '../controllers/membershipController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getMembershipPlans);
router.post('/subscribe', protect, subscribeToPlan);
router.get('/my-subscription', protect, getMySubscription);

export default router;
