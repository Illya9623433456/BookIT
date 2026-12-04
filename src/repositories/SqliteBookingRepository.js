import { nowIso, transaction } from '../db/database.js';
import { ConflictError, NotFoundError } from '../errors/AppError.js';

const toBooking = (row) =>
  row && {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    seats: row.seats,
    status: row.status,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.event_title !== undefined && {
      event: {
        id: row.event_id,
        title: row.event_title,
        category: row.event_category,
        location: row.event_location,
        startsAt: row.event_starts_at,
      },
    }),
  };

const SELECT_WITH_EVENT = `
  SELECT b.*, e.title AS event_title, e.category AS event_category,
         e.location AS event_location, e.starts_at AS event_starts_at
  FROM bookings b JOIN events e ON e.id = b.event_id`;

export class SqliteBookingRepository {
  #db;
  constructor(db) {
    this.#db = db;
  }
  async findById(id) {
    return toBooking(this.#db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id)) ?? null;
  }
    async findByEvent(eventId) {
    return this.#db
      .prepare(
        `SELECT b.id, b.seats, b.status, b.expires_at, b.created_at, b.updated_at,
                u.id AS guest_id, u.name AS guest_name, u.email AS guest_email
         FROM bookings b JOIN users u ON u.id = b.user_id
         WHERE b.event_id = ?
         ORDER BY CASE b.status WHEN 'confirmed' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, b.created_at DESC`
      )
      .all(eventId)
      .map((row) => ({
        id: row.id,
        seats: row.seats,
        status: row.status,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        guest: { id: row.guest_id, name: row.guest_name, email: row.guest_email },
      }));
  }

  async summaryForEvent(eventId) {
    const row = this.#db
      .prepare(
        `SELECT e.id, e.title, e.starts_at, e.total_seats, e.available_seats,
                COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN b.seats END), 0) AS confirmed_seats,
                COALESCE(SUM(CASE WHEN b.status = 'pending' THEN b.seats END), 0) AS pending_seats,
                COUNT(DISTINCT CASE WHEN b.status IN ('pending', 'confirmed') THEN b.user_id END) AS guests
         FROM events e LEFT JOIN bookings b ON b.event_id = e.id
         WHERE e.id = ?
         GROUP BY e.id`
      )
      .get(eventId);
    if (!row) return null;
    return {
      event: {
        id: row.id,
        title: row.title,
        startsAt: row.starts_at,
        totalSeats: row.total_seats,
        availableSeats: row.available_seats,
      },
      summary: {
        confirmedSeats: row.confirmed_seats,
        pendingSeats: row.pending_seats,
        guests: row.guests,
      },
    };
  }
  async findByUser(userId) {
    return this.#db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.created_at DESC`)
      .all(userId)
      .map(toBooking);
  }

  async reserve({ userId, eventId, seats, expiresAt }) {
    const id = transaction(this.#db, () => {
      const event = this.#db.prepare('SELECT id, starts_at FROM events WHERE id = ?').get(eventId);
      if (!event) throw new NotFoundError('Event');
      if (event.starts_at <= nowIso()) throw new ConflictError('This event has already started');

      const { changes } = this.#db
        .prepare(
          'UPDATE events SET available_seats = available_seats - :seats, updated_at = :now WHERE id = :eventId AND available_seats >= :seats'
        )
        .run({ seats, eventId, now: nowIso() });
      if (changes === 0) throw new ConflictError('Sorry, not enough seats left');

      const now = nowIso();
      const { lastInsertRowid } = this.#db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, seats, status, expires_at, created_at, updated_at)
           VALUES (?, ?, ?, 'pending', ?, ?, ?)`
        )
        .run(userId, eventId, seats, expiresAt, now, now);
      return Number(lastInsertRowid);
    });
    return this.findById(id);
  }

  async confirm(id) {
    this.#db
      .prepare("UPDATE bookings SET status = 'confirmed', expires_at = NULL, updated_at = ? WHERE id = ? AND status = 'pending'")
      .run(nowIso(), id);
    return this.findById(id);
  }

  async release(id, newStatus) {
    transaction(this.#db, () => {
      const booking = this.#db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
      if (!booking || !['pending', 'confirmed'].includes(booking.status)) return;
      const now = nowIso();
      this.#db
        .prepare('UPDATE bookings SET status = ?, expires_at = NULL, updated_at = ? WHERE id = ?')
        .run(newStatus, now, id);
      this.#db
        .prepare('UPDATE events SET available_seats = available_seats + ?, updated_at = ? WHERE id = ?')
        .run(booking.seats, now, booking.event_id);
    });
    return this.findById(id);
  }

  async expireStale() {
    const stale = this.#db
      .prepare("SELECT id FROM bookings WHERE status = 'pending' AND expires_at <= ?")
      .all(nowIso());
    for (const { id } of stale) {
      await this.release(id, 'expired');
    }
    return stale.length;
  }
}