import AuditLog from '../models/AuditLog.js';

export const logAuditEvent = async ({
  action,
  category = 'system',
  req,
  actor,
  targetModel,
  targetId,
  details = {},
}) => {
  try {
    const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '') : '';
    const userAgent = req ? req.headers['user-agent'] || '' : '';
    const user = actor || (req && req.user);

    await AuditLog.create({
      action,
      category,
      actor: user ? user._id : undefined,
      actorEmail: user ? user.email : 'system',
      actorRole: user ? user.role : 'system',
      targetModel,
      targetId,
      ipAddress,
      userAgent,
      details,
    });
  } catch (error) {
    console.error('[Audit Log Error]', error.message);
  }
};
