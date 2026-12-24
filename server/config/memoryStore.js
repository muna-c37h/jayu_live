import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '../data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

// Pre-hashed passwords
const defaultHashedPassword = bcrypt.hashSync('Jazz@123', 10);
const clientHashedPassword = bcrypt.hashSync('Client@123', 10);
const legacyHashedPassword = bcrypt.hashSync('Cowgirl@123', 10);

const createDefaultStore = () => ({
  // ONLY 2 ROLES: 'model' (Jazz) and 'client'
  users: [
    {
      _id: 'usr_jazz_model',
      id: 'usr_jazz_model',
      name: 'Jazz',
      email: 'jazz@platform.com',
      password: defaultHashedPassword,
      role: 'model',
      age: 20,
      phone: '+91 98765 43210',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
      bio: '20 Years Old • Professional Model & Video Consultation Host. Book 1-on-1 private video, audio, or chat consultations.',
      isVerified: true,
      isSuspended: false,
      createdAt: new Date(),
    },
    {
      _id: 'usr_jazz_admin',
      id: 'usr_jazz_admin',
      name: 'Jazz',
      email: 'jazz@admin.com',
      password: defaultHashedPassword,
      role: 'model',
      age: 20,
      phone: '+91 98765 43210',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
      bio: '20 Years Old • Professional Model & Video Consultation Host.',
      isVerified: true,
      isSuspended: false,
      createdAt: new Date(),
    },
    {
      _id: 'usr_admin_platform',
      id: 'usr_admin_platform',
      name: 'Jazz (Admin)',
      email: 'admin@platform.com',
      password: defaultHashedPassword,
      role: 'model',
      age: 20,
      phone: '+91 98765 43210',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
      bio: 'Official Admin & Model',
      isVerified: true,
      isSuspended: false,
      createdAt: new Date(),
    },
    {
      _id: 'usr_client_1',
      id: 'usr_client_1',
      name: 'Rahul Sharma',
      email: 'client@platform.com',
      password: clientHashedPassword,
      role: 'client',
      phone: '+91 91234 56789',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      bio: 'Verified Client',
      walletBalance: 2500,
      isVerified: true,
      isSuspended: false,
      createdAt: new Date(),
    },
    {
      _id: 'usr_client_vip',
      id: 'usr_client_vip',
      name: 'Rahul Sharma',
      email: 'client@vip.com',
      password: clientHashedPassword,
      role: 'client',
      phone: '+91 91234 56789',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      bio: 'Verified Client',
      walletBalance: 2500,
      isVerified: true,
      isSuspended: false,
      createdAt: new Date(),
    },
    // Backwards-compatible entries
    {
      _id: 'usr_admin_legacy',
      id: 'usr_admin_legacy',
      name: 'Jazz (Admin)',
      email: 'admin@wildrose.com',
      password: legacyHashedPassword,
      role: 'model',
      age: 20,
      phone: '+91 98765 43210',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
      bio: '20 Years Old • Official Host',
      isVerified: true,
      isSuspended: false,
      createdAt: new Date(),
    },
    {
      _id: 'usr_client_legacy',
      id: 'usr_client_legacy',
      name: 'Demo Client',
      email: 'client@wildrose.com',
      password: legacyHashedPassword,
      role: 'client',
      phone: '+91 91234 56789',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      bio: 'Client',
      walletBalance: 2500,
      isVerified: true,
      isSuspended: false,
      createdAt: new Date(),
    },
  ],

  // Jazz Profile (Age 20)
  hostProfile: {
    name: 'Jazz',
    stageName: 'Jazz',
    age: 20,
    tagline: '1-on-1 Video, Audio & Chat',
    bio: 'Hello! I am Jazz, 20 years old. Welcome to my official booking platform. Here you can schedule private 1-on-1 video consultations, audio calls, and private chat sessions. Direct UPI payment, one-time pay with no extra charges, and instant private room access once verified.',
    heroImage: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScwwG0Mk70xfLdW_l8pn5RFv28H9NTpzYpifnESTTPYg&s=10',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
    location: 'Mumbai, India',
    isAvailableForCalls: true,
    isLiveNow: true,
    upiId: 'jazz@upi',
    upiQrImage: '',
    rules: [
      'ONE TIME PAY ONLY',
      'NO EXTRA CHARGES',
      'UPI PAYMENT ACCEPTED',
      'AGE: 20 YEARS',
      'INSTANT WEBRTC PRIVATE SESSIONS UPON APPROVAL',
      'MANUAL PAYMENT VERIFICATION BY JAZZ',
      'TIME PASS WALE DIRECT BLOCK',
    ],
    galleryImages: [
      {
        _id: 'img_1',
        url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800',
        caption: 'Jazz - Glamour Portrait (Age 20)',
        category: 'portrait',
        likes: 142,
        createdAt: new Date(),
      },
      {
        _id: 'img_2',
        url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=800',
        caption: 'Natural Glow & Studio Shoot',
        category: 'lifestyle',
        likes: 219,
        createdAt: new Date(),
      },
      {
        _id: 'img_3',
        url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=800',
        caption: 'Behind the Scenes • Casual Aesthetic',
        category: 'casual',
        likes: 310,
        createdAt: new Date(),
      },
    ],
  },

  // Dynamic Editable Services
  services: [
    {
      id: 'voice_call',
      title: 'Voice Call',
      type: 'voice_call',
      description: 'High-clarity private 1-on-1 voice call session with Jazz.',
      icon: 'PhoneCall',
      durations: [
        { minutes: 5, price: 200, label: '5 Minutes' },
        { minutes: 10, price: 400, label: '10 Minutes', isPopular: true },
      ],
      features: ['Crystal-Clear VoIP Audio', 'Low Bandwidth Optimization', 'Microphone Mute Controls', 'Session Timer'],
      isActive: true,
    },
    {
      id: 'chat',
      title: 'Sex Chat',
      type: 'chat',
      description: 'Private 1-on-1 real-time sex chat session with photo sharing and instant messaging.',
      icon: 'MessageSquare',
      durations: [
        { minutes: 5, price: 250, label: '5 Minutes' },
        { minutes: 10, price: 400, label: '10 Minutes', isPopular: true },
      ],
      features: ['Real-Time Socket.IO Delivery', 'Photo & Image Attachments', 'Read Receipts', 'Private Conversation Log'],
      isActive: true,
    },
    {
      id: 'all_shows',
      title: 'All Show Available',
      type: 'shows',
      description: 'Live private 1-on-1 adult video shows with Jazz. Time pass wale direct block.',
      icon: 'Flame',
      durations: [
        { id: 'fingering_show', label: 'Fingering Show', minutes: 5, price: 400 },
        { id: 'pussy_licking_show', label: 'Pussy Licking Show', minutes: 5, price: 600 },
        { id: 'cpl_show', label: 'CPL Show', minutes: 6, price: 700 },
        { id: 'boobs_licking_show', label: 'Boobs Licking Show', minutes: 5, price: 400 },
        { id: 'mistress_show', label: 'Mistress Show', minutes: 5, price: 450 },
        { id: 'sex_show', label: 'Sex Show', minutes: 5, price: 300 },
        { id: 'blowjob_show', label: 'Blowjob Show', minutes: 5, price: 600 },
        { id: 'cum_show', label: 'Cum Show', minutes: 5, price: 800, isPopular: true },
        { id: 'feets_licking_show', label: 'Feets Licking Show', minutes: 5, price: 400 },
        { id: 'roleplay_show', label: 'Roleplay Show', minutes: 6, price: 500 },
      ],
      features: ['HD Live Show via WebRTC', 'Private 1-on-1 Room', 'Time Pass Wale Direct Block'],
      isActive: true,
    },
  ],

  // Bookings with 5 statuses: 'Pending Payment', 'Payment Verification', 'Confirmed', 'Completed', 'Cancelled'
  bookings: [
    {
      _id: 'bk_sample_1',
      bookingId: 'JY-2026-1001',
      customer: {
        _id: 'usr_client_1',
        name: 'Rahul Sharma',
        email: 'client@platform.com',
        phone: '+91 91234 56789',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      },
      host: {
        _id: 'usr_jazz_model',
        name: 'Jazz',
        email: 'jazz@platform.com',
        age: 20,
      },
      serviceType: 'video_call',
      serviceName: '15 Mins Video Consultation',
      durationMinutes: 15,
      priceAmount: 1900,
      bookingStatus: 'Confirmed',
      paymentStatus: 'Payment Received',
      utrNumber: 'UPI784920194820',
      screenshotUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
      meetingRoomId: 'jazz-room-alpha',
      scheduledDate: new Date(),
      createdAt: new Date(Date.now() - 3600000),
    },
    {
      _id: 'bk_sample_2',
      bookingId: 'JY-2026-1002',
      customer: {
        _id: 'usr_client_1',
        name: 'Rahul Sharma',
        email: 'client@platform.com',
        phone: '+91 91234 56789',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      },
      host: {
        _id: 'usr_jazz_model',
        name: 'Jazz',
        email: 'jazz@platform.com',
        age: 20,
      },
      serviceType: 'chat',
      serviceName: '10 Mins Private Chat Consultation',
      durationMinutes: 10,
      priceAmount: 290,
      bookingStatus: 'Payment Verification',
      paymentStatus: 'Verification Pending',
      utrNumber: 'UPI918237461928',
      screenshotUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
      meetingRoomId: 'jazz-chat-beta',
      scheduledDate: new Date(),
      createdAt: new Date(Date.now() - 1800000),
    },
  ],

  // Payments Ledger
  payments: [
    {
      _id: 'pay_1',
      paymentId: 'UPI-JY-1001',
      customer: {
        _id: 'usr_client_1',
        name: 'Rahul Sharma',
        email: 'client@platform.com',
      },
      amount: 1900,
      serviceName: '15 Mins Video Consultation',
      gateway: 'upi_manual',
      status: 'captured',
      upiIdUsed: 'jazz@upi',
      utrNumber: 'UPI784920194820',
      screenshotUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
      createdAt: new Date(Date.now() - 3600000),
    },
    {
      _id: 'pay_2',
      paymentId: 'UPI-JY-1002',
      customer: {
        _id: 'usr_client_1',
        name: 'Rahul Sharma',
        email: 'client@platform.com',
      },
      amount: 290,
      serviceName: '10 Mins Private Chat Consultation',
      gateway: 'upi_manual',
      status: 'pending_verification',
      upiIdUsed: 'jazz@upi',
      utrNumber: 'UPI918237461928',
      screenshotUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
      createdAt: new Date(Date.now() - 1800000),
    },
  ],

  // Public Group Chat
  publicChatMessages: [
    {
      _id: 'msg_welcome',
      senderName: 'Jazz',
      senderRole: 'model',
      senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
      message: 'Welcome everyone to our public community lounge! Feel free to say hi or book a private consultation anytime.',
      createdAt: new Date(Date.now() - 7200000),
    },
  ],

  // Private Messages (keyed by conversationId)
  privateConversations: {},

  // Public Lounge AC (Audio Call) / VC (Video Call) State
  loungeCall: {
    isActive: false,
    type: 'vc', // 'vc' or 'ac'
    hostName: 'Jazz',
    hostId: 'usr_jazz_model',
    startedAt: null,
    clientVideoAllowed: false,
    clientAudioAllowed: true,
    participants: [],
  },

  // Supporting collections referenced by controllers
  wallets: [],
  walletTransactions: [],
  reviews: [],
  notifications: [],
  auditLogs: [],
  liveRooms: [],
  membershipPlans: [],
});

const mergeUsers = (defaultUsers, savedUsers) => {
  if (!Array.isArray(savedUsers) || savedUsers.length === 0) return defaultUsers;
  const existingEmails = new Set(
    savedUsers.map((u) => (u.email || '').toLowerCase()).filter(Boolean)
  );
  const missingDefaults = defaultUsers.filter(
    (u) => !existingEmails.has((u.email || '').toLowerCase())
  );
  return [...savedUsers, ...missingDefaults];
};

const loadMemoryStore = () => {
  const defaults = createDefaultStore();
  try {
    if (!fs.existsSync(STORE_FILE)) {
      return defaults;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    if (!raw.trim()) return defaults;
    const saved = JSON.parse(raw);

    const store = {
      ...defaults,
      users: mergeUsers(defaults.users, saved.users),
      hostProfile: {
        ...defaults.hostProfile,
        ...(saved.hostProfile || {}),
        galleryImages: Array.isArray(saved.hostProfile?.galleryImages)
          ? saved.hostProfile.galleryImages
          : defaults.hostProfile.galleryImages,
        rules: Array.isArray(saved.hostProfile?.rules)
          ? saved.hostProfile.rules
          : defaults.hostProfile.rules,
      },
      services: Array.isArray(saved.services) ? saved.services : defaults.services,
      bookings: Array.isArray(saved.bookings) ? saved.bookings : defaults.bookings,
      payments: Array.isArray(saved.payments) ? saved.payments : defaults.payments,
      publicChatMessages: Array.isArray(saved.publicChatMessages)
        ? saved.publicChatMessages
        : defaults.publicChatMessages,
      privateConversations:
        saved.privateConversations && typeof saved.privateConversations === 'object'
          ? saved.privateConversations
          : defaults.privateConversations,
      // Active WebRTC socket sessions do not survive server restarts
      loungeCall: {
        ...defaults.loungeCall,
        isActive: false,
        participants: [],
      },
      wallets: Array.isArray(saved.wallets) ? saved.wallets : defaults.wallets,
      walletTransactions: Array.isArray(saved.walletTransactions)
        ? saved.walletTransactions
        : defaults.walletTransactions,
      reviews: Array.isArray(saved.reviews) ? saved.reviews : defaults.reviews,
      notifications: Array.isArray(saved.notifications)
        ? saved.notifications
        : defaults.notifications,
      auditLogs: Array.isArray(saved.auditLogs) ? saved.auditLogs : defaults.auditLogs,
      liveRooms: Array.isArray(saved.liveRooms) ? saved.liveRooms : defaults.liveRooms,
      membershipPlans: Array.isArray(saved.membershipPlans)
        ? saved.membershipPlans
        : defaults.membershipPlans,
    };
    return store;
  } catch (err) {
    console.warn(`[MemoryStore] Failed to load persisted store (${err.message}), using defaults.`);
    return defaults;
  }
};

export const memoryStore = loadMemoryStore();

/**
 * Persist the in-memory store atomically to disk so host edits, gallery photos,
 * service prices, bookings, payments, users, and chats survive server restarts.
 */
export const saveMemoryStore = () => {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(memoryStore, null, 2), 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.error(`[MemoryStore] Failed to persist store to disk: ${err.message}`);
  }
};
