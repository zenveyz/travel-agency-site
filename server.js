// Safar: сервер сайта турагентства.
// Без внешних зависимостей: нужен только Node.js 18+.
//   node server.js           -> http://localhost:3000
// Настройки в файле .env (см. .env.example).

'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUB = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const TOURS_FILE = path.join(DATA, 'tours.json');
const BOOKINGS_FILE = path.join(DATA, 'bookings.json');
const UPLOADS = path.join(PUB, 'uploads');

// ---- .env ------------------------------------------------------------------
(function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
})();

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const TG_TOKEN = process.env.TG_BOT_TOKEN || '';
const TG_CHAT = process.env.TG_CHAT_ID || '';

if (!ADMIN_PASSWORD) console.warn('! ADMIN_PASSWORD не задан в .env: вход в админку отключён.');
if (!TG_TOKEN || !TG_CHAT) console.warn('! TG_BOT_TOKEN / TG_CHAT_ID не заданы: заявки сохраняются только в data/bookings.json.');

// ---- helpers ---------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJSON(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}
function send(res, code, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(code, {
    'Content-Type': isObj ? MIME['.json'] : 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('too_large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(new Error('bad_json')); }
    });
    req.on('error', reject);
  });
}
const str = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// ---- admin sessions --------------------------------------------------------
const sessions = new Map(); // token -> expiry
const SESSION_MS = 12 * 60 * 60 * 1000;
function isAdmin(req) {
  const m = (req.headers.authorization || '').match(/^Bearer (\w+)$/);
  if (!m) return false;
  const exp = sessions.get(m[1]);
  if (!exp || exp < Date.now()) { sessions.delete(m[1]); return false; }
  return true;
}
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// ---- rate limits (per IP) --------------------------------------------------
const hits = new Map();
function limited(req, key, max, windowMs) {
  const ip = req.socket.remoteAddress || '?';
  const k = key + ':' + ip; const now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  return arr.length > max;
}

// ---- telegram --------------------------------------------------------------
async function telegram(text) {
  if (!TG_TOKEN || !TG_CHAT) return { ok: false, skipped: true };
  try {
    const r = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TG_CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    const j = await r.json();
    if (!j.ok) console.error('Telegram error:', j.description);
    return { ok: !!j.ok };
  } catch (e) {
    console.error('Telegram недоступен:', e.message);
    return { ok: false };
  }
}

// ---- tours -----------------------------------------------------------------
const LANGS = ['ru', 'uz', 'en'];
function cleanTour(t) {
  const loc = (o, max) => Object.fromEntries(LANGS.map((l) => [l, str(o && o[l], max)]));
  return {
    id: str(t.id, 40) || crypto.randomBytes(4).toString('hex'),
    country: str(t.country, 20),
    title: loc(t.title, 120),
    text: loc(t.text, 600),
    hotel: str(t.hotel, 120),
    stars: Math.max(0, Math.min(5, parseInt(t.stars, 10) || 0)),
    nights: Math.max(0, Math.min(60, parseInt(t.nights, 10) || 0)),
    meals: str(t.meals, 10),
    date: str(t.date, 10),
    until: str(t.until, 10),
    price: Math.max(0, Number(t.price) || 0),
    oldPrice: Math.max(0, Number(t.oldPrice) || 0),
    image: /^(\/uploads\/[\w.-]+|\/img\/[\w.-]+|https:\/\/[^\s"'<>]+)?$/.test(str(t.image, 300)) ? str(t.image, 300) : '',
    active: t.active !== false,
  };
}
function publicTours() {
  const today = new Date().toISOString().slice(0, 10);
  return readJSON(TOURS_FILE, []).filter((t) => t.active && (!t.until || t.until >= today));
}

// ---- routes ----------------------------------------------------------------
async function api(req, res, url) {
  const p = url.pathname;

  if (p === '/api/tours' && req.method === 'GET') return send(res, 200, publicTours());

  if (p === '/api/book' && req.method === 'POST') {
    if (limited(req, 'book', 5, 10 * 60 * 1000)) return send(res, 429, { ok: false, error: 'rate' });
    let b; try { b = await readBody(req, 10_000); } catch { return send(res, 400, { ok: false }); }
    if (b.website) return send(res, 200, { ok: true }); // honeypot для ботов
    const booking = {
      id: Date.now().toString(36) + crypto.randomBytes(2).toString('hex'),
      at: new Date().toISOString(),
      name: str(b.name, 80), phone: str(b.phone, 40), contact: str(b.contact, 60),
      destination: str(b.destination, 40), tourId: str(b.tourId, 40),
      date: str(b.date, 20), people: str(b.people, 10), comment: str(b.comment, 500),
      lang: LANGS.includes(b.lang) ? b.lang : 'ru',
    };
    if (booking.name.length < 2 || !/\d{6,}/.test(booking.phone.replace(/\D/g, ''))) {
      return send(res, 400, { ok: false, error: 'fields' });
    }
    const tour = booking.tourId ? readJSON(TOURS_FILE, []).find((t) => t.id === booking.tourId) : null;
    const all = readJSON(BOOKINGS_FILE, []); all.push(booking); writeJSON(BOOKINGS_FILE, all);

    const lines = [
      '🧳 <b>Новая заявка</b>',
      `👤 ${esc(booking.name)}`,
      `📞 ${esc(booking.phone)}`,
      booking.contact && `💬 ${esc(booking.contact)}`,
      tour ? `🔥 Тур: <b>${esc(tour.title.ru || tour.id)}</b>, ${tour.nights} ноч., $${tour.price}` :
        booking.destination && `📍 Направление: ${esc(booking.destination)}`,
      booking.date && `📅 Дата: ${esc(booking.date)}`,
      booking.people && `👥 Человек: ${esc(booking.people)}`,
      booking.comment && `📝 ${esc(booking.comment)}`,
      `🌐 Язык сайта: ${booking.lang.toUpperCase()}`,
    ].filter(Boolean);
    const tg = await telegram(lines.join('\n'));
    return send(res, 200, { ok: true, telegram: tg.ok });
  }

  if (p === '/api/admin/login' && req.method === 'POST') {
    if (limited(req, 'login', 8, 15 * 60 * 1000)) return send(res, 429, { ok: false, error: 'rate' });
    let b; try { b = await readBody(req, 2_000); } catch { return send(res, 400, { ok: false }); }
    if (!ADMIN_PASSWORD || !safeEqual(b.password || '', ADMIN_PASSWORD)) return send(res, 401, { ok: false });
    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, Date.now() + SESSION_MS);
    return send(res, 200, { ok: true, token });
  }

  if (p.startsWith('/api/admin/')) {
    if (!isAdmin(req)) return send(res, 401, { ok: false });

    if (p === '/api/admin/tours' && req.method === 'GET') return send(res, 200, readJSON(TOURS_FILE, []));

    if (p === '/api/admin/tours' && req.method === 'PUT') {
      let b; try { b = await readBody(req, 500_000); } catch { return send(res, 400, { ok: false }); }
      if (!Array.isArray(b)) return send(res, 400, { ok: false });
      const tours = b.slice(0, 200).map(cleanTour);
      writeJSON(TOURS_FILE, tours);
      return send(res, 200, { ok: true, tours });
    }

    if (p === '/api/admin/bookings' && req.method === 'GET') {
      return send(res, 200, readJSON(BOOKINGS_FILE, []).slice(-200).reverse());
    }

    if (p === '/api/admin/upload' && req.method === 'POST') {
      let b; try { b = await readBody(req, 8_000_000); } catch { return send(res, 413, { ok: false }); }
      const m = String(b.data || '').match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) return send(res, 400, { ok: false, error: 'type' });
      const buf = Buffer.from(m[2], 'base64');
      const magic = buf.subarray(0, 12).toString('hex');
      const ext = magic.startsWith('89504e47') ? 'png' : magic.startsWith('ffd8ff') ? 'jpg'
        : (magic.startsWith('52494646') && buf.subarray(8, 12).toString() === 'WEBP') ? 'webp' : null;
      if (!ext) return send(res, 400, { ok: false, error: 'type' });
      const name = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS, name), buf);
      return send(res, 200, { ok: true, url: '/uploads/' + name });
    }

    if (p === '/api/admin/tg-test' && req.method === 'POST') {
      const r = await telegram('✅ Сайт Safar подключён. Сюда будут приходить заявки.');
      return send(res, 200, { ok: r.ok, configured: !r.skipped });
    }
  }

  return send(res, 404, { ok: false });
}

function serveStatic(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Bad request'); }
  if (rel === '/') rel = '/index.html';
  if (!path.extname(rel)) rel += '.html'; // /hot-tours -> hot-tours.html
  const file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB + path.sep)) return send(res, 403, 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': (ext === '.html' || ext === '.js' || ext === '.css') ? 'no-cache' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

fs.mkdirSync(UPLOADS, { recursive: true });
if (!fs.existsSync(BOOKINGS_FILE)) writeJSON(BOOKINGS_FILE, []);

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch((e) => { console.error(e); send(res, 500, { ok: false }); });
  } else if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res, url);
  } else send(res, 405, 'Method not allowed');
}).listen(PORT, () => {
  console.log(`Safar запущен: http://localhost:${PORT}`);
  console.log(`Админка:       http://localhost:${PORT}/admin`);
});
