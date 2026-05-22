/**
 * src/controllers/authController.js
 * register / login handlers
 */
const jwt       = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const logger    = require('../utils/logger');

function signToken(userId) {
  return jwt.sign(
    { sub: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * POST /api/v1/auth/register
 * Body: { email, password }
 */
async function register(req, res, next) {
  try {
    const { email, password } = req.body;
    const user  = await UserModel.create({ email, password });
    const token = signToken(user.id);

    logger.info(`New user registered: ${user.email}`);
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.message === 'EMAIL_TAKEN') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    next(err);
  }
}

/**
 * POST /api/v1/auth/login
 * Body: { email, password }
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await UserModel.findByEmail(email);

    if (!user || !(await UserModel.verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken(user.id);
    logger.info(`User logged in: ${user.email}`);
    res.json({ user: UserModel._safe(user), token });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/auth/me   (protected)
 */
async function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
