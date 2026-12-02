import { nowIso } from '../db/database.js';
const toUser = (row) =>
  row && {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };

export class SqliteUserRepository {
  #db;

  constructor(db) {
    this.#db = db;
  }

  async findById(id) {
    return toUser(this.#db.prepare('SELECT * FROM users WHERE id = ?').get(id)) ?? null;
  }

  async findByEmailWithPassword(email) {
    const row = this.#db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    return row ? { ...toUser(row), passwordHash: row.password_hash } : null;
  }

  async existsByEmail(email) {
    return Boolean(this.#db.prepare('SELECT 1 FROM users WHERE email = ?').get(email));
  }

  async create({ name, email, passwordHash, role = 'user' }) {
    const { lastInsertRowid } = this.#db
      .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, passwordHash, role, nowIso());
    return this.findById(Number(lastInsertRowid));
  }
}