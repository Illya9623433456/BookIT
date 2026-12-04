import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite'; 

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TEXT    NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT    NOT NULL,
    description     TEXT    NOT NULL DEFAULT '',
    category        TEXT    NOT NULL,
    location        TEXT    NOT NULL,
    starts_at       TEXT    NOT NULL,
    total_seats     INTEGER NOT NULL CHECK (total_seats > 0),
    available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
    created_at      TEXT    NOT NULL,
    updated_at      TEXT    NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events (starts_at);

  CREATE TABLE IF NOT EXISTS bookings (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id   INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    seats      INTEGER NOT NULL CHECK (seats BETWEEN 1 AND 10),
    status     TEXT    NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled', 'expired')),
    expires_at TEXT,
    checked_in_at TEXT,
    created_at TEXT    NOT NULL,
    updated_at TEXT    NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id);
  CREATE INDEX IF NOT EXISTS idx_bookings_pending ON bookings (status, expires_at);
  
  CREATE TABLE IF NOT EXISTS waitlist (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id   INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    seats      INTEGER NOT NULL CHECK (seats BETWEEN 1 AND 10),
    status     TEXT    NOT NULL CHECK (status IN ('waiting', 'offered', 'left')),
    booking_id INTEGER REFERENCES bookings (id) ON DELETE SET NULL,
    created_at TEXT    NOT NULL,
    updated_at TEXT    NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_waitlist_queue ON waitlist (event_id, status, id);
  CREATE UNIQUE INDEX IF NOT EXISTS idx_waitlist_one_per_user ON waitlist (user_id, event_id) WHERE status = 'waiting'; 
  CREATE TABLE IF NOT EXISTS event_images (
    event_id   INTEGER PRIMARY KEY REFERENCES events (id) ON DELETE CASCADE,
    mime       TEXT    NOT NULL,
    data       BLOB    NOT NULL,
    updated_at TEXT    NOT NULL
  );
  `;


export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;'); 
  db.exec('PRAGMA journal_mode = WAL;'); 
  db.exec(SCHEMA);
  migrate(db);
  return db;
}

function migrate(db) {
  const columns = db.prepare('PRAGMA table_info(bookings)').all().map((column) => column.name);
  if (!columns.includes('checked_in_at')) {
    db.exec('ALTER TABLE bookings ADD COLUMN checked_in_at TEXT');
  }
}

export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
export const nowIso = () => new Date().toISOString();