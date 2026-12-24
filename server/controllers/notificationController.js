import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get user notifications
export const getNotifications = async (req, res, next) => {
  try {
    const list = memoryStore.notifications.filter((n) => n.recipient === req.user.id || n.recipient === 'all' || !n.recipient);
    const unreadCount = list.filter((n) => !n.isRead).length;

    res.json({
      success: true,
      unreadCount,
      data: list.length > 0 ? list : memoryStore.notifications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark notification as read
export const markAsRead = async (req, res, next) => {
  try {
    const n = memoryStore.notifications.find((notif) => notif._id === req.params.id);
    if (n) {
      n.isRead = true;
      saveMemoryStore();
    }
    res.json({ success: true, message: 'Marked as read' });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
export const markAllAsRead = async (req, res, next) => {
  try {
    memoryStore.notifications.forEach((n) => (n.isRead = true));
    saveMemoryStore();
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};
