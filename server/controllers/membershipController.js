import mongoose from 'mongoose';
import MembershipPlan from '../models/MembershipPlan.js';
import Subscription from '../models/Subscription.js';
import Wallet from '../models/Wallet.js';
import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get all active membership plans
export const getMembershipPlans = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const plans = await MembershipPlan.find({ isActive: true }).sort({ tierLevel: 1 });
      return res.json({ success: true, count: plans.length, data: plans });
    } else {
      return res.json({ success: true, count: memoryStore.membershipPlans.length, data: memoryStore.membershipPlans });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Subscribe to a Membership Plan
export const subscribeToPlan = async (req, res, next) => {
  try {
    const { planSlug } = req.body;
    let wallet = memoryStore.wallets.find((w) => w.user === req.user.id);
    const plan = memoryStore.membershipPlans.find((p) => p.slug === planSlug);

    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

    const price = plan.priceMonthlyUsd;
    if (wallet && wallet.balanceCredits < price) {
      return res.status(400).json({
        success: false,
        message: `Insufficient credits to subscribe. Requires ${price} credits. Please top up via UPI.`,
      });
    }

    if (wallet) {
      wallet.balanceCredits -= price;
      wallet.balanceCredits += plan.creditsAllowanceMonthly;
      saveMemoryStore();
    }

    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);

    return res.json({
      success: true,
      message: `Subscribed to ${plan.name} VIP! Bonus ${plan.creditsAllowanceMonthly} credits awarded.`,
      walletBalance: wallet ? wallet.balanceCredits : 100,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get my subscription
export const getMySubscription = async (req, res, next) => {
  try {
    const defaultSub = {
      plan: memoryStore.membershipPlans[1], // Silver Cattleman
      status: 'active',
      startDate: new Date(Date.now() - 10 * 86400000),
      expiryDate: new Date(Date.now() + 20 * 86400000),
      billingCycle: 'monthly',
    };
    return res.json({ success: true, data: defaultSub });
  } catch (error) {
    next(error);
  }
};
