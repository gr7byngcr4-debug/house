import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Get user notifications
router.get('/', authMiddleware, (req, res) => {
  const db = getDB();
  const { is_read, limit = 20, page = 1 } = req.query;
  let where = 'user_id = ?';
  const params = [req.user.id];
  if (is_read !== undefined) { where += ' AND is_read = ?'; params.push(Number(is_read)); }
  const offset = (Number(page) - 1) * Number(limit);
  const notifications = db.prepare(`SELECT * FROM notifications WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);
  const total = db.prepare(`SELECT COUNT(*) as count FROM notifications WHERE ${where}`).get(...params).count;
  const unread = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id).count;
  res.json({ data: notifications, total, unread });
});

// Mark notification as read
router.put('/:id/read', authMiddleware, (req, res) => {
  const db = getDB();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

// Mark all as read
router.put('/read-all', authMiddleware, (req, res) => {
  const db = getDB();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  res.json({ success: true });
});

// Get unread count
router.get('/unread', authMiddleware, (req, res) => {
  const db = getDB();
  const { count } = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id);
  res.json({ count });
});

// Delete notification
router.delete('/:id', authMiddleware, (req, res) => {
  const db = getDB();
  db.prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

export default router;
