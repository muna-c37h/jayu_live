import mongoose from 'mongoose';

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    balanceCredits: {
      type: Number,
      default: 0,
      min: [0, 'Wallet balance cannot be negative'],
    },
    balanceUsd: {
      type: Number,
      default: 0,
      min: [0, 'Wallet USD balance cannot be negative'],
    },
    totalCredited: {
      type: Number,
      default: 0,
    },
    totalSpent: {
      type: Number,
      default: 0,
    },
    isLocked: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Wallet = mongoose.model('Wallet', walletSchema);
export default Wallet;
