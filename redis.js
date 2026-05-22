/**
 * src/config/redis.js
 * ioredis client initialisation & helpers
 */
const Redis  = require('ioredis');
const logger = require('../utils/logger');

let client;

async function initRedis() {
  client = new Redis({
    host:     process.env.REDIS_HOST     || 'localhost',
    port:     parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    lazyConnect: true,
    retryStrategy: (times) => Math.min(times * 100, 3000),
  });

  client.on('connect',      () => logger.info('✅  Redis connected'));
  client.on('reconnecting', () => logger.warn('⚠️   Redis reconnecting…'));
  client.on('error',        (e) => logger.error('Redis error:', e.message));

  await client.connect();
  return client;
}

function getRedis() {
  if (!client) throw new Error('Redis not initialised – call initRedis() first');
  return client;
}

module.exports = { initRedis, getRedis };
