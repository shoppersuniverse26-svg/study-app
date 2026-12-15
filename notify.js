'use strict';
// StudyTrack: নোটিফিকেশনের হিসাব ও পুশ পাঠানোর অংশ (সার্ভার)
const DEFAULTS = {
  notif: false, nPomo: true,
  nDaily: true, dailyTime: '18:00',
  nRoutine: true, routineLead: 5, nClass: true,
  nRev: true, nExam: true, nTask: true, morning: '08:00',
  nStreak: true, streakTime: '21:00',
  nWater: false, waterGoal: 8, nSleep: false, bedTime: '23:00'
};
const RINT = [1, 3, 7, 14, 30];
const MIN_STREAK = 600; // দিনে অন্তত ১০ মিনিট

function bn(n) { return String(n).replace(/\d/g, c => '০১২৩৪৫৬৭৮৯'[c]); }
function toMin(hm, fb) { const m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); return m ? (+m[1]) * 60 + (+m[2]) : fb; }
function addDays(k, n) { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function daysBetween(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
function fmtDur(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? bn(h) + ' ঘণ্টা' + (m ? ' ' + bn(m) + ' মিনিট' : '') : bn(m) + ' মিনিট';
}
function t12(hm) {
  const p = String(hm || '').split(':'), h = +p[0];
  const w = h < 4 ? 'রাত' : h < 12 ? 'সকাল' : h < 16 ? 'দুপুর' : h < 18 ? 'বিকাল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  return w + ' ' + bn(h % 12 || 12) + ':' + bn(p[1]);
}
function localParts(date, tz) {
  let f;
  try { f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  catch (e) { f = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  const o = {}; f.formatToParts(date).forEach(x => { o[x.type] = x.value; });
  const h = +o.hour % 24, m = +o.minute;
  return { date: o.year + '-' + o.month + '-' + o.day, mins: h * 60 + m };
}
function totals(data) {
  const m = {};
  (data.sessions || []).forEach(s => { if (s && s.day) m[s.day] = (m[s.day] || 0) + (+s.sec || 0); });
  return m;
}
function streakOf(tot, today) {
  let d = today, cur = 0;
  if ((tot[today] || 0) < MIN_STREAK) d = addDays(today, -1);
  while ((tot[d] || 0) >= MIN_STREAK) { cur++; d = addDays(d, -1); }
  return cur;
}
function settingsOf(data) { return Object.assign({}, DEFAULTS, (data && data.settings) || {}); }
function revDueCount(data, today) {
  let n = 0;
  (data.revisions || []).forEach(r => {
    const done = r.done || [];
    for (let i = 0; i < RINT.length; i++) {
      if (done.indexOf(i) < 0) { if (addDays(r.date, RINT[i]) <= today) n++; break; }
    }
  });
  return n;
}

// প্রতি মিনিটে: সময় হয়েছে এমন সব রিমাইন্ডার (এক দিনে একই বার্তা একবারই যায়)
function minuteMessages(data, now, tz, sent) {
  data = data || {}; sent = sent || {};
  const S = settingsOf(data);
  if (!S.notif) return [];
  const L = localParts(now, tz), today = L.date, out = [];
  const due = (target, key) => target != null && L.mins >= target && L.mins - target <= 10 && !sent[key];
  const tot = totals(data), ts = tot[today] || 0, goal = (+data.goal || 240) * 60;
  const studying = !!data.timer;

  if (S.nDaily && !studying) {
    const key = 'daily_' + today;
    if (due(toMin(S.dailyTime, 1080), key) && ts < goal)
      out.push({ key, tag: 'daily', title: 'পড়ার সময় হয়েছে',
        body: ts ? 'আজ ' + fmtDur(ts) + ' পড়েছেন, লক্ষ্যের আরও ' + fmtDur(goal - ts) + ' বাকি।' : 'আজ এখনো পড়া শুরু হয়নি। চলুন শুরু করি!' });
  }
  if (S.nRoutine) {
    const done = (data.routineDone && data.routineDone[today]) || {};
    (data.routine || []).forEach(r => {
      const start = toMin(r.from, null); if (start == null || done[r.id]) return;
      const key = 'rt_' + r.id + '_' + today;
      if (due(start - (+S.routineLead || 0), key))
        out.push({ key, tag: 'rt' + r.id, title: 'রুটিন: ' + r.task, body: t12(r.from) + (r.to ? ' থেকে ' + t12(r.to) : '') + ' পর্যন্ত' });
    });
  }
  if (S.nClass) {
    const dow = new Date(today + 'T00:00:00Z').getUTCDay();
    (data.classes || []).forEach(c => {
      if (!c || +c.day !== dow) return;
      const start = toMin(c.from, null); if (start == null) return;
      const key = 'cl_' + c.id + '_' + today;
      const lead = Math.max(+S.routineLead || 0, 10);
      if (due(start - lead, key))
        out.push({ key, tag: 'cl' + c.id, title: 'ক্লাস: ' + (c.title || c.sub || 'ক্লাস'), body: t12(c.from) + (c.to ? ' থেকে ' + t12(c.to) : '') + (c.room ? ' · রুম ' + c.room : '') });
    });
  }
  const morning = toMin(S.morning, 480);
  if (S.nRev) {
    const n = revDueCount(data, today), key = 'rev_' + today;
    if (n > 0 && due(morning, key)) out.push({ key, tag: 'rev', title: 'রিভিশনের সময়', body: 'আজ ' + bn(n) + 'টি টপিক রিভিশন করার কথা।' });
  }
  if (S.nExam) {
    (data.exams || []).forEach(e => {
      const left = daysBetween(today, e.date), key = 'exam_' + e.id + '_' + today;
      if ((left === 0 || left === 1 || left === 3) && due(morning, key))
        out.push({ key, tag: 'exam' + e.id, title: left === 0 ? 'আজ পরীক্ষা: ' + e.name : e.name + ' পরীক্ষা ' + (left === 1 ? 'কাল' : bn(left) + ' দিন পরে'), body: left === 0 ? 'শুভকামনা!' : 'প্রস্তুতি কেমন চলছে? আজ একটু রিভিশন দিন।' });
    });
  }
  if (S.nTask) {
    const open = (data.tasks || []).filter(t => !t.done && t.due && daysBetween(today, t.due) <= 1);
    const key = 'task_' + today;
    if (open.length && due(morning, key)) {
      const late = open.filter(t => t.due < today).length, td = open.filter(t => t.due === today).length;
      out.push({ key, tag: 'task', title: 'টাস্কের ডেডলাইন', body: (late ? bn(late) + 'টি দেরি হয়ে গেছে, ' : '') + (td ? 'আজ ' + bn(td) + 'টি জমা দেওয়ার কথা' : 'কালকের মধ্যে ' + bn(open.length - late) + 'টি') + '।' });
    }
  }
  if (S.nStreak && !studying) {
    const cur = streakOf(tot, today), key = 'streak_' + today;
    if (cur > 0 && ts < MIN_STREAK && due(toMin(S.streakTime, 1260), key))
      out.push({ key, tag: 'streak', title: bn(cur) + ' দিনের স্ট্রিক বাঁচান', body: 'আজ অন্তত ১০ মিনিট পড়লেই স্ট্রিক থাকবে।' });
  }
  if (S.nWater) {
    const wd = (data.health && data.health[today]) || {}, w = +wd.w || 0, wg = +S.waterGoal || 8;
    [600, 720, 840, 960, 1080, 1200].forEach(t => {
      const key = 'water_' + today + '_' + t;
      if (w < wg && due(t, key)) out.push({ key, tag: 'water', title: 'পানি খাওয়ার সময়', body: 'আজ ' + bn(w) + ' গ্লাস খেয়েছেন, লক্ষ্য ' + bn(wg) + ' গ্লাস। এক গ্লাস পানি খেয়ে নিন।' });
    });
  }
  if (S.nSleep && !studying) {
    const key = 'sleep_' + today;
    if (due(toMin(S.bedTime, 1380), key)) out.push({ key, tag: 'sleep', title: 'ঘুমানোর সময় হয়েছে', body: 'ভালো ঘুম পড়া মনে রাখতে সাহায্য করে। এখন বিশ্রামে যান।' });
  }
  return out;
}

// পোমোডোরো: পড়া/বিরতি বদলের মুহূর্তে একটি বার্তা
function pomoMessage(pm, prefs, now) {
  if (!pm || !prefs || !prefs.notif || prefs.nPomo === false) return null;
  const f = pm.fm * 60, b = pm.bm * 60;
  if (!(f > 0) || !(b > 0) || !(pm.start > 0)) return null;
  const e = Math.floor((now.getTime() - pm.start) / 1000);
  if (e < 0 || e > 4 * 3600) return null; // ভুলে বন্ধ না করলে ৪ ঘণ্টা পর আর বার্তা যাবে না
  const c = f + b, pos = e % c, inF = pos < f, k = 2 * Math.floor(e / c) + (inF ? 0 : 1);
  if (k === 0) return null;
  const round = Math.floor(e / c) + 1;
  return { key: pm.start + '_' + k, tag: 'pomo',
    title: inF ? 'বিরতি শেষ, আবার পড়ুন' : 'বিরতি নিন',
    body: inF ? 'রাউন্ড ' + bn(round) + ' শুরু। মনোযোগ দিন!' : 'রাউন্ড ' + bn(round) + ' শেষ। ' + bn(pm.bm) + ' মিনিট একটু হাঁটুন, পানি খান।' };
}

function validSub(s) {
  return s && typeof s.endpoint === 'string' && /^https:\/\//.test(s.endpoint) && s.endpoint.length < 1000 &&
    s.keys && typeof s.keys.p256dh === 'string' && typeof s.keys.auth === 'string';
}

// ডেটাবেস ও web-push জুড়ে দেওয়া সার্ভিস
async function createPushService({ push, studies, config, webpush, log }) {
  log = log || console;
  let keys = process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE ? { publicKey: process.env.VAPID_PUBLIC, privateKey: process.env.VAPID_PRIVATE } : null;
  if (!keys) {
    const saved = await config.findOne({ _id: 'vapid' });
    if (saved) keys = { publicKey: saved.publicKey, privateKey: saved.privateKey };
    else {
      keys = webpush.generateVAPIDKeys();
      await config.updateOne({ _id: 'vapid' }, { $set: keys }, { upsert: true });
    }
  }
  webpush.setVapidDetails('mailto:' + (process.env.VAPID_EMAIL || 'admin@studytrack.app'), keys.publicKey, keys.privateKey);

  const lastTest = {};
  function hostOf(ep) { try { return new URL(ep).host; } catch (e) { return ''; } }
  // প্রতিটি সাবস্ক্রিপশনে পাঠায় ও ফলাফলের তালিকা ফেরত দেয়
  async function sendTo(p, msg, opt) {
    opt = opt || {};
    const subs = p.subs || [], dead = [], results = [];
    await Promise.all(subs.map(s => webpush.sendNotification(s, JSON.stringify({ title: msg.title, body: msg.body, tag: msg.tag, url: '/' }), { TTL: opt.ttl || 3600, urgency: 'high' })
      .then(r => { results.push({ ok: true, status: r && r.statusCode, host: hostOf(s.endpoint) }); })
      .catch(e => {
        results.push({ ok: false, status: e && e.statusCode, host: hostOf(s.endpoint), msg: String((e && (e.body || e.message)) || '').slice(0, 160) });
        if (e && (e.statusCode === 404 || e.statusCode === 410)) dead.push(s.endpoint); else log.error('push error', e && e.statusCode, e && e.message);
      })));
    if (dead.length) {
      p.subs = subs.filter(s => dead.indexOf(s.endpoint) < 0);
      await push.updateOne({ _id: p._id }, { $set: { subs: p.subs } });
    }
    if (opt.collect) opt.collect.push.apply(opt.collect, results);
    return subs.length - dead.length;
  }

  let lastMinute = '';
  async function tick(now) {
    now = now || new Date();
    const mk = Math.floor(now.getTime() / 60000), doMinute = String(mk) !== lastMinute;
    if (doMinute) lastMinute = String(mk);
    const docs = await push.find({}).toArray();
    for (const p of docs) {
      if (!(p.subs && p.subs.length)) continue;
      try {
        const pm = pomoMessage(p.pomo, p.prefs, now);
        if (pm && p.pomoKey !== pm.key) {
          p.pomoKey = pm.key;
          await push.updateOne({ _id: p._id }, { $set: { pomoKey: pm.key } });
          await sendTo(p, pm);
        }
        if (doMinute) {
          const st = await studies.findOne({ _id: p._id });
          const data = st && st.data;
          if (!data) continue;
          let sent = p.sent || {};
          const fresh = {};
          Object.keys(sent).forEach(k => { if (now.getTime() - sent[k] < 2 * 86400000) fresh[k] = sent[k]; });
          sent = fresh;
          for (const m of minuteMessages(data, now, p.tz || 'Asia/Dhaka', sent)) {
            sent[m.key] = now.getTime();
            await push.updateOne({ _id: p._id }, { $set: { sent } });
            await sendTo(p, m);
          }
          p.sent = sent;
        }
      } catch (e) { log.error('push tick error', e && e.message); }
    }
  }

  return {
    publicKey: keys.publicKey,
    tick,
    async subscribe(uid, sub, tz) {
      if (!validSub(sub)) return false;
      const cur = await push.findOne({ _id: uid });
      let subs = ((cur && cur.subs) || []).filter(s => s.endpoint !== sub.endpoint);
      subs.push({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
      subs = subs.slice(-5);
      await push.updateOne({ _id: uid }, { $set: { subs, tz: typeof tz === 'string' ? tz.slice(0, 60) : 'Asia/Dhaka' } }, { upsert: true });
      return true;
    },
    async unsubscribe(uid, endpoint) {
      const cur = await push.findOne({ _id: uid });
      if (!cur) return;
      await push.updateOne({ _id: uid }, { $set: { subs: (cur.subs || []).filter(s => s.endpoint !== endpoint) } });
    },
    async test(uid) {
      const cur = await push.findOne({ _id: uid });
      if (!cur || !(cur.subs && cur.subs.length)) { lastTest[uid] = { at: Date.now(), subs: 0, results: [] }; return 0; }
      const res = [];
      const n = await sendTo(cur, { title: 'StudyTrack', body: 'নোটিফিকেশন ঠিকঠাক কাজ করছে!', tag: 'test' }, { ttl: 120, collect: res });
      lastTest[uid] = { at: Date.now(), subs: cur.subs.length, results: res };
      return n;
    },
    // ডায়াগনস্টিক: এই ফোনের সাবস্ক্রিপশন সার্ভারে আছে কিনা ও শেষ টেস্টের ফল
    async status(uid, endpoint) {
      const cur = await push.findOne({ _id: uid });
      const subs = (cur && cur.subs) || [];
      return { enabled: true, subs: subs.length, mine: !!endpoint && subs.some(s => s.endpoint === endpoint), hosts: subs.map(s => hostOf(s.endpoint)), last: lastTest[uid] || null };
    },
    // ডেটা সেভ হলে পোমোডোরো ও সেটিংসের সারাংশ রাখা, যাতে প্রতি ২০ সেকেন্ডে পুরো ডেটা পড়তে না হয়
    async onDataSaved(uid, data) {
      const cur = await push.findOne({ _id: uid });
      if (!cur) return;
      const S = (data && data.settings) || {}, t = data && data.timer;
      let pomo = null;
      if (t && t.mode === 'pomo' && +t.start > 0 && +t.fm > 0 && +t.bm > 0) pomo = { start: +t.start, fm: +t.fm, bm: +t.bm };
      await push.updateOne({ _id: uid }, { $set: { pomo, prefs: { notif: !!S.notif, nPomo: S.nPomo !== false } } });
    }
  };
}

module.exports = { DEFAULTS, minuteMessages, pomoMessage, localParts, createPushService, validSub };
