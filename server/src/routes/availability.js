import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Get availability for a property (public)
router.get('/property/:propertyId', (req, res) => {
  const db = getDB();
  const { start, end } = req.query;
  let where = 'property_id = ?';
  const params = [req.params.propertyId];
  if (start) { where += ' AND date >= ?'; params.push(start); }
  if (end) { where += ' AND date <= ?'; params.push(end); }
  const availability = db.prepare(`SELECT date, is_available, price_override, min_nights FROM availability WHERE ${where} ORDER BY date`).all(...params);
  res.json(availability);
});

// Batch set availability (host only)
router.post('/property/:propertyId', authMiddleware, (req, res) => {
  const db = getDB();
  const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.propertyId);
  if (!property) return res.status(404).json({ error: '房源不存在' });
  if (property.host_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: '无权操作' });

  const { dates } = req.body; // [{date, is_available, price_override, min_nights}]
  if (!Array.isArray(dates)) return res.status(400).json({ error: '请提供日期数据' });

  const stmt = db.prepare('INSERT OR REPLACE INTO availability (property_id, date, is_available, price_override, min_nights) VALUES (?,?,?,?,?)');
  const tx = db.transaction((items) => {
    for (const d of items) {
      stmt.run(req.params.propertyId, d.date, d.is_available ? 1 : 0, d.price_override || 0, d.min_nights || 0);
    }
  });
  tx(dates);

  res.json({ success: true, updated: dates.length });
});

// Check if dates are available for booking
router.get('/check/:propertyId', (req, res) => {
  const db = getDB();
  const { check_in, check_out } = req.query;
  if (!check_in || !check_out) return res.status(400).json({ error: '请提供入住和退房日期' });

  // Check availability calendar
  const unavailable = db.prepare("SELECT COUNT(*) as count FROM availability WHERE property_id = ? AND date >= ? AND date < ? AND is_available = 0").get(req.params.propertyId, check_in, check_out).count;
  if (unavailable > 0) return res.json({ available: false, reason: '所选日期有不可用的日期' });

  // Check existing bookings
  const conflicts = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE property_id = ? AND status IN ('pending','confirmed','in_progress') AND check_in < ? AND check_out > ?").get(req.params.propertyId, check_out, check_in).count;
  if (conflicts > 0) return res.json({ available: false, reason: '所选日期已被预订' });

  // Check property settings
  const property = db.prepare('SELECT min_nights, max_nights FROM properties WHERE id = ?').get(req.params.propertyId);
  const nights = Math.ceil((new Date(check_out) - new Date(check_in)) / (1000*60*60*24));
  if (nights < property.min_nights) return res.json({ available: false, reason: `最少入住${property.min_nights}晚` });
  if (nights > property.max_nights) return res.json({ available: false, reason: `最多入住${property.max_nights}晚` });

  res.json({ available: true, nights });
});

// Get blocked dates for a property (host view)
router.get('/blocked/:propertyId', authMiddleware, (req, res) => {
  const db = getDB();
  const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.propertyId);
  if (!property) return res.status(404).json({ error: '房源不存在' });
  if (property.host_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: '无权操作' });

  const blocked = db.prepare("SELECT date FROM availability WHERE property_id = ? AND is_available = 0 ORDER BY date").all(req.params.propertyId);
  const booked = db.prepare("SELECT check_in, check_out FROM bookings WHERE property_id = ? AND status IN ('pending','confirmed','in_progress') AND check_out >= date('now') ORDER BY check_in").all(req.params.propertyId);
  
  res.json({ blocked, booked });
});

export default router;
