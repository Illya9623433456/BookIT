import { nowIso } from '../db/database.js';

const toEvent = (row) =>
  row && {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    location: row.location,
    startsAt: row.starts_at,
    totalSeats: row.total_seats,
    availableSeats: row.available_seats,
    imageUrl: row.image_updated_at ? `/api/events/${row.id}/image?v=${Date.parse(row.image_updated_at).toString(36)}` : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

const SELECT_EVENT = `
  SELECT e.*, i.updated_at AS image_updated_at
  FROM events e LEFT JOIN event_images i ON i.event_id = e.id`;

const UPDATABLE_COLUMNS = {
  title: 'title',
  description: 'description',
  category: 'category',
  location: 'location',
  startsAt: 'starts_at',
  totalSeats: 'total_seats',
  availableSeats: 'available_seats',
};

export class SqliteEventRepository {
  #db;

  constructor(db) {
    this.#db = db;
  }

  async findAll({ search, category, from, offset = 0, limit = 10 } = {}) {
    const conditions = [];
    const params = {};

    if (search) {
      conditions.push('(lower(title) LIKE :search OR lower(location) LIKE :search)');
      params.search = `%${search.toLowerCase()}%`;
    }
    if (category) {
      conditions.push('category = :category');
      params.category = category;
    }
    if (from) {
      conditions.push('starts_at >= :from');
      params.from = from;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { total } = this.#db.prepare(`SELECT COUNT(*) AS total FROM events ${where}`).get(params);
    const rows = this.#db
      .prepare(`${SELECT_EVENT} ${where} ORDER BY starts_at ASC LIMIT :limit OFFSET :offset`)
      .all({ ...params, limit, offset });

    return { items: rows.map(toEvent), total };
  }

  async findById(id) {
    return toEvent(this.#db.prepare(`${SELECT_EVENT} WHERE e.id = ?`).get(id)) ?? null;
  }

  async create(data) {
    const now = nowIso();
    const { lastInsertRowid } = this.#db
      .prepare(
        `INSERT INTO events (title, description, category, location, starts_at, total_seats, available_seats, created_at, updated_at)
         VALUES (:title, :description, :category, :location, :startsAt, :totalSeats, :totalSeats, :now, :now)`
      )
      .run({ description: '', ...data, now });
    return this.findById(Number(lastInsertRowid));
  }

  async update(id, changes) {
    const entries = Object.entries(changes).filter(([key]) => key in UPDATABLE_COLUMNS);
    if (entries.length > 0) {
      const setClause = entries.map(([key]) => `${UPDATABLE_COLUMNS[key]} = :${key}`).join(', ');
      this.#db
        .prepare(`UPDATE events SET ${setClause}, updated_at = :now WHERE id = :id`)
        .run({ ...Object.fromEntries(entries), now: nowIso(), id });
    }
    return this.findById(id);
  }

  async delete(id) {
    const { changes } = this.#db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return changes > 0;
  }

  async findImage(id) {
    const row = this.#db.prepare('SELECT mime, data, updated_at FROM event_images WHERE event_id = ?').get(id);
    return row ? { mime: row.mime, data: Buffer.from(row.data), updatedAt: row.updated_at } : null;
  }

  async saveImage(id, { mime, data }) {
    this.#db
      .prepare(
        `INSERT INTO event_images (event_id, mime, data, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (event_id) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at`
      )
      .run(id, mime, data, nowIso());
    return this.findById(id);
  }

  async deleteImage(id) {
    this.#db.prepare('DELETE FROM event_images WHERE event_id = ?').run(id);
    return this.findById(id);
  }

  async count() {
    return this.#db.prepare('SELECT COUNT(*) AS total FROM events').get().total;
  }
}