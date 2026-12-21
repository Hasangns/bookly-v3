/**
 * Derleme sonrası SEO adımı (yalnızca web yayını için):
 *   npm run build:web   →   expo export + bu betik
 *
 * Tek sayfalık uygulama (SPA) arama motorlarına boş bir <div id="root"> gösterir. Bu betik her önemli
 * sayfa için ayrı bir index.html üretir: doğru <title>, açıklama, kanonik adres, Open Graph,
 * schema.org (JSON-LD) ve JavaScript yüklenene kadar görünen sade bir içerik (H1, adres, telefon,
 * hizmetler, bağlantılar). Uygulama yüklenince React bu içeriği kendi ekranıyla değiştirir.
 * EXPO_PUBLIC_SITE_URL tanımlıysa sitemap.xml de üretilir.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.resolve(process.argv[2] || path.join(ROOT, 'dist'));

// .env içindeki EXPO_PUBLIC_SITE_URL (process.env öncelikli)
function readEnv(name) {
  if (process.env[name]) return process.env[name];
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return '';
  const line = fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.startsWith(`${name}=`));
  return line ? line.slice(name.length + 1).trim() : '';
}
process.env.EXPO_PUBLIC_SITE_URL = readEnv('EXPO_PUBLIC_SITE_URL');

// constants/seo.ts, constants/site.ts, data/photos.ts ve data/mock.ts'i geçici ESM dosyalarına çevir
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bookly-seo-'));
const sources = { seo: 'constants/seo.ts', site: 'constants/site.ts', photos: 'data/photos.ts', provinces: 'data/provinces.ts', generated: 'data/generated.ts', sampleReviews: 'data/sampleReviews.ts', mock: 'data/mock.ts' };
for (const [name, rel] of Object.entries(sources)) {
  let code = ts.transpileModule(fs.readFileSync(path.join(ROOT, rel), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  code = code
    .replace(/from ['"]\.\.\/data\/mock['"]/g, "from './mock.mjs'")
    .replace(/from ['"]\.\/site['"]/g, "from './site.mjs'")
    .replace(/from ['"]\.\/photos['"]/g, "from './photos.mjs'")
    .replace(/from ['"]\.\/provinces['"]/g, "from './provinces.mjs'")
    .replace(/from ['"]\.\/generated['"]/g, "from './generated.mjs'")
    .replace(/from ['"]\.\/sampleReviews['"]/g, "from './sampleReviews.mjs'")
    .replace(/^import .* from ['"](\.\.\/types|@\/types)['"];?$/gm, '');
  fs.writeFileSync(path.join(tmp, `${name}.mjs`), code);
}
const seo = await import(pathToFileURL(path.join(tmp, 'seo.mjs')).href);
const { SITE } = await import(pathToFileURL(path.join(tmp, 'site.mjs')).href);
const { businesses } = await import(pathToFileURL(path.join(tmp, 'mock.mjs')).href);

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = (obj) => `<script type="application/ld+json" data-prerender>${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

function page({ route, title, description, h1, body = '', ld = [], image }) {
  const full = title ? `${title} | ${SITE.name}` : SITE.title;
  const url = seo.absoluteUrl(route);
  const og = image || seo.absoluteUrl('/og-image.png');
  const head = [
    `<meta name="description" content="${esc(description)}" data-prerender>`,
    url ? `<link rel="canonical" href="${esc(url)}" data-prerender>` : '',
    `<meta property="og:site_name" content="${esc(SITE.name)}" data-prerender>`,
    `<meta property="og:locale" content="${SITE.locale}" data-prerender>`,
    `<meta property="og:type" content="website" data-prerender>`,
    `<meta property="og:title" content="${esc(full)}" data-prerender>`,
    `<meta property="og:description" content="${esc(description)}" data-prerender>`,
    url ? `<meta property="og:url" content="${esc(url)}" data-prerender>` : '',
    og ? `<meta property="og:image" content="${esc(og)}" data-prerender>` : '',
    `<meta name="twitter:card" content="summary_large_image" data-prerender>`,
    ...ld.map(jsonLd),
  ]
    .filter(Boolean)
    .join('\n    ');
  const fallback = `<main style="font-family:system-ui,sans-serif;max-width:760px;margin:0 auto;padding:32px 20px;color:#1C1814;line-height:1.6">
      <p><a href="/" style="color:#C2410C;font-weight:700;text-decoration:none">bookly</a></p>
      <h1 style="font-size:32px;line-height:1.2;margin:16px 0">${esc(h1)}</h1>
      <p>${esc(description)}</p>${body}
    </main>`;
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(full)}</title>`)
    .replace(/<meta name="description"[^>]*>\s*/g, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${fallback}</div>`);
  const out = route === '/' ? path.join(DIST, 'index.html') : path.join(DIST, route, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return route;
}

const approved = businesses.filter((b) => b.verificationStatus === 'approved');
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const routes = [];

// Ana sayfa
routes.push(
  page({
    route: '/',
    title: '',
    description: SITE.description,
    h1: 'Yakınındaki işletmelerden online randevu al.',
    body: `<h2>Hizmetler</h2>${list(Object.keys(seo.CATEGORY_SEO).map((id) => link(seo.categoryPath(id), seo.CATEGORY_SEO[id].phrase)))}
      <h2>Sık arananlar</h2>${list(seo.popularSearches(10).map((p) => link(p.path, p.label)))}`,
    ld: [seo.organizationJsonLd(), seo.websiteJsonLd()],
  })
);

// Kurumsal sayfalar
const STATIC = [
  ['/hakkimizda', 'Hakkımızda', 'Bookly, yerel işletmelerin boş saatlerini tek yerde toplayan bir online randevu platformudur.', 'Randevu almak bir telefon kadar kolay olmalı.'],
  ['/isletmeler-icin', 'İşletmeler için online randevu sistemi', 'Kuaför, berber, klinik, spa ve halı saha gibi işletmeler için online randevu sistemi: tek takvim, çakışma koruması, hatırlatmalar ve doluluk raporları.', 'Boş saatlerini müşteriye dönüştür.'],
  ['/yardim', 'Yardım ve sık sorulan sorular', "Bookly'de randevu alma, iptal, saat değiştirme, hesap güvenliği ve işletme doğrulama hakkında sık sorulan sorular.", 'Yardım ve sık sorulan sorular'],
  ['/iletisim', 'İletişim', 'Bookly ekibine randevu, işletme başvurusu veya KVKK talepleriniz için ulaşın.', 'Bize ulaşın'],
  ['/legal/privacy', 'Gizlilik ve KVKK Aydınlatma Metni', 'Bookly hangi kişisel verileri neden işler, nerede saklar ve KVKK kapsamındaki haklarınız.', 'Gizlilik ve KVKK Aydınlatma Metni'],
  ['/legal/terms', 'Kullanım Koşulları', 'Bookly kullanım koşulları ve iptal politikası.', 'Kullanım Koşulları'],
  ['/legal/cookies', 'Çerez Politikası', 'Bookly hangi bilgileri tarayıcınızda saklar ve hangi üçüncü taraf hizmetleri yükler.', 'Çerez Politikası'],
];
for (const [route, title, description, h1] of STATIC) routes.push(page({ route, title, description, h1 }));

// Kategori ve kategori + yer sayfaları
for (const p of seo.categoryPages(businesses)) {
  const copy = seo.categoryPageCopy(p.categoryId, p.place, p.count);
  const items = seo.businessesFor(p.categoryId, p.place, businesses);
  routes.push(
    page({
      route: p.path,
      title: copy.title,
      description: copy.description,
      h1: copy.h1,
      body: list(items.map((b) => `${link(`/business/${b.id}`, b.name)} – ${esc(b.location)}, ${b.reviewCount ? `${b.rating.toFixed(1)} puan (${b.reviewCount} değerlendirme)` : 'yeni işletme'}`)),
      ld: [
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: copy.h1,
          numberOfItems: items.length,
          itemListElement: items.slice(0, 30).map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.name, url: seo.absoluteUrl(`/business/${b.id}`) || undefined })),
        },
      ],
    })
  );
}

// İşletme sayfaları
for (const b of approved) {
  const copy = seo.businessPageCopy(b);
  const tel = seo.telHref(b.phone);
  const district = seo.businessDistrict(b);
  const city = seo.businessCity(b);
  const crumbs = [
    { name: 'Bookly', path: '/' },
    { name: seo.categoryName(b.categoryId), path: seo.categoryPath(b.categoryId) },
    { name: b.name, path: `/business/${b.id}` },
  ];
  routes.push(
    page({
      route: `/business/${b.id}`,
      title: copy.title,
      description: copy.description,
      h1: b.name,
      image: b.imageUrl,
      body: `<p>${esc(seo.categoryName(b.categoryId))} · ${esc(district)}, ${esc(city)}</p>
      <p>Adres: ${esc(b.address || b.location)}${b.phone ? ` · Telefon: ${tel ? `<a href="${tel}">${esc(b.phone)}</a>` : esc(b.phone)}` : ''}</p>
      ${b.workingHours ? `<p>Çalışma saatleri: ${esc(b.workingHours)}</p>` : ''}
      <h2>Hizmetler</h2>${list((b.services || []).map((s) => `${esc(s.name)} – ${s.price} TL, ${s.durationMinutes} dk`))}
      <p>${link(`/booking/${b.id}`, 'Online randevu al')} · ${link(seo.categoryPath(b.categoryId), `Diğer ${seo.categoryName(b.categoryId).toLocaleLowerCase('tr-TR')} işletmeleri`)}</p>`,
      ld: [seo.businessJsonLd(b), seo.breadcrumbJsonLd(crumbs)],
    })
  );
}

// Site haritası (yalnızca yayın adresi biliniyorsa)
if (SITE.url) {
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
    .map((r) => `  <url><loc>${esc(seo.absoluteUrl(r))}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), xml);
  const robots = path.join(DIST, 'robots.txt');
  const base = fs.existsSync(robots) ? fs.readFileSync(robots, 'utf8').replace(/\nSitemap:.*$/m, '') : 'User-agent: *\nAllow: /\n';
  fs.writeFileSync(robots, `${base.trimEnd()}\nSitemap: ${SITE.url}/sitemap.xml\n`);
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`SEO: ${routes.length} sayfa için HTML üretildi${SITE.url ? ', sitemap.xml yazıldı' : ' (EXPO_PUBLIC_SITE_URL yok: sitemap atlandı)'}.`);
