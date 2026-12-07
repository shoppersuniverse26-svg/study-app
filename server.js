const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { MongoClient } = require('mongodb');
const { createPushService } = require('./notify');
let webpush = null;
try { webpush = require('web-push'); } catch (e) { console.warn('web-push পাওয়া যায়নি, পুশ নোটিফিকেশন বন্ধ থাকবে'); }

const app = express();
app.use(express.json({ limit: '1mb' }));

const SECRET = process.env.SECRET || 'local-dev-secret-change-me';
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('MONGODB_URI পাওয়া যায়নি। আগে এটি সেট করুন।');
  process.exit(1);
}

const client = new MongoClient(MONGODB_URI);
let users, studies, pushSvc = null;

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
// কোনো এরর হলে সার্ভার যেন বন্ধ না হয়ে যায়
const wrap = fn => (req, res) => fn(req, res).catch(e => {
  console.error(e);
  res.status(500).json({ error: 'সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন' });
});

// ---------- সাইট জাগিয়ে রাখার জন্য ----------
app.get('/health', (req, res) => res.send('ok'));

// ---------- সাইন আপ / লগইন / লগআউট ----------
app.post('/api/signup', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 60);
  const email = String(req.body.email || '').trim().toLowerCase();
  const pw = String(req.body.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'নাম ও সঠিক ইমেইল দিন' });
  if (pw.length < 6) return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
  const salt = crypto.randomBytes(16).toString('hex');
  const user = { _id: crypto.randomBytes(8).toString('hex'), name, email, salt, hash: hashPw(pw, salt) };
  try {
    await users.insertOne(user);
  } catch (e) {
    if (e.code === 11000) return res.status(400).json({ error: 'এই ইমেইল আগেই ব্যবহার করা হয়েছে' });
    throw e;
  }
  setCookie(res, makeToken(user._id), 2592000);
  res.json({ ok: true });
}));

app.post('/api/login', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const pw = String(req.body.password || '');
  const u = await users.findOne({ email });
  if (!u || hashPw(pw, u.salt) !== u.hash) return res.status(400).json({ error: 'ইমেইল বা পাসওয়ার্ড ভুল' });
  setCookie(res, makeToken(u._id), 2592000);
  res.json({ ok: true });
}));

app.post('/api/logout', (req, res) => { setCookie(res, '', 0); res.json({ ok: true }); });

app.get('/api/me', auth, wrap(async (req, res) => {
  const u = await users.findOne({ _id: req.uid });
  if (!u) return res.status(401).json({ error: 'লগইন করুন' });
  res.json({ name: u.name, email: u.email });
}));

// ---------- প্রত্যেকের নিজস্ব স্টাডি ডেটা ----------
app.get('/api/data', auth, wrap(async (req, res) => {
  const doc = await studies.findOne({ _id: req.uid });
  res.json(doc ? doc.data : {});
}));
app.put('/api/data', auth, wrap(async (req, res) => {
  await studies.updateOne({ _id: req.uid }, { $set: { data: req.body } }, { upsert: true });
  if (pushSvc) await pushSvc.onDataSaved(req.uid, req.body).catch(e => console.error('onDataSaved', e.message));
  res.json({ ok: true });
}));

// ---------- পুশ নোটিফিকেশন ----------
const noPush = res => res.status(503).json({ error: 'এই সার্ভারে নোটিফিকেশন চালু নেই' });
app.get('/api/push/key', auth, (req, res) => pushSvc ? res.json({ key: pushSvc.publicKey }) : noPush(res));
app.post('/api/push/subscribe', auth, wrap(async (req, res) => {
  if (!pushSvc) return noPush(res);
  const ok = await pushSvc.subscribe(req.uid, req.body.sub, req.body.tz);
  if (!ok) return res.status(400).json({ error: 'সাবস্ক্রিপশন সঠিক নয়' });
  res.json({ ok: true });
}));
app.post('/api/push/unsubscribe', auth, wrap(async (req, res) => {
  if (!pushSvc) return noPush(res);
  await pushSvc.unsubscribe(req.uid, String(req.body.endpoint || ''));
  res.json({ ok: true });
}));
app.post('/api/push/test', auth, wrap(async (req, res) => {
  if (!pushSvc) return noPush(res);
  // অ্যাপ বন্ধ করে নোটিফিকেশন দেখার জন্য কয়েক সেকেন্ড দেরিতে পাঠানো যায়
  const delay = Math.min(15, Math.max(0, Number(req.query.delay) || 0));
  if (delay) {
    setTimeout(() => pushSvc.test(req.uid).catch(e => console.error('test push', e.message)), delay * 1000);
    return res.json({ ok: true, delayed: delay });
  }
  const n = await pushSvc.test(req.uid);
  res.json({ ok: true, sent: n });
}));

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
client.connect().then(async () => {
  const db = client.db('studyapp');
  users = db.collection('users');
  studies = db.collection('studies');
  await users.createIndex({ email: 1 }, { unique: true });
  if (webpush) {
    pushSvc = await createPushService({ push: db.collection('push'), studies, config: db.collection('config'), webpush });
    setInterval(() => pushSvc.tick().catch(e => console.error('push tick', e.message)), 20000);
    console.log('পুশ নোটিফিকেশন চালু');
  }
  app.listen(PORT, () => console.log('ডেটাবেস যুক্ত হয়েছে। চালু: http://localhost:' + PORT));
}).catch(e => {
  console.error('ডেটাবেসে যুক্ত হতে পারেনি:', e.message);
  process.exit(1);
});
