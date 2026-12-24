import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    paymentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    orderId: {
      type: String,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
      default: 'INR',
    },
    creditsAwarded: {
      type: Number,
      default: 0,
    },
    gateway: {
      type: String,
      default: 'upi_manual',
    },
    status: {
      type: String,
      enum: ['created', 'pending_verification', 'captured', 'failed', 'refunded'],
      default: 'pending_verification',
      index: true,
    },
    purpose: {
      type: String,
      enum: ['wallet_credits', 'booking', 'membership', 'live_ticket', 'gift_tip'],
      required: true,
    },
    purposeRefId: {
      type: String,
      default: '',
    },
    // UPI specific fields
    upiIdUsed: {
      type: String,
      default: 'sierrarose@upi',
    },
    utrNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    screenshotUrl: {
      type: String,
      required: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: Date,
    rejectionReason: String,
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
