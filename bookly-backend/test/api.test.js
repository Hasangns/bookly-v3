// Bookly API testleri: node --test (Node 20+ ile gelir, ek paket gerekmez)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DB = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bookly-test-')), 'db.json');
process.env.BOOKLY_DB_FILE = DB;
process.env.JWT_SECRET = 'test-secret';
process.env.BOOKLY_KEEP_TEST_ADMIN = '1';
process.env.BOOKLY_UPLOAD_DIR = path.join(path.dirname(DB), 'uploads');
process.env.BOOKLY_DOC_DIR = path.join(path.dirname(DB), 'documents');
process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';
const { app } = require('../server');

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function call(method, url, { body, token } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const login = async (email, password) => (await call('POST', '/api/auth/login', { body: { email, password } })).data.token;
const register = async (email) =>
  (await call('POST', '/api/auth/register', { body: { name: 'Test', email, password: '123456' } })).data.token;

function inHours(h) {
  const d = new Date(Date.now() + h * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, timeSlot: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}

test('kimse kendini admin olarak kaydedemez', async () => {
  const r = await call('POST', '/api/auth/register', { body: { name: 'x', email: 'hacker@x.com', password: '123456', role: 'admin' } });
  assert.equal(r.status, 403);
});

test('yanlış şifreyle giriş yapılamaz, doğru şifreyle yapılır', async () => {
  const bad = await call('POST', '/api/auth/login', { body: { email: 'hasan.gunes@gmail.com', password: 'yanlis' } });
  assert.equal(bad.status, 401);
  assert.ok(await login('hasan.gunes@gmail.com', '123456'));
});

test('token olmadan randevular okunamaz', async () => {
  assert.equal((await call('GET', '/api/appointments')).status, 401);
});

test('aynı işletme, tarih ve saate ikinci randevu 409 alır', async () => {
  const token = await register('cakisma@test.com');
  const slot = { businessId: '7', serviceName: 'Test', price: 100, date: '2030-01-10', timeSlot: '10:00' };
  assert.equal((await call('POST', '/api/appointments', { body: slot, token })).status, 201);
  assert.equal((await call('POST', '/api/appointments', { body: slot, token })).status, 409);
});

test('başkasının randevusu iptal edilemez', async () => {
  const a = await register('sahip@test.com');
  const b = await register('baskasi@test.com');
  const { data } = await call('POST', '/api/appointments', {
    body: { businessId: '8', serviceName: 'Test', price: 100, date: '2030-02-01', timeSlot: '11:00' },
    token: a,
  });
  assert.equal((await call('DELETE', `/api/appointments/${data.appointment.id}`, { token: b })).status, 403);
});

test('müşteri son 2 saatte iptal edemez, işletme sahibi edebilir', async () => {
  const customer = await register('gec@test.com');
  const { data } = await call('POST', '/api/appointments', {
    body: { businessId: '1', serviceName: 'Kesim', price: 550, ...inHours(1) },
    token: customer,
  });
  const id = data.appointment.id;
  assert.equal((await call('DELETE', `/api/appointments/${id}`, { token: customer })).status, 409);
  const owner = await login('owner@nordatelier.com', '123456');
  assert.equal((await call('PUT', `/api/owner/appointments/${id}/status`, { body: { status: 'cancelled' }, token: owner })).status, 200);
});

test('işletme sahibi başka işletmenin randevusunu değiştiremez', async () => {
  const customer = await register('baska-isletme@test.com');
  const { data } = await call('POST', '/api/appointments', {
    body: { businessId: '9', serviceName: 'Test', price: 100, date: '2030-03-01', timeSlot: '12:00' },
    token: customer,
  });
  const owner = await login('owner@nordatelier.com', '123456'); // Selin Kuaför = işletme 1
  const r = await call('PUT', `/api/owner/appointments/${data.appointment.id}/status`, { body: { status: 'completed' }, token: owner });
  assert.equal(r.status, 403);
});

test('işletme onayını yalnızca admin değiştirir ve kalıcıdır', async () => {
  const customer = await register('onay@test.com');
  assert.equal((await call('PUT', '/api/admin/businesses/5/verification', { body: { status: 'rejected' }, token: customer })).status, 403);
  const admin = await login('admin@bookly.com', 'admin123');
  assert.equal((await call('PUT', '/api/admin/businesses/5/verification', { body: { status: 'rejected' }, token: admin })).status, 200);
  assert.equal((await call('GET', '/api/businesses/verification')).data['5'], 'rejected');
});

test('kullanıcı hesabını silebilir, sonra giriş yapamaz', async () => {
  const token = await register('silinecek@test.com');
  assert.equal((await call('DELETE', '/api/auth/me', { token })).status, 200);
  const r = await call('POST', '/api/auth/login', { body: { email: 'silinecek@test.com', password: '123456' } });
  assert.equal(r.status, 401);
});

// ---------------------------------------------------------------- Google ile giriş
test('Google ile giriş: geçerli token ile hesap oluşur, yanlış "aud" reddedilir', async () => {
  const CLIENT = process.env.GOOGLE_CLIENT_ID;
  const good = { iss: 'https://accounts.google.com', aud: CLIENT, sub: 'g-123', email: 'Ayse@Gmail.com', email_verified: 'true', name: 'Ayşe Yılmaz', exp: String(Math.floor(Date.now() / 1000) + 600) };
  app.locals.verifyGoogleToken = async (cred) => {
    if (cred === 'good') return good;
    if (cred === 'wrong-aud') return { ...good, aud: 'baska-uygulama' };
    if (cred === 'unverified') return { ...good, email_verified: 'false' };
    throw new Error('invalid');
  };
  const first = await call('POST', '/api/auth/google', { body: { credential: 'good' } });
  assert.equal(first.status, 201);
  assert.equal(first.data.user.email, 'ayse@gmail.com');
  assert.equal(first.data.user.authProvider, 'google');
  assert.ok(first.data.token);
  assert.equal(first.data.user.passwordHash, undefined);

  const again = await call('POST', '/api/auth/google', { body: { credential: 'good' } });
  assert.equal(again.status, 200, 'ikinci girişte aynı hesap kullanılmalı');
  assert.equal(again.data.user.id, first.data.user.id);

  assert.equal((await call('POST', '/api/auth/google', { body: { credential: 'wrong-aud' } })).status, 401);
  assert.equal((await call('POST', '/api/auth/google', { body: { credential: 'unverified' } })).status, 401);
  assert.equal((await call('POST', '/api/auth/google', { body: { credential: 'garbage' } })).status, 401);
  assert.equal((await call('POST', '/api/auth/google', { body: {} })).status, 400);
});

// ---------------------------------------------------------------- İletişim formu
test('İletişim formu: doğrulama, kayıt ve yalnızca adminin okuyabilmesi', async () => {
  assert.equal((await call('POST', '/api/contact', { body: { name: 'A', email: 'x', message: 'kısa' } })).status, 400);
  const ok = await call('POST', '/api/contact', {
    body: { name: 'Mehmet Demir', email: 'mehmet@example.com', topic: 'Randevu sorunu', message: 'Randevumu iptal edemiyorum, yardımcı olur musunuz?' },
  });
  assert.equal(ok.status, 201);
  const customer = await login('hasan.gunes@gmail.com', '123456');
  assert.equal((await call('GET', '/api/admin/contact-messages', { token: customer })).status, 403);
  const admin = await login('admin@bookly.com', 'admin123');
  const list = await call('GET', '/api/admin/contact-messages', { token: admin });
  assert.equal(list.status, 200);
  assert.equal(list.data.messages[0].topic, 'Randevu sorunu');
});

test('yönetici e-postası: hsngnsbbh@gmail.com ile açılan hesap yönetici olur, davetle başka e-posta da yönetici yapılabilir', async () => {
  const r = await call('POST', '/api/auth/register', { body: { name: 'Hasan G', email: 'hsngnsbbh@gmail.com', password: 'sifre123' } });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.role, 'admin');
  const admin = r.data.token;
  const ov = await call('GET', '/api/admin/overview', { token: admin });
  assert.equal(ov.status, 200);
  assert.ok(ov.data.users >= 1);
  const inv = await call('PUT', '/api/admin/roles', { token: admin, body: { email: 'yeni.yonetici@example.com', role: 'admin' } });
  assert.equal(inv.status, 200);
  assert.equal(inv.data.invited, true);
  const r2 = await call('POST', '/api/auth/register', { body: { name: 'Yeni Y', email: 'yeni.yonetici@example.com', password: 'sifre123' } });
  assert.equal(r2.data.user.role, 'admin');
  // var olan müşteriyi yönetici yap; rol değişikliği yeniden giriş gerektirmez
  const c = await call('POST', '/api/auth/register', { body: { name: 'Ayşe Y', email: 'ayse.y@example.com', password: 'sifre123' } });
  assert.equal((await call('GET', '/api/admin/users', { token: c.data.token })).status, 403);
  await call('PUT', '/api/admin/roles', { token: admin, body: { email: 'ayse.y@example.com', role: 'admin' } });
  assert.equal((await call('GET', '/api/admin/users', { token: c.data.token })).status, 200);
  // ana yöneticinin rolü düşürülemez
  const bad = await call('PUT', '/api/admin/roles', { token: c.data.token, body: { email: 'hsngnsbbh@gmail.com', role: 'customer' } });
  assert.equal(bad.status, 400);
});

test('hazır işletme hesabı yalnızca kendi işletmesini düzenler; değişiklik herkese görünür', async () => {
  // yönetici bir hesabı işletme 1'in sahibi yapar (hazır işletme hesaplarının şifreleri kodda yok)
  const admin = await login('admin@bookly.com', 'admin123');
  const owner = await register('sahip1@example.com');
  const set = await call('PUT', '/api/admin/roles', { token: admin, body: { email: 'sahip1@example.com', role: 'business_owner', linkedBusinessId: '1' } });
  assert.equal(set.status, 200);
  const ok = await call('PUT', '/api/businesses/1', { token: owner, body: { aboutText: 'Yeni tanıtım', storefront: { order: ['reviews', 'photos'], hidden: ['staff'] }, services: [{ name: 'Kesim', price: 400, durationMinutes: 30 }] } });
  assert.equal(ok.status, 200);
  const no = await call('PUT', '/api/businesses/2', { token: owner, body: { aboutText: 'x' } });
  assert.equal(no.status, 403);
  const state = await call('GET', '/api/businesses/state');
  assert.equal(state.data.overrides['1'].aboutText, 'Yeni tanıtım');
  assert.deepEqual(state.data.overrides['1'].storefront.order, ['reviews', 'photos']);
  assert.equal(state.data.overrides['1'].services[0].price, 400);
});

test('yorum: geçmiş randevuya bir kez yazılır, gelecek randevuya yazılamaz', async () => {
  const token = await login('hasan.gunes@gmail.com', '123456');
  const ok = await call('POST', '/api/reviews', { token, body: { appointmentId: 'apt-1', rating: 5, comment: 'Çok memnun kaldım, teşekkürler.' } });
  assert.equal(ok.status, 201);
  assert.equal(ok.data.review.userId, undefined);
  const again = await call('POST', '/api/reviews', { token, body: { appointmentId: 'apt-1', rating: 4, comment: 'İkinci yorum denemesi.' } });
  assert.equal(again.status, 409);
  const future = await call('POST', '/api/reviews', { token, body: { appointmentId: 'apt-2', rating: 5, comment: 'Henüz gitmedim ama güzel.' } });
  assert.equal(future.status, 400);
  const state = await call('GET', '/api/businesses/state');
  assert.ok(state.data.reviews.some((r) => r.appointmentId === 'apt-1' && r.businessId === '1'));
});

test('işletme sahibi kaydı yeni işletmeyi onay bekler durumda açar; fotoğraf yüklenir', async () => {
  const r = await call('POST', '/api/auth/register', { body: { name: 'Mert K', email: 'mert.k@example.com', password: 'sifre123', role: 'business_owner', business: { name: 'Mert Berber', categoryId: 'barber', city: 'Ankara', district: 'Çankaya' } } });
  assert.equal(r.status, 201);
  assert.equal(r.data.business.verificationStatus, 'pending');
  assert.equal(r.data.user.linkedBusinessId, r.data.business.id);
  const state = await call('GET', '/api/businesses/state');
  assert.ok(state.data.custom.some((b) => b.id === r.data.business.id));
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const up = await call('POST', '/api/owner/photos', { token: r.data.token, body: { dataUrl: png } });
  assert.equal(up.status, 201);
  const img = await fetch(base + up.data.url);
  assert.equal(img.status, 200);
  const cust = await login('hasan.gunes@gmail.com', '123456');
  assert.equal((await call('POST', '/api/owner/photos', { token: cust, body: { dataUrl: png } })).status, 403);
});

test('işletme belgeleri gizlidir: sahibi yükler, yalnızca sahibi ve yönetici indirir', async () => {
  const r = await call('POST', '/api/auth/register', { body: { name: 'Ece T', email: 'ece.t@example.com', password: 'sifre123', role: 'business_owner', business: { name: 'Ece Güzellik', categoryId: 'beauty', city: 'İzmir', district: 'Bornova' } } });
  const owner = r.data.token;
  const bid = r.data.business.id;
  const pdf = 'data:application/pdf;base64,' + Buffer.from('%PDF-1.4\n%test\n').toString('base64');
  const up = await call('POST', '/api/owner/documents', { token: owner, body: { businessId: bid, kind: 'Vergi levhası', name: 'levha.pdf', dataUrl: pdf } });
  assert.equal(up.status, 201);
  assert.equal(up.data.document.file, undefined);
  const list = await call('GET', `/api/businesses/${bid}/documents`, { token: owner });
  assert.equal(list.data.documents.length, 1);
  const docUrl = `/api/documents/${up.data.document.id}/file`;
  assert.equal((await fetch(base + docUrl)).status, 401);
  const cust = await login('hasan.gunes@gmail.com', '123456');
  assert.equal((await fetch(base + docUrl, { headers: { authorization: `Bearer ${cust}` } })).status, 404);
  const own = await fetch(base + docUrl, { headers: { authorization: `Bearer ${owner}` } });
  assert.equal(own.status, 200);
  assert.equal(own.headers.get('content-type'), 'application/pdf');
  assert.equal((await call('POST', '/api/owner/documents', { token: cust, body: { businessId: bid, dataUrl: pdf } })).status, 403);
  assert.equal((await call('DELETE', `/api/owner/documents/${up.data.document.id}`, { token: owner })).status, 200);
});

test('yönetici iletişim mesajını okundu yapar ve siler', async () => {
  await call('POST', '/api/contact', { body: { name: 'Ayşe', email: 'ayse@example.com', topic: 'Genel soru', message: 'Merhaba, bir sorum olacaktı.' } });
  const admin = await login('admin@bookly.com', 'admin123');
  const list = await call('GET', '/api/admin/contact-messages', { token: admin });
  const id = list.data.messages[0].id;
  assert.equal((await call('PUT', `/api/admin/contact-messages/${id}`, { token: admin, body: { status: 'read' } })).data.item.status, 'read');
  assert.equal((await call('DELETE', `/api/admin/contact-messages/${id}`, { token: admin })).status, 200);
  const cust = await login('hasan.gunes@gmail.com', '123456');
  assert.equal((await call('DELETE', `/api/admin/contact-messages/${id}`, { token: cust })).status, 403);
});

test('şifre değiştirme ve yöneticinin geçici şifre vermesi', async () => {
  const token = await register('sifre.test@example.com');
  assert.equal((await call('PUT', '/api/auth/password', { token, body: { currentPassword: 'yanlis', newPassword: 'yenisifre1' } })).status, 401);
  assert.equal((await call('PUT', '/api/auth/password', { token, body: { currentPassword: '123456', newPassword: 'yenisifre1' } })).status, 200);
  assert.ok(await login('sifre.test@example.com', 'yenisifre1'));
  const admin = await login('admin@bookly.com', 'admin123');
  const users = await call('GET', '/api/admin/users?q=sifre.test', { token: admin });
  const reset = await call('POST', `/api/admin/users/${users.data.users[0].id}/reset-password`, { token: admin });
  assert.equal(reset.status, 200);
  assert.ok(await login('sifre.test@example.com', reset.data.tempPassword));
  assert.equal((await call('POST', `/api/admin/users/${users.data.users[0].id}/reset-password`, { token })).status, 403);
});

test('mesajlaşma: müşteri işletmeye yazar, yalnızca o işletmenin sahibi görür ve cevaplar', async () => {
  const cust = await register('mesaj.musteri@example.com');
  const admin = await login('admin@bookly.com', 'admin123');
  const ownerTok = await register('mesaj.sahip@example.com');
  await call('PUT', '/api/admin/roles', { token: admin, body: { email: 'mesaj.sahip@example.com', role: 'business_owner', linkedBusinessId: '7' } });
  const other = await register('mesaj.baska@example.com');
  await call('PUT', '/api/admin/roles', { token: admin, body: { email: 'mesaj.baska@example.com', role: 'business_owner', linkedBusinessId: '8' } });

  assert.equal((await call('POST', '/api/messages/7', { token: cust, body: { text: 'Cumartesi açık mısınız?' } })).status, 201);
  const threads = await call('GET', '/api/messages', { token: ownerTok });
  assert.equal(threads.data.threads.length, 1);
  assert.equal(threads.data.threads[0].unread, 1);
  const customerId = threads.data.threads[0].customerId;
  assert.equal((await call('GET', `/api/messages/7?customer=${customerId}`, { token: other })).status, 403);
  assert.equal((await call('POST', '/api/messages/7', { token: ownerTok, body: { customerId, text: 'Evet, 10:00-18:00.' } })).status, 201);
  const mine = await call('GET', '/api/messages/7', { token: cust });
  assert.deepEqual(mine.data.messages.map((m) => m.from), ['customer', 'business']);
  // işletme, kendisine yazmamış birine mesaj başlatamaz
  assert.equal((await call('POST', '/api/messages/7', { token: ownerTok, body: { customerId: 'usr-yok', text: 'Merhaba' } })).status, 400);
});

test('dolu saatler kimin aldığı söylenmeden listelenir', async () => {
  const token = await login('hasan.gunes@gmail.com', '123456');
  const slot = inHours(72);
  await call('POST', '/api/appointments', { token, body: { businessId: '9', businessName: 'X', serviceName: 'Y', price: 100, ...slot } });
  const busy = await call('GET', '/api/businesses/9/busy');
  assert.ok(busy.data.busy.some((b) => b.date === slot.date && b.timeSlot === slot.timeSlot));
  assert.equal(busy.data.busy[0].userId, undefined);
});

test('bildirimler: müşteri randevusunu, işletme yeni randevuyu görür; gördüm deyince okunmuş olur', async () => {
  const admin = await login('admin@bookly.com', 'admin123');
  const owner = await register('bildirim.sahip@example.com');
  await call('PUT', '/api/admin/roles', { token: admin, body: { email: 'bildirim.sahip@example.com', role: 'business_owner', linkedBusinessId: '11' } });
  const cust = await register('bildirim.musteri@example.com');
  const slot = inHours(10);
  const apt = await call('POST', '/api/appointments', { token: cust, body: { businessId: '11', businessName: 'Onbir', serviceName: 'Kesim', price: 300, ...slot } });
  const c = await call('GET', '/api/notifications', { token: cust });
  assert.ok(c.data.notifications.some((n) => n.title === 'Randevun oluşturuldu'));
  assert.ok(c.data.notifications.some((n) => n.title === 'Randevun yaklaşıyor'));
  const o = await call('GET', '/api/notifications', { token: owner });
  assert.ok(o.data.notifications.some((n) => n.title === 'Yeni randevu' && n.unread));
  await call('PUT', `/api/owner/appointments/${apt.data.appointment.id}/status`, { token: owner, body: { status: 'cancelled' } });
  const c2 = await call('GET', '/api/notifications', { token: cust });
  assert.ok(c2.data.notifications.some((n) => n.title === 'İşletme randevunu iptal etti'));
  await call('POST', '/api/notifications/seen', { token: cust });
  assert.equal((await call('GET', '/api/notifications', { token: cust })).data.unread, 0);
});

test('çok sayıda hatalı girişten sonra hesap 15 dakika kilitlenir', async () => {
  await register('kilit.test@example.com');
  for (let i = 0; i < 10; i++) await call('POST', '/api/auth/login', { body: { email: 'kilit.test@example.com', password: 'yanlis' + i } });
  const r = await call('POST', '/api/auth/login', { body: { email: 'kilit.test@example.com', password: '123456' } });
  assert.equal(r.status, 429);
});

test('hizmet süresi boyunca saat dolu sayılır: üst üste binen randevu reddedilir', async () => {
  const token = await register('sure.test@example.com');
  const base10 = inHours(96);
  const d = base10.date;
  const mk = (timeSlot, durationMinutes) => call('POST', '/api/appointments', { token, body: { businessId: '13', businessName: 'X', serviceName: 'Y', price: 100, date: d, timeSlot, durationMinutes } });
  assert.equal((await mk('11:00', 60)).status, 201);
  assert.equal((await mk('10:30', 45)).status, 409); // 10:30–11:15, 11:00 ile çakışır
  assert.equal((await mk('11:30', 30)).status, 409); // 11:00–12:00 içinde
  assert.equal((await mk('10:00', 60)).status, 201); // 10:00–11:00, tam sınırda biter
  assert.equal((await mk('12:00', 30)).status, 201);
  const busy = await call('GET', '/api/businesses/13/busy');
  assert.ok(busy.data.busy.some((b) => b.timeSlot === '11:00' && b.durationMinutes === 60));
});
