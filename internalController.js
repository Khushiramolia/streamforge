/**
 * src/controllers/internalController.js
 *
 * These endpoints are called by NGINX RTMP on_publish / on_done hooks.
 * They must ONLY be reachable from within the Docker network.
 * Return HTTP 200 to allow the stream, non-200 to reject it.
 */
const StreamModel = require('../models/streamModel');
const { broadcastViewerCount } = require('../services/wsService');
const logger = require('../utils/logger');

/**
 * POST /internal/stream/on_publish
 * Called by NGINX when a streamer starts pushing RTMP.
 * NGINX passes: name (stream key), addr (publisher IP), etc.
 */
async function onPublish(req, res) {
  // NGINX sends form-encoded body
  const streamKey = req.body.name || req.query.name;
  logger.info(`on_publish  key=${streamKey}  ip=${req.body.addr}`);

  if (!streamKey) {
    return res.status(400).send('Missing stream key');
  }

  const stream = await StreamModel.findByKey(streamKey);
  if (!stream) {
    logger.warn(`on_publish REJECTED – unknown key=${streamKey}`);
    return res.status(403).send('Invalid stream key');
  }

  await StreamModel.setLive(streamKey);
  broadcastViewerCount(streamKey, 0);

  res.status(200).send('OK');
}

/**
 * POST /internal/stream/on_done
 * Called by NGINX when a streamer disconnects.
 */
async function onDone(req, res) {
  const streamKey = req.body.name || req.query.name;
  logger.info(`on_done  key=${streamKey}`);

  if (streamKey) {
    await StreamModel.setOffline(streamKey);
    broadcastViewerCount(streamKey, 0);
  }

  res.status(200).send('OK');
}

module.exports = { onPublish, onDone };
