import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

function genBookingNo() {
  const d = new Date();
  return 'BK' + d.getFullYear() + String(d.getMonth()+1).padStart(2,'0') + String(d.getDate()).padStart(2,'0') + String(Math.random()).slice(2,8);
}

// Create booking
router.post('/', authMiddleware, (req, res) => {
  const db = getDB();
  const { property_id, check_in, check_out, guests = 1, special_requests = '' } = req.body;
  const property = db.prepare("SELECT * FROM properties WHERE id = ? AND status = 'active'").get(property_id);
  if (!property) return res.status(404).json({ error: '房源不存在或已下架' });

  const nights = Math.ceil((new Date(check_out) - new Date(check_in)) / (1000*60*60*24));
  if (nights < 1) return res.status(400).json({ error: '入住日期有误' });

  const total_price = property.price * nights;
  const service_fee = Math.round(total_price * 0.06);
  const cleaning_fee = Math.round(property.price * 0.3);
  const final_price = total_price + service_fee + cleaning_fee;

  const bookingNo = genBookingNo();
  const result = db.prepare(`INSERT INTO bookings (booking_no, property_id, guest_id, host_id, check_in, check_out, guests, nights, price_per_night, total_price, service_fee, cleaning_fee, final_price, status, payment_status, special_requests) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(bookingNo, property_id, req.user.id, property.host_id, check_in, check_out, guests, nights, property.price, total_price, service_fee, cleaning_fee, final_price, property.instant_book ? 'confirmed' : 'pending', 'paid', special_requests);

  // Update booking count
  db.prepare('UPDATE properties SET booking_count = booking_count + 1 WHERE id = ?').run(property_id);

  // Create notification for host
  db.prepare('INSERT INTO notifications (user_id, title, content, type, link) VALUES (?, ?, ?, ?, ?)')
    .run(property.host_id, '新预订通知', `您的房源"${property.title}"收到新预订`, 'booking', `/host/bookings`);

  const booking = db.prepare('SELECT b.*, p.title as property_title, p.cover_image, p.city, u.username as guest_name FROM bookings b JOIN properties p ON b.property_id = p.id JOIN users u ON b.guest_id = u.id WHERE b.id = ?').get(result.lastInsertRowid);
  res.json(booking);
});

// Get user bookings
router.get('/my', authMiddleware, (req, res) => {
  const db = getDB();
  const { status, role = 'guest' } = req.query;
  let where = role === 'host' ? 'b.host_id = ?' : 'b.guest_id = ?';
  const params = [req.user.id];
  if (status) { where += ' AND b.status = ?'; params.push(status); }
  const bookings = db.prepare(`SELECT b.*, p.title as property_title, p.cover_image, p.city, p.type, u.username as ${role === 'host' ? 'guest_name' : 'host_name'}, u.avatar as ${role === 'host' ? 'guest_avatar' : 'host_avatar'} FROM bookings b JOIN properties p ON b.property_id = p.id JOIN users u ON b.${role === 'host' ? 'guest_id' : 'host_id'} = u.id WHERE ${where} ORDER BY b.created_at DESC`).all(...params);
  res.json(bookings);
});

// Update booking status
router.put('/:id/status', authMiddleware, (req, res) => {
  const db = getDB();
  const { status, cancel_reason } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: '订单不存在' });

  const isHost = booking.host_id === req.user.id;
  const isGuest = booking.guest_id === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isHost && !isGuest && !isAdmin) return res.status(403).json({ error: '无权操作' });

  let cancelled_by = '';
  if (status === 'cancelled') cancelled_by = isGuest ? 'guest' : isHost ? 'host' : 'admin';

  db.prepare("UPDATE bookings SET status = ?, cancel_reason = ?, cancelled_by = ?, updated_at = datetime('now','localtime') WHERE id = ?")
    .run(status, cancel_reason || '', cancelled_by, req.params.id);

  // Create settlement when completed
  if (status === 'completed') {
    const platformFee = Math.round(booking.final_price * 0.1);
    const tax = Math.round((booking.final_price - platformFee) * 0.06);
    const netAmount = booking.final_price - platformFee - tax;
    db.prepare('INSERT INTO settlements (host_id, booking_id, amount, platform_fee, tax, net_amount, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(booking.host_id, booking.id, booking.final_price, platformFee, tax, netAmount, 'completed');
  }

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// Get booking detail
router.get('/:id', authMiddleware, (req, res) => {
  const db = getDB();
  const booking = db.prepare(`SELECT b.*, p.title as property_title, p.cover_image, p.city, p.address, p.type, p.check_in_time, p.check_out_time, host.username as host_name, host.avatar as host_avatar, guest.username as guest_name, guest.avatar as guest_avatar FROM bookings b JOIN properties p ON b.property_id = p.id JOIN users host ON b.host_id = host.id JOIN users guest ON b.guest_id = guest.id WHERE b.id = ?`).get(req.params.id);
  if (!booking) return res.status(404).json({ error: '订单不存在' });
  if (booking.guest_id !== req.user.id && booking.host_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: '无权查看' });
  res.json(booking);
});

export default router;
