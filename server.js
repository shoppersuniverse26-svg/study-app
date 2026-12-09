const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { MongoClient } = require('mongodb');
const { createPushService, localParts } = require('./notify');
const social = require('./social');
let webpush = null;
try { webpush = require('web-push'); } catch (e) { console.warn('web-push পাওয়া যায়নি, পুশ নোটিফিকেশন বন্ধ থাকবে'); }

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

const SECRET = process.env.SECRET || 'local-dev-secret-change-me';
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('MONGODB_URI পাওয়া যায়নি। আগে এটি সেট করুন।');
  process.exit(1);
}

const client = new MongoClient(MONGODB_URI);
let users, studies, shares, friends, pushSvc = null;
const todayOf = () => localParts(new Date(), 'Asia/Dhaka').date;
// সহজ রেট-লিমিট: ইউজার প্রতি মিনিটে কয়েকবার
const hits = new Map();
function limited(key, max) {
  const n = Date.now(), h = hits.get(key);
  if (!h || n > h.t) { hits.set(key, { t: n + 60000, c: 1 }); return false; }
  h.c++; return h.c > max;
}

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
app.post('/api/push/status', auth, wrap(async (req, res) => {
  if (!pushSvc) return res.json({ enabled: false });
  res.json(await pushSvc.status(req.uid, String((req.body && req.body.endpoint) || '')));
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

// ---------- অভিভাবকের জন্য শুধু-দেখার রিপোর্ট লিংক ----------
app.get('/api/share/mine', auth, wrap(async (req, res) => {
  const d = await shares.findOne({ _id: req.uid });
  if (!d || (d.expiresAt && Date.now() > d.expiresAt)) return res.json({ active: false });
  res.json({ active: true, token: d.token, opts: d.opts, expiresAt: d.expiresAt || null, views: d.views || 0 });
}));
app.post('/api/share/create', auth, wrap(async (req, res) => {
  const opts = social.cleanOpts(req.body && req.body.opts);
  const days = [0, 7, 30, 90].indexOf(Number(req.body && req.body.days)) >= 0 ? Number(req.body.days) : 30;
  const token = crypto.randomBytes(18).toString('hex');
  const doc = { token, opts, createdAt: Date.now(), expiresAt: days ? Date.now() + days * 864e5 : null, views: 0 };
  await shares.updateOne({ _id: req.uid }, { $set: doc }, { upsert: true });
  res.json({ active: true, token, opts, expiresAt: doc.expiresAt, views: 0 });
}));
app.post('/api/share/revoke', auth, wrap(async (req, res) => {
  await shares.deleteOne({ _id: req.uid });
  res.json({ ok: true });
}));
app.get('/r/:token', (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.sendFile(path.join(__dirname, 'public', 'report.html'));
});
app.get('/api/report/:token', wrap(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (limited('rep:' + req.ip, 60)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const token = String(req.params.token || '');
  if (!/^[a-f0-9]{36}$/.test(token)) return res.status(404).json({ error: 'লিংকটি পাওয়া যায়নি' });
  const d = await shares.findOne({ token });
  if (!d) return res.status(404).json({ error: 'লিংকটি পাওয়া যায়নি বা বন্ধ করা হয়েছে' });
  if (d.expiresAt && Date.now() > d.expiresAt) return res.status(410).json({ error: 'এই লিংকের মেয়াদ শেষ হয়ে গেছে' });
  const u = await users.findOne({ _id: d._id }), st = await studies.findOne({ _id: d._id });
  await shares.updateOne({ _id: d._id }, { $inc: { views: 1 }, $set: { lastView: Date.now() } });
  res.json(social.buildReport(st && st.data, u && u.name, d.opts, todayOf()));
}));

// ---------- বন্ধু ও স্ট্রিক প্রতিযোগিতা ----------
const MAX_FRIENDS = 30;
async function myCode(uid) {
  const u = await users.findOne({ _id: uid });
  if (u && u.friendCode) return u.friendCode;
  for (let i = 0; i < 8; i++) {
    const code = social.genCode(7);
    try { await users.updateOne({ _id: uid }, { $set: { friendCode: code } }); return code; }
    catch (e) { if (e.code !== 11000) throw e; }
  }
  throw new Error('কোড বানানো যায়নি');
}
app.get('/api/friends', auth, wrap(async (req, res) => {
  const uid = req.uid, today = todayOf(), code = await myCode(uid);
  const me = await users.findOne({ _id: uid });
  const docs = await friends.find({ users: uid }).toArray();
  const otherId = d => d.users.find(x => x !== uid);
  const ids = docs.map(otherId);
  const others = ids.length ? await users.find({ _id: { $in: ids } }, { projection: { name: 1, fshare: 1 } }).toArray() : [];
  const nameOf = {}, shareOf = {}; others.forEach(o => { nameOf[o._id] = o.name; shareOf[o._id] = o.fshare !== false; });
  const accIds = docs.filter(d => d.status === 'accepted').map(otherId).filter(id => shareOf[id]);
  const stDocs = await studies.find({ _id: { $in: accIds.concat([uid]) } }, { projection: { 'data.sessions': 1 } }).toArray();
  const stOf = {}; stDocs.forEach(s => { stOf[s._id] = social.statsOf(s.data, today); });
  const out = { code, share: !me || me.fshare !== false, me: Object.assign({ name: me && me.name }, stOf[uid] || { streak: 0, best: 0, week: 0, today: 0 }), friends: [], incoming: [], outgoing: [] };
  docs.forEach(d => {
    const id = otherId(d), name = nameOf[id] || 'বন্ধু';
    if (d.status === 'accepted') out.friends.push(Object.assign({ id: d._id, name, hidden: !shareOf[id] }, shareOf[id] ? stOf[id] : {}));
    else if (d.from === uid) out.outgoing.push({ id: d._id, name });
    else out.incoming.push({ id: d._id, name });
  });
  res.json(out);
}));
app.post('/api/friends/add', auth, wrap(async (req, res) => {
  const uid = req.uid;
  if (limited('fa:' + uid, 10)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const code = String((req.body && req.body.code) || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 5) return res.status(400).json({ error: 'সঠিক কোড লিখুন' });
  const other = await users.findOne({ friendCode: code });
  if (!other) return res.status(404).json({ error: 'এই কোডে কাউকে পাওয়া যায়নি' });
  if (other._id === uid) return res.status(400).json({ error: 'এটি আপনার নিজের কোড' });
  if ((await friends.countDocuments({ users: uid })) >= MAX_FRIENDS) return res.status(400).json({ error: 'বন্ধুর সংখ্যা সীমায় পৌঁছে গেছে' });
  const id = social.pairId(uid, other._id), ex = await friends.findOne({ _id: id });
  if (ex) {
    if (ex.status === 'accepted') return res.status(400).json({ error: 'আপনারা আগেই বন্ধু' });
    if (ex.from === uid) return res.status(400).json({ error: 'অনুরোধ আগেই পাঠানো হয়েছে' });
    await friends.updateOne({ _id: id }, { $set: { status: 'accepted', at: Date.now() } });
    return res.json({ ok: true, accepted: true, name: other.name });
  }
  await friends.insertOne({ _id: id, users: [uid, other._id], from: uid, status: 'pending', at: Date.now() });
  res.json({ ok: true, name: other.name });
}));
app.post('/api/friends/respond', auth, wrap(async (req, res) => {
  const id = String((req.body && req.body.id) || '');
  const d = await friends.findOne({ _id: id, users: req.uid, status: 'pending' });
  if (!d || d.from === req.uid) return res.status(404).json({ error: 'অনুরোধটি পাওয়া যায়নি' });
  if (req.body.accept) await friends.updateOne({ _id: id }, { $set: { status: 'accepted', at: Date.now() } });
  else await friends.deleteOne({ _id: id });
  res.json({ ok: true });
}));
app.post('/api/friends/remove', auth, wrap(async (req, res) => {
  await friends.deleteOne({ _id: String((req.body && req.body.id) || ''), users: req.uid });
  res.json({ ok: true });
}));
app.post('/api/friends/share', auth, wrap(async (req, res) => {
  await users.updateOne({ _id: req.uid }, { $set: { fshare: !!(req.body && req.body.on) } });
  res.json({ ok: true });
}));

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
client.connect().then(async () => {
  const db = client.db('studyapp');
  users = db.collection('users');
  studies = db.collection('studies');
  shares = db.collection('shares');
  friends = db.collection('friends');
  await users.createIndex({ email: 1 }, { unique: true });
  await users.createIndex({ friendCode: 1 }, { unique: true, sparse: true });
  await shares.createIndex({ token: 1 });
  await friends.createIndex({ users: 1 });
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
