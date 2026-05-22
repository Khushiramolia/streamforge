/**
 * src/index.js
 * Entry point – boots Express + WebSocket server
 */
require('dotenv').config();

const http   = require('http');
const app    = require('./app');
const logger = require('./utils/logger');
const { initRedis }  = require('./config/redis');
const { initWsServer } = require('./services/wsService');

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  // Connect to Redis before accepting traffic
  await initRedis();

  const server = http.createServer(app);

  // Attach WebSocket server (live viewer counts)
  initWsServer(server);

  server.listen(PORT, () => {
    logger.info(`🚀  Streaming API listening on port ${PORT}`);
    logger.info(`🌍  Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  // Graceful shutdown
  const shutdown = (signal) => {
    logger.info(`${signal} received – shutting down gracefully`);
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
