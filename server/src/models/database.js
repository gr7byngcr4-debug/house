import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '../../data/homestay.db');

let db;

export function getDB() {
  if (!db) {
    const dir = join(__dirname, '../../data');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initDB() {
  const dir = join(__dirname, '../../data');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'guest' CHECK(role IN ('guest','host','admin','support','finance')),
      avatar TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      real_name TEXT DEFAULT '',
      id_card TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      is_verified INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      host_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      type TEXT NOT NULL DEFAULT 'apartment' CHECK(type IN ('apartment','house','villa','cabin','treehouse','boat','camping','loft','bungalow','resort')),
      city TEXT NOT NULL DEFAULT '',
      district TEXT DEFAULT '',
      address TEXT DEFAULT '',
      latitude REAL DEFAULT 0,
      longitude REAL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      original_price REAL DEFAULT 0,
      currency TEXT DEFAULT 'CNY',
      max_guests INTEGER DEFAULT 2,
      bedrooms INTEGER DEFAULT 1,
      beds INTEGER DEFAULT 1,
      bathrooms INTEGER DEFAULT 1,
      area_sqm REAL DEFAULT 0,
      amenities TEXT DEFAULT '[]',
      rules TEXT DEFAULT '[]',
      images TEXT DEFAULT '[]',
      cover_image TEXT DEFAULT '',
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','active','inactive','rejected','deleted')),
      rating_avg REAL DEFAULT 0,
      rating_count INTEGER DEFAULT 0,
      booking_count INTEGER DEFAULT 0,
      view_count INTEGER DEFAULT 0,
      instant_book INTEGER DEFAULT 0,
      check_in_time TEXT DEFAULT '14:00',
      check_out_time TEXT DEFAULT '12:00',
      min_nights INTEGER DEFAULT 1,
      max_nights INTEGER DEFAULT 30,
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (host_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_no TEXT UNIQUE NOT NULL,
      property_id INTEGER NOT NULL,
      guest_id INTEGER NOT NULL,
      host_id INTEGER NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      guests INTEGER DEFAULT 1,
      nights INTEGER DEFAULT 1,
      price_per_night REAL DEFAULT 0,
      total_price REAL DEFAULT 0,
      service_fee REAL DEFAULT 0,
      cleaning_fee REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      final_price REAL DEFAULT 0,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','confirmed','cancelled','completed','rejected','refunded','in_progress')),
      payment_status TEXT DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','paid','refunded','partial_refund')),
      payment_method TEXT DEFAULT '',
      special_requests TEXT DEFAULT '',
      cancel_reason TEXT DEFAULT '',
      cancelled_by TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (property_id) REFERENCES properties(id),
      FOREIGN KEY (guest_id) REFERENCES users(id),
      FOREIGN KEY (host_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      property_id INTEGER NOT NULL,
      guest_id INTEGER NOT NULL,
      host_id INTEGER NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5 CHECK(rating BETWEEN 1 AND 5),
      cleanliness REAL DEFAULT 5,
      accuracy REAL DEFAULT 5,
      communication REAL DEFAULT 5,
      location_rating REAL DEFAULT 5,
      checkin REAL DEFAULT 5,
      value REAL DEFAULT 5,
      content TEXT DEFAULT '',
      host_reply TEXT DEFAULT '',
      images TEXT DEFAULT '[]',
      is_anonymous INTEGER DEFAULT 0,
      is_hidden INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id),
      FOREIGN KEY (property_id) REFERENCES properties(id),
      FOREIGN KEY (guest_id) REFERENCES users(id),
      FOREIGN KEY (host_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id TEXT NOT NULL,
      sender_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      type TEXT DEFAULT 'text' CHECK(type IN ('text','image','system','booking')),
      is_read INTEGER DEFAULT 0,
      related_booking_id INTEGER,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (sender_id) REFERENCES users(id),
      FOREIGN KEY (receiver_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      property_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(user_id, property_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (property_id) REFERENCES properties(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT DEFAULT '',
      type TEXT DEFAULT 'system' CHECK(type IN ('system','booking','review','payment','message')),
      is_read INTEGER DEFAULT 0,
      link TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS settlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      host_id INTEGER NOT NULL,
      booking_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      platform_fee REAL DEFAULT 0,
      tax REAL DEFAULT 0,
      net_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','processing','completed','failed')),
      settled_at TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (host_id) REFERENCES users(id),
      FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'fixed' CHECK(type IN ('fixed','percent')),
      value REAL NOT NULL DEFAULT 0,
      min_amount REAL DEFAULT 0,
      max_discount REAL DEFAULT 0,
      usage_limit INTEGER DEFAULT 0,
      used_count INTEGER DEFAULT 0,
      per_user_limit INTEGER DEFAULT 1,
      applicable_types TEXT DEFAULT '[]',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_by INTEGER,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS coupon_usages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coupon_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      booking_id INTEGER,
      discount_amount REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (coupon_id) REFERENCES coupons(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS availability (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      is_available INTEGER DEFAULT 1,
      price_override REAL DEFAULT 0,
      min_nights INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(property_id, date),
      FOREIGN KEY (property_id) REFERENCES properties(id)
    );

    CREATE TABLE IF NOT EXISTS refunds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      reason TEXT DEFAULT '',
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','processed')),
      processed_by INTEGER,
      processed_at TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  console.log('✅ Database initialized');
  return db;
}

export default { getDB, initDB };
