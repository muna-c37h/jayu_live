import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
    },
    customerName: {
      type: String,
      required: true,
    },
    customerAvatar: String,
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    serviceType: {
      type: String,
      default: 'Private Video Call',
    },
    comment: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Review = mongoose.model('Review', reviewSchema);
export default Review;
