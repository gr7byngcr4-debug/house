import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// List coupons (admin)
router.get('/', authMiddleware, roleMiddleware('admin'), (req, res) => {
  const db = getDB();
  const { is_active } = req.query;
  let where = '1=1';
  const params = [];
  if (is_active !== undefined) { where += ' AND is_active = ?'; params.push(Number(is_active)); }
  const coupons = db.prepare(`SELECT * FROM coupons WHERE ${where} ORDER BY created_at DESC`).all(...params);
  res.json(coupons);
});

// Validate coupon (any logged in user)
router.post('/validate', authMiddleware, (req, res) => {
  const db = getDB();
  const { code, amount } = req.body;
  const coupon = db.prepare("SELECT * FROM coupons WHERE code = ? AND is_active = 1").get(code);
  if (!coupon) return res.status(404).json({ error: '优惠券不存在或已失效' });

  const now = new Date().toISOString().slice(0, 10);
  if (now < coupon.start_date) return res.status(400).json({ error: '优惠券尚未生效' });
  if (now > coupon.end_date) return res.status(400).json({ error: '优惠券已过期' });
  if (coupon.usage_limit > 0 && coupon.used_count >= coupon.usage_limit) return res.status(400).json({ error: '优惠券已被领完' });

  // Check per-user limit
  const userUsage = db.prepare('SELECT COUNT(*) as count FROM coupon_usages WHERE coupon_id = ? AND user_id = ?').get(coupon.id, req.user.id).count;
  if (userUsage >= coupon.per_user_limit) return res.status(400).json({ error: '您已使用过该优惠券' });

  if (amount && coupon.min_amount > 0 && amount < coupon.min_amount) {
    return res.status(400).json({ error: `订单金额需满 ¥${coupon.min_amount} 才能使用` });
  }

  // Calculate discount
  let discount = 0;
  if (coupon.type === 'fixed') {
    discount = coupon.value;
  } else {
    discount = Math.round((amount || 0) * coupon.value / 100);
    if (coupon.max_discount > 0 && discount > coupon.max_discount) discount = coupon.max_discount;
  }

  res.json({ ...coupon, discount });
});

// Create coupon (admin)
router.post('/', authMiddleware, roleMiddleware('admin'), (req, res) => {
  const db = getDB();
  const { code, name, type, value, min_amount, max_discount, usage_limit, per_user_limit, applicable_types, start_date, end_date } = req.body;
  if (!code || !name || !value || !start_date || !end_date) return res.status(400).json({ error: '请填写完整信息' });

  const exists = db.prepare('SELECT id FROM coupons WHERE code = ?').get(code);
  if (exists) return res.status(400).json({ error: '优惠码已存在' });

  const result = db.prepare('INSERT INTO coupons (code, name, type, value, min_amount, max_discount, usage_limit, per_user_limit, applicable_types, start_date, end_date, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(code, name, type || 'fixed', value, min_amount || 0, max_discount || 0, usage_limit || 0, per_user_limit || 1, JSON.stringify(applicable_types || []), start_date, end_date, req.user.id);
  const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(result.lastInsertRowid);
  res.json(coupon);
});

// Update coupon (admin)
router.put('/:id', authMiddleware, roleMiddleware('admin'), (req, res) => {
  const db = getDB();
  const { name, type, value, min_amount, max_discount, usage_limit, per_user_limit, start_date, end_date, is_active } = req.body;
  const updates = [];
  const params = [];
  if (name !== undefined) { updates.push('name = ?'); params.push(name); }
  if (type !== undefined) { updates.push('type = ?'); params.push(type); }
  if (value !== undefined) { updates.push('value = ?'); params.push(value); }
  if (min_amount !== undefined) { updates.push('min_amount = ?'); params.push(min_amount); }
  if (max_discount !== undefined) { updates.push('max_discount = ?'); params.push(max_discount); }
  if (usage_limit !== undefined) { updates.push('usage_limit = ?'); params.push(usage_limit); }
  if (per_user_limit !== undefined) { updates.push('per_user_limit = ?'); params.push(per_user_limit); }
  if (start_date !== undefined) { updates.push('start_date = ?'); params.push(start_date); }
  if (end_date !== undefined) { updates.push('end_date = ?'); params.push(end_date); }
  if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active); }
  if (updates.length) {
    params.push(req.params.id);
    db.prepare(`UPDATE coupons SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  }
  const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(req.params.id);
  res.json(coupon);
});

// Apply coupon to booking
router.post('/apply', authMiddleware, (req, res) => {
  const db = getDB();
  const { code, booking_id } = req.body;
  const coupon = db.prepare("SELECT * FROM coupons WHERE code = ? AND is_active = 1").get(code);
  if (!coupon) return res.status(404).json({ error: '优惠券不存在' });

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND guest_id = ?').get(booking_id, req.user.id);
  if (!booking) return res.status(404).json({ error: '订单不存在' });

  let discount = coupon.type === 'fixed' ? coupon.value : Math.round(booking.total_price * coupon.value / 100);
  if (coupon.max_discount > 0 && discount > coupon.max_discount) discount = coupon.max_discount;

  db.prepare('UPDATE bookings SET discount = ?, final_price = total_price + service_fee + cleaning_fee - ? WHERE id = ?').run(discount, discount, booking_id);
  db.prepare('INSERT INTO coupon_usages (coupon_id, user_id, booking_id, discount_amount) VALUES (?,?,?,?)').run(coupon.id, req.user.id, booking_id, discount);
  db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(coupon.id);

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking_id);
  res.json(updated);
});

export default router;
