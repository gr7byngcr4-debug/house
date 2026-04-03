import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Admin dashboard stats
router.get('/stats', authMiddleware, roleMiddleware('admin', 'finance'), (req, res) => {
  const db = getDB();
  const users = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const hosts = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'host'").get().count;
  const properties = db.prepare("SELECT COUNT(*) as count FROM properties WHERE status != 'deleted'").get().count;
  const activeProperties = db.prepare("SELECT COUNT(*) as count FROM properties WHERE status = 'active'").get().count;
  const pendingProperties = db.prepare("SELECT COUNT(*) as count FROM properties WHERE status = 'pending'").get().count;
  const bookings = db.prepare('SELECT COUNT(*) as count FROM bookings').get().count;
  const revenue = db.prepare("SELECT COALESCE(SUM(final_price), 0) as total FROM bookings WHERE status IN ('completed','confirmed','in_progress')").get().total;
  const reviews = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;
  const todayBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE date(created_at) = date('now','localtime')").get().count;
  const todayRevenue = db.prepare("SELECT COALESCE(SUM(final_price), 0) as total FROM bookings WHERE date(created_at) = date('now','localtime') AND status IN ('completed','confirmed')").get().total;
  
  res.json({ users, hosts, properties, activeProperties, pendingProperties, bookings, revenue, reviews, todayBookings, todayRevenue });
});

// All users
router.get('/users', authMiddleware, roleMiddleware('admin', 'support'), (req, res) => {
  const db = getDB();
  const { role, search, page = 1, limit = 20 } = req.query;
  let where = '1=1';
  const params = [];
  if (role) { where += ' AND role = ?'; params.push(role); }
  if (search) { where += ' AND (username LIKE ? OR email LIKE ? OR phone LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  const offset = (Number(page) - 1) * Number(limit);
  const total = db.prepare(`SELECT COUNT(*) as count FROM users WHERE ${where}`).get(...params).count;
  const users = db.prepare(`SELECT id, username, email, role, avatar, phone, real_name, is_verified, is_active, created_at FROM users WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);
  res.json({ data: users, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// Update user status
router.put('/users/:id', authMiddleware, roleMiddleware('admin'), (req, res) => {
  const db = getDB();
  const { is_active, role, is_verified } = req.body;
  const updates = [];
  const params = [];
  if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active); }
  if (role) { updates.push('role = ?'); params.push(role); }
  if (is_verified !== undefined) { updates.push('is_verified = ?'); params.push(is_verified); }
  if (updates.length) {
    params.push(req.params.id);
    db.prepare(`UPDATE users SET ${updates.join(', ')}, updated_at = datetime('now','localtime') WHERE id = ?`).run(...params);
  }
  const user = db.prepare('SELECT id, username, email, role, avatar, phone, real_name, is_verified, is_active, created_at FROM users WHERE id = ?').get(req.params.id);
  res.json(user);
});

// All properties (admin)
router.get('/properties', authMiddleware, roleMiddleware('admin', 'support'), (req, res) => {
  const db = getDB();
  const { status, search, page = 1, limit = 20 } = req.query;
  let where = "1=1";
  const params = [];
  if (status) { where += ' AND p.status = ?'; params.push(status); }
  if (search) { where += ' AND (p.title LIKE ? OR p.city LIKE ? OR u.username LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  const offset = (Number(page) - 1) * Number(limit);
  const total = db.prepare(`SELECT COUNT(*) as count FROM properties p JOIN users u ON p.host_id = u.id WHERE ${where}`).get(...params).count;
  const properties = db.prepare(`SELECT p.*, u.username as host_name FROM properties p JOIN users u ON p.host_id = u.id WHERE ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);
  res.json({ data: properties, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// Approve/reject property
router.put('/properties/:id', authMiddleware, roleMiddleware('admin'), (req, res) => {
  const db = getDB();
  const { status } = req.body;
  db.prepare("UPDATE properties SET status = ?, updated_at = datetime('now','localtime') WHERE id = ?").run(status, req.params.id);
  const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  res.json(property);
});

// All bookings (admin)
router.get('/bookings', authMiddleware, roleMiddleware('admin', 'finance', 'support'), (req, res) => {
  const db = getDB();
  const { status, search, page = 1, limit = 20 } = req.query;
  let where = '1=1';
  const params = [];
  if (status) { where += ' AND b.status = ?'; params.push(status); }
  if (search) { where += ' AND (b.booking_no LIKE ? OR p.title LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  const offset = (Number(page) - 1) * Number(limit);
  const total = db.prepare(`SELECT COUNT(*) as count FROM bookings b JOIN properties p ON b.property_id = p.id WHERE ${where}`).get(...params).count;
  const bookings = db.prepare(`SELECT b.*, p.title as property_title, p.city, host.username as host_name, guest.username as guest_name FROM bookings b JOIN properties p ON b.property_id = p.id JOIN users host ON b.host_id = host.id JOIN users guest ON b.guest_id = guest.id WHERE ${where} ORDER BY b.created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);
  res.json({ data: bookings, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// Revenue chart data
router.get('/revenue-chart', authMiddleware, roleMiddleware('admin', 'finance'), (req, res) => {
  const db = getDB();
  const data = db.prepare("SELECT date(created_at) as date, COUNT(*) as bookings, SUM(final_price) as revenue FROM bookings WHERE created_at >= date('now', '-30 days') AND status IN ('completed','confirmed','in_progress') GROUP BY date(created_at) ORDER BY date").all();
  res.json(data);
});

// All settlements (finance)
router.get('/settlements', authMiddleware, roleMiddleware('admin', 'finance'), (req, res) => {
  const db = getDB();
  const { status, page = 1, limit = 20 } = req.query;
  let where = '1=1';
  const params = [];
  if (status) { where += ' AND s.status = ?'; params.push(status); }
  const offset = (Number(page) - 1) * Number(limit);
  const total = db.prepare(`SELECT COUNT(*) as count FROM settlements s WHERE ${where}`).get(...params).count;
  const settlements = db.prepare(`SELECT s.*, u.username as host_name, b.booking_no FROM settlements s JOIN users u ON s.host_id = u.id JOIN bookings b ON s.booking_id = b.id WHERE ${where} ORDER BY s.created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);
  res.json({ data: settlements, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

export default router;
