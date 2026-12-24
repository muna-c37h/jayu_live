import mongoose from 'mongoose';
import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';
import { buildHostInboxList } from '../sockets/chatSocket.js';

// @desc    Get Jayu Model / Admin Dashboard summary & metrics
export const getHostDashboard = async (req, res, next) => {
  try {
    const allBookings = memoryStore.bookings || [];
    const allPayments = memoryStore.payments || [];
    const allUsers = memoryStore.users || [];

    const totalClients = allUsers.filter((u) => u.role === 'client' || u.role === 'customer').length;
    const totalBookings = allBookings.length;
    const pendingPayments = allBookings.filter(
      (b) => b.bookingStatus === 'Payment Verification' || b.bookingStatus === 'Pending Payment'
    ).length;
    const confirmedBookings = allBookings.filter((b) => b.bookingStatus === 'Confirmed').length;
    const completedConsultations = allBookings.filter((b) => b.bookingStatus === 'Completed').length;

    const totalVerifiedRevenue = allPayments
      .filter((p) => p.status === 'captured' || p.status === 'approved')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const pendingPaymentList = allBookings.filter(
      (b) => b.bookingStatus === 'Payment Verification' || b.bookingStatus === 'Pending Payment'
    );
    const confirmedList = allBookings.filter((b) => b.bookingStatus === 'Confirmed');
    const completedList = allBookings.filter((b) => b.bookingStatus === 'Completed');

    res.json({
      success: true,
      data: {
        profile: memoryStore.hostProfile,
        stats: {
          totalClients,
          totalBookings,
          pendingPayments,
          confirmedBookings,
          completedConsultations,
          totalVerifiedRevenue,
        },
        services: memoryStore.services,
        pendingPaymentList,
        confirmedList,
        completedList,
        recentBookings: allBookings.slice(0, 10),
        recentPayments: allPayments.slice(0, 10),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Public Host Profile
export const getHostProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: memoryStore.hostProfile,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Host Profile Details, Bio, Hero Image, & UPI ID / QR Scanner
export const updateHostProfile = async (req, res, next) => {
  try {
    const {
      upiId,
      isAvailableForCalls,
      name,
      stageName,
      age,
      location,
      bio,
      tagline,
      heroImage,
      avatar,
      upiQrImage,
    } = req.body;

    if (upiId !== undefined) memoryStore.hostProfile.upiId = upiId.trim();
    if (name !== undefined && name.trim()) memoryStore.hostProfile.name = name.trim();
    if (stageName !== undefined && stageName.trim()) memoryStore.hostProfile.stageName = stageName.trim();
    if (age !== undefined && age !== '') memoryStore.hostProfile.age = Number(age) || memoryStore.hostProfile.age;
    if (location !== undefined) memoryStore.hostProfile.location = location.trim();
    if (bio !== undefined) memoryStore.hostProfile.bio = bio.trim();
    if (tagline !== undefined) memoryStore.hostProfile.tagline = tagline.trim();
    if (isAvailableForCalls !== undefined) {
      memoryStore.hostProfile.isAvailableForCalls = Boolean(
        isAvailableForCalls === true || isAvailableForCalls === 'true'
      );
    }

    // Handle single or multi-field uploads (saved to uploads/screenshots)
    const qrFile = req.files?.qrScanner?.[0] || (req.file && req.file.fieldname === 'qrScanner' ? req.file : null);
    const heroFile = req.files?.heroImageFile?.[0] || (req.file && req.file.fieldname === 'heroImageFile' ? req.file : null);

    if (qrFile) {
      memoryStore.hostProfile.upiQrImage = `/uploads/screenshots/${qrFile.filename}`;
    } else if (upiQrImage !== undefined) {
      memoryStore.hostProfile.upiQrImage = upiQrImage;
    }

    if (heroFile) {
      memoryStore.hostProfile.heroImage = `/uploads/screenshots/${heroFile.filename}`;
    } else if (heroImage !== undefined && heroImage.trim()) {
      memoryStore.hostProfile.heroImage = heroImage.trim();
    }

    if (avatar !== undefined && avatar.trim()) {
      memoryStore.hostProfile.avatar = avatar.trim();
    }

    saveMemoryStore();

    res.json({
      success: true,
      message: 'Website profile & settings updated successfully!',
      data: memoryStore.hostProfile,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Availability
export const getAvailability = async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: {
        isAvailableForCalls: memoryStore.hostProfile.isAvailableForCalls !== false,
        onlineStatus: 'online',
        weeklyHours: '10:00 AM - 12:00 AM IST',
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Availability
export const updateAvailability = async (req, res, next) => {
  try {
    const { isAvailableForCalls } = req.body;
    if (isAvailableForCalls !== undefined) {
      memoryStore.hostProfile.isAvailableForCalls = Boolean(isAvailableForCalls);
      saveMemoryStore();
    }
    res.json({
      success: true,
      message: 'Availability updated',
      data: { isAvailableForCalls: memoryStore.hostProfile.isAvailableForCalls },
    });
  } catch (error) {
    next(error);
  }
};


// @desc    Get Gallery Images
export const getGallery = async (req, res, next) => {
  try {
    const images = memoryStore.hostProfile.galleryImages || [];
    return res.json({ success: true, count: images.length, data: images });
  } catch (error) {
    next(error);
  }
};

// @desc    Jayu Adds / Uploads Gallery Photo
export const addGalleryImage = async (req, res, next) => {
  try {
    const { caption = '', category = 'portrait', url = '' } = req.body;
    let finalUrl = url;

    if (req.file) {
      finalUrl = `/uploads/screenshots/${req.file.filename}`;
    }

    if (!finalUrl) {
      return res.status(400).json({ success: false, message: 'Please provide an image file or URL.' });
    }

    const newImage = {
      _id: `img_${Date.now()}`,
      url: finalUrl,
      caption: caption.trim() || 'Jayu (Age 20)',
      category: category.toLowerCase(),
      likes: 0,
      createdAt: new Date(),
    };

    if (!memoryStore.hostProfile.galleryImages) {
      memoryStore.hostProfile.galleryImages = [];
    }

    memoryStore.hostProfile.galleryImages.unshift(newImage);
    saveMemoryStore();

    return res.status(201).json({
      success: true,
      message: 'Photo added to gallery successfully!',
      data: newImage,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Jayu Updates Gallery Photo Caption / Category
export const updateGalleryImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;
    const { caption, category } = req.body;
    const img = memoryStore.hostProfile.galleryImages?.find(
      (i) => i._id === imageId || i.id === imageId
    );
    if (!img) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }
    if (caption !== undefined) img.caption = caption.trim();
    if (category !== undefined) img.category = category.toLowerCase();
    saveMemoryStore();
    return res.json({ success: true, message: 'Photo updated!', data: img });
  } catch (error) {
    next(error);
  }
};

// @desc    Jayu Deletes Gallery Photo
export const deleteGalleryImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;
    if (memoryStore.hostProfile.galleryImages) {
      memoryStore.hostProfile.galleryImages = memoryStore.hostProfile.galleryImages.filter(
        (img) => img._id !== imageId && img.id !== imageId
      );
      saveMemoryStore();
    }
    return res.json({ success: true, message: 'Photo removed from gallery.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all private message conversations for Host inbox
export const getHostMessages = async (req, res, next) => {
  try {
    const conversations = buildHostInboxList();
    const unreadTotal = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    return res.json({
      success: true,
      count: conversations.length,
      unreadTotal,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Like Gallery Photo
export const likeGalleryImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;
    const img = memoryStore.hostProfile.galleryImages?.find(
      (i) => i._id === imageId || i.id === imageId
    );
    if (img) {
      img.likes = (img.likes || 0) + 1;
      saveMemoryStore();
      return res.json({ success: true, likes: img.likes });
    }
    return res.status(404).json({ success: false, message: 'Image not found' });
  } catch (error) {
    next(error);
  }
};
