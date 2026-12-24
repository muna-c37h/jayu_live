import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
    },
    description: {
      type: String,
      required: true,
    },
    shortDescription: {
      type: String,
      default: '',
    },
    type: {
      type: String,
      enum: ['video_call', 'live_stream', 'custom_shoutout', 'chat_session'],
      required: true,
    },
    durations: [
      {
        minutes: { type: Number, required: true },
        priceUsd: { type: Number, required: true },
        priceInr: { type: Number, required: true },
        creditsRequired: { type: Number, required: true },
        label: { type: String, default: '' },
        isPopular: { type: Boolean, default: false },
      },
    ],
    features: [{ type: String }],
    icon: {
      type: String,
      default: 'video',
    },
    badge: {
      type: String,
      default: '',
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

const Service = mongoose.model('Service', serviceSchema);
export default Service;
