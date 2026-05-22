/**
 * src/utils/logger.js
 * Minimal structured logger.  Swap for Winston / Pino in production.
 */

const LEVELS = { error: 0, warn: 1, info: 2, http: 3, debug: 4 };
const CURRENT = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

function log(level, ...args) {
  if (LEVELS[level] > LEVELS[CURRENT]) return;
  const ts   = new Date().toISOString();
  const line = args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : a)).join(' ');
  const label = level.toUpperCase().padEnd(5);
  // eslint-disable-next-line no-console
  console[level === 'error' ? 'error' : 'log'](`[${ts}] ${label} ${line}`);
}

const logger = {
  error: (...a) => log('error', ...a),
  warn:  (...a) => log('warn',  ...a),
  info:  (...a) => log('info',  ...a),
  http:  (...a) => log('http',  ...a),
  debug: (...a) => log('debug', ...a),
};

module.exports = logger;
