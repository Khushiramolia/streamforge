/**
 * src/services/wsService.js
 *
 * WebSocket server that:
 *  1. Lets viewers subscribe to a stream key
 *  2. Broadcasts live viewer counts to all subscribers
 *  3. Increments / decrements Redis viewer counter on connect/disconnect
 */
const WebSocket = require('ws');
const StreamModel = require('../models/streamModel');
const logger = require('../utils/logger');

/** streamKey → Set<ws> */
const rooms = new Map();

let wss;

function initWsServer(httpServer) {
  wss = new WebSocket.Server({ server: httpServer, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    // Expect ?streamKey=<key> in the upgrade URL
    const url = new URL(req.url, `http://${req.headers.host}`);
    const streamKey = url.searchParams.get('streamKey');

    if (!streamKey) {
      ws.close(4001, 'streamKey required');
      return;
    }

    const stream = await StreamModel.findByKey(streamKey);
    if (!stream) {
      ws.close(4004, 'Stream not found');
      return;
    }

    // Join room
    if (!rooms.has(streamKey)) rooms.set(streamKey, new Set());
    rooms.get(streamKey).add(ws);

    const count = await StreamModel.incrementViewers(streamKey);
    broadcastViewerCount(streamKey, count);
    logger.info(`WS joined  key=${streamKey}  viewers=${count}`);

    // Send initial state
    ws.send(JSON.stringify({ type: 'init', streamKey, status: stream.status, viewerCount: count }));

    ws.on('close', async () => {
      if (rooms.has(streamKey)) {
        rooms.get(streamKey).delete(ws);
        if (rooms.get(streamKey).size === 0) rooms.delete(streamKey);
      }
      const newCount = await StreamModel.decrementViewers(streamKey);
      broadcastViewerCount(streamKey, newCount);
      logger.info(`WS left  key=${streamKey}  viewers=${newCount}`);
    });

    ws.on('error', (err) => logger.error('WS error:', err.message));
  });

  logger.info('WebSocket server initialised on /ws');
}

function broadcastViewerCount(streamKey, count) {
  const room = rooms.get(streamKey);
  if (!room || room.size === 0) return;
  const msg = JSON.stringify({ type: 'viewerCount', streamKey, count });
  for (const client of room) {
    if (client.readyState === WebSocket.OPEN) client.send(msg);
  }
}

module.exports = { initWsServer, broadcastViewerCount };
