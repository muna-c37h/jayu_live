import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// Default UPI Settings for Jayu
export const UPI_CONFIG = {
  upiId: process.env.UPI_ID || 'jayu@upi',
  payeeName: process.env.UPI_PAYEE_NAME || 'Jayu',
  bankName: 'UPI (Google Pay / PhonePe / Paytm / BHIM)',
  qrNote: 'Jayu Video Consultation Booking',
  rules: [
    'ONE TIME PAY ONLY',
    'NO EXTRA CHARGES',
    'DIRECT UPI PAYMENT ACCEPTED',
    'AGE: 20 YEARS',
    'MANUAL PAYMENT VERIFICATION BY JAYU',
    'INSTANT CONFIRMATION & SESSION ACCESS ONCE VERIFIED',
    'TIME PASS WALE DIRECT BLOCK',
  ],
};

// Credit Packages in INR for UPI
export const CREDIT_PACKAGES = [
  { id: 'pack_voice_5', credits: 20, priceInr: 200, label: 'Voice Call (5 Min)', bonus: 'Direct Voice Call' },
  { id: 'pack_chat_5', credits: 25, priceInr: 250, label: 'Sex Chat (5 Min)', bonus: 'Private Chat' },
  { id: 'pack_call_10', credits: 40, priceInr: 400, label: 'Voice / Sex Chat (10 Min)', bonus: 'Best Value', isPopular: true },
  { id: 'pack_cum_show', credits: 80, priceInr: 800, label: 'Cum Show (5 Min)', bonus: 'Live Show' },
];

// @desc    Get UPI Details & QR Info
export const getUpiInfo = (req, res) => {
  res.json({
    success: true,
    data: {
      ...UPI_CONFIG,
      upiId: memoryStore.hostProfile.upiId || 'jayu@upi',
      upiQrImage: memoryStore.hostProfile.upiQrImage || '',
      payeeName: memoryStore.hostProfile.name || 'Jayu',
      packages: CREDIT_PACKAGES,
    },
  });
};

// @desc    Get Credit Packages
export const getPackages = (req, res) => {
  res.json({
    success: true,
    data: CREDIT_PACKAGES,
  });
};

// @desc    Submit UPI Payment with Screenshot & UTR Number
export const submitUpiPayment = async (req, res, next) => {
  try {
    const {
      utrNumber,
      amount,
      bookingId = '',
      autoApprove = false,
    } = req.body;

    if (!utrNumber || utrNumber.trim().length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid UPI Reference / UTR Number.',
      });
    }

    let screenshotUrl = '';
    if (req.file) {
      screenshotUrl = `/uploads/screenshots/${req.file.filename}`;
    } else if (req.body.screenshotBase64) {
      screenshotUrl = req.body.screenshotBase64;
    } else {
      screenshotUrl = 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600';
    }

    const paymentAmount = Number(amount) || 200;
    const paymentId = `UPI-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const shouldApprove = Boolean(autoApprove === true || autoApprove === 'true');
    const status = shouldApprove ? 'captured' : 'pending_verification';

    const newPayment = {
      _id: `pay_${Date.now()}`,
      paymentId,
      bookingId,
      customer: {
        _id: req.user ? req.user.id : 'usr_client_1',
        name: req.user ? req.user.name : 'Client',
        email: req.user ? req.user.email : 'client@platform.com',
      },
      amount: paymentAmount,
      serviceName: 'Appointment Consultation',
      gateway: 'upi_manual',
      status,
      upiIdUsed: memoryStore.hostProfile.upiId || 'jayu@upi',
      utrNumber: utrNumber.trim(),
      screenshotUrl,
      createdAt: new Date(),
    };

    memoryStore.payments.unshift(newPayment);

    // If this payment was for a booking, update the booking's status
    if (bookingId) {
      const booking = memoryStore.bookings.find((b) => b.bookingId === bookingId || b._id === bookingId);
      if (booking) {
        booking.utrNumber = utrNumber.trim();
        booking.screenshotUrl = screenshotUrl;
        booking.bookingStatus = shouldApprove ? 'Confirmed' : 'Payment Verification';
        booking.paymentStatus = shouldApprove ? 'Payment Received' : 'Verification Pending';
      }
    }

    saveMemoryStore();

    return res.status(201).json({
      success: true,
      message: shouldApprove
        ? 'Payment verified successfully!'
        : 'UPI receipt submitted! Jayu will verify your payment manually.',
      data: newPayment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Pending UPI Payments for Jayu
export const getPendingUpiPayments = async (req, res, next) => {
  try {
    const pending = memoryStore.payments.filter((p) => p.status === 'pending_verification');
    return res.json({ success: true, count: pending.length, data: pending });
  } catch (error) {
    next(error);
  }
};

// @desc    Jayu Approves UPI Payment
export const approveUpiPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payment = memoryStore.payments.find((p) => p._id === id || p.paymentId === id);

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    payment.status = 'captured';
    payment.verifiedAt = new Date();

    if (payment.bookingId) {
      const booking = memoryStore.bookings.find((b) => b.bookingId === payment.bookingId || b._id === payment.bookingId);
      if (booking) {
        booking.bookingStatus = 'Confirmed';
        booking.paymentStatus = 'Payment Received';
      }
    }

    saveMemoryStore();

    return res.json({
      success: true,
      message: 'Payment verified and approved! Session is now confirmed.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Jayu Rejects UPI Payment
export const rejectUpiPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = 'Invalid reference number or receipt' } = req.body;
    const payment = memoryStore.payments.find((p) => p._id === id || p.paymentId === id);

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    payment.status = 'rejected';
    payment.rejectionReason = reason;

    if (payment.bookingId) {
      const booking = memoryStore.bookings.find((b) => b.bookingId === payment.bookingId || b._id === payment.bookingId);
      if (booking) {
        booking.bookingStatus = 'Cancelled';
        booking.paymentStatus = 'Payment Rejected';
      }
    }

    saveMemoryStore();

    return res.json({
      success: true,
      message: 'Payment rejected. Booking cancelled.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Payment History
export const getPaymentHistory = async (req, res, next) => {
  try {
    let list = memoryStore.payments;
    const isModel = req.user.role === 'model' || req.user.role === 'admin' || req.user.role === 'host';

    if (!isModel) {
      list = list.filter((p) => (
        (p.customer && (p.customer._id === req.user.id || p.customer.id === req.user.id)) ||
        (p.customer && p.customer.email === req.user.email)
      ));
    }

    return res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    next(error);
  }
};
