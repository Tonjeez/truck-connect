const Notification = require('../models/Notification');
const socketUtil = require('./socket');

const createNotification = async ({ user, type, message, relatedJob }) => {
  let notification = await Notification.create({ user, type, message, relatedJob });
  
  try {
    notification = await notification.populate('relatedJob');
    const unreadCount = await Notification.countDocuments({ user, read: false });
    
    const io = socketUtil.getIO();
    io.to(`user:${user}`).emit('notification', notification);
    io.to(`user:${user}`).emit('unread-count', unreadCount);
  } catch (error) {
    console.error('Socket.io error during notification emission:', error.message);
  }
};

module.exports = createNotification;
