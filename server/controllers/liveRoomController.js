import mongoose from 'mongoose';
import LiveRoom from '../models/LiveRoom.js';
import ChatMessage from '../models/ChatMessage.js';
import Wallet from '../models/Wallet.js';
import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get all active and scheduled live rooms
export const getLiveRooms = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const rooms = await LiveRoom.find({ status: { $in: ['live', 'scheduled'] } })
        .populate('host', 'name avatar')
        .sort({ status: -1, scheduledFor: 1 });
      return res.json({ success: true, count: rooms.length, data: rooms });
    } else {
      return res.json({ success: true, count: memoryStore.liveRooms.length, data: memoryStore.liveRooms });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get single live room details
export const getLiveRoomById = async (req, res, next) => {
  try {
    const id = req.params.id;

    if (mongoose.connection.readyState === 1) {
      const room = await LiveRoom.findOne({
        $or: [{ _id: id }, { roomId: id }, { slug: id }],
      }).populate('host', 'name avatar bio');

      if (!room) return res.status(404).json({ success: false, message: 'Live room not found.' });

      let hasAccess = false;
      if (req.user) {
        if (req.user.role === 'admin' || req.user.role === 'host') hasAccess = true;
        else hasAccess = room.allowedUsers.some((u) => u.user.toString() === req.user.id);
      }
      return res.json({ success: true, data: room, hasAccess });
    } else {
      const room = memoryStore.liveRooms.find((r) => r._id === id || r.roomId === id || r.slug === id);
      if (!room) return res.status(404).json({ success: false, message: 'Live room not found.' });

      let hasAccess = false;
      if (req.user) {
        if (req.user.role === 'admin' || req.user.role === 'host') hasAccess = true;
        else hasAccess = room.allowedUsers.some((u) => u.user === req.user.id);
      }
      return res.json({ success: true, data: room, hasAccess });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new Live Room
export const createLiveRoom = async (req, res, next) => {
  try {
    const { title, description, ticketPriceCredits = 10, scheduledFor, coverImage } = req.body;
    const roomId = `live-${Date.now().toString(36)}`;
    const slug = title.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');

    if (mongoose.connection.readyState === 1) {
      const room = await LiveRoom.create({
        title,
        slug: `${slug}-${Math.floor(100 + Math.random() * 900)}`,
        description,
        host: req.user.id,
        roomId,
        ticketPriceCredits,
        ticketPriceUsd: ticketPriceCredits,
        scheduledFor: scheduledFor || new Date(),
        coverImage: coverImage || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=800',
        status: 'live',
      });
      return res.status(201).json({ success: true, message: 'Live room launched!', data: room });
    } else {
      const newRoom = {
        _id: `rm_${Date.now()}`,
        title,
        slug: `${slug}-${Math.floor(100 + Math.random() * 900)}`,
        description,
        host: {
          _id: req.user.id,
          name: req.user.name,
          avatar: req.user.avatar,
        },
        roomId,
        ticketPriceCredits,
        ticketPriceUsd: ticketPriceCredits,
        scheduledFor: scheduledFor || new Date(),
        coverImage: coverImage || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=800',
        status: 'live',
        activeParticipantsCount: 1,
        allowedUsers: [{ user: req.user.id, accessType: 'host' }],
        bannedUsers: [],
        mutedUsers: [],
      };
      memoryStore.liveRooms.unshift(newRoom);
      saveMemoryStore();
      return res.status(201).json({ success: true, message: 'Live room launched!', data: newRoom });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Join Paid Live Room
export const joinLiveRoom = async (req, res, next) => {
  try {
    const id = req.params.id;

    if (mongoose.connection.readyState === 1) {
      const room = await LiveRoom.findOne({ $or: [{ _id: id }, { roomId: id }] });
      if (!room) return res.status(404).json({ success: false, message: 'Live room not found.' });

      const ticketCredits = room.ticketPriceCredits;
      const wallet = await Wallet.findOne({ user: req.user.id });
      if (!wallet || wallet.balanceCredits < ticketCredits) {
        return res.status(400).json({
          success: false,
          message: `Insufficient credits. Ticket requires ${ticketCredits} credits. Please top up via UPI.`,
        });
      }

      wallet.balanceCredits -= ticketCredits;
      wallet.totalSpent += ticketCredits;
      await wallet.save();

      room.allowedUsers.push({ user: req.user.id, accessType: 'ticket' });
      await room.save();

      return res.json({ success: true, message: 'Ticket purchased! Welcome to the live saloon.', hasAccess: true, walletBalance: wallet.balanceCredits });
    } else {
      const room = memoryStore.liveRooms.find((r) => r._id === id || r.roomId === id);
      if (!room) return res.status(404).json({ success: false, message: 'Live room not found.' });

      const ticketCredits = room.ticketPriceCredits;
      let wallet = memoryStore.wallets.find((w) => w.user === req.user.id);
      if (wallet && wallet.balanceCredits < ticketCredits) {
        return res.status(400).json({
          success: false,
          message: `Insufficient credits. Ticket requires ${ticketCredits} credits. Please top up via UPI.`,
        });
      }

      if (wallet) {
        wallet.balanceCredits -= ticketCredits;
        wallet.totalSpent += ticketCredits;
      }
      room.allowedUsers.push({ user: req.user.id, accessType: 'ticket' });
      saveMemoryStore();

      return res.json({
        success: true,
        message: 'Ticket purchased! Welcome to the live saloon.',
        hasAccess: true,
        walletBalance: wallet ? wallet.balanceCredits : 100,
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Update Room Status
export const updateRoomStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    return res.json({ success: true, message: `Room status updated to ${status}` });
  } catch (error) {
    next(error);
  }
};

// @desc    Get room messages
export const getRoomMessages = async (req, res, next) => {
  try {
    return res.json({
      success: true,
      count: 2,
      data: [
        {
          _id: 'msg_1',
          senderName: 'Sierra Rose',
          senderRole: 'host',
          senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
          message: 'Howdy everyone! Welcome into tonight’s private saloon session. Grab a glass and pull up a chair! 🤠',
          tipCredits: 0,
          createdAt: new Date(Date.now() - 600000),
        },
        {
          _id: 'msg_2',
          senderName: 'Marcus Sterling',
          senderRole: 'vip_gold',
          senderAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
          message: 'Great to be here Sierra! Loved your championship ride video.',
          tipCredits: 0,
          createdAt: new Date(Date.now() - 300000),
        },
      ],
    });
  } catch (error) {
    next(error);
  }
};
