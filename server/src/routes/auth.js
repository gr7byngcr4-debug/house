import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDB } from '../models/database.js';
import { generateToken, authMiddleware } from '../middleware/auth.js';

const router = Router();

// Register
router.post('/register', (req, res) => {
  const { username, email, password, role = 'guest' } = req.body;
  if (!username || !email || !password) return res.status(400).json({ error: '请填写完整信息' });
  const db = getDB();
  const exists = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
  if (exists) return res.status(400).json({ error: '用户名或邮箱已存在' });
  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)').run(username, email, hash, role);
  const user = db.prepare('SELECT id, username, email, role, avatar, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = generateToken(user);
  res.json({ user, token });
});

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(email, email);
  if (!user) return res.status(401).json({ error: '账号或密码错误' });
  if (!bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: '账号或密码错误' });
  if (!user.is_active) return res.status(403).json({ error: '账号已被禁用' });
  const { password: _, ...safeUser } = user;
  const token = generateToken(user);
  res.json({ user: safeUser, token });
});

// Get current user
router.get('/me', authMiddleware, (req, res) => {
  const db = getDB();
  const user = db.prepare('SELECT id, username, email, role, avatar, phone, real_name, bio, is_verified, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

// Update profile
router.put('/profile', authMiddleware, (req, res) => {
  const { username, phone, real_name, bio, avatar } = req.body;
  const db = getDB();
  db.prepare('UPDATE users SET username = COALESCE(?, username), phone = COALESCE(?, phone), real_name = COALESCE(?, real_name), bio = COALESCE(?, bio), avatar = COALESCE(?, avatar), updated_at = datetime("now","localtime") WHERE id = ?')
    .run(username, phone, real_name, bio, avatar, req.user.id);
  const user = db.prepare('SELECT id, username, email, role, avatar, phone, real_name, bio, is_verified, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

// Quick login (demo)
router.post('/quick-login', (req, res) => {
  const { role } = req.body;
  const db = getDB();
  const emailMap = { guest: 'guest@demo.com', host: 'host@demo.com', admin: 'admin@demo.com', support: 'support@demo.com', finance: 'finance@demo.com' };
  const user = db.prepare('SELECT id, username, email, role, avatar, phone, real_name, bio, is_verified, created_at FROM users WHERE email = ?').get(emailMap[role] || emailMap.guest);
  if (!user) return res.status(404).json({ error: '演示账号不存在，请先运行 seed' });
  const token = generateToken(user);
  res.json({ user, token });
});

export default router;
