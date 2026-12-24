import mongoose from 'mongoose';
import crypto from 'crypto';
import Booking from '../models/Booking.js';
import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private
export const getBookings = async (req, res, next) => {
  try {
    let list = memoryStore.bookings;
    const isModel = req.user.role === 'model' || req.user.role === 'admin' || req.user.role === 'host';

    if (!isModel) {
      list = list.filter((b) => (
        (b.customer && (b.customer._id === req.user.id || b.customer.id === req.user.id)) ||
        (b.customer && b.customer.email === req.user.email)
      ));
    }

    return res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single booking by ID or Room ID
// @route   GET /api/bookings/:id
// @access  Public / Protected
export const getBookingById = async (req, res, next) => {
  try {
    const id = req.params.id;
    const booking = memoryStore.bookings.find(
      (b) => b._id === id || b.bookingId === id || b.meetingRoomId === id
    );

    if (booking) {
      return res.json({ success: true, data: booking });
    }

    // Default fallback room info
    return res.json({
      success: true,
      data: {
        _id: `bk_${id}`,
        bookingId: `JY-2026-${id.slice(-4).toUpperCase()}`,
        meetingRoomId: id,
        customer: { _id: req.user ? req.user.id : 'usr_client_1', name: req.user ? req.user.name : 'Client' },
        host: { _id: 'usr_jazz_model', name: 'Jazz', age: 20 },
        durationMinutes: 5,
        priceAmount: 400,
        bookingStatus: 'Confirmed',
        paymentStatus: 'Payment Received',
        scheduledDate: new Date(),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 1: Create Booking (Sets status: 'Pending Payment')
// @route   POST /api/bookings
// @access  Private (Client)
export const createBooking = async (req, res, next) => {
  try {
    const {
      serviceType = 'voice_call',
      serviceName = 'Voice Call',
      durationMinutes = 5,
      priceAmount,
      includeAddon = false,
      scheduledDate,
      customerNotes = '',
    } = req.body;

    const duration = Number(durationMinutes) || 5;
    const addonPrice = includeAddon ? Number(memoryStore.services.find((s) => s.type === 'addon')?.price || 0) : 0;
    const finalPrice = (Number(priceAmount) || 200) + addonPrice;

    const bookingId = `JY-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const meetingRoomId = `jazz-room-${crypto.randomBytes(4).toString('hex')}`;

    const newBooking = {
      _id: `bk_${Date.now()}`,
      bookingId,
      customer: {
        _id: req.user ? req.user.id : 'usr_client_1',
        name: req.user ? req.user.name : 'Client',
        email: req.user ? req.user.email : 'client@platform.com',
        phone: req.user ? req.user.phone : '+91 98765 00000',
        avatar: req.user ? req.user.avatar : '',
      },
      host: {
        _id: 'usr_jazz_model',
        name: 'Jazz',
        email: process.env.HOST_EMAIL || 'jayu@gmail.com',
        age: 20,
      },
      serviceType,
      serviceName: `${serviceName}${includeAddon ? ' + Additional Feature (+₹350)' : ''}`,
      durationMinutes: duration,
      priceAmount: finalPrice,
      includeAddon: Boolean(includeAddon),
      bookingStatus: 'Pending Payment',
      paymentStatus: 'Awaiting Payment',
      utrNumber: '',
      screenshotUrl: '',
      meetingRoomId,
      customerNotes,
      scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
      createdAt: new Date(),
    };

    memoryStore.bookings.unshift(newBooking);
    saveMemoryStore();

    return res.status(201).json({
      success: true,
      message: 'Booking created! Please complete UPI payment to proceed.',
      data: newBooking,
      upiDetails: {
        upiId: memoryStore.hostProfile.upiId || 'jazz@upi',
        amount: finalPrice,
        bookingId,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 2: Client submits UPI Payment Proof (Sets status: 'Payment Verification')
// @route   POST /api/bookings/:id/submit-payment
// @access  Private (Client)
export const submitBookingPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { utrNumber, screenshotUrl = '' } = req.body;

    if (!utrNumber || utrNumber.trim().length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid UPI Transaction / UTR reference ID.',
      });
    }

    const booking = memoryStore.bookings.find((b) => b._id === id || b.bookingId === id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    let finalScreenshot = screenshotUrl;
    if (req.file) {
      finalScreenshot = `/uploads/screenshots/${req.file.filename}`;
    } else if (!finalScreenshot) {
      finalScreenshot = 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600';
    }

    booking.utrNumber = utrNumber.trim();
    booking.screenshotUrl = finalScreenshot;
    booking.bookingStatus = 'Payment Verification';
    booking.paymentStatus = 'Verification Pending';
    booking.submittedAt = new Date();

    // Create payment record in ledger
    memoryStore.payments.unshift({
      _id: `pay_${Date.now()}`,
      paymentId: `UPI-${Date.now().toString().slice(-4)}`,
      bookingId: booking.bookingId,
      customer: booking.customer,
      amount: booking.priceAmount,
      serviceName: booking.serviceName,
      gateway: 'upi_manual',
      status: 'pending_verification',
      upiIdUsed: memoryStore.hostProfile.upiId || 'jazz@upi',
      utrNumber: booking.utrNumber,
      screenshotUrl: booking.screenshotUrl,
      createdAt: new Date(),
    });

    saveMemoryStore();

    return res.json({
      success: true,
      message: 'Payment screenshot submitted! Jazz will verify your receipt shortly.',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 3: Jazz manually approves or rejects payment (Sets status: 'Confirmed' or 'Cancelled')
// @route   POST /api/bookings/:id/verify-payment
// @access  Private (Model / Jazz only)
export const verifyBookingPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'approve' or 'reject'

    const booking = memoryStore.bookings.find((b) => b._id === id || b.bookingId === id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (action === 'approve') {
      booking.bookingStatus = 'Confirmed';
      booking.paymentStatus = 'Payment Received';
      booking.verifiedAt = new Date();

      // Update payment record in ledger
      const payment = memoryStore.payments.find((p) => p.bookingId === booking.bookingId);
      if (payment) {
        payment.status = 'captured';
      }

      saveMemoryStore();

      return res.json({
        success: true,
        message: 'Payment verified and booking confirmed! Consultation room is now open.',
        data: booking,
      });
    } else {
      booking.bookingStatus = 'Cancelled';
      booking.paymentStatus = 'Payment Rejected';

      const payment = memoryStore.payments.find((p) => p.bookingId === booking.bookingId);
      if (payment) {
        payment.status = 'rejected';
      }

      saveMemoryStore();

      return res.json({
        success: true,
        message: 'Payment rejected. Booking marked as cancelled.',
        data: booking,
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel booking
// @route   POST /api/bookings/:id/cancel
// @access  Private
export const cancelBooking = async (req, res, next) => {
  try {
    const booking = memoryStore.bookings.find((b) => b._id === req.params.id || b.bookingId === req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.bookingStatus = 'Cancelled';
    saveMemoryStore();
    return res.json({ success: true, message: 'Booking has been cancelled.', data: booking });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark session as Completed
// @route   POST /api/bookings/:id/end-call
// @access  Private
export const endCallSession = async (req, res, next) => {
  try {
    const booking = memoryStore.bookings.find(
      (b) => b._id === req.params.id || b.bookingId === req.params.id || b.meetingRoomId === req.params.id
    );

    if (booking) {
      booking.bookingStatus = 'Completed';
      saveMemoryStore();
    }

    return res.json({
      success: true,
      message: 'Consultation session completed successfully.',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};
