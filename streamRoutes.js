/**
 * src/routes/streamRoutes.js
 */
const router = require('express').Router();
const { body } = require('express-validator');
const {
  createStream, listMyStreams, listActiveStreams, getStream, deleteStream,
} = require('../controllers/streamController');
const { authenticate } = require('../middleware/authMiddleware');
const { validate }     = require('../middleware/validateMiddleware');

// ── Public ─────────────────────────────────────────────────────────────────
// GET /api/v1/streams/active
router.get('/active', listActiveStreams);

// GET /api/v1/streams/:streamKey
router.get('/:streamKey', getStream);

// ── Protected ──────────────────────────────────────────────────────────────
router.use(authenticate);

// POST /api/v1/streams
router.post(
  '/',
  [body('title').trim().notEmpty().withMessage('Title required'), validate],
  createStream,
);

// GET /api/v1/streams  (my streams)
router.get('/', listMyStreams);

// DELETE /api/v1/streams/:streamKey
router.delete('/:streamKey', deleteStream);

module.exports = router;
