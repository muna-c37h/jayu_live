import express from 'express';
import {
  getWallet,
  getWalletTransactions,
  sendTip,
} from '../controllers/walletController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, getWallet);
router.get('/transactions', protect, getWalletTransactions);
router.post('/tip', protect, sendTip);

export default router;
