import mongoose from 'mongoose';

const hostProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    stageName: {
      type: String,
      default: 'Sierra Rose',
      required: true,
    },
    tagline: {
      type: String,
      default: 'America’s Premier Rodeo Queen & Private Western Companion',
    },
    bio: {
      type: String,
      default: 'Welcome to my exclusive private ranch! Here, the drinks are strong, conversations are authentic, and every minute is tailored to you. Whether you want deep one-on-one late-night video chats, real-time rodeo stories, or VIP live group hangouts, saddle up and enjoy the finest Western company.',
    },
    location: {
      type: String,
      default: 'Montana, USA',
    },
    hourlyRateUsd: {
      type: Number,
      default: 220,
    },
    minCallDurationMinutes: {
      type: Number,
      default: 5,
    },
    galleryImages: [
      {
        url: { type: String, required: true },
        caption: { type: String, default: '' },
        category: { type: String, enum: ['ranch', 'lifestyle', 'backstage', 'rodeo'], default: 'lifestyle' },
        isFeatured: { type: Boolean, default: false },
        likes: { type: Number, default: 0 },
      },
    ],
    socialLinks: {
      instagram: { type: String, default: 'https://instagram.com' },
      twitter: { type: String, default: 'https://twitter.com' },
      onlyfans: { type: String, default: '' },
      youtube: { type: String, default: 'https://youtube.com' },
    },
    stats: {
      rating: { type: Number, default: 4.98 },
      totalCalls: { type: Number, default: 420 },
      totalMinutes: { type: Number, default: 8500 },
      reviewsCount: { type: Number, default: 184 },
    },
    isAvailableForCalls: {
      type: Boolean,
      default: true,
    },
    isLiveNow: {
      type: Boolean,
      default: false,
    },
    currentLiveRoom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LiveRoom',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const HostProfile = mongoose.model('HostProfile', hostProfileSchema);
export default HostProfile;
