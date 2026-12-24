import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceType: {
      type: String,
      enum: ['video_call', 'chat_session', 'custom_shoutout'],
      default: 'video_call',
    },
    scheduledDate: {
      type: Date,
      required: true,
      index: true,
    },
    startTime: {
      type: String, // "14:30"
      required: true,
    },
    endTime: {
      type: String, // "15:00"
      required: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      enum: [5, 10, 15, 30, 60],
    },
    priceAmount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    creditsUsed: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'failed'],
      default: 'pending',
      index: true,
    },
    bookingStatus: {
      type: String,
      enum: ['confirmed', 'completed', 'cancelled', 'in_progress', 'rejected'],
      default: 'confirmed',
      index: true,
    },
    meetingRoomId: {
      type: String,
      required: true,
      unique: true,
    },
    hostNotes: {
      type: String,
      default: '',
    },
    customerNotes: {
      type: String,
      default: '',
    },
    callStartedAt: Date,
    callEndedAt: Date,
    callDurationActualSeconds: {
      type: Number,
      default: 0,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
    canBeCancelled: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
