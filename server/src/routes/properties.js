import { Router } from 'express';
import { getDB } from '../models/database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// List properties with filters
router.get('/', (req, res) => {
  const db = getDB();
  const { city, type, min_price, max_price, guests, bedrooms, sort, page = 1, limit = 12, search } = req.query;
  let where = "WHERE status = 'active'";
  const params = [];

  if (city) { where += ' AND city LIKE ?'; params.push(`%${city}%`); }
  if (type) { where += ' AND type = ?'; params.push(type); }
  if (min_price) { where += ' AND price >= ?'; params.push(Number(min_price)); }
  if (max_price) { where += ' AND price <= ?'; params.push(Number(max_price)); }
  if (guests) { where += ' AND max_guests >= ?'; params.push(Number(guests)); }
  if (bedrooms) { where += ' AND bedrooms >= ?'; params.push(Number(bedrooms)); }
  if (search) { where += ' AND (title LIKE ? OR description LIKE ? OR city LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }

  let orderBy = 'ORDER BY created_at DESC';
  if (sort === 'price_asc') orderBy = 'ORDER BY price ASC';
  if (sort === 'price_desc') orderBy = 'ORDER BY price DESC';
  if (sort === 'rating') orderBy = 'ORDER BY rating_avg DESC';
  if (sort === 'popular') orderBy = 'ORDER BY booking_count DESC';

  const offset = (Number(page) - 1) * Number(limit);
  const total = db.prepare(`SELECT COUNT(*) as count FROM properties ${where}`).get(...params).count;
  const properties = db.prepare(`SELECT p.*, u.username as host_name, u.avatar as host_avatar FROM properties p JOIN users u ON p.host_id = u.id ${where} ${orderBy} LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);

  res.json({ data: properties, total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) });
});

// Get single property
router.get('/:id', (req, res) => {
  const db = getDB();
  const property = db.prepare('SELECT p.*, u.username as host_name, u.avatar as host_avatar, u.bio as host_bio FROM properties p JOIN users u ON p.host_id = u.id WHERE p.id = ?').get(req.params.id);
  if (!property) return res.status(404).json({ error: '房源不存在' });
  
  // Increment view count
  db.prepare('UPDATE properties SET view_count = view_count + 1 WHERE id = ?').run(req.params.id);
  
  // Get reviews
  const reviews = db.prepare('SELECT r.*, u.username, u.avatar FROM reviews r JOIN users u ON r.guest_id = u.id WHERE r.property_id = ? AND r.is_hidden = 0 ORDER BY r.created_at DESC LIMIT 10').all(req.params.id);
  
  // Get nearby properties
  const nearby = db.prepare("SELECT id, title, cover_image, price, city, rating_avg FROM properties WHERE city = ? AND id != ? AND status = 'active' LIMIT 4").all(property.city, req.params.id);

  res.json({ ...property, reviews, nearby });
});

// Create property
router.post('/', authMiddleware, (req, res) => {
  const db = getDB();
  const { title, description, type, city, district, address, price, original_price, max_guests, bedrooms, beds, bathrooms, area_sqm, amenities, rules, images, cover_image, instant_book, check_in_time, check_out_time, min_nights, max_nights, tags } = req.body;
  const result = db.prepare(`INSERT INTO properties (host_id, title, description, type, city, district, address, price, original_price, max_guests, bedrooms, beds, bathrooms, area_sqm, amenities, rules, images, cover_image, instant_book, check_in_time, check_out_time, min_nights, max_nights, tags, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`)
    .run(req.user.id, title, description, type, city, district, address, price, original_price, max_guests, bedrooms, beds, bathrooms, area_sqm, JSON.stringify(amenities||[]), JSON.stringify(rules||[]), JSON.stringify(images||[]), cover_image||'', instant_book?1:0, check_in_time||'14:00', check_out_time||'12:00', min_nights||1, max_nights||30, JSON.stringify(tags||[]));
  const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(result.lastInsertRowid);
  res.json(property);
});

// Update property
router.put('/:id', authMiddleware, (req, res) => {
  const db = getDB();
  const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  if (!property) return res.status(404).json({ error: '房源不存在' });
  if (property.host_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: '无权操作' });
  
  const fields = ['title','description','type','city','district','address','price','original_price','max_guests','bedrooms','beds','bathrooms','area_sqm','check_in_time','check_out_time','min_nights','max_nights','cover_image'];
  const sets = [];
  const params = [];
  for (const f of fields) {
    if (req.body[f] !== undefined) { sets.push(`${f} = ?`); params.push(req.body[f]); }
  }
  const jsonFields = ['amenities','rules','images','tags'];
  for (const f of jsonFields) {
    if (req.body[f] !== undefined) { sets.push(`${f} = ?`); params.push(JSON.stringify(req.body[f])); }
  }
  if (req.body.status !== undefined && req.user.role === 'admin') { sets.push('status = ?'); params.push(req.body.status); }
  if (req.body.instant_book !== undefined) { sets.push('instant_book = ?'); params.push(req.body.instant_book ? 1 : 0); }
  
  if (sets.length > 0) {
    sets.push("updated_at = datetime('now','localtime')");
    params.push(req.params.id);
    db.prepare(`UPDATE properties SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  }
  const updated = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// Delete property
router.delete('/:id', authMiddleware, (req, res) => {
  const db = getDB();
  const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  if (!property) return res.status(404).json({ error: '房源不存在' });
  if (property.host_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: '无权操作' });
  db.prepare("UPDATE properties SET status = 'deleted' WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// Toggle favorite
router.post('/:id/favorite', authMiddleware, (req, res) => {
  const db = getDB();
  const existing = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND property_id = ?').get(req.user.id, req.params.id);
  if (existing) {
    db.prepare('DELETE FROM favorites WHERE id = ?').run(existing.id);
    res.json({ favorited: false });
  } else {
    db.prepare('INSERT INTO favorites (user_id, property_id) VALUES (?, ?)').run(req.user.id, req.params.id);
    res.json({ favorited: true });
  }
});

// Get user favorites
router.get('/user/favorites', authMiddleware, (req, res) => {
  const db = getDB();
  const favorites = db.prepare('SELECT p.*, f.created_at as favorited_at FROM favorites f JOIN properties p ON f.property_id = p.id WHERE f.user_id = ? ORDER BY f.created_at DESC').all(req.user.id);
  res.json(favorites);
});

export default router;
