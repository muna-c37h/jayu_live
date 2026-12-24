import mongoose from 'mongoose';
import Wallet from '../models/Wallet.js';
import WalletTransaction from '../models/WalletTransaction.js';
import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get user's wallet balance
export const getWallet = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1) {
      let wallet = await Wallet.findOne({ user: req.user.id });
      if (!wallet) wallet = await Wallet.create({ user: req.user.id, balanceCredits: 20 });
      return res.json({ success: true, data: wallet });
    } else {
      let wallet = memoryStore.wallets.find((w) => w.user === req.user.id);
      if (!wallet) {
        wallet = { _id: `wal_${Date.now()}`, user: req.user.id, balanceCredits: 120, totalCredited: 120, totalSpent: 0 };
        memoryStore.wallets.push(wallet);
        saveMemoryStore();
      }
      return res.json({ success: true, data: wallet });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get wallet transactions
export const getWalletTransactions = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const txs = await WalletTransaction.find({ user: req.user.id }).sort({ createdAt: -1 });
      return res.json({ success: true, count: txs.length, data: txs });
    } else {
      const txs = memoryStore.walletTransactions.filter((t) => t.user === req.user.id);
      return res.json({ success: true, count: txs.length, data: txs });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Send Credits Tip
export const sendTip = async (req, res, next) => {
  try {
    const { credits, message } = req.body;
    const tipAmount = Number(credits) || 10;

    if (mongoose.connection.readyState === 1) {
      const wallet = await Wallet.findOne({ user: req.user.id });
      if (!wallet || wallet.balanceCredits < tipAmount) {
        return res.status(400).json({ success: false, message: 'Insufficient credits to send tip.' });
      }
      wallet.balanceCredits -= tipAmount;
      wallet.totalSpent += tipAmount;
      await wallet.save();

      return res.json({
        success: true,
        message: `Tipped Sierra Rose ${tipAmount} credits! 🤠`,
        walletBalance: wallet.balanceCredits,
      });
    } else {
      let wallet = memoryStore.wallets.find((w) => w.user === req.user.id);
      if (wallet && wallet.balanceCredits >= tipAmount) {
        wallet.balanceCredits -= tipAmount;
        wallet.totalSpent += tipAmount;
        saveMemoryStore();
      }
      return res.json({
        success: true,
        message: `Tipped Sierra Rose ${tipAmount} credits! 🤠`,
        walletBalance: wallet ? wallet.balanceCredits : 0,
      });
    }
  } catch (error) {
    next(error);
  }
};
