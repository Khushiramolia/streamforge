/**
 * src/models/userModel.js
 *
 * Simple in-memory store.  Replace with Mongoose / Sequelize for production.
 * The interface (create / findByEmail / findById) stays the same.
 */
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const users = new Map();   // id → user object

const SALT_ROUNDS = 12;

const UserModel = {
  /**
   * Create a new user.
   * @param {string} email
   * @param {string} password  – plain text; we hash it here
   * @param {string} [role]    – 'user' | 'admin'
   */
  async create({ email, password, role = 'user' }) {
    if (await UserModel.findByEmail(email)) {
      throw new Error('EMAIL_TAKEN');
    }
    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user = {
      id:           uuidv4(),
      email:        email.toLowerCase().trim(),
      passwordHash: hashed,
      role,
      createdAt:    new Date().toISOString(),
    };
    users.set(user.id, user);
    return UserModel._safe(user);
  },

  async findByEmail(email) {
    const lower = email.toLowerCase().trim();
    for (const u of users.values()) {
      if (u.email === lower) return u;
    }
    return null;
  },

  async findById(id) {
    return users.get(id) || null;
  },

  async verifyPassword(plain, hash) {
    return bcrypt.compare(plain, hash);
  },

  /** Strip password hash before returning to callers */
  _safe(user) {
    const { passwordHash, ...safe } = user;
    return safe;
  },
};

module.exports = UserModel;
