/**
 * src/middleware/authMiddleware.js
 * Validates Bearer JWT on protected routes
 */
const jwt    = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const logger = require('../utils/logger');

/**
 * Attach decoded user to req.user.
 * Returns 401 if token is missing / invalid / expired.
 */
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = header.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Optionally re-fetch user to ensure they still exist
    const user = await UserModel.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = UserModel._safe(user);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    logger.error('Auth middleware error:', err);
    next(err);
  }
}

/** Require admin role (must come after authenticate) */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { authenticate, requireAdmin };
