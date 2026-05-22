/**
 * src/models/streamModel.js
 *
 * Stream records are stored in Redis hashes.
 * Key pattern:  stream:{streamKey}
 * Index:        streams:user:{userId}  → SET of streamKeys
 * Active index: streams:active         → SET of streamKeys
 */
const { getRedis } = require('../config/redis');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const logger = require('../utils/logger');

const KEY_LEN     = parseInt(process.env.STREAM_KEY_LENGTH) || 32;
const TTL_OFFLINE = 60 * 60 * 24 * 7;   // keep offline streams 7 days
const TTL_ACTIVE  = 60 * 60 * 6;         // refresh every publish

const StreamModel = {
  /** Generate a cryptographically random stream key */
  generateKey() {
    return crypto.randomBytes(KEY_LEN).toString('hex');
  },

  async create({ userId, title, description = '' }) {
    const redis = getRedis();
    const streamKey = StreamModel.generateKey();
    const id = uuidv4();

    const stream = {
      id,
      streamKey,
      userId,
      title:       title || 'Untitled stream',
      description,
      status:      'offline',
      viewerCount: 0,
      createdAt:   new Date().toISOString(),
      startedAt:   '',
      endedAt:     '',
    };

    const redisKey = `stream:${streamKey}`;
    await redis.hset(redisKey, stream);
    await redis.expire(redisKey, TTL_OFFLINE);
    await redis.sadd(`streams:user:${userId}`, streamKey);

    logger.info(`Stream created  key=${streamKey}  user=${userId}`);
    return stream;
  },

  async findByKey(streamKey) {
    const redis = getRedis();
    const data  = await redis.hgetall(`stream:${streamKey}`);
    if (!data || !data.id) return null;
    return { ...data, viewerCount: parseInt(data.viewerCount) || 0 };
  },

  async findByUser(userId) {
    const redis = getRedis();
    const keys  = await redis.smembers(`streams:user:${userId}`);
    const streams = await Promise.all(keys.map((k) => StreamModel.findByKey(k)));
    return streams.filter(Boolean);
  },

  async setLive(streamKey) {
    const redis = getRedis();
    const k = `stream:${streamKey}`;
    await redis.hset(k, { status: 'live', startedAt: new Date().toISOString(), endedAt: '' });
    await redis.expire(k, TTL_ACTIVE);
    await redis.sadd('streams:active', streamKey);
    logger.info(`Stream LIVE  key=${streamKey}`);
  },

  async setOffline(streamKey) {
    const redis = getRedis();
    const k = `stream:${streamKey}`;
    await redis.hset(k, { status: 'offline', endedAt: new Date().toISOString(), viewerCount: 0 });
    await redis.expire(k, TTL_OFFLINE);
    await redis.srem('streams:active', streamKey);
    logger.info(`Stream OFFLINE  key=${streamKey}`);
  },

  async listActive() {
    const redis = getRedis();
    const keys  = await redis.smembers('streams:active');
    const streams = await Promise.all(keys.map((k) => StreamModel.findByKey(k)));
    return streams.filter(Boolean);
  },

  async incrementViewers(streamKey) {
    const redis = getRedis();
    const count = await redis.hincrby(`stream:${streamKey}`, 'viewerCount', 1);
    return count;
  },

  async decrementViewers(streamKey) {
    const redis = getRedis();
    const count = await redis.hincrby(`stream:${streamKey}`, 'viewerCount', -1);
    return Math.max(count, 0);
  },

  async delete(streamKey, userId) {
    const redis = getRedis();
    await redis.del(`stream:${streamKey}`);
    await redis.srem(`streams:user:${userId}`, streamKey);
    await redis.srem('streams:active', streamKey);
  },
};

module.exports = StreamModel;
