import mongoose from 'mongoose';

const liveRoomSchema = new mongoose.Schema(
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
      default: '',
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    coverImage: {
      type: String,
      default: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=800',
    },
    ticketPriceCredits: {
      type: Number,
      default: 10,
    },
    ticketPriceUsd: {
      type: Number,
      default: 10,
    },
    isFreeForMembers: {
      type: [String],
      default: ['gold'], // 'gold', 'silver', 'bronze'
    },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'ended'],
      default: 'scheduled',
      index: true,
    },
    scheduledFor: {
      type: Date,
      required: true,
    },
    startedAt: Date,
    endedAt: Date,
    activeParticipantsCount: {
      type: Number,
      default: 0,
    },
    pinnedAnnouncement: {
      text: { type: String, default: '' },
      pinnedAt: Date,
      active: { type: Boolean, default: false },
    },
    allowedUsers: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        joinedAt: { type: Date, default: Date.now },
        accessType: { type: String, enum: ['ticket', 'membership', 'host', 'admin'], default: 'ticket' },
      },
    ],
    bannedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    mutedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

const LiveRoom = mongoose.model('LiveRoom', liveRoomSchema);
export default LiveRoom;
