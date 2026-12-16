const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { MongoClient } = require('mongodb');
const { createPushService, localParts } = require('./notify');
const social = require('./social');
const admin = require('./admin');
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
const ADMINS = admin.adminEmails(process.env.ADMIN_EMAIL);
const disabledIds = new Set();
let users, studies, shares, friends, ranks, rooms, feedback, media, pushSvc = null;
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
  if (disabledIds.has(uid)) { setCookie(res, '', 0); return res.status(403).json({ error: 'এই অ্যাকাউন্ট বন্ধ করা হয়েছে' }); }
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
// শ্রেণি ও বিভাগের অনুমোদিত তালিকা (login.html-এর তালিকার সাথে মিল রাখতে হবে)
const CLASSES = ['৬ষ্ঠ–৮ম', 'নবম–দশম (এসএসসি)', 'একাদশ–দ্বাদশ (এইচএসসি)', 'ভর্তি প্রস্তুতি', 'বিশ্ববিদ্যালয়', 'অন্যান্য'];
const GROUPS = ['বিজ্ঞান', 'মানবিক', 'ব্যবসায় শিক্ষা', 'অন্যান্য'];
const userMeta = new Map(); // uid -> { cls, grp } (র‍্যাংকে শ্রেণি ধরে দেখানোর জন্য)
app.post('/api/signup', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 60);
  const email = String(req.body.email || '').trim().toLowerCase();
  const pw = String(req.body.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'নাম ও সঠিক ইমেইল দিন' });
  if (pw.length < 6) return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
  const salt = crypto.randomBytes(16).toString('hex');
  const clean = v => String(v || '').replace(/[<>&"'`\\\u0000-\u001f]/g, '').trim().slice(0, 40);
  const user = { _id: crypto.randomBytes(8).toString('hex'), name, email, salt, hash: hashPw(pw, salt), cls: clean(req.body.cls), grp: clean(req.body.grp), created: Date.now() };
  try {
    await users.insertOne(user);
  } catch (e) {
    if (e.code === 11000) return res.status(400).json({ error: 'এই ইমেইল আগেই ব্যবহার করা হয়েছে' });
    throw e;
  }
  userMeta.set(user._id, { cls: user.cls, grp: user.grp });
  setCookie(res, makeToken(user._id), 2592000);
  res.json({ ok: true });
}));

app.post('/api/login', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const pw = String(req.body.password || '');
  const u = await users.findOne({ email });
  if (!u || hashPw(pw, u.salt) !== u.hash) return res.status(400).json({ error: 'ইমেইল বা পাসওয়ার্ড ভুল' });
  if (u.disabled) return res.status(403).json({ error: 'এই অ্যাকাউন্ট বন্ধ করা হয়েছে' });
  users.updateOne({ _id: u._id }, { $set: { last: Date.now() } }).catch(() => {});
  setCookie(res, makeToken(u._id), 2592000);
  res.json({ ok: true });
}));

app.post('/api/logout', (req, res) => { setCookie(res, '', 0); res.json({ ok: true }); });

app.get('/api/me', auth, wrap(async (req, res) => {
  const u = await users.findOne({ _id: req.uid });
  if (!u) return res.status(401).json({ error: 'লগইন করুন' });
  res.json({ name: u.name, email: u.email, cls: u.cls || '', grp: u.grp || '' });
}));

// নিজের নাম, শ্রেণি ও বিভাগ বদলানো
app.post('/api/profile', auth, wrap(async (req, res) => {
  if (limited('pf:' + req.uid, 20)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const b = req.body || {};
  const set = {};
  if (b.name != null) {
    const name = String(b.name).replace(/[<>&"'`\\\u0000-\u001f]/g, '').trim().slice(0, 60);
    if (!name) return res.status(400).json({ error: 'নাম খালি রাখা যায় না' });
    set.name = name;
  }
  if (b.cls != null) {
    const c = String(b.cls);
    if (c && !CLASSES.includes(c)) return res.status(400).json({ error: 'শ্রেণি ঠিক নয়' });
    set.cls = c;
  }
  if (b.grp != null) {
    const g = String(b.grp);
    if (g && !GROUPS.includes(g)) return res.status(400).json({ error: 'বিভাগ ঠিক নয়' });
    set.grp = g;
  }
  if (!Object.keys(set).length) return res.status(400).json({ error: 'বদলানোর কিছু নেই' });
  await users.updateOne({ _id: req.uid }, { $set: set });
  const u = await users.findOne({ _id: req.uid }, { projection: { name: 1, cls: 1, grp: 1 } });
  userMeta.set(req.uid, { cls: u.cls || '', grp: u.grp || '' });
  await ranks.updateOne({ _id: req.uid }, { $set: { cls: u.cls || '', grp: u.grp || '' }, $setOnInsert: { pub: false } }, { upsert: true }).catch(() => {});
  if (rankCache) { const d = rankCache.map.get(req.uid); if (d) { d.cls = u.cls || ''; d.grp = u.grp || ''; } }
  res.json({ ok: true, name: u.name, cls: u.cls || '', grp: u.grp || '' });
}));

// ---------- প্রত্যেকের নিজস্ব স্টাডি ডেটা ----------
app.get('/api/data', auth, wrap(async (req, res) => {
  const doc = await studies.findOne({ _id: req.uid });
  res.json(doc ? doc.data : {});
}));
app.put('/api/data', auth, wrap(async (req, res) => {
  await studies.updateOne({ _id: req.uid }, { $set: { data: req.body } }, { upsert: true });
  await saveRank(req.uid, req.body).catch(e => console.error('saveRank', e.message));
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



// আগের ব্যবহারকারীদের হিসাব একবার তুলে আনা (নতুন ব্যবস্থা চালুর পর প্রথমবার)
async function backfillRanks() {
  const t = todayOf();
  const cur = studies.find({}, { projection: { 'data.sessions': 1 } });
  for await (const d of cur) {
    await ranks.updateOne({ _id: d._id }, { $setOnInsert: { pub: false, days: social.rankDays(d.data, t), upd: Date.now() } }, { upsert: true });
  }
}

// ---------- সব ব্যবহারকারীর র‍্যাংক ----------
// ranks: প্রত্যেকের দিনভিত্তিক পড়ার সময় (শুধু সংখ্যা) + নাম দেখানোর সম্মতি। নাম শুধু তারাই দেখায় যারা নিজে "অংশ নেব" বলেছে।
let rankCache = null;
async function rankDocs() {
  if (rankCache && Date.now() - rankCache.t < 45000) return rankCache.map;
  const map = new Map();
  const list = await ranks.find({}, { projection: { days: 1, pub: 1, nick: 1, cls: 1 } }).toArray();
  list.forEach(d => map.set(d._id, d));
  rankCache = { t: Date.now(), map };
  return map;
}
async function saveRank(uid, data) {
  const days = social.rankDays(data, todayOf());
  const m = userMeta.get(uid) || {};
  await ranks.updateOne({ _id: uid }, { $set: { days, upd: Date.now(), cls: m.cls || '', grp: m.grp || '' }, $setOnInsert: { pub: false } }, { upsert: true });
  if (rankCache) { const d = rankCache.map.get(uid) || { _id: uid, pub: false }; d.days = days; d.cls = m.cls || ''; rankCache.map.set(uid, d); }
}
app.get('/api/rank', auth, wrap(async (req, res) => {
  if (limited('rk:' + req.uid, 40)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const tab = social.TABS.includes(req.query && req.query.tab) ? req.query.tab : 'week';
  const map = await rankDocs();
  if (!map.has(req.uid)) {
    const st = await studies.findOne({ _id: req.uid }, { projection: { 'data.sessions': 1 } });
    map.set(req.uid, { _id: req.uid, pub: false, days: social.rankDays(st && st.data, todayOf()) });
  }
  const me = await users.findOne({ _id: req.uid }, { projection: { name: 1, cls: 1 } });
  const myCls = (me && me.cls) || '';
  map.get(req.uid).cls = myCls;
  const scope = req.query && req.query.scope === 'cls' && myCls ? 'cls' : 'all';
  const pool = scope === 'cls' ? [...map.values()].filter(d => d.cls === myCls) : [...map.values()];
  const b = social.rankBoard(pool, tab, todayOf(), req.uid, 20);
  b.scope = scope; b.cls = myCls;
  b.me.defNick = social.cleanNick('', me && me.name);
  if (!b.me.nick) b.me.nick = b.me.defNick;
  b.top.concat(b.near).forEach(x => { if (x.me) x.name = b.me.nick; });
  b.tab = tab;
  res.json(b);
}));
app.post('/api/rank/join', auth, wrap(async (req, res) => {
  if (limited('rj:' + req.uid, 10)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const on = !!(req.body && req.body.on);
  const me = await users.findOne({ _id: req.uid });
  const nick = social.cleanNick(req.body && req.body.nick, me && me.name);
  const cur = await ranks.findOne({ _id: req.uid });
  let days = cur && cur.days;
  if (!days) { const st = await studies.findOne({ _id: req.uid }); days = social.rankDays(st && st.data, todayOf()); }
  await ranks.updateOne({ _id: req.uid }, { $set: { pub: on, nick, days } }, { upsert: true });
  if (rankCache) rankCache.map.set(req.uid, { _id: req.uid, pub: on, nick, days });
  res.json({ ok: true, pub: on, nick });
}));

// ---------- স্টাডি রুম ----------
const presence = new Map(); // uid -> { t, state, since }
setInterval(() => { const n = Date.now(); presence.forEach((v, k) => { if (n - v.t > 10 * 60000) presence.delete(k); }); }, 5 * 60000).unref();
const ROOM_MAX = 30, ROOMS_PER_USER = 5, ONLINE_MS = 75000;
const cleanRoomName = s => String(s || '').replace(/[<>&"'`\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
app.post('/api/room/beat', auth, wrap(async (req, res) => {
  if (limited('bt:' + req.uid, 30)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const b = req.body || {}, now = Date.now();
  let since = +b.since;
  const st = b.state === 'study' ? 'study' : 'idle';
  if (!(since > now - 12 * 3600000 && since <= now + 60000)) since = now;
  presence.set(req.uid, { t: now, state: st, since });
  res.json({ ok: true });
}));
app.get('/api/room', auth, wrap(async (req, res) => {
  const list = await rooms.find({ members: req.uid }).toArray(), now = Date.now();
  res.json({ rooms: list.map(r => ({ code: r._id, name: r.name, n: r.members.length, studying: r.members.filter(m => { const p = presence.get(m); return p && now - p.t < ONLINE_MS && p.state === 'study'; }).length })) });
}));
app.post('/api/room/create', auth, wrap(async (req, res) => {
  if (limited('rc:' + req.uid, 5)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const name = cleanRoomName(req.body && req.body.name);
  if (!name) return res.status(400).json({ error: 'রুমের একটি নাম দিন' });
  if (await rooms.countDocuments({ members: req.uid }) >= ROOMS_PER_USER) return res.status(400).json({ error: 'একসাথে সর্বোচ্চ ' + ROOMS_PER_USER + 'টি রুমে থাকা যায়' });
  for (let i = 0; i < 8; i++) {
    const code = social.genCode(6);
    try { await rooms.insertOne({ _id: code, name, owner: req.uid, members: [req.uid], created: Date.now() }); return res.json({ ok: true, code }); }
    catch (e) { if (e.code !== 11000) throw e; }
  }
  throw new Error('কোড বানানো যায়নি');
}));
app.post('/api/room/join', auth, wrap(async (req, res) => {
  if (limited('rjn:' + req.uid, 10)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  const r = /^[A-Z2-9]{6}$/.test(code) ? await rooms.findOne({ _id: code }) : null;
  if (!r) return res.status(404).json({ error: 'এই কোডে কোনো রুম পাওয়া যায়নি' });
  if (r.members.includes(req.uid)) return res.json({ ok: true, code });
  if (r.members.length >= ROOM_MAX) return res.status(400).json({ error: 'রুমটি ভরে গেছে' });
  if (await rooms.countDocuments({ members: req.uid }) >= ROOMS_PER_USER) return res.status(400).json({ error: 'একসাথে সর্বোচ্চ ' + ROOMS_PER_USER + 'টি রুমে থাকা যায়' });
  await rooms.updateOne({ _id: code }, { $addToSet: { members: req.uid } });
  res.json({ ok: true, code });
}));
app.post('/api/room/leave', auth, wrap(async (req, res) => {
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  const r = await rooms.findOne({ _id: code, members: req.uid });
  if (!r) return res.json({ ok: true });
  const left = r.members.filter(m => m !== req.uid);
  if (!left.length) await rooms.deleteOne({ _id: code });
  else await rooms.updateOne({ _id: code }, { $set: { members: left, owner: r.owner === req.uid ? left[0] : r.owner } });
  res.json({ ok: true });
}));
app.get('/api/room/:code', auth, wrap(async (req, res) => {
  if (limited('rg:' + req.uid, 60)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const code = String(req.params.code || '').toUpperCase();
  const r = await rooms.findOne({ _id: code, members: req.uid });
  if (!r) return res.status(404).json({ error: 'রুমটি পাওয়া যায়নি' });
  const today = todayOf(), now = Date.now();
  const us = await users.find({ _id: { $in: r.members } }, { projection: { name: 1 } }).toArray();
  const rk = await ranks.find({ _id: { $in: r.members } }, { projection: { days: 1 } }).toArray();
  const nameOf = {}, daysOf = {}; us.forEach(u => { nameOf[u._id] = u.name; }); rk.forEach(d => { daysOf[d._id] = d.days || {}; });
  const members = r.members.map(m => {
    const p = presence.get(m), on = !!p && now - p.t < ONLINE_MS, studying = on && p.state === 'study';
    const live = studying ? Math.min(12 * 3600, Math.max(0, Math.round((now - p.since) / 1000))) : 0;
    return { name: social.cleanNick('', nameOf[m]), me: m === req.uid, state: studying ? 'study' : on ? 'online' : 'off', live, today: ((daysOf[m] || {})[today] || 0) + live };
  });
  const rank = { study: 0, online: 1, off: 2 };
  members.sort((a, b) => rank[a.state] - rank[b.state] || b.today - a.today);
  res.json({ code, name: r.name, owner: r.owner === req.uid, members });
}));


// ---------- অ্যাডমিন বক্স (শুধু ADMIN_EMAIL-এর ইমেইলের মালিক) ----------
async function adminOnly(req, res, next) {
  try {
    const u = await users.findOne({ _id: req.uid }, { projection: { email: 1 } });
    if (!admin.isAdminUser(u, ADMINS)) return res.status(403).json({ error: 'অনুমতি নেই' });
    next();
  } catch (e) { console.error(e); res.status(500).json({ error: 'সার্ভারে সমস্যা হয়েছে' }); }
}
app.get('/api/admin/me', auth, wrap(async (req, res) => {
  const u = await users.findOne({ _id: req.uid }, { projection: { email: 1 } });
  res.json({ admin: admin.isAdminUser(u, ADMINS) });
}));
const USER_PROJ = { name: 1, email: 1, cls: 1, grp: 1, created: 1, last: 1, disabled: 1 };
app.get('/api/admin/summary', auth, adminOnly, wrap(async (req, res) => {
  const all = await users.find({}, { projection: USER_PROJ }).toArray();
  rankCache = null;
  res.json(admin.summary(all, await rankDocs(), todayOf(), Date.now()));
}));
app.get('/api/admin/users', auth, adminOnly, wrap(async (req, res) => {
  const all = await users.find({}, { projection: USER_PROJ }).toArray();
  rankCache = null;
  const rm = await rankDocs(), t = todayOf();
  let rows = all.map(u => admin.userRow(u, rm.get(u._id), t));
  const q = String(req.query.q || '').trim().toLowerCase().slice(0, 60), cls = String(req.query.cls || ''), grp = String(req.query.grp || '');
  if (q) rows = rows.filter(r => (r.name + ' ' + r.email).toLowerCase().indexOf(q) >= 0);
  if (cls) rows = rows.filter(r => r.cls === cls);
  if (grp) rows = rows.filter(r => r.grp === grp);
  const sorts = { new: (a, b) => (b.created || 0) - (a.created || 0), active: (a, b) => (b.last || 0) - (a.last || 0), study: (a, b) => b.totalSec - a.totalSec, week: (a, b) => b.weekSec - a.weekSec, name: (a, b) => a.name.localeCompare(b.name) };
  rows.sort(sorts[String(req.query.sort)] || sorts.new);
  const total = rows.length, page = Math.max(0, parseInt(req.query.page, 10) || 0), per = 25;
  res.json({ total, page, per, rows: rows.slice(page * per, page * per + per) });
}));
app.get('/api/admin/user/:id', auth, adminOnly, wrap(async (req, res) => {
  const id = String(req.params.id);
  const u = await users.findOne({ _id: id }, { projection: USER_PROJ });
  if (!u) return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি' });
  const st = await studies.findOne({ _id: id }, { projection: { data: 1 } });
  const rk = await ranks.findOne({ _id: id });
  const pd = pushSvc ? await db_push().findOne({ _id: id }) : null;
  const fr = await friends.countDocuments({ users: id, status: 'accepted' });
  const rm = await rooms.countDocuments({ members: id });
  const out = admin.userDetail(u, rk, st && st.data, pd, todayOf());
  out.friends = fr; out.rooms = rm; out.isAdmin = admin.isAdminUser(u, ADMINS);
  res.json(out);
}));
app.post('/api/admin/user/:id/disable', auth, adminOnly, wrap(async (req, res) => {
  const id = String(req.params.id), on = !!(req.body && req.body.on);
  const u = await users.findOne({ _id: id }, { projection: { email: 1 } });
  if (!u) return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি' });
  if (id === req.uid || admin.isAdminUser(u, ADMINS)) return res.status(400).json({ error: 'অ্যাডমিনকে বন্ধ করা যায় না' });
  await users.updateOne({ _id: id }, { $set: { disabled: on } });
  if (on) disabledIds.add(id); else disabledIds.delete(id);
  res.json({ ok: true, disabled: on });
}));
app.post('/api/admin/user/:id/reset', auth, adminOnly, wrap(async (req, res) => {
  const id = String(req.params.id);
  const u = await users.findOne({ _id: id }, { projection: { email: 1 } });
  if (!u) return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি' });
  if (admin.isAdminUser(u, ADMINS) && id !== req.uid) return res.status(400).json({ error: 'অন্য অ্যাডমিনের পাসওয়ার্ড বদলানো যায় না' });
  const pw = admin.tempPassword(crypto), salt = crypto.randomBytes(16).toString('hex');
  await users.updateOne({ _id: id }, { $set: { salt, hash: hashPw(pw, salt) } });
  res.json({ ok: true, password: pw });
}));
app.delete('/api/admin/user/:id', auth, adminOnly, wrap(async (req, res) => {
  const id = String(req.params.id);
  const u = await users.findOne({ _id: id }, { projection: { email: 1 } });
  if (!u) return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি' });
  if (id === req.uid || admin.isAdminUser(u, ADMINS)) return res.status(400).json({ error: 'অ্যাডমিনকে মোছা যায় না' });
  await Promise.all([
    users.deleteOne({ _id: id }), studies.deleteOne({ _id: id }), ranks.deleteOne({ _id: id }), shares.deleteOne({ _id: id }),
    friends.deleteMany({ users: id }), feedback.deleteMany({ uid: id }), media.deleteMany({ uid: id }), rooms.updateMany({ members: id }, { $pull: { members: id } }),
    pushSvc ? db_push().deleteOne({ _id: id }) : Promise.resolve()
  ]);
  await rooms.deleteMany({ members: { $size: 0 } });
  disabledIds.delete(id); rankCache = null;
  res.json({ ok: true });
}));
app.get('/api/admin/export.csv', auth, adminOnly, wrap(async (req, res) => {
  const all = await users.find({}, { projection: USER_PROJ }).toArray();
  rankCache = null;
  const rm = await rankDocs(), t = todayOf();
  const rows = all.map(u => admin.userRow(u, rm.get(u._id), t)).sort((a, b) => (b.created || 0) - (a.created || 0));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="studytrack-users-' + t + '.csv"');
  res.setHeader('Cache-Control', 'no-store');
  res.send(admin.toCsv(rows));
}));
let _pushCol = null;
function db_push() { return _pushCol; }

app.use(express.static(path.join(__dirname, 'public')));



// ---------- নোটের ছবি ও ভয়েস ----------
const MEDIA_MIME = {
  photo: ['image/jpeg', 'image/png', 'image/webp'],
  voice: ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/aac']
};
const MEDIA_MAX = { photo: 700 * 1024, voice: 1300 * 1024 };
const MEDIA_COUNT_MAX = 80, MEDIA_BYTES_MAX = 30 * 1024 * 1024;
function photoOk(b) {
  if (b.length < 12) return false;
  if (b[0] === 0xff && b[1] === 0xd8) return true;                                   // JPEG
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return true; // PNG
  return b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP'; // WebP
}
app.post('/api/media', auth, wrap(async (req, res) => {
  if (limited('md:' + req.uid, 20)) return res.status(429).json({ error: 'একটু পরে আবার চেষ্টা করুন' });
  const b = req.body || {};
  const kind = b.kind === 'voice' ? 'voice' : b.kind === 'photo' ? 'photo' : '';
  const mime = String(b.mime || '').split(';')[0].trim().toLowerCase();
  if (!kind || !MEDIA_MIME[kind].includes(mime)) return res.status(400).json({ error: 'এই ধরনের ফাইল রাখা যায় না' });
  const b64 = String(b.data || '');
  if (!/^[A-Za-z0-9+/=]+$/.test(b64) || b64.length < 16) return res.status(400).json({ error: 'ফাইল ঠিক নেই' });
  const buf = Buffer.from(b64, 'base64');
  if (buf.length > MEDIA_MAX[kind]) return res.status(413).json({ error: 'ফাইল বেশি বড়' });
  if (kind === 'photo' && !photoOk(buf)) return res.status(400).json({ error: 'ছবিটি ঠিক নেই' });
  const mine = await media.find({ uid: req.uid }, { projection: { size: 1 } }).toArray();
  if (mine.length >= MEDIA_COUNT_MAX || mine.reduce((a, m) => a + (m.size || 0), 0) + buf.length > MEDIA_BYTES_MAX)
    return res.status(413).json({ error: 'ছবি ও ভয়েসের জায়গা ভরে গেছে, পুরোনো কিছু মুছে ফেলুন' });
  const id = crypto.randomBytes(10).toString('hex');
  await media.insertOne({ _id: id, uid: req.uid, kind, mime, size: buf.length, dur: Math.max(0, Math.min(600, Math.round(+b.dur || 0))), b64, at: Date.now() });
  res.json({ ok: true, id });
}));
app.get('/api/media/:id', auth, wrap(async (req, res) => {
  const m = await media.findOne({ _id: String(req.params.id), uid: req.uid });
  if (!m) return res.status(404).json({ error: 'পাওয়া যায়নি' });
  res.set({ 'Content-Type': m.mime, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' });
  res.send(Buffer.from(m.b64, 'base64'));
}));
app.delete('/api/media/:id', auth, wrap(async (req, res) => {
  await media.deleteOne({ _id: String(req.params.id), uid: req.uid });
  res.json({ ok: true });
}));
app.get('/api/media-usage', auth, wrap(async (req, res) => {
  const mine = await media.find({ uid: req.uid }, { projection: { size: 1 } }).toArray();
  res.json({ count: mine.length, bytes: mine.reduce((a, m) => a + (m.size || 0), 0), maxCount: MEDIA_COUNT_MAX, maxBytes: MEDIA_BYTES_MAX });
}));

// ---------- মতামত বা ফিডব্যাক ----------
const FB_TYPES = ['idea', 'problem', 'praise', 'other'];
const FB_WANTS = ['playstore', 'quiz', 'teacher', 'voice', 'photo', 'pdf', 'offline', 'widget', 'ai', 'group', 'lang', 'dark'];
app.post('/api/feedback', auth, wrap(async (req, res) => {
  if (limited('fb:' + req.uid, 3)) return res.status(429).json({ error: 'একটু পরে আবার পাঠান' });
  const b = req.body || {};
  const type = FB_TYPES.includes(b.type) ? b.type : 'idea';
  const text = String(b.text || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, 1000);
  const rating = Math.max(0, Math.min(5, Math.round(+b.rating || 0)));
  const wants = (Array.isArray(b.wants) ? b.wants : []).filter(w => FB_WANTS.includes(w)).filter((w, i, a) => a.indexOf(w) === i);
  if (!text && !rating && !wants.length) return res.status(400).json({ error: 'কিছু লিখুন, তারা দিন বা পছন্দ বেছে নিন' });
  const since = Date.now() - 864e5;
  if ((await feedback.countDocuments({ uid: req.uid, at: { $gt: since } })) >= 10) return res.status(429).json({ error: 'আজ অনেকগুলো পাঠানো হয়েছে, কাল আবার পাঠান' });
  const u = await users.findOne({ _id: req.uid }, { projection: { name: 1, email: 1, cls: 1 } });
  if (!u) return res.status(401).json({ error: 'লগইন করুন' });
  const reply = !!b.reply;
  await feedback.insertOne({ _id: crypto.randomBytes(8).toString('hex'), uid: req.uid, name: u.name || '', cls: u.cls || '', email: reply ? (u.email || '') : '', reply, type, rating, wants, text, at: Date.now(), status: 'new' });
  res.json({ ok: true });
}));
app.get('/api/admin/feedback', auth, adminOnly, wrap(async (req, res) => {
  const all = (await feedback.find({}, { limit: 3000 }).toArray()).sort((x, y) => (y.at || 0) - (x.at || 0));
  const st = ['new', 'done'].includes(req.query.status) ? req.query.status : '';
  const list = all.filter(f => !st || (f.status || 'new') === st).slice(0, 200).map(f => ({ id: f._id, name: f.name, cls: f.cls || '', email: f.email || '', type: f.type, rating: f.rating || 0, wants: f.wants || [], text: f.text || '', at: f.at, status: f.status || 'new' }));
  res.json({ stats: admin.fbStats(all), list });
}));
app.post('/api/admin/feedback/:id', auth, adminOnly, wrap(async (req, res) => {
  const status = req.body && req.body.status === 'done' ? 'done' : 'new';
  await feedback.updateOne({ _id: String(req.params.id) }, { $set: { status } });
  res.json({ ok: true });
}));
app.delete('/api/admin/feedback/:id', auth, adminOnly, wrap(async (req, res) => {
  await feedback.deleteOne({ _id: String(req.params.id) });
  res.json({ ok: true });
}));

const PORT = process.env.PORT || 3000;
client.connect().then(async () => {
  const db = client.db('studyapp');
  users = db.collection('users');
  studies = db.collection('studies');
  shares = db.collection('shares');
  friends = db.collection('friends');
  ranks = db.collection('ranks');
  rooms = db.collection('rooms');
  feedback = db.collection('feedback');
  media = db.collection('media');
  _pushCol = db.collection('push');
  (await users.find({ disabled: true }, { projection: { _id: 1 } }).toArray()).forEach(d => disabledIds.add(d._id));
  if (!ADMINS.length) console.warn('ADMIN_EMAIL সেট করা নেই, তাই অ্যাডমিন বক্স বন্ধ থাকবে');
  await users.createIndex({ email: 1 }, { unique: true });
  await users.createIndex({ friendCode: 1 }, { unique: true, sparse: true });
  await shares.createIndex({ token: 1 });
  await friends.createIndex({ users: 1 });
  await rooms.createIndex({ members: 1 });
  (async () => {
    (await users.find({}, { projection: { cls: 1, grp: 1 } }).toArray()).forEach(u => userMeta.set(u._id, { cls: u.cls || '', grp: u.grp || '' }));
    await backfillRanks();
    for (const [id, m] of userMeta) if (m.cls) await ranks.updateOne({ _id: id }, { $set: { cls: m.cls, grp: m.grp } });
  })().catch(e => console.error('startup ranks', e.message));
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
