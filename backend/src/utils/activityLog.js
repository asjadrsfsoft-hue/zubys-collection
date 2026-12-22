const { prisma } = require('../config/db');

async function logAdminActivity({ userId, action, entityType, entityId = null, details = null, req = null }) {
  try {
    await prisma.adminActivityLog.create({
      data: {
        userId: userId || null,
        action,
        entityType,
        entityId: entityId != null ? String(entityId) : null,
        details: details ? JSON.stringify(details) : null,
        ipAddress: req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || null) : null,
      },
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

module.exports = { logAdminActivity };
