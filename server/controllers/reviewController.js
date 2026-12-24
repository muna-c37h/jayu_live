import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get all public reviews & testimonials
export const getReviews = async (req, res, next) => {
  try {
    res.json({
      success: true,
      count: memoryStore.reviews.length,
      data: memoryStore.reviews,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a review after a private call
export const createReview = async (req, res, next) => {
  try {
    const { rating, comment, serviceType = 'Private Video Call' } = req.body;
    const newReview = {
      _id: `rev_${Date.now()}`,
      customerName: req.user.name,
      customerAvatar: req.user.avatar,
      rating: Number(rating) || 5,
      comment,
      serviceType,
      isPublic: true,
      createdAt: new Date(),
    };
    memoryStore.reviews.unshift(newReview);
    saveMemoryStore();

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback partner! Review published.',
      data: newReview,
    });
  } catch (error) {
    next(error);
  }
};
