import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Create refund request (guest)
router.post('/', authMiddleware, (req, res) => {
  const db = getDB();
  const { booking_id, amount, reason } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND guest_id = ?').get(booking_id, req.user.id);
  if (!booking) return res.status(404).json({ error: '订单不存在' });
  if (booking.payment_status !== 'paid') return res.status(400).json({ error: '订单未支付，无法退款' });
  if (booking.status === 'refunded') return res.status(400).json({ error: '订单已退款' });

  const existing = db.prepare("SELECT id FROM refunds WHERE booking_id = ? AND status IN ('pending','approved')").get(booking_id);
  if (existing) return res.status(400).json({ error: '已有退款申请在处理中' });

  const refundAmount = amount || booking.final_price;
  const result = db.prepare('INSERT INTO refunds (booking_id, user_id, amount, reason) VALUES (?,?,?,?)')
    .run(booking_id, req.user.id, refundAmount, reason || '');
  
  // Notify admins
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
  const insertNotif = db.prepare('INSERT INTO notifications (user_id, title, content, type, link) VALUES (?,?,?,?,?)');
  for (const admin of admins) {
    insertNotif.run(admin.id, '新退款申请', `订单 ${booking.booking_no} 申请退款 ¥${refundAmount}`, 'payment', '/admin?tab=finance');
  }

  const refund = db.prepare('SELECT r.*, b.booking_no, u.username FROM refunds r JOIN bookings b ON r.booking_id = b.id JOIN users u ON r.user_id = u.id WHERE r.id = ?').get(result.lastInsertRowid);
  res.json(refund);
});

// Get refund requests (admin)
router.get('/', authMiddleware, roleMiddleware('admin', 'finance'), (req, res) => {
  const db = getDB();
  const { status, page = 1, limit = 20 } = req.query;
  let where = '1=1';
  const params = [];
  if (status) { where += ' AND r.status = ?'; params.push(status); }
  const offset = (Number(page) - 1) * Number(limit);
  const refunds = db.prepare(`SELECT r.*, b.booking_no, b.final_price as booking_amount, u.username, p.title as property_title FROM refunds r JOIN bookings b ON r.booking_id = b.id JOIN users u ON r.user_id = u.id JOIN properties p ON b.property_id = p.id WHERE ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);
  const total = db.prepare(`SELECT COUNT(*) as count FROM refunds r WHERE ${where}`).get(...params).count;
  res.json({ data: refunds, total });
});

// Process refund (admin)
router.put('/:id', authMiddleware, roleMiddleware('admin', 'finance'), (req, res) => {
  const db = getDB();
  const { status } = req.body;
  const refund = db.prepare('SELECT * FROM refunds WHERE id = ?').get(req.params.id);
  if (!refund) return res.status(404).json({ error: '退款申请不存在' });

  db.prepare("UPDATE refunds SET status = ?, processed_by = ?, processed_at = datetime('now','localtime') WHERE id = ?")
    .run(status, req.user.id, req.params.id);

  if (status === 'processed') {
    db.prepare("UPDATE bookings SET status = 'refunded', payment_status = 'refunded' WHERE id = ?").run(refund.booking_id);
    // Notify guest
    db.prepare('INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)')
      .run(refund.user_id, '退款已处理', `您的退款 ¥${refund.amount} 已处理到账`, 'payment');
  }

  const updated = db.prepare('SELECT r.*, b.booking_no, u.username FROM refunds r JOIN bookings b ON r.booking_id = b.id JOIN users u ON r.user_id = u.id WHERE r.id = ?').get(req.params.id);
  res.json(updated);
});

// Get user's refund history
router.get('/my', authMiddleware, (req, res) => {
  const db = getDB();
  const refunds = db.prepare('SELECT r.*, b.booking_no, p.title as property_title FROM refunds r JOIN bookings b ON r.booking_id = b.id JOIN properties p ON b.property_id = p.id WHERE r.user_id = ? ORDER BY r.created_at DESC').all(req.user.id);
  res.json(refunds);
});

export default router;
