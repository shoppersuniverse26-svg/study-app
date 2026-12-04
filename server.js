const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(express.json({ limit: '1mb' }));

const DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DIR, { recursive: true });
const SECRET = process.env.SECRET || 'local-dev-secret-change-me';

// ---------- ফাইলে ডেটা পড়া/লেখা ----------
function rd(f, d) { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { return d; } }
function wr(f, v) { fs.writeFileSync(path.join(DIR, f), JSON.stringify(v)); }

// ---------- পাসওয়ার্ড ও লগইন টোকেন ----------
function hashPw(pw, salt) { return crypto.scryptSync(pw, salt, 64).toString('hex'); }
function sign(v) { return crypto.createHmac('sha256', SECRET).update(v).digest('hex'); }
function makeToken(id) { const p = id + '.' + (Date.now() + 30 * 864e5); return p + '.' + sign(p); }
function readToken(t) {
  if (!t) return null;
  const a = t.split('.');
  if (a.length !== 3) return null;
  const p = a[0] + '.' + a[1];
  if (sign(p) !== a[2] || Date.now() > Number(a[1])) return null;
  return a[0];
}
function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
function setCookie(res, token, maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', 'token=' + token + '; HttpOnly; Path=/; Max-Age=' + maxAge + '; SameSite=Lax' + secure);
}
function auth(req, res, next) {
  const uid = readToken(getCookie(req, 'token'));
  if (!uid) return res.status(401).json({ error: 'লগইন করুন' });
  req.uid = uid; next();
}

// ---------- সাইন আপ / লগইন / লগআউট ----------
app.post('/api/signup', (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 60);
  const email = String(req.body.email || '').trim().toLowerCase();
  const pw = String(req.body.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'নাম ও সঠিক ইমেইল দিন' });
  if (pw.length < 6) return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
  const users = rd('users.json', []);
  if (users.some(u => u.email === email)) return res.status(400).json({ error: 'এই ইমেইল আগেই ব্যবহার করা হয়েছে' });
  const salt = crypto.randomBytes(16).toString('hex');
  const user = { id: crypto.randomBytes(8).toString('hex'), name, email, salt, hash: hashPw(pw, salt) };
  users.push(user); wr('users.json', users);
  setCookie(res, makeToken(user.id), 2592000);
  res.json({ ok: true });
});

app.post('/api/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const pw = String(req.body.password || '');
  const u = rd('users.json', []).find(x => x.email === email);
  if (!u || hashPw(pw, u.salt) !== u.hash) return res.status(400).json({ error: 'ইমেইল বা পাসওয়ার্ড ভুল' });
  setCookie(res, makeToken(u.id), 2592000);
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => { setCookie(res, '', 0); res.json({ ok: true }); });

app.get('/api/me', auth, (req, res) => {
  const u = rd('users.json', []).find(x => x.id === req.uid);
  if (!u) return res.status(401).json({ error: 'লগইন করুন' });
  res.json({ name: u.name, email: u.email });
});

// ---------- প্রত্যেকের নিজস্ব স্টাডি ডেটা ----------
app.get('/api/data', auth, (req, res) => {
  res.json(rd('studies.json', {})[req.uid] || {});
});
app.put('/api/data', auth, (req, res) => {
  const all = rd('studies.json', {});
  all[req.uid] = req.body;
  wr('studies.json', all);
  res.json({ ok: true });
});

app.get('/health', (req, res) => res.send('ok'));
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('চালু হয়েছে: http://localhost:' + PORT));
