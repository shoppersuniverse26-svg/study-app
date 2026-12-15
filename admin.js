// অ্যাডমিন বক্সের হিসাব: শুধু সংখ্যা ও পরিচয়ের তথ্য। পাসওয়ার্ড, নোট, ভুল খাতা ও কার্ড এখানে কখনো আসে না।
const social = require('./social');

function adminEmails(env) {
  return String(env || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
}
function isAdminUser(user, list) {
  return !!(user && user.email && list.indexOf(String(user.email).toLowerCase()) >= 0);
}
function sumRange(days, today, n) { return social.weekSecN ? social.weekSecN(days, today, n) : (() => { let s = 0; for (let i = 0; i < n; i++) s += (days || {})[social.addDays(today, -i)] || 0; return s; })(); }
function totalOf(days) { let s = 0; Object.keys(days || {}).forEach(k => { s += days[k] || 0; }); return s; }
function dayOf(ms, tz) { // ms থেকে ঢাকার তারিখ
  const d = new Date(ms + 6 * 3600e3);
  return d.toISOString().slice(0, 10);
}

// ব্যবহারকারীর এক সারি (তালিকার জন্য)
function userRow(u, r, today) {
  const days = (r && r.days) || {};
  return {
    id: u._id, name: u.name || '', email: u.email || '', cls: u.cls || '', grp: u.grp || '',
    created: u.created || null, last: Math.max((r && r.upd) || 0, u.last || 0) || null,
    disabled: !!u.disabled,
    totalSec: totalOf(days), weekSec: sumRange(days, today, 7), todaySec: days[today] || 0,
    streak: social.streakInfo(days, today).cur
  };
}

// সারসংক্ষেপ
function summary(allUsers, rankMap, today, nowMs) {
  const rows = allUsers.map(u => userRow(u, rankMap.get(u._id), today));
  const day = k => social.addDays(today, k);
  const createdDay = u => (u.created ? dayOf(u.created) : null);
  const signups = [], study = [];
  for (let i = 13; i >= 0; i--) {
    const k = day(-i);
    signups.push({ day: k, n: allUsers.filter(u => createdDay(u) === k).length });
    let s = 0; rankMap.forEach(r => { s += (r.days && r.days[k]) || 0; });
    study.push({ day: k, sec: s });
  }
  const withDate = allUsers.filter(u => u.created).length;
  const active = n => rows.filter(r => r.last && nowMs - r.last < n * 864e5).length;
  const byCls = {}, byGrp = {};
  rows.forEach(r => { const c = r.cls || 'অজানা', g = r.grp || 'অজানা'; byCls[c] = (byCls[c] || 0) + 1; byGrp[g] = (byGrp[g] || 0) + 1; });
  return {
    total: rows.length, disabled: rows.filter(r => r.disabled).length,
    newToday: allUsers.filter(u => createdDay(u) === today).length,
    new7: allUsers.filter(u => u.created && nowMs - u.created < 7 * 864e5).length,
    new30: allUsers.filter(u => u.created && nowMs - u.created < 30 * 864e5).length,
    noDate: rows.length - withDate,
    activeToday: rows.filter(r => r.todaySec > 0).length, active7: active(7), active30: active(30),
    todaySec: rows.reduce((a, r) => a + r.todaySec, 0), weekSec: rows.reduce((a, r) => a + r.weekSec, 0), totalSec: rows.reduce((a, r) => a + r.totalSec, 0),
    signups, study, byCls, byGrp,
    topStreak: rows.reduce((m, r) => Math.max(m, r.streak), 0)
  };
}

// একজনের বিবরণ: শুধু গোনা সংখ্যা, বিষয়ের নাম বা নোটের লেখা নয়
function userDetail(u, r, data, pushDoc, today) {
  const row = userRow(u, r, today);
  const d = data || {};
  const days = (r && r.days) || {};
  const last30 = [];
  for (let i = 29; i >= 0; i--) { const k = social.addDays(today, -i); last30.push({ day: k, sec: days[k] || 0 }); }
  const len = x => (Array.isArray(x) ? x.length : 0);
  return Object.assign(row, {
    best: social.streakInfo(days, today).best,
    studyDays: Object.keys(days).length,
    counts: { subjects: len(d.subjects), chapters: len(d.chapters), exams: len(d.exams), sessions: len(d.sessions), tasks: len(d.tasks), cards: len(d.cards), mistakes: len(d.mistakes) },
    push: !!(pushDoc && pushDoc.subs && pushDoc.subs.length), pushDevices: pushDoc && pushDoc.subs ? pushDoc.subs.length : 0,
    rankPublic: !!(r && r.pub), last30
  });
}

// CSV (এক্সেলে বাংলা ঠিক দেখানোর জন্য BOM সহ)। সূত্র-ইনজেকশন ঠেকাতে = + - @ দিয়ে শুরু হলে আগে ' বসে
function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
function toCsv(rows) {
  const head = ['নাম', 'ইমেইল', 'শ্রেণি', 'বিভাগ', 'যোগ দিয়েছে', 'শেষ সক্রিয়', 'মোট পড়া (ঘণ্টা)', 'এই সপ্তাহে (ঘণ্টা)', 'স্ট্রিক', 'অবস্থা'];
  const dt = ms => (ms ? dayOf(ms) : '');
  const hr = s => (Math.round(s / 36) / 100).toString();
  const lines = [head.map(csvCell).join(',')];
  rows.forEach(r => lines.push([r.name, r.email, r.cls, r.grp, dt(r.created), dt(r.last), hr(r.totalSec), hr(r.weekSec), r.streak, r.disabled ? 'বন্ধ' : 'চালু'].map(csvCell).join(',')));
  return '﻿' + lines.join('\r\n');
}

function tempPassword(crypto) {
  const ch = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.randomBytes(10);
  let s = ''; for (let i = 0; i < 10; i++) s += ch[b[i] % ch.length];
  return s;
}

function fbStats(all) {
  const votes = {}, byType = {}; let rs = 0, rn = 0, fresh = 0;
  all.forEach(f => {
    (f.wants || []).forEach(w => { votes[w] = (votes[w] || 0) + 1; });
    byType[f.type] = (byType[f.type] || 0) + 1;
    if (f.rating) { rs += f.rating; rn++; }
    if ((f.status || 'new') === 'new') fresh++;
  });
  return { total: all.length, fresh, votes, byType, avg: rn ? Math.round(rs / rn * 10) / 10 : 0, ratingN: rn };
}

module.exports = { fbStats, adminEmails, isAdminUser, userRow, summary, userDetail, csvCell, toCsv, tempPassword, dayOf };
