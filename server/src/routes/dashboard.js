import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Host dashboard
router.get('/host', authMiddleware, (req, res) => {
  const db = getDB();
  const hostId = req.user.id;
  const properties = db.prepare("SELECT COUNT(*) as count FROM properties WHERE host_id = ? AND status != 'deleted'").get(hostId).count;
  const activeProperties = db.prepare("SELECT COUNT(*) as count FROM properties WHERE host_id = ? AND status = 'active'").get(hostId).count;
  const totalBookings = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE host_id = ?').get(hostId).count;
  const pendingBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE host_id = ? AND status = 'pending'").get(hostId).count;
  const revenue = db.prepare("SELECT COALESCE(SUM(final_price), 0) as total FROM bookings WHERE host_id = ? AND status IN ('completed','confirmed','in_progress')").get(hostId).total;
  const rating = db.prepare('SELECT AVG(rating) as avg FROM reviews r JOIN properties p ON r.property_id = p.id WHERE p.host_id = ? AND r.is_hidden = 0').get(hostId).avg || 0;
  const recentBookings = db.prepare("SELECT b.*, p.title as property_title, u.username as guest_name FROM bookings b JOIN properties p ON b.property_id = p.id JOIN users u ON b.guest_id = u.id WHERE b.host_id = ? ORDER BY b.created_at DESC LIMIT 5").all(hostId);
  const monthlyRevenue = db.prepare("SELECT strftime('%Y-%m', created_at) as month, SUM(final_price) as revenue, COUNT(*) as count FROM bookings WHERE host_id = ? AND created_at >= date('now', '-12 months') AND status IN ('completed','confirmed','in_progress') GROUP BY month ORDER BY month").all(hostId);
  res.json({ properties, activeProperties, totalBookings, pendingBookings, revenue, rating: Math.round(rating * 10) / 10, recentBookings, monthlyRevenue });
});

// Guest dashboard
router.get('/guest', authMiddleware, (req, res) => {
  const db = getDB();
  const userId = req.user.id;
  const totalBookings = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE guest_id = ?').get(userId).count;
  const completedBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE guest_id = ? AND status = 'completed'").get(userId).count;
  const favorites = db.prepare('SELECT COUNT(*) as count FROM favorites WHERE user_id = ?').get(userId).count;
  const totalSpent = db.prepare("SELECT COALESCE(SUM(final_price), 0) as total FROM bookings WHERE guest_id = ? AND status IN ('completed','confirmed','in_progress')").get(userId).total;
  const upcomingBookings = db.prepare("SELECT b.*, p.title as property_title, p.cover_image, p.city FROM bookings b JOIN properties p ON b.property_id = p.id WHERE b.guest_id = ? AND b.check_in >= date('now') AND b.status IN ('confirmed','pending') ORDER BY b.check_in ASC LIMIT 5").all(userId);
  const recentBookings = db.prepare("SELECT b.*, p.title as property_title, p.cover_image, p.city FROM bookings b JOIN properties p ON b.property_id = p.id WHERE b.guest_id = ? ORDER BY b.created_at DESC LIMIT 5").all(userId);
  res.json({ totalBookings, completedBookings, favorites, totalSpent, upcomingBookings, recentBookings });
});

export default router;
