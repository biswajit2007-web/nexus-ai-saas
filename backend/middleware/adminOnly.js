'use strict';

/**
 * Admin-Only Middleware
 * Must be used AFTER authenticateToken
 * Restricts route access to users with role === 'admin'
 */
function adminOnly(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Unauthenticated.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Administrator access required.',
    });
  }
  next();
}

module.exports = { adminOnly };
