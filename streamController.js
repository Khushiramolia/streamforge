/**
 * src/controllers/streamController.js
 * CRUD + status for streams
 */
const StreamModel = require('../models/streamModel');
const { broadcastViewerCount } = require('../services/wsService');
const logger = require('../utils/logger');

const HLS_BASE = `http://${process.env.HLS_HOST || 'localhost'}:${process.env.HLS_PORT || 8080}/hls`;
const RTMP_BASE = `rtmp://${process.env.RTMP_HOST || 'localhost'}:${process.env.RTMP_PORT || 1935}/live`;

/**
 * POST /api/v1/streams
 * Create a new stream + generate stream key
 */
async function createStream(req, res, next) {
  try {
    const { title, description } = req.body;
    const stream = await StreamModel.create({
      userId:      req.user.id,
      title,
      description,
    });

    const maxStreams = parseInt(process.env.MAX_STREAMS_PER_USER) || 5;
    const userStreams = await StreamModel.findByUser(req.user.id);
    if (userStreams.length > maxStreams) {
      return res.status(429).json({ error: `Max ${maxStreams} streams per user` });
    }

    res.status(201).json({
      stream,
      rtmpUrl:  `${RTMP_BASE}/${stream.streamKey}`,
      hlsUrl:   `${HLS_BASE}/${stream.streamKey}/index.m3u8`,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/streams
 * List caller's streams
 */
async function listMyStreams(req, res, next) {
  try {
    const streams = await StreamModel.findByUser(req.user.id);
    res.json({ streams: streams.map(enrichStream) });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/streams/active
 * Public – list all currently live streams
 */
async function listActiveStreams(req, res, next) {
  try {
    const streams = await StreamModel.listActive();
    res.json({ streams: streams.map(enrichStream) });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/streams/:streamKey
 * Get a single stream's status
 */
async function getStream(req, res, next) {
  try {
    const stream = await StreamModel.findByKey(req.params.streamKey);
    if (!stream) return res.status(404).json({ error: 'Stream not found' });
    res.json({ stream: enrichStream(stream) });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/streams/:streamKey
 * Delete a stream (owner only)
 */
async function deleteStream(req, res, next) {
  try {
    const stream = await StreamModel.findByKey(req.params.streamKey);
    if (!stream) return res.status(404).json({ error: 'Stream not found' });
    if (stream.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not your stream' });
    }
    await StreamModel.delete(stream.streamKey, req.user.id);
    res.json({ message: 'Stream deleted' });
  } catch (err) {
    next(err);
  }
}

// ── helpers ────────────────────────────────────────────────────────────────────

function enrichStream(stream) {
  return {
    ...stream,
    rtmpUrl: `${RTMP_BASE}/${stream.streamKey}`,
    hlsUrl:  `${HLS_BASE}/${stream.streamKey}/index.m3u8`,
  };
}

module.exports = { createStream, listMyStreams, listActiveStreams, getStream, deleteStream };
