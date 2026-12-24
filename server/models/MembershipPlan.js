import mongoose from 'mongoose';

const membershipPlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
    },
    tierLevel: {
      type: Number,
      required: true, // 1 for Bronze, 2 for Silver, 3 for Gold
    },
    tagline: {
      type: String,
      default: '',
    },
    priceMonthlyUsd: {
      type: Number,
      required: true,
    },
    priceMonthlyInr: {
      type: Number,
      required: true,
    },
    creditsAllowanceMonthly: {
      type: Number,
      default: 0,
    },
    liveStreamAccess: {
      type: String,
      enum: ['standard', 'priority', 'unlimited_all'],
      default: 'standard',
    },
    discountPercentage: {
      type: Number,
      default: 0, // e.g. 10% or 20% off private video calls
    },
    badgeColor: {
      type: String,
      default: '#D5B99A',
    },
    badgeIcon: {
      type: String,
      default: 'Shield',
    },
    perks: [{ type: String }],
    isPopular: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const MembershipPlan = mongoose.model('MembershipPlan', membershipPlanSchema);
export default MembershipPlan;
