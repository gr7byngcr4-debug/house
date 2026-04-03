import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Get conversations
router.get('/conversations', authMiddleware, (req, res) => {
  const db = getDB();
  const conversations = db.prepare(`
    SELECT 
      m.conversation_id,
      m.content as last_message,
      m.created_at as last_time,
      CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END as other_user_id,
      u.username as other_name,
      u.avatar as other_avatar,
      (SELECT COUNT(*) FROM messages WHERE conversation_id = m.conversation_id AND receiver_id = ? AND is_read = 0) as unread
    FROM messages m
    JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
    WHERE m.id IN (
      SELECT MAX(id) FROM messages WHERE sender_id = ? OR receiver_id = ? GROUP BY conversation_id
    )
    ORDER BY m.created_at DESC
  `).all(req.user.id, req.user.id, req.user.id, req.user.id, req.user.id);
  res.json(conversations);
});

// Get messages in conversation
router.get('/:conversationId', authMiddleware, (req, res) => {
  const db = getDB();
  const { page = 1, limit = 50 } = req.query;
  const offset = (Number(page) - 1) * Number(limit);
  // Mark as read
  db.prepare('UPDATE messages SET is_read = 1 WHERE conversation_id = ? AND receiver_id = ?').run(req.params.conversationId, req.user.id);
  const messages = db.prepare('SELECT m.*, u.username as sender_name, u.avatar as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.conversation_id = ? ORDER BY m.created_at ASC LIMIT ? OFFSET ?').all(req.params.conversationId, Number(limit), offset);
  res.json(messages);
});

// Send message
router.post('/', authMiddleware, (req, res) => {
  const db = getDB();
  const { receiver_id, content, type = 'text', related_booking_id } = req.body;
  const conversationId = [Math.min(req.user.id, receiver_id), Math.max(req.user.id, receiver_id)].join('_');
  const result = db.prepare('INSERT INTO messages (conversation_id, sender_id, receiver_id, content, type, related_booking_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(conversationId, req.user.id, receiver_id, content, type, related_booking_id || null);
  const message = db.prepare('SELECT m.*, u.username as sender_name, u.avatar as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?').get(result.lastInsertRowid);
  res.json(message);
});

// Get unread count
router.get('/unread/count', authMiddleware, (req, res) => {
  const db = getDB();
  const count = db.prepare('SELECT COUNT(*) as count FROM messages WHERE receiver_id = ? AND is_read = 0').get(req.user.id).count;
  res.json({ count });
});

export default router;
