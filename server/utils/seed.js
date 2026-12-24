import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import User from '../models/User.js';
import HostProfile from '../models/HostProfile.js';
import Service from '../models/Service.js';
import MembershipPlan from '../models/MembershipPlan.js';
import LiveRoom from '../models/LiveRoom.js';
import Wallet from '../models/Wallet.js';
import WalletTransaction from '../models/WalletTransaction.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Availability from '../models/Availability.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const seedDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cowgirl_db';
    console.log(`[Seed] Connecting to MongoDB: ${mongoUri}...`);
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('[Seed] Connected to database.');

    // Clear existing records
    await Promise.all([
      User.deleteMany({}),
      HostProfile.deleteMany({}),
      Service.deleteMany({}),
      MembershipPlan.deleteMany({}),
      LiveRoom.deleteMany({}),
      Wallet.deleteMany({}),
      WalletTransaction.deleteMany({}),
      Review.deleteMany({}),
      Booking.deleteMany({}),
      Availability.deleteMany({}),
    ]);
    console.log('[Seed] Cleared existing database collections.');

    // 1. Create Users
    const adminUser = await User.create({
      name: 'Victoria Vance (Admin)',
      email: 'admin@wildrose.com',
      password: 'Cowgirl@123',
      role: 'admin',
      phone: '+1 (406) 555-0199',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400',
      bio: 'Executive Director of Sierra Rose VIP & Luxury Western Experiences.',
      isVerified: true,
    });

    const hostUser = await User.create({
      name: 'Sierra Rose',
      email: 'sierra@wildrose.com',
      password: 'Cowgirl@123',
      role: 'host',
      phone: '+1 (406) 555-0144',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
      bio: 'Montana-born rodeo queen, cowgirl, and your favorite late-night luxury companion.',
      isVerified: true,
    });

    const customerUser = await User.create({
      name: 'Marcus Sterling',
      email: 'client@wildrose.com',
      password: 'Cowgirl@123',
      role: 'customer',
      phone: '+1 (212) 555-0182',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      bio: 'Western culture enthusiast and private member.',
      isVerified: true,
    });

    console.log('[Seed] Created default user accounts:');
    console.log('   Admin:    admin@wildrose.com / Cowgirl@123');
    console.log('   Host:     sierra@wildrose.com / Cowgirl@123');
    console.log('   Customer: client@wildrose.com / Cowgirl@123');

    // 2. Create Wallets
    const customerWallet = await Wallet.create({
      user: customerUser._id,
      balanceCredits: 120, // Pre-funded with 120 credits for testing
      balanceUsd: 120,
      totalCredited: 200,
      totalSpent: 80,
    });

    await Wallet.create({
      user: hostUser._id,
      balanceCredits: 4500,
      balanceUsd: 4500,
      totalCredited: 4500,
      totalSpent: 0,
    });

    await Wallet.create({
      user: adminUser._id,
      balanceCredits: 10000,
      balanceUsd: 10000,
      totalCredited: 10000,
      totalSpent: 0,
    });

    // 3. Create Host Profile
    await HostProfile.create({
      user: hostUser._id,
      stageName: 'Sierra Rose',
      tagline: 'America’s Premier Rodeo Queen & Private Western Companion',
      bio: 'Raised on a working cattle ranch in the rugged valleys of Montana, I live by the code of the West: deep loyalty, untamed spirit, and unforgettable warmth. Whether you are looking for an intimate 1-on-1 private video conversation, behind-the-scenes rodeo secrets, or relaxed late-night banter by the campfire, step into my saloon.',
      location: 'Bozeman, Montana',
      hourlyRateUsd: 220,
      minCallDurationMinutes: 5,
      galleryImages: [
        {
          url: 'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&q=80&w=1000',
          caption: 'Sunset ride across the Gallatin Range',
          category: 'ranch',
          isFeatured: true,
          likes: 342,
        },
        {
          url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=1000',
          caption: 'Backstage before the championship ride',
          category: 'rodeo',
          isFeatured: true,
          likes: 512,
        },
        {
          url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=1000',
          caption: 'Quiet moments at the homestead porch',
          category: 'lifestyle',
          isFeatured: true,
          likes: 420,
        },
        {
          url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=1000',
          caption: 'Leather, denim, and autumn breeze',
          category: 'lifestyle',
          isFeatured: false,
          likes: 289,
        },
        {
          url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=1000',
          caption: 'Morning coffee before saddling up',
          category: 'ranch',
          isFeatured: false,
          likes: 310,
        },
        {
          url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=1000',
          caption: 'Midnight acoustic stories and whiskey',
          category: 'backstage',
          isFeatured: true,
          likes: 670,
        },
      ],
      socialLinks: {
        instagram: 'https://instagram.com/sierrarose_vip',
        twitter: 'https://twitter.com/sierrarose_vip',
        onlyfans: '',
        youtube: 'https://youtube.com/@SierraRoseOfficial',
      },
      stats: {
        rating: 4.98,
        totalCalls: 428,
        totalMinutes: 8940,
        reviewsCount: 184,
      },
      isAvailableForCalls: true,
      isLiveNow: true,
    });

    // 4. Create Services
    await Service.create([
      {
        title: 'Private 1-on-1 Video Call',
        slug: 'private-video-call',
        description: 'Direct, unfiltered private video call with Sierra Rose. Ultra-low latency, crystal-clear audio, and complete discretion.',
        shortDescription: '1-on-1 private video call with HD WebRTC stream',
        type: 'video_call',
        durations: [
          { minutes: 5, priceUsd: 25, priceInr: 499, creditsRequired: 25, label: 'Quick Catchup', isPopular: false },
          { minutes: 10, priceUsd: 45, priceInr: 899, creditsRequired: 45, label: 'Sweet Banter', isPopular: false },
          { minutes: 15, priceUsd: 65, priceInr: 1299, creditsRequired: 65, label: 'Deep Chat', isPopular: true },
          { minutes: 30, priceUsd: 120, priceInr: 2399, creditsRequired: 120, label: 'Campfire Connection', isPopular: false },
          { minutes: 60, priceUsd: 220, priceInr: 4399, creditsRequired: 220, label: 'Ultimate Ranch VIP', isPopular: false },
        ],
        features: [
          'High Definition WebRTC Peer-to-Peer Video',
          'Private room accessible strictly to you and Sierra',
          'Live countdown timer with auto-end guarantee',
          'Screen sharing and private text chat enabled',
          '100% end-to-end encrypted connection',
        ],
        icon: 'Video',
        badge: 'Most Popular',
        isActive: true,
      },
      {
        title: 'Live Saloon Group Stream',
        slug: 'live-saloon-stream',
        description: 'Interactive group sessions with Sierra Rose. Ask questions, send tips, listen to guitar and uncensored ranch stories in real-time.',
        shortDescription: 'Interactive group stream with live chat & tip perks',
        type: 'live_stream',
        durations: [
          { minutes: 60, priceUsd: 10, priceInr: 299, creditsRequired: 10, label: 'Single Pass', isPopular: true },
        ],
        features: [
          'Interactive live chat with custom cowboy reactions',
          'Direct live shoutouts and acoustic campfire performances',
          'Virtual gift tipping with animated stage effects',
          'Free entry for Gold and Silver VIP Members',
        ],
        icon: 'Radio',
        badge: 'Live Now',
        isActive: true,
      },
    ]);

    // 5. Create Membership Plans
    await MembershipPlan.create([
      {
        name: 'Bronze Wrangler',
        slug: 'bronze',
        tierLevel: 1,
        tagline: 'Essential access for true Western admirers',
        priceMonthlyUsd: 19,
        priceMonthlyInr: 499,
        creditsAllowanceMonthly: 5,
        liveStreamAccess: 'standard',
        discountPercentage: 5,
        badgeColor: '#D5B99A',
        badgeIcon: 'Shield',
        perks: [
          'Access to selected monthly live saloon hangouts',
          '5 Complimentary wallet credits every month',
          '5% Member discount on all private video calls',
          'Exclusive access to private photo gallery',
          'Priority customer support',
        ],
        isPopular: false,
        isActive: true,
      },
      {
        name: 'Silver Cattleman',
        slug: 'silver',
        tierLevel: 2,
        tagline: 'Our most loved tier for frequent visitors',
        priceMonthlyUsd: 49,
        priceMonthlyInr: 999,
        creditsAllowanceMonthly: 20,
        liveStreamAccess: 'priority',
        discountPercentage: 12,
        badgeColor: '#B87980',
        badgeIcon: 'Award',
        perks: [
          'Guaranteed free entry to all weekly live streams',
          '20 Complimentary wallet credits every month',
          '12% Member discount on all private video calls',
          'Priority booking slot reservations ahead of guests',
          'Silver VIP badge in all live chat rooms',
          'Direct DM message replies from Sierra',
        ],
        isPopular: true,
        isActive: true,
      },
      {
        name: 'Gold Ranch Baron',
        slug: 'gold',
        tierLevel: 3,
        tagline: 'The supreme ultra-luxury Western VIP experience',
        priceMonthlyUsd: 99,
        priceMonthlyInr: 1999,
        creditsAllowanceMonthly: 50,
        liveStreamAccess: 'unlimited_all',
        discountPercentage: 20,
        badgeColor: '#C59B27',
        badgeIcon: 'Crown',
        perks: [
          'Unlimited VIP free access to EVERY live session',
          '50 Complimentary wallet credits every month',
          '20% Huge discount on all private 1-on-1 video calls',
          'Highest priority booking slots (anytime requested)',
          'Exclusive gold crown badge & spotlight in live saloon',
          'Personal birthday video shoutout from Sierra',
          'Private concierge support channel',
        ],
        isPopular: false,
        isActive: true,
      },
    ]);

    // 6. Create Active & Upcoming Live Rooms
    const liveRoom1 = await LiveRoom.create({
      title: 'Late Night Montana Campfire & Acoustic Q&A',
      slug: 'late-night-montana-campfire',
      description: 'Pour yourself a bourbon and join me by the fire. We will talk about rodeo life, answering your questions, and singing country classics.',
      host: hostUser._id,
      roomId: 'live-saloon-campfire',
      coverImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=800',
      ticketPriceCredits: 10,
      ticketPriceUsd: 10,
      isFreeForMembers: ['silver', 'gold'],
      status: 'live',
      scheduledFor: new Date(),
      startedAt: new Date(),
      activeParticipantsCount: 42,
      pinnedAnnouncement: {
        text: '🤠 Welcome to tonight’s campfire! Feel free to ask anything in chat or send a tip for a song request!',
        pinnedAt: new Date(),
        active: true,
      },
      allowedUsers: [
        { user: customerUser._id, accessType: 'ticket' },
      ],
    });

    await LiveRoom.create({
      title: 'Backstage Secrets at the Calgary Stampede',
      slug: 'backstage-calgary-stampede',
      description: 'Exclusive behind-the-chutes footage, cowgirl traditions, and unfiltered talk right before the big ride.',
      host: hostUser._id,
      roomId: 'live-backstage-calgary',
      coverImage: 'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&q=80&w=800',
      ticketPriceCredits: 15,
      ticketPriceUsd: 15,
      isFreeForMembers: ['gold'],
      status: 'scheduled',
      scheduledFor: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      activeParticipantsCount: 0,
    });

    // 7. Create Pre-seeded Confirmed Booking for Customer
    const testRoomId = 'room-test-sierra-2026';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await Booking.create({
      bookingId: 'SR-2026-7842',
      customer: customerUser._id,
      host: hostUser._id,
      serviceType: 'video_call',
      scheduledDate: tomorrow,
      startTime: '20:00',
      endTime: '20:15',
      durationMinutes: 15,
      priceAmount: 65,
      creditsUsed: 65,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      meetingRoomId: testRoomId,
      customerNotes: 'Looking forward to hearing about your horse training routines!',
    });

    // Completed past call
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 3);

    await Booking.create({
      bookingId: 'SR-2026-6190',
      customer: customerUser._id,
      host: hostUser._id,
      serviceType: 'video_call',
      scheduledDate: yesterday,
      startTime: '19:00',
      endTime: '19:15',
      durationMinutes: 15,
      priceAmount: 65,
      creditsUsed: 65,
      paymentStatus: 'paid',
      bookingStatus: 'completed',
      meetingRoomId: 'room-past-6190',
      callStartedAt: yesterday,
      callEndedAt: new Date(yesterday.getTime() + 15 * 60000),
      callDurationActualSeconds: 900,
    });

    // 8. Create Testimonials & Reviews
    await Review.create([
      {
        customer: customerUser._id,
        host: hostUser._id,
        customerName: 'Marcus Sterling',
        customerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
        rating: 5,
        serviceType: '15 Min Private Video Call',
        comment: 'Sierra is pure magic. Down to earth, witty, and so authentic. The video stream was flawless and she made the entire 15 minutes feel like the best part of my week. Already booked my next session!',
        isPublic: true,
        isFeatured: true,
      },
      {
        customer: customerUser._id,
        host: hostUser._id,
        customerName: 'David K., Austin TX',
        customerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
        rating: 5,
        serviceType: '30 Min Private Video Call',
        comment: 'I was blown away by how natural and engaging Sierra is. No pretenses, just honest Western hospitality and genuine connection. Worth every single credit.',
        isPublic: true,
        isFeatured: true,
      },
      {
        customer: customerUser._id,
        host: hostUser._id,
        customerName: 'Harrison P., Denver CO',
        customerAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=400',
        rating: 5,
        serviceType: 'Live Campfire Stream',
        comment: 'The live campfire chat is incredible! Sierra played acoustic guitar, read my comment out loud, and the Western vibe is something you cannot find anywhere else on the web.',
        isPublic: true,
        isFeatured: true,
      },
    ]);

    // 9. Host Availability Slots (Monday to Sunday)
    for (let day = 0; day <= 6; day++) {
      await Availability.create({
        host: hostUser._id,
        dayOfWeek: day,
        isAvailable: true,
        timeSlots: [
          { slotId: `slot-${day}-1`, startTime: '14:00', endTime: '15:00', isBooked: false },
          { slotId: `slot-${day}-2`, startTime: '16:00', endTime: '17:00', isBooked: false },
          { slotId: `slot-${day}-3`, startTime: '19:00', endTime: '20:00', isBooked: false },
          { slotId: `slot-${day}-4`, startTime: '20:30', endTime: '21:30', isBooked: false },
          { slotId: `slot-${day}-5`, startTime: '22:00', endTime: '23:00', isBooked: false },
        ],
      });
    }

    console.log('[Seed] Database seeded successfully with full Western cowgirl dataset!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]', error);
    process.exit(1);
  }
};

seedDatabase();
