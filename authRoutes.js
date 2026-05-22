/**
 * src/routes/authRoutes.js
 */
const router = require('express').Router();
const { body } = require('express-validator');
const { register, login, me } = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { validate }     = require('../middleware/validateMiddleware');

const emailRules    = body('email').isEmail().normalizeEmail();
const passwordRules = body('password').isLength({ min: 8 }).withMessage('Min 8 characters');

// POST /api/v1/auth/register
router.post('/register', [emailRules, passwordRules, validate], register);

// POST /api/v1/auth/login
router.post('/login', [emailRules, validate], login);

// GET  /api/v1/auth/me  (protected)
router.get('/me', authenticate, me);

module.exports = router;
