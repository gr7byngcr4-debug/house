import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dir = join(__dirname, '../data');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(join(dir, 'homestay.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables (copy from database.js)
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'guest' CHECK(role IN ('guest','host','admin','support','finance')),
    avatar TEXT DEFAULT '', phone TEXT DEFAULT '', real_name TEXT DEFAULT '', id_card TEXT DEFAULT '',
    bio TEXT DEFAULT '', is_verified INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now','localtime')), updated_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT, host_id INTEGER NOT NULL, title TEXT NOT NULL,
    description TEXT DEFAULT '', type TEXT NOT NULL DEFAULT 'apartment',
    city TEXT NOT NULL DEFAULT '', district TEXT DEFAULT '', address TEXT DEFAULT '',
    latitude REAL DEFAULT 0, longitude REAL DEFAULT 0, price REAL NOT NULL DEFAULT 0,
    original_price REAL DEFAULT 0, currency TEXT DEFAULT 'CNY', max_guests INTEGER DEFAULT 2,
    bedrooms INTEGER DEFAULT 1, beds INTEGER DEFAULT 1, bathrooms INTEGER DEFAULT 1,
    area_sqm REAL DEFAULT 0, amenities TEXT DEFAULT '[]', rules TEXT DEFAULT '[]',
    images TEXT DEFAULT '[]', cover_image TEXT DEFAULT '',
    status TEXT DEFAULT 'pending', rating_avg REAL DEFAULT 0, rating_count INTEGER DEFAULT 0,
    booking_count INTEGER DEFAULT 0, view_count INTEGER DEFAULT 0, instant_book INTEGER DEFAULT 0,
    check_in_time TEXT DEFAULT '14:00', check_out_time TEXT DEFAULT '12:00',
    min_nights INTEGER DEFAULT 1, max_nights INTEGER DEFAULT 30, tags TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now','localtime')), updated_at TEXT DEFAULT (datetime('now','localtime')),
    FOREIGN KEY (host_id) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT, booking_no TEXT UNIQUE NOT NULL,
    property_id INTEGER NOT NULL, guest_id INTEGER NOT NULL, host_id INTEGER NOT NULL,
    check_in TEXT NOT NULL, check_out TEXT NOT NULL, guests INTEGER DEFAULT 1,
    nights INTEGER DEFAULT 1, price_per_night REAL DEFAULT 0, total_price REAL DEFAULT 0,
    service_fee REAL DEFAULT 0, cleaning_fee REAL DEFAULT 0, discount REAL DEFAULT 0,
    final_price REAL DEFAULT 0, status TEXT DEFAULT 'pending', payment_status TEXT DEFAULT 'unpaid',
    payment_method TEXT DEFAULT '', special_requests TEXT DEFAULT '', cancel_reason TEXT DEFAULT '',
    cancelled_by TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now','localtime')), updated_at TEXT DEFAULT (datetime('now','localtime')),
    FOREIGN KEY (property_id) REFERENCES properties(id), FOREIGN KEY (guest_id) REFERENCES users(id), FOREIGN KEY (host_id) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL, property_id INTEGER NOT NULL,
    guest_id INTEGER NOT NULL, host_id INTEGER NOT NULL, rating INTEGER NOT NULL DEFAULT 5,
    cleanliness REAL DEFAULT 5, accuracy REAL DEFAULT 5, communication REAL DEFAULT 5,
    location_rating REAL DEFAULT 5, checkin REAL DEFAULT 5, value REAL DEFAULT 5,
    content TEXT DEFAULT '', host_reply TEXT DEFAULT '', images TEXT DEFAULT '[]',
    is_anonymous INTEGER DEFAULT 0, is_hidden INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT, conversation_id TEXT NOT NULL,
    sender_id INTEGER NOT NULL, receiver_id INTEGER NOT NULL, content TEXT NOT NULL,
    type TEXT DEFAULT 'text', is_read INTEGER DEFAULT 0, related_booking_id INTEGER,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, property_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now','localtime')), UNIQUE(user_id, property_id)
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, title TEXT NOT NULL,
    content TEXT DEFAULT '', type TEXT DEFAULT 'system', is_read INTEGER DEFAULT 0,
    link TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS settlements (
    id INTEGER PRIMARY KEY AUTOINCREMENT, host_id INTEGER NOT NULL, booking_id INTEGER NOT NULL,
    amount REAL NOT NULL, platform_fee REAL DEFAULT 0, tax REAL DEFAULT 0,
    net_amount REAL DEFAULT 0, status TEXT DEFAULT 'pending', settled_at TEXT,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
    type TEXT DEFAULT 'fixed', value REAL NOT NULL DEFAULT 0, min_amount REAL DEFAULT 0,
    max_discount REAL DEFAULT 0, usage_limit INTEGER DEFAULT 0, used_count INTEGER DEFAULT 0,
    per_user_limit INTEGER DEFAULT 1, applicable_types TEXT DEFAULT '[]',
    start_date TEXT NOT NULL, end_date TEXT NOT NULL, is_active INTEGER DEFAULT 1,
    created_by INTEGER, created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS coupon_usages (
    id INTEGER PRIMARY KEY AUTOINCREMENT, coupon_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
    booking_id INTEGER, discount_amount REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS availability (
    id INTEGER PRIMARY KEY AUTOINCREMENT, property_id INTEGER NOT NULL, date TEXT NOT NULL,
    is_available INTEGER DEFAULT 1, price_override REAL DEFAULT 0, min_nights INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime')), UNIQUE(property_id, date)
  );
  CREATE TABLE IF NOT EXISTS refunds (
    id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
    amount REAL NOT NULL, reason TEXT DEFAULT '', status TEXT DEFAULT 'pending',
    processed_by INTEGER, processed_at TEXT,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
`);

// Clear existing data
db.exec('DELETE FROM refunds; DELETE FROM availability; DELETE FROM coupon_usages; DELETE FROM coupons; DELETE FROM settlements; DELETE FROM notifications; DELETE FROM favorites; DELETE FROM messages; DELETE FROM reviews; DELETE FROM bookings; DELETE FROM properties; DELETE FROM users;');

const hash = bcrypt.hashSync('123456', 10);

// Create users
const users = [
  ['admin', 'admin@demo.com', hash, 'admin', '超级管理员', '平台管理员'],
  ['support', 'support@demo.com', hash, 'support', '客服小王', '在线客服'],
  ['finance', 'finance@demo.com', hash, 'finance', '财务主管', '平台财务管理'],
  ['房东老张', 'host@demo.com', hash, 'host', '张伟', '资深民宿房东，5年经验'],
  ['房东小李', 'host2@demo.com', hash, 'host', '李娜', '热爱分享美好空间'],
  ['王先生', 'host3@demo.com', hash, 'host', '王强', '精品别墅业主'],
  ['旅行达人', 'guest@demo.com', hash, 'guest', '赵敏', '热爱旅行和民宿体验'],
  ['小明', 'guest2@demo.com', hash, 'guest', '陈明', '周末出行爱好者'],
  ['Lucy', 'guest3@demo.com', hash, 'guest', '刘露', '摄影爱好者，喜欢特色民宿'],
  ['张三', 'guest4@demo.com', hash, 'guest', '张三', '家庭出行，注重舒适'],
];

const insertUser = db.prepare('INSERT INTO users (username, email, password, role, real_name, bio) VALUES (?,?,?,?,?,?)');
const userIds = [];
for (const u of users) {
  const r = insertUser.run(...u);
  userIds.push(r.lastInsertRowid);
}

// Property images (placeholder Unsplash URLs)
const imgSets = [
  ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800', 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800', 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800'],
  ['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800'],
  ['https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800', 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=800', 'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?w=800'],
  ['https://images.unsplash.com/photo-1587061949409-02df41d5e562?w=800', 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800'],
  ['https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800', 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800'],
];

const properties = [
  [userIds[3], '西湖畔·湖景轻奢公寓', '坐落于西湖核心景区，推窗即见断桥残雪。新中式装修风格，配备智能门锁、极米投影、Marshall音响，楼下即是湖滨银泰。地铁1号线龙翔桥站步行5分钟。', 'apartment', '杭州', '西湖区', '湖滨路88号', 598, 798, 4, 2, 2, 1, 65, '["WiFi","空调","洗衣机","投影仪","智能门锁","湖景阳台","厨房","吹风机","熨斗","冰箱"]', '入住时间14:00后\n退房时间12:00前\n禁止吸烟\n禁止携带宠物\n晚间10点后保持安静', 0, '14:00', '12:00', 1, 30, '["湖景","地铁直达","智能家电"]', 4.8, 156, 320],
  [userIds[3], '灵隐寺旁·禅意茶居', '距离灵隐寺步行3分钟，依山而建的独栋小院。原木禅意风格，配有私人茶室和庭院。清晨可听灵隐钟声，夜晚可赏星空。适合寻求宁静的旅客。', 'house', '杭州', '西湖区', '灵隐路168号', 888, 1200, 6, 3, 3, 2, 120, '["WiFi","空调","茶室","庭院","厨房","停车位","壁炉","书架","瑜伽垫","冥想空间"]', '入住时间15:00后\n退房时间11:00前\n禁止吸烟\n禁止派对\n爱护庭院花草', 1, '15:00', '11:00', 2, 14, '["禅意","茶道","独栋庭院"]', 4.9, 89, 180],
  [userIds[4], '外滩全景·法式浪漫套房', '正对外滩万国建筑群，270°全景落地窗。法式复古装修，Hermès洗护用品，Dyson全套电器。步行可达南京路、城隍庙。黄浦江夜景一览无余。', 'apartment', '上海', '黄浦区', '中山东一路18号', 1288, 1688, 2, 1, 1, 1, 55, '["WiFi","空调","江景","浴缸","MiniBar","管家服务","洗衣服务","健身房","泳池","桑拿"]', '入住时间14:00后\n退房时间12:00前\n禁止吸烟\n仅限成人入住\n禁止举办派对', 1, '14:00', '12:00', 1, 7, '["外滩江景","法式奢华","管家服务"]', 4.7, 234, 520],
  [userIds[4], '迪士尼旁·梦幻城堡民宿', '距上海迪士尼乐园车程8分钟，整栋北欧童话风别墅。粉色公主房+蓝色王子房，儿童游乐区，花园BBQ。提供免费迪士尼接送服务。', 'villa', '上海', '浦东新区', '川沙新镇童话路66号', 1588, 2200, 8, 4, 4, 3, 200, '["WiFi","空调","花园","BBQ","停车位","儿童游乐区","秋千","滑梯","游戏机","投影幕布"]', '入住时间14:00后\n退房时间11:00前\n禁止室内吸烟\n爱护花园设施\n晚10点后降低音量', 0, '14:00', '11:00', 2, 14, '["迪士尼接送","亲子","花园BBQ"]', 4.6, 178, 390],
  [userIds[5], '鼓浪屿·海景独栋别墅', '鼓浪屿最高点，360°全海景。百年殖民地风格建筑翻新，拥有私人泳池和花园。管家全程服务，包含下午茶和早餐。', 'villa', '厦门', '思明区', '鼓浪屿日光岩路99号', 2688, 3500, 10, 5, 5, 4, 320, '["WiFi","空调","私人泳池","花园","管家服务","早餐","下午茶","海景露台","停车位","钢琴"]', '入住时间15:00后\n退房时间12:00前\n禁止吸烟\n禁止携带宠物\n泳池使用需预约', 1, '15:00', '12:00', 2, 21, '["海景","私人泳池","管家服务"]', 4.9, 67, 95],
  [userIds[5], '曾厝垵·文艺渔村民宿', '曾厝垵文创渔村核心地段，步行3分钟到海边。每个房间都是独立主题：海洋、星空、森林。天台可看日出，楼下就是各种小吃和文创店。', 'bungalow', '厦门', '思明区', '曾厝垵社188号', 368, 498, 4, 2, 2, 1, 70, '["WiFi","空调","天台","厨房","洗衣机","吹风机","自行车","沙滩玩具","烤箱","咖啡机"]', '入住时间14:00后\n退房时间12:00前\n可携带小型宠物\n禁止室内吸烟\n深夜保持安静', 1, '14:00', '12:00', 1, 30, '["海边","文艺","主题房"]', 4.5, 312, 680],
  [userIds[5], '环岛路·无敌海景一居室', '正对环岛路黄金海岸线，躺在床上就能看海。极简白色系装修，配备Bose音响、4K投影。下楼就是沙滩，骑行可达曾厝垵、厦大。', 'apartment', '厦门', '思明区', '环岛路216号', 458, 598, 2, 1, 1, 1, 45, '["WiFi","空调","海景","投影仪","音响","厨房","洗衣机","阳台","自行车","沙滩椅"]', '入住时间14:00后\n退房时间12:00前\n禁止吸烟\n禁止派对', 1, '14:00', '12:00', 1, 30, '["海景","极简","近沙滩"]', 4.7, 245, 510],
  [userIds[3], '莫干山·竹海隐居木屋', '藏在莫干山竹海深处的独栋木屋，四周竹林环绕。晨起听鸟鸣，夜晚看萤火虫。配有户外温泉泡池、竹林吊床。真正的隐世之所。', 'cabin', '湖州', '德清县', '莫干山镇竹海路99号', 1888, 2500, 4, 2, 2, 1, 85, '["WiFi","温泉泡池","壁炉","竹林花园","烧烤架","吊床","瑜伽平台","茶室","山景","停车位"]', '入住时间15:00后\n退房时间11:00前\n禁止吸烟\n禁止大声喧哗\n爱护自然环境', 0, '15:00', '11:00', 2, 7, '["竹海","温泉","隐世"]', 4.8, 123, 200],
  [userIds[4], '丽江古城·纳西庭院客栈', '大研古城内百年纳西庭院，三坊一照壁建筑。院内有百年桂花树和小桥流水。天台可远眺玉龙雪山。赠送纳西族文化体验课程。', 'house', '丽江', '古城区', '五一街文治巷56号', 498, 680, 6, 3, 3, 2, 130, '["WiFi","空调","庭院","天台","茶室","厨房","洗衣机","停车位","自行车","民族服饰体验"]', '入住时间14:00后\n退房时间12:00前\n禁止吸烟\n爱护古建筑\n保持庭院整洁', 1, '14:00', '12:00', 1, 14, '["古城","纳西文化","庭院"]', 4.6, 289, 600],
  [userIds[5], '三亚·亚龙湾一线海景别墅', '亚龙湾核心区域，步行2分钟到沙滩。4卧独栋别墅，私家泳池+花园。全套高端家电，24小时管家服务。适合家庭度假和朋友聚会。', 'villa', '三亚', '吉阳区', '亚龙湾国家度假区88号', 3888, 5000, 10, 4, 4, 3, 280, '["WiFi","空调","私人泳池","花园","BBQ","管家服务","海景","停车位","健身房","影音室"]', '入住时间15:00后\n退房时间12:00前\n禁止吸烟\n禁止举办大型派对\n泳池使用注意安全', 1, '15:00', '12:00', 3, 30, '["海景别墅","私人泳池","管家服务"]', 4.9, 98, 150],
  [userIds[3], '大理洱海·海景星空房', '面朝洱海，春暖花开。独占洱海边最佳日出观赏点，全景落地窗+天窗设计，躺在床上就能看洱海日出和苍山晚霞。配备天文望远镜。', 'apartment', '大理', '大理市', '环海东路168号', 788, 1000, 2, 1, 1, 1, 50, '["WiFi","空调","海景","天窗","望远镜","投影仪","浴缸","厨房","阳台","秋千"]', '入住时间14:00后\n退房时间12:00前\n禁止吸烟\n禁止派对\n注意阳台安全', 1, '14:00', '12:00', 1, 14, '["洱海","星空","日出"]', 4.8, 201, 420],
  [userIds[4], '成都太古里·潮玩LOFT', '春熙路太古里正对面，上下两层LOFT结构。赛博朋克风格装修，霓虹灯+工业风。楼下就是IFS熊猫屁股打卡点。配备PS5和投影。', 'loft', '成都', '锦江区', '春熙路99号', 388, 520, 4, 2, 2, 1, 68, '["WiFi","空调","投影仪","PS5","冰箱","洗衣机","厨房","智能音箱","动感单车","咖啡机"]', '入住时间14:00后\n退房时间12:00前\n禁止吸烟\n禁止派对\n爱护游戏设备', 1, '14:00', '12:00', 1, 30, '["太古里","赛博朋克","LOFT"]', 4.5, 356, 780],
];

const insertProperty = db.prepare(`INSERT INTO properties (host_id, title, description, type, city, district, address, price, original_price, max_guests, bedrooms, beds, bathrooms, area_sqm, amenities, rules, instant_book, check_in_time, check_out_time, min_nights, max_nights, tags, rating_avg, rating_count, booking_count, status, cover_image, images) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

const propertyIds = [];
for (let i = 0; i < properties.length; i++) {
  const p = properties[i];
  const imgs = imgSets[i % imgSets.length];
  const r = insertProperty.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11], p[12], p[13], p[14], p[15], p[16], p[17], p[18], p[19], p[20], p[21], p[22], p[23], p[24], 'active', imgs[0], JSON.stringify(imgs));
  propertyIds.push(r.lastInsertRowid);
}

// Create bookings
const bookingStatuses = ['completed', 'completed', 'completed', 'confirmed', 'confirmed', 'pending', 'cancelled', 'completed', 'in_progress', 'completed', 'completed', 'confirmed', 'pending', 'completed', 'cancelled'];
const insertBooking = db.prepare(`INSERT INTO bookings (booking_no, property_id, guest_id, host_id, check_in, check_out, guests, nights, price_per_night, total_price, service_fee, cleaning_fee, final_price, status, payment_status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

const bookingIds = [];
for (let i = 0; i < 15; i++) {
  const propIdx = i % properties.length;
  const prop = properties[propIdx];
  const guestIdx = 6 + (i % 4); // guests from userIds[6-9]
  const nights = 2 + (i % 4);
  const total = prop[7] * nights;
  const service = Math.round(total * 0.06);
  const cleaning = Math.round(prop[7] * 0.3);
  const final_ = total + service + cleaning;
  const daysAgo = 30 - i * 2;
  const checkIn = `2026-03-${String(10 + i).padStart(2, '0')}`;
  const checkOut = `2026-03-${String(10 + i + nights).padStart(2, '0')}`;
  const no = `BK202603${String(10 + i).padStart(2, '0')}${String(Math.random()).slice(2,8)}`;
  const r = insertBooking.run(no, propertyIds[propIdx], userIds[guestIdx], prop[0], checkIn, checkOut, 2, nights, prop[7], total, service, cleaning, final_, bookingStatuses[i], 'paid', `2026-03-${String(10+i).padStart(2,'0')} 10:00:00`);
  bookingIds.push(r.lastInsertRowid);
}

// Create reviews
const reviewTexts = [
  '超级棒的体验！房间干净整洁，装修风格很喜欢，位置也很好找。房东很热情，回复消息很快。下次来杭州还会选择这里！',
  '住得很舒服，设施齐全。就是隔音稍微差了点，其他都很满意。湖景真的很美，推荐！',
  '环境非常好，就像住进了画里一样。房东准备了欢迎水果和手写卡片，很贴心。',
  '位置绝佳，出门就是景点。房间比照片还好看，性价比很高。强烈推荐给朋友了。',
  '非常有特色的民宿，每个细节都能感受到用心。早餐也很丰盛，值得再来！',
  '第一次住这种风格的民宿，很有新鲜感。设施都很新，住着很放心。',
  '带孩子来住的，孩子特别喜欢。房东还准备了儿童拖鞋和玩具，太贴心了！',
  '安静舒适，适合放空。晚上在院子里看星星，太治愈了。',
  '和闺蜜一起来的，拍了很多美照。房东还推荐了很多好吃的餐厅，完美！',
  '商务出差住的，网络很好，办公很方便。下次还会选择。',
];

const insertReview = db.prepare(`INSERT INTO reviews (booking_id, property_id, guest_id, host_id, rating, cleanliness, accuracy, communication, location_rating, checkin, value, content, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);

for (let i = 0; i < 10; i++) {
  const bookingIdx = i;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingIds[bookingIdx]);
  if (!booking) continue;
  const rating = 4 + (i % 2);
  insertReview.run(bookingIds[bookingIdx], booking.property_id, booking.guest_id, booking.host_id, rating, rating + (i%2?0.2:-0.1), rating, rating + 0.1, rating - 0.2, rating + 0.3, rating, reviewTexts[i], `2026-03-${String(15+i).padStart(2,'0')} 15:00:00`);
}

// Create settlements for completed bookings
const insertSettlement = db.prepare('INSERT INTO settlements (host_id, booking_id, amount, platform_fee, tax, net_amount, status, created_at) VALUES (?,?,?,?,?,?,?,?)');
for (let i = 0; i < 8; i++) {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingIds[i]);
  if (!booking || booking.status !== 'completed') continue;
  const pf = Math.round(booking.final_price * 0.1);
  const tax = Math.round((booking.final_price - pf) * 0.06);
  const net = booking.final_price - pf - tax;
  insertSettlement.run(booking.host_id, booking.id, booking.final_price, pf, tax, net, 'completed', booking.created_at);
}

// Create messages
const insertMsg = db.prepare('INSERT INTO messages (conversation_id, sender_id, receiver_id, content, type, is_read, created_at) VALUES (?,?,?,?,?,?,?)');
const convos = [
  [userIds[6], userIds[3], '你好，请问房源还有空房吗？'],
  [userIds[3], userIds[6], '有的，请问您想订哪几天？'],
  [userIds[6], userIds[3], '下周末，2晚。'],
  [userIds[3], userIds[6], '好的，可以预订。入住时有什么特殊需求吗？'],
  [userIds[6], userIds[3], '没有特殊需求，谢谢！'],
  [userIds[7], userIds[4], '请问到迪士尼方便吗？'],
  [userIds[4], userIds[7], '非常方便！我们提供免费接送服务，车程约8分钟。'],
  [userIds[7], userIds[4], '太好了，那我订3个房间。'],
];
for (let i = 0; i < convos.length; i++) {
  const c = convos[i];
  const convId = [Math.min(c[0], c[1]), Math.max(c[0], c[1])].join('_');
  insertMsg.run(convId, c[0], c[1], c[2], 'text', i < 5 ? 1 : 0, `2026-03-${String(20+Math.floor(i/2)).padStart(2,'0')} ${10+i}:00:00`);
}

// Create favorites
const insertFav = db.prepare('INSERT OR IGNORE INTO favorites (user_id, property_id) VALUES (?,?)');
insertFav.run(userIds[6], propertyIds[0]);
insertFav.run(userIds[6], propertyIds[2]);
insertFav.run(userIds[6], propertyIds[4]);
insertFav.run(userIds[7], propertyIds[1]);
insertFav.run(userIds[7], propertyIds[3]);
insertFav.run(userIds[8], propertyIds[5]);
insertFav.run(userIds[8], propertyIds[7]);

// Create notifications
const insertNotif = db.prepare('INSERT INTO notifications (user_id, title, content, type, is_read, created_at) VALUES (?,?,?,?,?,?)');
insertNotif.run(userIds[3], '新预订通知', '您的房源"西湖畔·湖景轻奢公寓"收到新预订', 'booking', 0, '2026-03-25 10:00:00');
insertNotif.run(userIds[3], '新评价', '旅行达人对您的房源给出了5星好评', 'review', 1, '2026-03-20 15:00:00');
insertNotif.run(userIds[4], '新预订通知', '您的房源"外滩全景·法式浪漫套房"收到新预订', 'booking', 0, '2026-03-24 09:00:00');
insertNotif.run(userIds[6], '预订确认', '您的预订已确认，祝旅途愉快！', 'booking', 1, '2026-03-25 10:05:00');
insertNotif.run(userIds[0], '平台通知', '有新的房源待审核', 'system', 0, '2026-03-26 08:00:00');

// Create coupons
const insertCoupon = db.prepare('INSERT INTO coupons (code, name, type, value, min_amount, max_discount, usage_limit, used_count, per_user_limit, start_date, end_date, is_active, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
insertCoupon.run('WELCOME100', '新人专享立减100', 'fixed', 100, 300, 0, 1000, 23, 1, '2026-01-01', '2026-12-31', 1, userIds[0]);
insertCoupon.run('SPRING20', '春季特惠8折', 'percent', 20, 500, 200, 500, 67, 2, '2026-03-01', '2026-05-31', 1, userIds[0]);
insertCoupon.run('VIP500', 'VIP专属满3000减500', 'fixed', 500, 3000, 0, 100, 12, 1, '2026-01-01', '2026-06-30', 1, userIds[0]);
insertCoupon.run('WEEKEND50', '周末特惠立减50', 'fixed', 50, 200, 0, 2000, 156, 3, '2026-03-01', '2026-12-31', 1, userIds[0]);
insertCoupon.run('SUMMER30', '盛夏狂欢7折', 'percent', 30, 800, 300, 300, 45, 1, '2026-06-01', '2026-08-31', 1, userIds[0]);
insertCoupon.run('EXPIRED', '已过期测试券', 'fixed', 100, 100, 0, 100, 100, 1, '2025-01-01', '2025-12-31', 1, userIds[0]);

console.log('✅ Seed data created successfully!');
console.log(`   - ${users.length} users`);
console.log(`   - ${properties.length} properties`);
console.log(`   - 15 bookings`);
console.log(`   - 10 reviews`);
console.log(`   - Messages, favorites, notifications, settlements`);

db.close();
