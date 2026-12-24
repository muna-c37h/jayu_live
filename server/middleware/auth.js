import mongoose from 'mongoose';
import User from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';
import { memoryStore } from '../config/memoryStore.js';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route. Please log in.',
    });
  }

  try {
    const decoded = verifyToken(token);

    let user;
    if (mongoose.connection.readyState === 1) {
      user = await User.findById(decoded.id).select('-password');
    } else {
      user = memoryStore.users.find(
        (u) => (u._id === decoded.id || u.id === decoded.id)
      );
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.',
      });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact customer support.',
      });
    }

    req.user = {
      _id: user._id || user.id,
      id: user._id || user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
    };
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(403).json({
        success: false,
        message: 'User is not authorized to access this resource.',
      });
    }

    // Role mapping: 'model' has full admin/host access; 'client' maps to customer
    const userRole = req.user.role;
    const isModelOrAdmin = userRole === 'model' || userRole === 'admin' || userRole === 'host';
    const isAuthorized =
      roles.includes(userRole) ||
      (isModelOrAdmin && (roles.includes('model') || roles.includes('admin') || roles.includes('host'))) ||
      (userRole === 'client' && roles.includes('customer'));

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: `User role '${userRole}' is not authorized to access this resource.`,
      });
    }
    next();
  };
};
