import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Create review
router.post('/', authMiddleware, (req, res) => {
  const db = getDB();
  const { booking_id, rating, cleanliness, accuracy, communication, location_rating, checkin, value, content, images, is_anonymous } = req.body;
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ? AND guest_id = ? AND status = 'completed'").get(booking_id, req.user.id);
  if (!booking) return res.status(400).json({ error: '订单不存在或未完成' });
  const existing = db.prepare('SELECT id FROM reviews WHERE booking_id = ?').get(booking_id);
  if (existing) return res.status(400).json({ error: '您已评价过' });

  const result = db.prepare('INSERT INTO reviews (booking_id, property_id, guest_id, host_id, rating, cleanliness, accuracy, communication, location_rating, checkin, value, content, images, is_anonymous) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(booking_id, booking.property_id, req.user.id, booking.host_id, rating, cleanliness||5, accuracy||5, communication||5, location_rating||5, checkin||5, value||5, content||'', JSON.stringify(images||[]), is_anonymous?1:0);

  const stats = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE property_id = ? AND is_hidden = 0').get(booking.property_id);
  db.prepare('UPDATE properties SET rating_avg = ?, rating_count = ? WHERE id = ?').run(Math.round(stats.avg * 10) / 10, stats.count, booking.property_id);

  const review = db.prepare('SELECT r.*, u.username, u.avatar FROM reviews r JOIN users u ON r.guest_id = u.id WHERE r.id = ?').get(result.lastInsertRowid);
  res.json(review);
});

router.get('/property/:propertyId', (req, res) => {
  const db = getDB();
  const { page = 1, limit = 10 } = req.query;
  const offset = (Number(page) - 1) * Number(limit);
  const reviews = db.prepare('SELECT r.*, u.username, u.avatar FROM reviews r JOIN users u ON r.guest_id = u.id WHERE r.property_id = ? AND r.is_hidden = 0 ORDER BY r.created_at DESC LIMIT ? OFFSET ?').all(req.params.propertyId, Number(limit), offset);
  const total = db.prepare('SELECT COUNT(*) as count FROM reviews WHERE property_id = ? AND is_hidden = 0').get(req.params.propertyId).count;
  const stats = db.prepare('SELECT AVG(rating) as avg_rating, AVG(cleanliness) as avg_cleanliness, AVG(accuracy) as avg_accuracy, AVG(communication) as avg_communication, AVG(location_rating) as avg_location, AVG(checkin) as avg_checkin, AVG(value) as avg_value FROM reviews WHERE property_id = ? AND is_hidden = 0').get(req.params.propertyId);
  res.json({ data: reviews, total, stats, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

router.put('/:id/reply', authMiddleware, (req, res) => {
  const db = getDB();
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id);
  if (!review) return res.status(404).json({ error: '评价不存在' });
  if (review.host_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: '无权回复' });
  db.prepare('UPDATE reviews SET host_reply = ? WHERE id = ?').run(req.body.reply, req.params.id);
  const updated = db.prepare('SELECT r.*, u.username, u.avatar FROM reviews r JOIN users u ON r.guest_id = u.id WHERE r.id = ?').get(req.params.id);
  res.json(updated);
});

export default router;
