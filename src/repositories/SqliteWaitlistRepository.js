import { nowIso, transaction } from '../db/database.js';
import { ConflictError, NotFoundError } from '../errors/AppError.js';

const toEntry = (row) =>
  row && {
    id: row.id,
    eventId: row.event_id,
    seats: row.seats,
    status: row.status,
    position: row.position,
    createdAt: row.created_at,
    event: {
      id: row.event_id,
      title: row.event_title,
      category: row.event_category,
      location: row.event_location,
      startsAt: row.event_starts_at,
    },
  };

const SELECT_ENTRY = `
  SELECT w.*, e.title AS event_title, e.category AS event_category,
         e.location AS event_location, e.starts_at AS event_starts_at,
         (SELECT COUNT(*) FROM waitlist q
           WHERE q.event_id = w.event_id AND q.status = 'waiting' AND q.id <= w.id) AS position
  FROM waitlist w JOIN events e ON e.id = w.event_id`;

export class SqliteWaitlistRepository {
  #db;

  constructor(db) {
    this.#db = db;
  }

  async findById(id) {
    return toEntry(this.#db.prepare(`${SELECT_ENTRY} WHERE w.id = ?`).get(id)) ?? null;
  }

  async findWaitingByUser(userId) {
    return this.#db
      .prepare(`${SELECT_ENTRY} WHERE w.user_id = ? AND w.status = 'waiting' ORDER BY e.starts_at`)
      .all(userId)
      .map(toEntry);
  }

  async join({ userId, eventId, seats }) {
    const id = transaction(this.#db, () => {
      const event = this.#db.prepare('SELECT available_seats, starts_at FROM events WHERE id = ?').get(eventId);
      if (!event) throw new NotFoundError('Event');
      if (event.starts_at <= nowIso()) throw new ConflictError('This event has already started');
      if (event.available_seats >= seats) {
        throw new ConflictError('Seats are still available – book them directly');
      }
      const already = this.#db
        .prepare("SELECT 1 FROM waitlist WHERE user_id = ? AND event_id = ? AND status = 'waiting'")
        .get(userId, eventId);
      if (already) throw new ConflictError('You are already on the waiting list for this event');

      const now = nowIso();
      const { lastInsertRowid } = this.#db
        .prepare(
          `INSERT INTO waitlist (user_id, event_id, seats, status, created_at, updated_at)
           VALUES (?, ?, ?, 'waiting', ?, ?)`
        )
        .run(userId, eventId, seats, now, now);
      return Number(lastInsertRowid);
    });
    return this.findById(id);
  }

  async leave({ userId, eventId }) {
    const { changes } = this.#db
      .prepare("UPDATE waitlist SET status = 'left', updated_at = ? WHERE user_id = ? AND event_id = ? AND status = 'waiting'")
      .run(nowIso(), userId, eventId);
    return changes > 0;
  }
}