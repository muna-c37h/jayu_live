import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get user profile
export const getProfile = async (req, res, next) => {
  try {
    const user = memoryStore.users.find((u) => u._id === req.user.id || u.id === req.user.id);
    const wallet = memoryStore.wallets.find((w) => w.user === req.user.id);
    res.json({
      success: true,
      data: {
        id: user ? (user._id || user.id) : req.user.id,
        name: user ? user.name : req.user.name,
        email: user ? user.email : req.user.email,
        phone: user ? user.phone : req.user.phone,
        role: user ? user.role : req.user.role,
        avatar: user ? user.avatar : req.user.avatar,
        bio: user ? user.bio : '',
        walletBalance: wallet ? wallet.balanceCredits : 120,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
export const updateProfile = async (req, res, next) => {
  try {
    const user = memoryStore.users.find((u) => u._id === req.user.id || u.id === req.user.id);
    if (user) {
      if (req.body.name) user.name = req.body.name;
      if (req.body.phone) user.phone = req.body.phone;
      if (req.body.bio) user.bio = req.body.bio;
      if (req.body.avatar) user.avatar = req.body.avatar;
      saveMemoryStore();
    }
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user || req.user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user account
export const deleteAccount = async (req, res, next) => {
  try {
    memoryStore.users = memoryStore.users.filter((u) => u._id !== req.user.id && u.id !== req.user.id);
    saveMemoryStore();
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get public host profile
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
