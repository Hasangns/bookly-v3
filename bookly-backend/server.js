const path = require('path');
// .env önce backend klasöründe, sonra proje kökünde aranır (tek .env dosyası yeterli olsun diye)
require('dotenv').config();
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_FILE = process.env.BOOKLY_DB_FILE || path.join(__dirname, 'db.json');

// Gizli anahtar koda gömülmez.
/** Oturum imza anahtarı: .env'de yoksa bir kez üretilip .jwt-secret dosyasında saklanır (sunucu yeniden başlayınca oturumlar düşmez). */
function persistentSecret() {
  const file = path.join(__dirname, '.jwt-secret');
  try {
    if (fs.existsSync(file)) return fs.readFileSync(file, 'utf-8').trim();
    const secret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(file, secret, { mode: 0o600 });
    return secret;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}
const JWT_SECRET = process.env.JWT_SECRET || persistentSecret();

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'claude-haiku-5-5';
const ANTHROPIC_BASE_URL = process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com';

// Google ile giriş: istemci kimliği gizli değildir (tarayıcıda da görünür); kimlik doğrulaması
// Google'ın imzaladığı ID token'ın "aud" alanının bu değerle eşleşmesiyle yapılır.
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';

app.use(cors());

// -------------------------------------------------------------
// FOTOĞRAF YÜKLEME (işletme sahibi / yönetici). Genel 200 KB sınırından önce, kendi sınırıyla.
// -------------------------------------------------------------
const UPLOAD_DIR = process.env.BOOKLY_UPLOAD_DIR || path.join(__dirname, 'uploads');
const PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', fallthrough: false }));
app.post('/api/owner/photos', express.json({ limit: '6mb' }), requireAuth, (req, res) => {
  if (!['business_owner', 'admin'].includes(req.auth.role)) return res.status(403).json({ error: 'Fotoğrafı yalnızca işletme sahibi yükleyebilir.' });
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body?.dataUrl || ''));
  if (!m) return res.status(400).json({ error: 'Yalnızca JPG, PNG ya da WebP fotoğraf yüklenebilir.' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) return res.status(413).json({ error: 'Fotoğraf en fazla 4 MB olabilir.' });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${PHOTO_TYPES[m[1]]}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  res.status(201).json({ url: `/uploads/${name}` });
});

// İşletme belgeleri (vergi levhası, ruhsat…). Herkese açık /uploads klasörüne DEĞİL, ayrı bir klasöre yazılır;
// yalnızca işletmenin sahibi ve yöneticiler oturum açarak indirebilir.
const DOC_DIR = process.env.BOOKLY_DOC_DIR || path.join(__dirname, 'documents');
const DOC_TYPES = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const DOC_KINDS = ['Vergi levhası', 'İşyeri açma ve çalışma ruhsatı', 'İmza sirküleri', 'Diğer'];

app.post('/api/owner/documents', express.json({ limit: '7mb' }), requireAuth, (req, res) => {
  const db = readDb();
  const businessId = String(req.body?.businessId || '');
  if (!businessId || !ownsBusiness(db, req.auth, businessId)) return res.status(403).json({ error: 'Bu işletmeye belge yükleyemezsin.' });
  const m = /^data:(application\/pdf|image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body?.dataUrl || ''));
  if (!m) return res.status(400).json({ error: 'Yalnızca PDF, JPG, PNG ya da WebP yüklenebilir.' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 5 * 1024 * 1024) return res.status(413).json({ error: 'Belge en fazla 5 MB olabilir.' });
  const list = (db.businessDocuments[businessId] = db.businessDocuments[businessId] || []);
  if (list.length >= 10) return res.status(400).json({ error: 'En fazla 10 belge yüklenebilir. Önce eskilerden birini sil.' });
  fs.mkdirSync(DOC_DIR, { recursive: true, mode: 0o700 });
  const file = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${DOC_TYPES[m[1]]}`;
  fs.writeFileSync(path.join(DOC_DIR, file), buf, { mode: 0o600 });
  const doc = {
    id: `doc-${crypto.randomBytes(6).toString('hex')}`,
    kind: DOC_KINDS.includes(req.body?.kind) ? req.body.kind : 'Diğer',
    name: String(req.body?.name || 'belge').replace(/[\\/]/g, '_').slice(0, 120),
    mime: m[1],
    size: buf.length,
    file,
    uploadedAt: new Date().toISOString(),
    uploadedBy: req.auth.id,
  };
  list.push(doc);
  writeDb(db);
  const { file: _f, uploadedBy: _u, ...pub } = doc;
  res.status(201).json({ document: pub });
});

app.get('/api/businesses/:id/documents', requireAuth, (req, res) => {
  const db = readDb();
  if (!ownsBusiness(db, req.auth, req.params.id)) return res.status(403).json({ error: 'Bu işletmenin belgelerini göremezsin.' });
  res.json({ documents: (db.businessDocuments[req.params.id] || []).map(({ file, uploadedBy, ...d }) => d) });
});

function findDocument(db, docId) {
  for (const [businessId, list] of Object.entries(db.businessDocuments || {})) {
    const doc = list.find((d) => d.id === docId);
    if (doc) return { businessId, doc };
  }
  return null;
}

app.get('/api/documents/:docId/file', requireAuth, (req, res) => {
  const db = readDb();
  const hit = findDocument(db, req.params.docId);
  if (!hit || !ownsBusiness(db, req.auth, hit.businessId)) return res.status(404).json({ error: 'Belge bulunamadı.' });
  res.setHeader('Content-Type', hit.doc.mime);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(DOC_DIR, hit.doc.file), (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Belge dosyası bulunamadı.' });
  });
});

app.delete('/api/owner/documents/:docId', requireAuth, (req, res) => {
  const db = readDb();
  const hit = findDocument(db, req.params.docId);
  if (!hit || !ownsBusiness(db, req.auth, hit.businessId)) return res.status(404).json({ error: 'Belge bulunamadı.' });
  db.businessDocuments[hit.businessId] = db.businessDocuments[hit.businessId].filter((d) => d.id !== hit.doc.id);
  writeDb(db);
  fs.rm(path.join(DOC_DIR, hit.doc.file), { force: true }, () => {});
  res.json({ message: 'Belge silindi.' });
});

app.use(express.json({ limit: '200kb' }));

/** Bugünden gün sayısı kadar ileri/geri tarihi YYYY-MM-DD olarak verir (demo randevuları hep güncel kalsın). */
function dayOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// BAŞLANGIÇ VERİSİ (demo hesapları: hasan.gunes@gmail.com / 123456, owner@nordatelier.com / 123456, admin@bookly.com / admin123)
const initialData = {
  users: [
    {
      id: 'usr-1',
      name: 'Hasan Güneş',
      email: 'hasan.gunes@gmail.com',
      passwordHash: bcrypt.hashSync('123456', 8),
      role: 'customer',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
      interests: ['hair', 'spa', 'workshop'],
      loyaltyPoints: 240,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr-owner-1',
      name: 'Kemal Nord',
      email: 'owner@nordatelier.com',
      passwordHash: bcrypt.hashSync('123456', 8),
      role: 'business_owner',
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
      interests: ['hair'],
      linkedBusinessId: '1',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr-admin-1',
      name: 'Sistem Yöneticisi',
      email: 'admin@bookly.com',
      passwordHash: bcrypt.hashSync('admin123', 8),
      role: 'admin',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face',
      interests: ['all'],
      createdAt: new Date().toISOString(),
    },
  ],
  appointments: [
    {
      id: 'apt-1',
      userId: 'usr-1',
      businessId: '1',
      businessName: 'Selin Kuaför',
      businessImage: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&h=500&fit=crop',
      serviceName: 'Premium Saç Kesimi ve Tasarım',
      price: 550,
      date: dayOffset(-1),
      timeSlot: '14:00',
      status: 'completed',
      paymentMethod: 'credit_card',
      staffMemberName: 'Can Özkan',
      personCount: 1,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-2',
      userId: 'usr-1',
      businessId: '2',
      businessName: 'Nefes Yoga Stüdyosu',
      businessImage: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=800&h=500&fit=crop',
      serviceName: 'Birebir Hatha Yoga Seansı (60 dk)',
      price: 600,
      date: dayOffset(1),
      timeSlot: '16:00',
      status: 'confirmed',
      paymentMethod: 'apple_pay',
      staffMemberName: 'Elif Doğan',
      personCount: 1,
      createdAt: new Date().toISOString(),
    },
  ],
  favorites: {
    'usr-1': ['1', '4', '6'],
  },
  giftCards: [
    {
      id: 'gc-1',
      senderName: 'Hasan Güneş',
      recipientName: 'Zeynep Kaya',
      recipientEmail: 'zeynep.kaya@gmail.com',
      amount: 500,
      message: 'Doğum günün kutlu olsun canım! Keyifli bir spa seansı senin olsun 🌸',
      code: 'GIFT-ZYNP-500',
      createdAt: new Date().toISOString(),
    },
  ],
};

/**
 * Hazır işletme hesapları (şifreler kodda değil, yalnızca bcrypt özetleri var).
 * Sunucu her açılışta eksik olanları ekler; var olan hesaplara dokunmaz.
 */
const SEED_OWNERS = [
  { email: 'selinkuafor@bookly.app', name: 'Selin Aydın', linkedBusinessId: '1', passwordHash: '$2b$10$7s2MNvlOOIAyjo4iOGHrg.InFtqCLT1WvrQrYjx91KmkHenAPrekS' },
  { email: 'berberaliusta@bookly.app', name: 'Ali Yıldız', linkedBusinessId: '5', passwordHash: '$2b$10$HcM.9GkDEZm6MJsu7V78keiFG8Uy5zWOfwSNQrTPOfbspakGjNI8a' },
  { email: 'nefesyoga@bookly.app', name: 'Elif Doğan', linkedBusinessId: '2', passwordHash: '$2b$10$uzdNYOgHkEeD/Eg7Wh2sbO7MwCBIwVX8hkMUqDtEQVbExih5sqdCS' },
  { email: 'bilkentmasaj@bookly.app', name: 'Burak Kaya', linkedBusinessId: '4', passwordHash: '$2b$10$fDFULKLxOIuiR.HY6fdLKu3tliDkt6VmH8ew/qA6v9dS6EBjl5SWq' },
  { email: 'seramikatolye@bookly.app', name: 'Deniz Arslan', linkedBusinessId: '3', passwordHash: '$2b$10$NLA1T/2lK08FYq7oosUsrOjsLIxW5tdvBrJK7tcwnm6GHwpSH237.' },
  { email: 'cankayadis@bookly.app', name: 'Zeynep Koç', linkedBusinessId: '17', passwordHash: '$2b$10$bhX7dpFtinXGww82iknDiet7wbhN03zN9L4Y6Y0OnJof5hR9/teIa' },
];
/** Ekip arkadaşlarının siteyi incelemesi için hazır yönetici hesabı (şifresi README'de). Ana yönetici değildir; yönetim sayfasından kaldırılabilir. */
const SEED_TEAM_ADMIN = { email: 'ekip@bookly.app', name: 'Bookly Ekip', passwordHash: '$2b$10$VeGzUxcJfrx2gbFZXxZ1LeeLklMvHVY6hKFUi1THIB4Sn5Vx2K842' };

let migrated = false;
function migrateDb(db) {
  let changed = false;
  db.users = db.users || [];
  // Hazır hesaplar her veritabanına bir kez eklenir; silinirse geri gelmez. Herkese açık bir kurulumda
  // şifreler README'de yazılı olduğu için BOOKLY_SEED_ACCOUNTS=0 ile kapatılmalı.
  db.seeded = db.seeded || [];
  const seed = process.env.BOOKLY_SEED_ACCOUNTS !== '0';
  if (seed && !db.seeded.includes('team-admin')) {
    if (!db.users.some((u) => u.email.toLowerCase() === SEED_TEAM_ADMIN.email)) {
      db.users.push({ id: 'usr-ekip', name: SEED_TEAM_ADMIN.name, email: SEED_TEAM_ADMIN.email, passwordHash: SEED_TEAM_ADMIN.passwordHash, role: 'admin', avatarUrl: '', interests: [], createdAt: new Date().toISOString() });
    }
    db.seeded.push('team-admin');
    changed = true;
  }
  for (const o of seed ? SEED_OWNERS : []) {
    if (db.seeded.includes(`owner-${o.linkedBusinessId}`)) continue;
    db.seeded.push(`owner-${o.linkedBusinessId}`);
    changed = true;
    if (!db.users.some((u) => u.email.toLowerCase() === o.email)) {
      db.users.push({ id: `usr-own-${o.linkedBusinessId}`, name: o.name, email: o.email, passwordHash: o.passwordHash, role: 'business_owner', avatarUrl: '', interests: [], linkedBusinessId: o.linkedBusinessId, createdAt: new Date().toISOString() });
      changed = true;
    }
  }
  // Eski geliştirme hesapları herkesin bildiği şifrelerle (admin123 / 123456) geliyordu; paylaşılan sitede açık olur: kaldır.
  // Şifresi değiştirilmişse hesaba dokunulmaz.
  if (!process.env.BOOKLY_KEEP_TEST_ADMIN) {
    const legacy = { 'admin@bookly.com': 'admin123', 'owner@nordatelier.com': '123456', 'hasan.gunes@gmail.com': '123456' };
    const gone = db.users.filter((u) => legacy[u.email] && u.passwordHash && bcrypt.compareSync(legacy[u.email], u.passwordHash)).map((u) => u.id);
    if (gone.length) {
      db.users = db.users.filter((u) => !gone.includes(u.id));
      db.appointments = (db.appointments || []).filter((a) => !gone.includes(a.userId));
      changed = true;
    }
  }
  for (const key of ['reviews', 'customBusinesses', 'adminInvites']) if (!Array.isArray(db[key])) (db[key] = []), (changed = true);
  if (!db.businessOverrides) (db.businessOverrides = {}), (changed = true);
  if (!db.businessDocuments) (db.businessDocuments = {}), (changed = true);
  if (!db.messages) (db.messages = []), (changed = true);
  return changed;
}

function readDb() {
  const db = readDbRaw();
  if (!migrated) {
    migrated = true;
    if (migrateDb(db)) writeDb(db);
  } else if (!db.reviews || !db.businessOverrides) {
    migrateDb(db);
  }
  return db;
}

function readDbRaw() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    return structuredClone(initialData);
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch (e) {
    console.error('db.json okunamadı, başlangıç verisi kullanılıyor:', e.message);
    return structuredClone(initialData);
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user, extra = {}) {
  const { passwordHash, ...safe } = user;
  return { ...safe, isLoggedIn: true, ...extra };
}

// -------------------------------------------------------------
// YETKİLENDİRME
// -------------------------------------------------------------

/** Authorization: Bearer <token> başlığını doğrular, req.auth'a kullanıcıyı koyar. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Bu işlem için giriş yapmalısınız.' });
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Oturum süresi doldu, lütfen tekrar giriş yapın.' });
  }
  // Rol her istekte veritabanından okunur: yönetici rol değiştirdiğinde yeniden giriş gerekmez
  const current = readDb().users.find((u) => u.id === decoded.id);
  if (!current) return res.status(401).json({ error: 'Hesap bulunamadı, lütfen tekrar giriş yapın.' });
  req.auth = { ...decoded, role: current.role, email: current.email };
  next();
}

/** Yönetici e-postaları: bu adreslerle açılan ya da giriş yapan hesaplar yönetici olur. */
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'hsngnsbbh@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
/** Hesabın yönetici olması gerekiyorsa rolünü yükseltir (değişiklik olduysa true). */
function applyAdminRule(db, user) {
  const email = String(user.email || '').toLowerCase();
  const invited = (db.adminInvites || []).includes(email);
  if ((ADMIN_EMAILS.includes(email) || invited) && user.role !== 'admin') {
    user.role = 'admin';
    db.adminInvites = (db.adminInvites || []).filter((e) => e !== email);
    return true;
  }
  return false;
}
function requireAdmin(req, res, next) {
  if (req.auth?.role !== 'admin') return res.status(403).json({ error: 'Bu işlem yalnızca yöneticiye açıktır.' });
  next();
}

/** Müşteri randevuyu başlangıcından en az 2 saat önceye kadar iptal edebilir veya erteleyebilir (Kullanım Koşulları). */
const FREE_CHANGE_MS = 2 * 60 * 60 * 1000;
function startsAt(apt) {
  return new Date(`${apt.date}T${apt.timeSlot || '00:00'}:00`);
}
/** Hizmet süresi (dakika). Eski kayıtlarda yoksa 30 dakika sayılır. */
function durationOf(apt) {
  const d = Number(apt.durationMinutes);
  return Number.isFinite(d) && d > 0 ? Math.min(d, 480) : 30;
}
/**
 * Çakışma: aynı işletmede, iptal edilmemiş bir randevunun süresiyle üst üste binmek.
 * Bir işletme aynı anda tek randevu alır (ör. 11:00'deki 60 dakikalık randevu 11:00–12:00'ı doldurur;
 * 10:30'da başlayan 45 dakikalık hizmet de 11:15'e uzandığı için çakışır).
 */
function overlaps(db, businessId, date, timeSlot, durationMinutes, exceptId) {
  const start = startsAt({ date, timeSlot }).getTime();
  const end = start + durationMinutes * 60000;
  return db.appointments.some((a) => {
    if (a.businessId !== businessId || a.status === 'cancelled' || a.id === exceptId || a.date !== date) return false;
    const s = startsAt(a).getTime();
    return s < end && start < s + durationOf(a) * 60000;
  });
}
function tooLateForCustomer(auth, apt) {
  if (auth.role === 'admin' || auth.role === 'business_owner') return false;
  return startsAt(apt).getTime() - Date.now() < FREE_CHANGE_MS;
}

/** Randevuyu görme/değiştirme yetkisi: sahibi, ilgili işletmenin sahibi veya admin. */
function canAccessAppointment(auth, apt, db) {
  if (auth.role === 'admin') return true;
  if (apt.userId === auth.id) return true;
  if (auth.role === 'business_owner') {
    const owner = db.users.find((u) => u.id === auth.id);
    return owner && owner.linkedBusinessId === apt.businessId;
  }
  return false;
}

// -------------------------------------------------------------
// AUTH
// -------------------------------------------------------------

// Kayıt: kimse kendini admin olarak kaydedemez.
const SELF_SERVICE_ROLES = ['customer', 'business_owner'];

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role = 'customer', interests = [], linkedBusinessId } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'İsim, e-posta ve şifre zorunludur.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
  }
  if (!SELF_SERVICE_ROLES.includes(role)) {
    return res.status(403).json({ error: 'Bu rolle kayıt olunamaz.' });
  }

  const db = readDb();
  if (db.users.some((u) => u.email.toLowerCase() === String(email).toLowerCase())) {
    return res.status(409).json({ error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten var.' });
  }

  const newUser = {
    id: `usr-${Date.now()}`,
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    passwordHash: bcrypt.hashSync(String(password), 10),
    role,
    avatarUrl: '',
    interests: interests.length > 0 ? interests : ['hair', 'spa'],
    loyaltyPoints: 100,
    createdAt: new Date().toISOString(),
    ...cleanProfile(req.body),
  };
  // İşletme sahibi kaydı: işletme "onay bekliyor" olarak açılır, yönetici onaylayınca yayına çıkar.
  // Var olan bir işletmeye kayıtla sahip çıkılamaz (linkedBusinessId yalnızca yönetici tarafından verilir).
  let business;
  if (role === 'business_owner' && req.body.business && req.body.business.name) {
    business = createCustomBusiness(db, req.body.business, newUser);
    newUser.linkedBusinessId = business.id;
  }
  void linkedBusinessId;
  applyAdminRule(db, newUser);
  db.users.push(newUser);
  writeDb(db);

  res.status(201).json({
    message: 'Hesabınız oluşturuldu. Hoş geldiniz!',
    token: signToken(newUser),
    user: publicUser(newUser, { authProvider: 'email' }),
    business,
  });
});

/** Şifre tahminine karşı: 15 dakikada aynı e-posta için en fazla 10, aynı IP için en fazla 30 hatalı deneme. */
const loginFails = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
function recentFails(key) {
  const now = Date.now();
  const list = (loginFails.get(key) || []).filter((t) => now - t < LOGIN_WINDOW_MS);
  loginFails.set(key, list);
  return list;
}

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });

  const keys = [`e:${String(email).toLowerCase()}`, `ip:${req.ip}`];
  if (recentFails(keys[0]).length >= 10 || recentFails(keys[1]).length >= 30) {
    return res.status(429).json({ error: 'Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar dene ya da şifreni sıfırlamak için bize yaz.' });
  }

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user || !user.passwordHash || !bcrypt.compareSync(String(password), user.passwordHash)) {
    for (const k of keys) recentFails(k).push(Date.now());
    return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
  }
  loginFails.delete(keys[0]);
  if (applyAdminRule(db, user)) writeDb(db);

  res.json({ message: 'Giriş başarılı.', token: signToken(user), user: publicUser(user, { authProvider: 'email' }) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.auth.id);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (applyAdminRule(db, user)) writeDb(db);
  res.json({ user: publicUser(user) });
});

/**
 * Google ID token doğrulaması. Token Google'ın tokeninfo uç noktasında kontrol edilir
 * (imza, süre ve yayıncı Google tarafından doğrulanır); biz de hedef kitlenin (aud) bizim
 * istemci kimliğimiz olduğunu ve e-postanın doğrulanmış olduğunu kontrol ederiz.
 * Testlerde bu işlev app.locals.verifyGoogleToken ile değiştirilebilir.
 */
async function verifyGoogleToken(credential) {
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
  if (!res.ok) throw new Error('invalid');
  return res.json();
}
app.locals.verifyGoogleToken = verifyGoogleToken;

app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body || {};
  if (!GOOGLE_CLIENT_ID) return res.status(503).json({ error: 'Google ile giriş bu sunucuda yapılandırılmamış.' });
  if (!credential || typeof credential !== 'string') return res.status(400).json({ error: 'Google kimlik bilgisi eksik.' });

  let info;
  try {
    info = await app.locals.verifyGoogleToken(credential);
  } catch {
    return res.status(401).json({ error: 'Google oturumu doğrulanamadı. Lütfen tekrar deneyin.' });
  }
  const issuerOk = info && ['accounts.google.com', 'https://accounts.google.com'].includes(info.iss);
  const notExpired = info && Number(info.exp) * 1000 > Date.now();
  const verified = info && (info.email_verified === true || info.email_verified === 'true');
  if (!issuerOk || info.aud !== GOOGLE_CLIENT_ID || !notExpired || !verified || !info.email) {
    return res.status(401).json({ error: 'Google oturumu doğrulanamadı.' });
  }

  const db = readDb();
  const email = String(info.email).toLowerCase();
  let user = db.users.find((u) => u.email.toLowerCase() === email || (u.googleSub && u.googleSub === info.sub));
  let created = false;
  if (!user) {
    user = {
      id: `usr-${Date.now()}`,
      name: String(info.name || email.split('@')[0]).slice(0, 80),
      email,
      role: 'customer',
      avatarUrl: info.picture || '',
      interests: ['hair', 'spa'],
      loyaltyPoints: 100,
      googleSub: info.sub,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    created = true;
  } else if (!user.googleSub) {
    user.googleSub = info.sub;
    if (!user.avatarUrl && info.picture) user.avatarUrl = info.picture;
  }
  applyAdminRule(db, user);
  writeDb(db);
  res.status(created ? 201 : 200).json({
    message: created ? 'Google hesabınla Bookly hesabın oluşturuldu.' : 'Google ile giriş yapıldı.',
    token: signToken(user),
    user: publicUser(user, { authProvider: 'google' }),
  });
});

// -------------------------------------------------------------
// İLETİŞİM FORMU
// -------------------------------------------------------------

const CONTACT_TOPICS = ['Genel soru', 'Randevu sorunu', 'İşletme başvurusu', 'Hesap ve şifre', 'KVKK başvurusu'];
const contactHits = new Map(); // IP başına basit sınır: 10 dakikada 5 mesaj

app.post('/api/contact', (req, res) => {
  const { name, email, topic, message } = req.body || {};
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const recent = (contactHits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 5) return res.status(429).json({ error: 'Çok fazla mesaj gönderildi. Lütfen biraz sonra tekrar deneyin.' });

  if (!name || String(name).trim().length < 2) return res.status(400).json({ error: 'Adınızı yazın.' });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email))) return res.status(400).json({ error: 'Geçerli bir e-posta adresi yazın.' });
  if (!message || String(message).trim().length < 10) return res.status(400).json({ error: 'Mesajınız en az 10 karakter olmalı.' });

  const db = readDb();
  db.contactMessages = db.contactMessages || [];
  const entry = {
    id: `msg-${now}`,
    name: String(name).trim().slice(0, 100),
    email: String(email).trim().toLowerCase().slice(0, 200),
    topic: CONTACT_TOPICS.includes(topic) ? topic : 'Genel soru',
    message: String(message).trim().slice(0, 4000),
    createdAt: new Date(now).toISOString(),
    status: 'new',
  };
  db.contactMessages.push(entry);
  writeDb(db);
  contactHits.set(ip, [...recent, now]);
  res.status(201).json({ message: 'Mesajınız alındı.', id: entry.id });
});

app.get('/api/admin/contact-messages', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  res.json({ messages: [...(db.contactMessages || [])].reverse() });
});

app.put('/api/admin/contact-messages/:id', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const msg = (db.contactMessages || []).find((m) => m.id === req.params.id);
  if (!msg) return res.status(404).json({ error: 'Mesaj bulunamadı.' });
  msg.status = req.body?.status === 'new' ? 'new' : 'read';
  writeDb(db);
  res.json({ message: 'Güncellendi.', item: msg });
});

app.delete('/api/admin/contact-messages/:id', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const before = (db.contactMessages || []).length;
  db.contactMessages = (db.contactMessages || []).filter((m) => m.id !== req.params.id);
  if (db.contactMessages.length === before) return res.status(404).json({ error: 'Mesaj bulunamadı.' });
  writeDb(db);
  res.json({ message: 'Mesaj silindi.' });
});

// -------------------------------------------------------------
// RANDEVULAR
// -------------------------------------------------------------

/** Dolu saatler: kimin aldığı söylenmeden yalnızca tarih ve saat. Randevu ekranı bunları seçilemez gösterir. */
app.get('/api/businesses/:id/busy', (req, res) => {
  const db = readDb();
  const now = Date.now();
  res.json({
    busy: db.appointments
      .filter((a) => a.businessId === req.params.id && a.status !== 'cancelled' && startsAt(a).getTime() > now - 864e5)
      .map((a) => ({ date: a.date, timeSlot: a.timeSlot, durationMinutes: durationOf(a) })),
  });
});

app.get('/api/appointments', requireAuth, (req, res) => {
  const db = readDb();
  const list = (db.appointments || []).filter((a) => canAccessAppointment(req.auth, a, db));
  if (req.auth.role === 'customer') return res.json(list);
  // İşletme sahibi ve yönetici randevuyu kimin aldığını görür (ad ve telefon); e-posta ve diğer bilgiler paylaşılmaz.
  const byId = new Map(db.users.map((u) => [u.id, u]));
  res.json(
    list.map((a) => {
      const u = byId.get(a.userId);
      return { ...a, customerName: u ? u.name : 'Silinmiş hesap', customerPhone: u?.phoneNumber || undefined };
    })
  );
});

app.post('/api/appointments', requireAuth, (req, res) => {
  const {
    id,
    businessId,
    businessName,
    businessImage,
    serviceName,
    price,
    date,
    timeSlot,
    paymentMethod = 'pay_at_door',
    staffMemberName,
    personCount = 1,
    couponCode,
    discountAmount = 0,
    durationMinutes,
  } = req.body || {};

  if (!businessId || !serviceName || !date || !timeSlot || typeof price !== 'number') {
    return res.status(400).json({ error: 'Randevu bilgileri eksik.' });
  }

  const duration = durationOf({ durationMinutes });
  const db = readDb();
  if (overlaps(db, businessId, date, timeSlot, duration)) {
    return res.status(409).json({ error: 'Bu saat dilimi az önce doldu. Lütfen başka bir saat seçiniz.' });
  }

  const newApt = {
    id: id || `apt-${Date.now()}`,
    userId: req.auth.id, // istemcinin gönderdiği userId'ye güvenilmez
    businessId,
    businessName,
    businessImage,
    serviceName,
    price: Math.max(0, price),
    date,
    timeSlot,
    durationMinutes: duration,
    status: 'confirmed',
    paymentMethod,
    staffMemberName: staffMemberName || 'İlk Müsait Uzman',
    personCount,
    couponCode,
    discountAmount,
    createdAt: new Date().toISOString(),
  };
  db.appointments.unshift(newApt);

  const user = db.users.find((u) => u.id === req.auth.id);
  if (user) user.loyaltyPoints = (user.loyaltyPoints || 0) + 30;
  writeDb(db);

  res.status(201).json({ message: 'Randevu kaydedildi.', appointment: newApt });
});

app.put('/api/appointments/:id/reschedule', requireAuth, (req, res) => {
  const { date, timeSlot } = req.body || {};
  const db = readDb();
  const apt = db.appointments.find((a) => a.id === req.params.id);
  if (!apt) return res.status(404).json({ error: 'Randevu bulunamadı.' });
  if (!canAccessAppointment(req.auth, apt, db)) return res.status(403).json({ error: 'Bu randevu üzerinde yetkiniz yok.' });
  if (tooLateForCustomer(req.auth, apt)) {
    return res.status(409).json({ error: 'Randevuya 2 saatten az kaldığı için uygulamadan ertelenemez. Lütfen işletmeyle iletişime geçin.' });
  }

  if (!date || !timeSlot) return res.status(400).json({ error: 'Yeni tarih ve saat gerekli.' });
  if (overlaps(db, apt.businessId, date, timeSlot, durationOf(apt), apt.id)) return res.status(409).json({ error: 'Seçtiğiniz yeni saat dilimi az önce doldu.' });

  apt.date = date;
  apt.timeSlot = timeSlot;
  apt.status = 'confirmed';
  apt.updatedAt = new Date().toISOString();
  apt.movedBy = req.auth.role === 'customer' ? 'customer' : 'business';
  writeDb(db);
  res.json({ message: 'Randevu yeni tarihe taşındı.', appointment: apt });
});

app.delete('/api/appointments/:id', requireAuth, (req, res) => {
  const db = readDb();
  const apt = db.appointments.find((a) => a.id === req.params.id);
  if (!apt) return res.status(404).json({ error: 'Randevu bulunamadı.' });
  if (!canAccessAppointment(req.auth, apt, db)) return res.status(403).json({ error: 'Bu randevu üzerinde yetkiniz yok.' });
  if (tooLateForCustomer(req.auth, apt)) {
    return res.status(409).json({ error: 'Randevuya 2 saatten az kaldığı için uygulamadan iptal edilemez. Lütfen işletmeyle iletişime geçin.' });
  }

  apt.status = 'cancelled';
  apt.cancelledBy = req.auth.role === 'customer' ? 'customer' : 'business';
  apt.updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ message: 'Randevu iptal edildi.', appointment: apt });
});

/** İşletme sahibi (yalnızca kendi işletmesinin) ya da admin randevu durumunu günceller. */
app.put('/api/owner/appointments/:id/status', requireAuth, (req, res) => {
  const { status } = req.body || {};
  if (!['confirmed', 'completed', 'cancelled'].includes(status)) return res.status(400).json({ error: 'Geçersiz durum.' });
  if (!['business_owner', 'admin'].includes(req.auth.role)) return res.status(403).json({ error: 'Bu işlem işletme sahiplerine özeldir.' });
  const db = readDb();
  const apt = db.appointments.find((a) => a.id === req.params.id);
  if (!apt) return res.status(404).json({ error: 'Randevu bulunamadı.' });
  if (!canAccessAppointment(req.auth, apt, db)) return res.status(403).json({ error: 'Bu randevu sizin işletmenize ait değil.' });
  apt.status = status;
  apt.updatedAt = new Date().toISOString();
  if (status === 'cancelled') apt.cancelledBy = 'business';
  writeDb(db);
  res.json({ message: 'Randevu durumu güncellendi.', appointment: apt });
});

// -------------------------------------------------------------
// BİLDİRİMLER
// Ayrı bir tablo tutulmaz: randevu, yorum ve mesaj kayıtlarından her istekte üretilir.
// Okunmamış = kullanıcının en son "gördüm" dediği zamandan sonra olan.
// -------------------------------------------------------------

function buildNotifications(db, user) {
  const now = Date.now();
  const items = [];
  const add = (id, at, title, text, href, icon) => items.push({ id, at, title, text, href, icon });
  const fmt = (a) => `${a.date.split('-').reverse().join('.')} ${a.timeSlot}`;
  const byId = new Map(db.users.map((u) => [u.id, u]));

  if (user.role === 'customer') {
    const reviewed = new Set(db.reviews.filter((r) => r.userId === user.id).map((r) => r.appointmentId));
    for (const a of db.appointments.filter((x) => x.userId === user.id)) {
      const start = startsAt(a).getTime();
      add(`c-${a.id}`, a.createdAt, 'Randevun oluşturuldu', `${a.businessName} · ${fmt(a)} · ${a.serviceName}`, `/receipt/${a.id}`, 'calendar');
      if (a.status === 'cancelled' && a.cancelledBy === 'business')
        add(`x-${a.id}`, a.updatedAt || a.createdAt, 'İşletme randevunu iptal etti', `${a.businessName} · ${fmt(a)}. Başka bir saat seçebilirsin.`, `/business/${a.businessId}`, 'close-circle');
      if (a.movedBy === 'business' && a.status !== 'cancelled')
        add(`m-${a.id}-${a.updatedAt}`, a.updatedAt, 'Randevunun saati değişti', `${a.businessName} · yeni saat ${fmt(a)}`, `/receipt/${a.id}`, 'time');
      if (a.status === 'confirmed' && start > now && start - now < 24 * 3600e3)
        add(`r-${a.id}`, new Date(Math.max(start - 24 * 3600e3, Date.parse(a.createdAt))).toISOString(), 'Randevun yaklaşıyor', `${a.businessName} · ${fmt(a)}`, `/receipt/${a.id}`, 'alarm');
      if (a.status !== 'cancelled' && (a.status === 'completed' || start < now) && !reviewed.has(a.id))
        add(`v-${a.id}`, a.updatedAt && a.status === 'completed' ? a.updatedAt : new Date(start + 3600e3).toISOString(), 'Deneyimini değerlendir', `${a.businessName} · ${a.serviceName}`, `/review/${a.id}`, 'star');
    }
    const lastReply = new Map();
    for (const m of db.messages.filter((x) => x.customerId === user.id && x.from === 'business')) {
      const prev = lastReply.get(m.businessId);
      if (!prev || m.createdAt > prev.createdAt) lastReply.set(m.businessId, m);
    }
    for (const m of lastReply.values()) add(`msg-${m.id}`, m.createdAt, 'İşletme sana cevap yazdı', m.text.slice(0, 140), `/chat/${m.businessId}`, 'chatbubble');
  }

  if (user.role === 'business_owner' && user.linkedBusinessId) {
    const bid = user.linkedBusinessId;
    for (const a of db.appointments.filter((x) => x.businessId === bid)) {
      const who = byId.get(a.userId)?.name || 'Bir müşteri';
      add(`n-${a.id}`, a.createdAt, 'Yeni randevu', `${who} · ${fmt(a)} · ${a.serviceName}`, '/owner/dashboard', 'calendar');
      if (a.status === 'cancelled' && a.cancelledBy === 'customer') add(`x-${a.id}`, a.updatedAt || a.createdAt, 'Randevu iptal edildi', `${who} · ${fmt(a)}`, '/owner/dashboard', 'close-circle');
      if (a.movedBy === 'customer' && a.status !== 'cancelled') add(`m-${a.id}-${a.updatedAt}`, a.updatedAt, 'Randevu saati değişti', `${who} · yeni saat ${fmt(a)}`, '/owner/dashboard', 'time');
    }
    for (const r of db.reviews.filter((x) => x.businessId === bid)) add(`rv-${r.id}`, r.createdAt, `Yeni değerlendirme · ${r.rating}/5`, r.comment.slice(0, 140), `/business/${bid}`, 'star');
    const lastFrom = new Map();
    for (const m of db.messages.filter((x) => x.businessId === bid && x.from === 'customer')) {
      const prev = lastFrom.get(m.customerId);
      if (!prev || m.createdAt > prev.createdAt) lastFrom.set(m.customerId, m);
    }
    for (const m of lastFrom.values())
      add(`msg-${m.id}`, m.createdAt, `${byId.get(m.customerId)?.name || 'Müşteri'} mesaj yazdı`, m.text.slice(0, 140), `/chat/${bid}?customer=${m.customerId}`, 'chatbubble');
    const st = db.businessVerification?.[bid];
    const custom = db.customBusinesses.find((b) => b.id === bid);
    if (custom && st === 'approved' && custom.approvedAt) add(`ok-${bid}`, custom.approvedAt, 'İşletmen onaylandı', 'Artık aramalarda ve kategori sayfalarında görünüyorsun.', `/business/${bid}`, 'shield-checkmark');
  }

  if (user.role === 'admin') {
    for (const b of db.customBusinesses.filter((x) => (db.businessVerification || {})[x.id] === 'pending'))
      add(`p-${b.id}`, b.createdAt, 'Onay bekleyen işletme', `${b.name} · ${b.location}`, '/admin', 'storefront');
    for (const m of (db.contactMessages || []).filter((x) => x.status !== 'read')) add(`cm-${m.id}`, m.createdAt, `İletişim formu: ${m.topic}`, `${m.name}: ${m.message.slice(0, 120)}`, '/admin', 'mail');
  }

  const seen = user.notificationsSeenAt || '1970-01-01';
  return items
    .filter((i) => i.at && Date.parse(i.at) <= now + 60e3)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 60)
    .map((i) => ({ ...i, unread: i.at > seen }));
}

app.get('/api/notifications', requireAuth, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.auth.id);
  if (!user) return res.status(404).json({ error: 'Hesap bulunamadı.' });
  const list = buildNotifications(db, user);
  res.json({ notifications: list, unread: list.filter((n) => n.unread).length });
});

app.post('/api/notifications/seen', requireAuth, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.auth.id);
  if (!user) return res.status(404).json({ error: 'Hesap bulunamadı.' });
  user.notificationsSeenAt = new Date().toISOString();
  writeDb(db);
  res.json({ ok: true });
});

// -------------------------------------------------------------
// MESAJLAR (müşteri ↔ işletme)
// -------------------------------------------------------------

/** Bir konuşma: işletme + müşteri. Müşteri yalnızca kendi konuşmalarını, işletme sahibi yalnızca kendi işletmesininkileri görür. */
function threadKey(m) {
  return `${m.businessId}::${m.customerId}`;
}
function businessName(db, id) {
  return db.customBusinesses.find((b) => b.id === id)?.name || db.businessOverrides?.[id]?.name || null;
}

app.get('/api/messages', requireAuth, (req, res) => {
  const db = readDb();
  const me = db.users.find((u) => u.id === req.auth.id);
  const mine = db.messages.filter((m) =>
    req.auth.role === 'business_owner' ? m.businessId === me?.linkedBusinessId : req.auth.role === 'admin' ? false : m.customerId === req.auth.id
  );
  const threads = new Map();
  for (const m of mine) {
    const key = threadKey(m);
    const t = threads.get(key) || { businessId: m.businessId, customerId: m.customerId, last: m, unread: 0 };
    if (m.createdAt > t.last.createdAt) t.last = m;
    const fromOther = req.auth.role === 'business_owner' ? m.from === 'customer' : m.from === 'business';
    if (fromOther && !m.readAt) t.unread += 1;
    threads.set(key, t);
  }
  const byId = new Map(db.users.map((u) => [u.id, u]));
  res.json({
    threads: [...threads.values()]
      .sort((a, b) => b.last.createdAt.localeCompare(a.last.createdAt))
      .map((t) => ({
        businessId: t.businessId,
        businessName: businessName(db, t.businessId),
        customerId: t.customerId,
        customerName: req.auth.role === 'business_owner' ? byId.get(t.customerId)?.name || 'Silinmiş hesap' : undefined,
        lastText: t.last.text,
        lastFrom: t.last.from,
        lastAt: t.last.createdAt,
        unread: t.unread,
      })),
  });
});

function threadAccess(db, auth, businessId, customerId) {
  if (auth.role === 'customer') return customerId === auth.id;
  if (auth.role === 'business_owner') return ownsBusiness(db, auth, businessId);
  return false;
}

app.get('/api/messages/:businessId', requireAuth, (req, res) => {
  const db = readDb();
  const businessId = req.params.businessId;
  const customerId = req.auth.role === 'customer' ? req.auth.id : String(req.query.customer || '');
  if (!threadAccess(db, req.auth, businessId, customerId)) return res.status(403).json({ error: 'Bu konuşmayı göremezsin.' });
  const list = db.messages.filter((m) => m.businessId === businessId && m.customerId === customerId);
  // karşı taraftan gelenleri okundu say
  const other = req.auth.role === 'customer' ? 'business' : 'customer';
  let changed = false;
  for (const m of list) if (m.from === other && !m.readAt) (m.readAt = new Date().toISOString()), (changed = true);
  if (changed) writeDb(db);
  const customer = db.users.find((u) => u.id === customerId);
  res.json({ messages: list.map(({ id, from, text, createdAt, readAt }) => ({ id, from, text, createdAt, readAt })), customerName: req.auth.role === 'business_owner' ? customer?.name : undefined });
});

const messageHits = new Map();
app.post('/api/messages/:businessId', requireAuth, (req, res) => {
  const db = readDb();
  const businessId = req.params.businessId;
  const customerId = req.auth.role === 'customer' ? req.auth.id : String(req.body?.customerId || '');
  if (!threadAccess(db, req.auth, businessId, customerId)) return res.status(403).json({ error: 'Bu konuşmaya yazamazsın.' });
  if (req.auth.role === 'business_owner' && !db.messages.some((m) => m.businessId === businessId && m.customerId === customerId))
    return res.status(400).json({ error: 'İşletmeler yalnızca kendilerine yazan müşterilere cevap verebilir.' });
  const text = String(req.body?.text || '').trim().slice(0, 2000);
  if (!text) return res.status(400).json({ error: 'Mesaj boş olamaz.' });
  const now = Date.now();
  const recent = (messageHits.get(req.auth.id) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 20) return res.status(429).json({ error: 'Çok hızlı mesaj gönderiyorsun. Biraz bekle.' });
  messageHits.set(req.auth.id, [...recent, now]);
  const msg = {
    id: `m-${now}-${crypto.randomBytes(3).toString('hex')}`,
    businessId,
    customerId,
    from: req.auth.role === 'customer' ? 'customer' : 'business',
    text,
    createdAt: new Date(now).toISOString(),
  };
  db.messages.push(msg);
  writeDb(db);
  res.status(201).json({ message: { id: msg.id, from: msg.from, text: msg.text, createdAt: msg.createdAt } });
});

// -------------------------------------------------------------
// İŞLETME DOĞRULAMA (admin)
// -------------------------------------------------------------

/** Admin kararları: { işletmeId: 'approved' | 'rejected' | 'pending' }. Herkes okuyabilir, vitrin buna göre süzülür. */
app.get('/api/businesses/verification', (req, res) => {
  const db = readDb();
  res.json(db.businessVerification || {});
});

app.put('/api/admin/businesses/:id/verification', requireAuth, requireAdmin, (req, res) => {
  const { status } = req.body || {};
  if (!['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ error: 'Geçersiz durum.' });
  const db = readDb();
  db.businessVerification = { ...(db.businessVerification || {}), [req.params.id]: status };
  const custom = (db.customBusinesses || []).find((b) => b.id === req.params.id);
  if (custom) {
    custom.verificationStatus = status;
    custom.verified = status === 'approved';
    if (status === 'approved') custom.approvedAt = new Date().toISOString();
  }
  writeDb(db);
  res.json({ message: 'İşletme durumu kaydedildi.', id: req.params.id, status });
});

// -------------------------------------------------------------
// HESAP SİLME (KVKK m.7)
// -------------------------------------------------------------

/** Kullanıcının kendi düzenleyebildiği profil alanları; e-posta ve rol burada değişmez. */
function cleanProfile(body = {}) {
  const out = {};
  const text = (v, n) => String(v).trim().slice(0, n);
  if (typeof body.name === 'string' && body.name.trim().length >= 2) out.name = text(body.name, 80);
  for (const [k, n] of [['city', 40], ['district', 60], ['phoneNumber', 30], ['birthDate', 30]]) if (typeof body[k] === 'string') out[k] = text(body[k], n);
  if (typeof body.avatarUrl === 'string' && (body.avatarUrl === '' || /^(https:\/\/|\/uploads\/)/.test(body.avatarUrl))) out.avatarUrl = text(body.avatarUrl, 500);
  if (Array.isArray(body.interests)) out.interests = body.interests.filter((x) => typeof x === 'string').slice(0, 20);
  return out;
}

app.put('/api/auth/me', requireAuth, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.auth.id);
  if (!user) return res.status(404).json({ error: 'Hesap bulunamadı.' });
  const patch = cleanProfile(req.body);
  if (req.body?.name !== undefined && !patch.name) return res.status(400).json({ error: 'Adın en az 2 harf olmalı.' });
  Object.assign(user, patch);
  writeDb(db);
  res.json({ message: 'Bilgilerin kaydedildi.', user: publicUser(user) });
});

/** Şifre değiştir. Google ile açılmış ve hiç şifresi olmayan hesap ilk şifresini mevcut şifre sormadan belirler. */
app.put('/api/auth/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 6) return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalı.' });
  const db = readDb();
  const user = db.users.find((u) => u.id === req.auth.id);
  if (!user) return res.status(404).json({ error: 'Hesap bulunamadı.' });
  if (user.passwordHash && !bcrypt.compareSync(String(currentPassword || ''), user.passwordHash)) return res.status(401).json({ error: 'Mevcut şifren yanlış.' });
  user.passwordHash = bcrypt.hashSync(newPassword, 10);
  writeDb(db);
  res.json({ message: 'Şifren değiştirildi.' });
});

app.delete('/api/auth/me', requireAuth, (req, res) => {
  if (req.auth.role === 'admin') return res.status(403).json({ error: 'Yönetici hesabı buradan silinemez.' });
  const db = readDb();
  const before = db.users.length;
  db.users = db.users.filter((u) => u.id !== req.auth.id);
  if (db.users.length === before) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  db.messages = (db.messages || []).filter((m) => m.customerId !== req.auth.id);
  // Gelecekteki randevular iptal edilir; geçmiş kayıtlar işletmenin muhasebesi için kimliksizleştirilir.
  const now = Date.now();
  db.appointments = db.appointments.map((a) => {
    if (a.userId !== req.auth.id) return a;
    const future = startsAt(a).getTime() > now;
    return { ...a, userId: 'silinmis-kullanici', status: future && a.status === 'confirmed' ? 'cancelled' : a.status };
  });
  writeDb(db);
  res.json({ message: 'Hesabınız ve kişisel verileriniz silindi.' });
});

// -------------------------------------------------------------
// HEDİYE KARTLARI
// -------------------------------------------------------------

app.get('/api/loyalty/gift-cards', requireAuth, (req, res) => {
  const db = readDb();
  const me = db.users.find((u) => u.id === req.auth.id);
  res.json((db.giftCards || []).filter((g) => req.auth.role === 'admin' || g.senderName === me?.name));
});

app.post('/api/loyalty/gift-cards', requireAuth, (req, res) => {
  const { recipientName, recipientEmail, amount, message } = req.body || {};
  const value = Number(amount);
  if (!recipientName || !recipientEmail || !Number.isFinite(value) || value <= 0) {
    return res.status(400).json({ error: 'Alıcı bilgileri ve geçerli bir tutar gereklidir.' });
  }
  const db = readDb();
  const me = db.users.find((u) => u.id === req.auth.id);
  const newCard = {
    id: `gc-${Date.now()}`,
    senderName: me?.name || 'Bookly Kullanıcısı',
    recipientName,
    recipientEmail,
    amount: value,
    message,
    code: `GIFT-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${value}`,
    createdAt: new Date().toISOString(),
  };
  db.giftCards.unshift(newCard);
  writeDb(db);
  res.status(201).json({ message: 'Hediye kartı kaydedildi.', giftCard: newCard });
});

// -------------------------------------------------------------
// YAPAY ZEKÂ (Claude API)
// -------------------------------------------------------------

async function askClaude(system, userContent, maxTokens = 700) {
  const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: AI_MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: userContent }],
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`AI isteği başarısız (${response.status}): ${detail.slice(0, 200)}`);
  }
  const data = await response.json();
  return (data.content || []).map((c) => c.text || '').join('').trim();
}

/** Modelin cevabındaki ilk JSON nesnesini ayıklar. */
function parseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI cevabı JSON içermiyor.');
  return JSON.parse(text.slice(start, end + 1));
}

app.get('/api/ai/status', (req, res) => {
  res.json({ enabled: Boolean(ANTHROPIC_API_KEY), model: ANTHROPIC_API_KEY ? AI_MODEL : null });
});

/**
 * AI Concierge: kullanıcının doğal dil isteğini, istemcinin gönderdiği işletme listesiyle eşleştirir.
 * Model sadece listede olan işletme kimliklerini önerebilir; uydurma işletme dönmez.
 */
app.post('/api/ai/concierge', async (req, res) => {
  if (!ANTHROPIC_API_KEY) return res.status(503).json({ error: 'AI anahtarı tanımlı değil.', fallback: true });

  const { message, businesses = [], history = [] } = req.body || {};
  if (!message || typeof message !== 'string') return res.status(400).json({ error: 'Mesaj gerekli.' });

  const catalog = businesses.slice(0, 80).map((b) => ({
    id: String(b.id),
    ad: b.name,
    kategori: b.category,
    konum: b.location,
    puan: b.rating,
    enUcuzHizmet: b.minPrice,
    hizmetler: (b.services || []).slice(0, 6),
  }));

  const system = [
    'Sen Bookly adlı Ankara merkezli randevu uygulamasının Türkçe konuşan asistanısın.',
    'Kullanıcının isteğini (hizmet, semt, bütçe, puan, zaman) anla ve SADECE verilen kataloktaki işletmelerden en uygun en fazla 3 tanesini öner.',
    'Katalogda uygun işletme yoksa bunu dürüstçe söyle ve boş liste döndür. Fiyat veya özellik uydurma.',
    'Cevabın yalnızca şu biçimde JSON olsun: {"reply": "kısa, samimi 1-3 cümle", "businessIds": ["id", ...]}',
  ].join(' ');

  const recent = history.slice(-6).map((h) => `${h.sender === 'user' ? 'Kullanıcı' : 'Asistan'}: ${h.text}`).join('\n');
  const content = `Katalog:\n${JSON.stringify(catalog)}\n\nÖnceki konuşma:\n${recent || '(yok)'}\n\nKullanıcının yeni mesajı: ${message}`;

  try {
    const result = parseJson(await askClaude(system, content));
    const known = new Set(catalog.map((c) => c.id));
    res.json({
      reply: String(result.reply || ''),
      businessIds: (result.businessIds || []).map(String).filter((id) => known.has(id)).slice(0, 3),
      model: AI_MODEL,
    });
  } catch (e) {
    console.error(e.message);
    res.status(502).json({ error: 'AI şu an cevap veremedi.', fallback: true });
  }
});

/** Yorum sentezi: bir işletmenin yorumlarından özet ve skorlar üretir. */
app.post('/api/ai/review-summary', async (req, res) => {
  if (!ANTHROPIC_API_KEY) return res.status(503).json({ error: 'AI anahtarı tanımlı değil.', fallback: true });
  const { businessName, reviews = [] } = req.body || {};
  if (!reviews.length) return res.status(400).json({ error: 'Yorum gerekli.' });

  const system =
    'Müşteri yorumlarını analiz eden bir asistansın. Yalnızca verilen yorumlara dayan, uydurma. ' +
    'Cevabın yalnızca şu JSON olsun: {"summary": "tek cümlelik Türkçe özet", "sentimentScore": 0-100 arası olumlu yorum oranı, ' +
    '"topStrengths": ["en fazla 3 kısa güçlü yön"], "concerns": ["en fazla 2 kısa şikâyet, yoksa boş"]}';
  const list = reviews.slice(0, 40).map((r, i) => `${i + 1}. (${r.rating}/5) ${r.comment}`).join('\n');

  try {
    const result = parseJson(await askClaude(system, `İşletme: ${businessName}\nYorumlar:\n${list}`, 500));
    res.json({ ...result, model: AI_MODEL, reviewCount: reviews.length });
  } catch (e) {
    console.error(e.message);
    res.status(502).json({ error: 'AI şu an cevap veremedi.', fallback: true });
  }
});


// -------------------------------------------------------------
// İŞLETMELER: sahiplerin düzenlemeleri, yeni işletmeler, yorumlar (herkesin gördüğü ortak veri)
// -------------------------------------------------------------

/** İşletme sahibinin ve yöneticinin değiştirebileceği alanlar */
const EDITABLE_FIELDS = ['name', 'aboutText', 'workingHours', 'phone', 'address', 'services', 'staffList', 'imageUrl', 'gallery', 'storefront', 'promoText', 'isOpenForBooking', 'amenities'];
const CATEGORY_IDS = ['hair', 'barber', 'nail', 'makeup', 'spa', 'fitness', 'pet', 'workshop', 'restaurant', 'cafe', 'health', 'sports', 'tutoring', 'consulting', 'auto_mechanic', 'car_wash'];

function cleanPatch(body) {
  const patch = {};
  for (const key of EDITABLE_FIELDS) if (body[key] !== undefined) patch[key] = body[key];
  if (patch.name !== undefined) patch.name = String(patch.name).trim().slice(0, 80);
  if (patch.aboutText !== undefined) patch.aboutText = String(patch.aboutText).slice(0, 1500);
  if (patch.promoText !== undefined) patch.promoText = String(patch.promoText).slice(0, 160);
  if (patch.gallery !== undefined) patch.gallery = (Array.isArray(patch.gallery) ? patch.gallery : []).map(String).slice(0, 12);
  if (patch.services !== undefined) {
    patch.services = (Array.isArray(patch.services) ? patch.services : []).slice(0, 40).map((s, i) => ({
      id: String(s.id || `srv-${Date.now()}-${i}`),
      name: String(s.name || '').slice(0, 80),
      description: String(s.description || '').slice(0, 200),
      price: Math.max(0, Math.round(Number(s.price) || 0)),
      durationMinutes: Math.max(5, Math.min(600, Math.round(Number(s.durationMinutes) || 30))),
    })).filter((s) => s.name);
  }
  if (patch.staffList !== undefined) {
    patch.staffList = (Array.isArray(patch.staffList) ? patch.staffList : []).slice(0, 30).map((s, i) => ({
      id: String(s.id || `stf-${Date.now()}-${i}`),
      name: String(s.name || '').slice(0, 60),
      title: String(s.title || '').slice(0, 60),
      avatarUrl: String(s.avatarUrl || ''),
      rating: Number(s.rating) || 5,
    })).filter((s) => s.name);
  }
  if (patch.storefront !== undefined) {
    const sf = patch.storefront || {};
    patch.storefront = {
      order: (Array.isArray(sf.order) ? sf.order : []).map(String).slice(0, 12),
      hidden: (Array.isArray(sf.hidden) ? sf.hidden : []).map(String).slice(0, 12),
      template: sf.template ? String(sf.template).slice(0, 30) : undefined,
    };
  }
  return patch;
}

function createCustomBusiness(db, data, owner) {
  const city = String(data.city || '').trim() || 'Ankara';
  const district = String(data.district || '').trim() || 'Merkez';
  const business = {
    id: `biz-${Date.now()}`,
    name: String(data.name).trim().slice(0, 80),
    categoryId: CATEGORY_IDS.includes(data.categoryId) ? data.categoryId : 'hair',
    location: `${district}, ${city}`,
    address: String(data.address || `${district}/${city}`).slice(0, 160),
    phone: String(data.phone || '').slice(0, 30),
    workingHours: 'Pazartesi - Cumartesi: 09:00 - 19:00',
    aboutText: '',
    rating: 0,
    reviewCount: 0,
    priceRange: '₺₺',
    imageUrl: '',
    aiSummary: '',
    verified: false,
    verificationStatus: 'pending',
    isOpenForBooking: true,
    documents: [],
    services: [],
    reviews: [],
    staffList: [{ id: `stf-${Date.now()}`, name: owner.name, title: 'İşletme sahibi', avatarUrl: '', rating: 5 }],
    availableSlots: {},
    coordinates: data.lat && data.lng ? { lat: Number(data.lat), lng: Number(data.lng), district } : undefined,
    ownerId: owner.id,
    createdAt: new Date().toISOString(),
  };
  db.customBusinesses.push(business);
  db.businessVerification = { ...(db.businessVerification || {}), [business.id]: 'pending' };
  return business;
}

/** Herkesin gördüğü güncel işletme verisi: onaylar, sahiplerin düzenlemeleri, yeni işletmeler, yorumlar */
app.get('/api/businesses/state', (req, res) => {
  const db = readDb();
  res.json({
    verification: db.businessVerification || {},
    overrides: db.businessOverrides || {},
    custom: db.customBusinesses || [],
    reviews: (db.reviews || []).map(({ userId, ...r }) => r),
  });
});

function ownsBusiness(db, auth, businessId) {
  if (auth.role === 'admin') return true;
  const user = db.users.find((u) => u.id === auth.id);
  return auth.role === 'business_owner' && user?.linkedBusinessId === businessId;
}

/** İşletme sahibi (yalnızca kendi işletmesi) ya da yönetici işletme bilgilerini ve vitrin düzenini günceller */
app.put('/api/businesses/:id', requireAuth, (req, res) => {
  const db = readDb();
  if (!ownsBusiness(db, req.auth, req.params.id)) return res.status(403).json({ error: 'Bu işletmeyi düzenleme yetkin yok.' });
  const patch = cleanPatch(req.body || {});
  if (patch.name === '') return res.status(400).json({ error: 'İşletme adı boş olamaz.' });
  const custom = db.customBusinesses.find((b) => b.id === req.params.id);
  if (custom) Object.assign(custom, patch);
  else db.businessOverrides[req.params.id] = { ...(db.businessOverrides[req.params.id] || {}), ...patch };
  writeDb(db);
  res.json({ message: 'Değişiklikler kaydedildi.', id: req.params.id, patch });
});

/** Hesabı olan işletme sahibi yeni işletme başvurusu yapar (onay bekler) */
app.post('/api/owner/businesses', requireAuth, (req, res) => {
  if (req.auth.role !== 'business_owner') return res.status(403).json({ error: 'Önce işletme hesabı açmalısın.' });
  if (!req.body?.name) return res.status(400).json({ error: 'İşletme adı gerekli.' });
  const db = readDb();
  const user = db.users.find((u) => u.id === req.auth.id);
  const business = createCustomBusiness(db, req.body, user);
  user.linkedBusinessId = business.id;
  writeDb(db);
  res.status(201).json({ message: 'Başvurun alındı. Onaylandığında işletmen aramalarda görünür.', business });
});

/** Müşteri, gittiği (saati geçmiş ve iptal edilmemiş) randevu için bir kez yorum yazar */
app.post('/api/reviews', requireAuth, (req, res) => {
  const { appointmentId, rating, comment } = req.body || {};
  const r = Math.round(Number(rating));
  const text = String(comment || '').trim();
  if (!(r >= 1 && r <= 5)) return res.status(400).json({ error: 'Puan 1 ile 5 arasında olmalı.' });
  if (text.length < 10) return res.status(400).json({ error: 'Yorumun en az 10 karakter olsun.' });
  const db = readDb();
  const apt = db.appointments.find((a) => a.id === appointmentId);
  if (!apt || apt.userId !== req.auth.id) return res.status(404).json({ error: 'Randevu bulunamadı.' });
  if (apt.status === 'cancelled') return res.status(400).json({ error: 'İptal edilen randevuya yorum yazılamaz.' });
  if (apt.status !== 'completed' && startsAt(apt) > Date.now()) return res.status(400).json({ error: 'Yorumu randevudan sonra yazabilirsin.' });
  if (db.reviews.some((x) => x.appointmentId === appointmentId)) return res.status(409).json({ error: 'Bu randevu için zaten yorum yazdın.' });
  const user = db.users.find((u) => u.id === req.auth.id);
  const parts = String(user?.name || 'Bookly kullanıcısı').trim().split(/\s+/);
  const review = {
    id: `rev-${Date.now()}`,
    businessId: apt.businessId,
    appointmentId,
    userId: req.auth.id,
    userName: parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0],
    source: 'bookly_internal',
    rating: r,
    comment: text.slice(0, 1000),
    serviceName: apt.serviceName,
    date: new Date().toISOString(),
  };
  db.reviews.unshift(review);
  writeDb(db);
  const { userId, ...publicReview } = review;
  res.status(201).json({ message: 'Yorumun yayınlandı. Teşekkürler!', review: publicReview });
});

// -------------------------------------------------------------
// YÖNETİM
// -------------------------------------------------------------

app.get('/api/admin/overview', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const now = Date.now();
  const count = (role) => db.users.filter((u) => u.role === role).length;
  const pending = Object.values(db.businessVerification || {}).filter((s) => s === 'pending').length;
  res.json({
    users: db.users.length,
    customers: count('customer'),
    owners: count('business_owner'),
    admins: count('admin'),
    appointments: db.appointments.length,
    upcoming: db.appointments.filter((a) => a.status !== 'cancelled' && startsAt(a) > now).length,
    cancelled: db.appointments.filter((a) => a.status === 'cancelled').length,
    reviews: db.reviews.length,
    newBusinesses: db.customBusinesses.length,
    pendingBusinesses: pending,
    messages: (db.contactMessages || []).length,
    unreadMessages: (db.contactMessages || []).filter((m) => m.status !== 'read').length,
    adminInvites: db.adminInvites,
    protectedAdmins: ADMIN_EMAILS,
    documentCounts: Object.fromEntries(Object.entries(db.businessDocuments || {}).map(([id, l]) => [id, l.length]).filter(([, n]) => n > 0)),
  });
});

app.get('/api/admin/users', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const q = String(req.query.q || '').toLocaleLowerCase('tr-TR');
  const list = db.users
    .filter((u) => !q || u.email.toLowerCase().includes(q) || String(u.name).toLocaleLowerCase('tr-TR').includes(q))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, 300)
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      linkedBusinessId: u.linkedBusinessId,
      createdAt: u.createdAt,
      google: Boolean(u.googleSub),
      appointments: db.appointments.filter((a) => a.userId === u.id).length,
      protected: ADMIN_EMAILS.includes(u.email.toLowerCase()),
    }));
  res.json({ users: list, total: db.users.length });
});

/** E-postayla rol ver: hesap varsa hemen, yoksa yönetici davetiyesi olarak (o e-postayla hesap açılınca) */
app.put('/api/admin/roles', requireAuth, requireAdmin, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = req.body?.role;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Geçerli bir e-posta yaz.' });
  if (!['customer', 'business_owner', 'admin'].includes(role)) return res.status(400).json({ error: 'Geçersiz rol.' });
  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    if (role !== 'admin') return res.status(404).json({ error: 'Bu e-postayla kayıtlı hesap yok.' });
    if (!db.adminInvites.includes(email)) db.adminInvites.push(email);
    writeDb(db);
    return res.json({ message: `${email} henüz kayıtlı değil. Bu adresle hesap açıldığında yönetici olacak.`, invited: true });
  }
  if (role !== 'admin' && ADMIN_EMAILS.includes(email)) return res.status(400).json({ error: 'Bu hesap ana yönetici; rolü değiştirilemez.' });
  if (role !== 'admin' && user.id === req.auth.id) return res.status(400).json({ error: 'Kendi yöneticiliğini kaldıramazsın.' });
  if (role === 'business_owner') {
    const bid = req.body?.linkedBusinessId ? String(req.body.linkedBusinessId) : user.linkedBusinessId;
    if (!bid) return res.status(400).json({ error: 'İşletme sahibi yapmak için işletme numarası gir.' });
    user.linkedBusinessId = bid;
  }
  user.role = role;
  writeDb(db);
  res.json({ message: `${user.name} artık ${role === 'admin' ? 'yönetici' : role === 'business_owner' ? 'işletme sahibi' : 'müşteri'}.`, user: { id: user.id, email: user.email, role: user.role, linkedBusinessId: user.linkedBusinessId } });
});

app.delete('/api/admin/invites/:email', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  db.adminInvites = db.adminInvites.filter((e) => e !== String(req.params.email).toLowerCase());
  writeDb(db);
  res.json({ message: 'Davet kaldırıldı.' });
});

app.delete('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (user.id === req.auth.id || ADMIN_EMAILS.includes(user.email.toLowerCase())) return res.status(400).json({ error: 'Bu hesap silinemez.' });
  db.users = db.users.filter((u) => u.id !== user.id);
  db.messages = (db.messages || []).filter((m) => m.customerId !== user.id);
  db.appointments = db.appointments.filter((a) => a.userId !== user.id);
  db.reviews = db.reviews.filter((r) => r.userId !== user.id);
  writeDb(db);
  res.json({ message: `${user.email} silindi.` });
});

/** Şifresini unutan kullanıcı için geçici şifre üretir; yönetici bunu kişiye iletir, kişi girince profilinden değiştirir. */
app.post('/api/admin/users/:id/reset-password', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const temp = Array.from(crypto.randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');
  user.passwordHash = bcrypt.hashSync(temp, 10);
  writeDb(db);
  res.json({ message: `${user.email} için geçici şifre oluşturuldu.`, tempPassword: temp });
});

app.get('/api/admin/appointments', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const byId = new Map(db.users.map((u) => [u.id, u]));
  const list = [...db.appointments]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, 200)
    .map((a) => ({ ...a, userName: byId.get(a.userId)?.name, userEmail: byId.get(a.userId)?.email }));
  res.json({ appointments: list, total: db.appointments.length });
});

app.get('/api/admin/reviews', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const byId = new Map(db.users.map((u) => [u.id, u]));
  res.json({ reviews: db.reviews.map((r) => ({ ...r, userEmail: byId.get(r.userId)?.email })) });
});

app.delete('/api/admin/reviews/:id', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const before = db.reviews.length;
  db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
  if (db.reviews.length === before) return res.status(404).json({ error: 'Yorum bulunamadı.' });
  writeDb(db);
  res.json({ message: 'Yorum kaldırıldı.' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', serverTime: new Date().toISOString(), ai: Boolean(ANTHROPIC_API_KEY), google: Boolean(GOOGLE_CLIENT_ID) });
});

if (require.main === module) app.listen(PORT, '0.0.0.0', () => {
  console.log(`Bookly API çalışıyor: http://localhost:${PORT}`);
  console.log(ANTHROPIC_API_KEY ? `AI etkin (model: ${AI_MODEL})` : 'AI kapalı: .env dosyasına ANTHROPIC_API_KEY ekleyin (uygulama kural tabanlı moda düşer).');
});

module.exports = { app };
