'use strict';
// StudyTrack: বন্ধু, লিডারবোর্ড ও অভিভাবকের রিপোর্ট লিংকের হিসাব (সার্ভার)
const crypto = require('crypto');
const MIN_STREAK = 600; // দিনে অন্তত ১০ মিনিট

function addDays(k, n) { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function dayTotals(sessions) {
  const m = {};
  (Array.isArray(sessions) ? sessions : []).forEach(s => { if (s && typeof s.day === 'string' && s.day.length === 10) m[s.day] = (m[s.day] || 0) + (+s.sec || 0); });
  return m;
}
function streakInfo(tot, today) {
  let d = today, cur = 0;
  if ((tot[today] || 0) < MIN_STREAK) d = addDays(today, -1);
  while ((tot[d] || 0) >= MIN_STREAK) { cur++; d = addDays(d, -1); }
  const days = Object.keys(tot).filter(k => tot[k] >= MIN_STREAK).sort();
  let best = 0, run = 0, prev = null;
  days.forEach(k => { run = prev && addDays(prev, 1) === k ? run + 1 : 1; if (run > best) best = run; prev = k; });
  return { cur, best: Math.max(best, cur) };
}
function weekSec(tot, today) { let s = 0; for (let i = 0; i < 7; i++) s += tot[addDays(today, -i)] || 0; return s; }
function statsOf(data, today) {
  const tot = dayTotals(data && data.sessions), st = streakInfo(tot, today);
  return { streak: st.cur, best: st.best, week: weekSec(tot, today), today: tot[today] || 0 };
}
function genCode(len) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.randomBytes(len || 7);
  let s = ''; for (let i = 0; i < b.length; i++) s += A[b[i] % A.length];
  return s;
}
function pairId(a, b) { return [String(a), String(b)].sort().join(':'); }
const OPT_KEYS = ['study', 'exams', 'goal'];
function cleanOpts(o) {
  o = o || {}; const r = {};
  OPT_KEYS.forEach(k => { r[k] = o[k] !== false; });
  return r;
}
// অভিভাবকের জন্য: নোট, ভুল খাতা, কার্ড ইত্যাদি কখনোই যায় না
function buildReport(data, name, opts, today) {
  data = data || {}; opts = cleanOpts(opts);
  const subs = {}; (data.subjects || []).forEach(s => { if (s && s.id) subs[s.id] = String(s.name || '').slice(0, 60); });
  const out = { name: String(name || '').slice(0, 60), asOf: today, goal: +data.goal || 240, lang: (data.settings && data.settings.lang) === 'en' ? 'en' : 'bn', opts };
  if (opts.study || opts.goal) {
    const tot = dayTotals(data.sessions), st = streakInfo(tot, today);
    if (opts.goal) {
      let gd = 0; for (let i = 0; i < 30; i++) if ((tot[addDays(today, -i)] || 0) >= out.goal * 60) gd++;
      out.streak = st; out.goalDays30 = gd;
    }
  }
  if (opts.study) {
    const from = addDays(today, -120);
    out.sessions = (data.sessions || []).filter(s => s && typeof s.day === 'string' && s.day >= from).map(s => ({ day: s.day, sec: +s.sec || 0, sub: subs[s.sub] || '' }));
  }
  if (opts.exams) {
    out.exams = (data.exams || []).map(e => ({ name: String(e.name || '').slice(0, 80), sub: subs[e.sub] || '', date: e.date, got: e.got != null ? +e.got : null, total: e.total != null ? +e.total : null }));
  }
  return out;
}
module.exports = { MIN_STREAK, addDays, dayTotals, streakInfo, weekSec, statsOf, genCode, pairId, cleanOpts, buildReport };

// ---------- সবার র‍্যাংক ----------
function rankDays(data, today) {
  const tot = dayTotals(data && data.sessions), from = addDays(today, -400), out = {};
  Object.keys(tot).forEach(k => { if (k >= from && k <= today && tot[k] > 0) out[k] = Math.round(tot[k]); });
  return out;
}
function sumDays(days, today, n) { let s = 0; for (let i = 0; i < n; i++) s += days[addDays(today, -i)] || 0; return s; }
const TABS = ['week', 'month', 'streak', 'today'];
function rankValue(days, tab, today) {
  days = days || {};
  if (tab === 'today') return days[today] || 0;
  if (tab === 'month') return sumDays(days, today, 30);
  if (tab === 'streak') return streakInfo(days, today).cur;
  return sumDays(days, today, 7);
}
function cleanNick(s, fallback) {
  let n = String(s == null ? '' : s).replace(/[<>&"'`\\\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  if (!n) n = String(fallback || '').replace(/[<>&"'`\\\u0000-\u001f]/g, '').trim().split(/\s+/)[0].slice(0, 20);
  return n || 'শিক্ষার্থী';
}
// docs: [{_id, days, pub, nick}]. যাদের মান ০ তারা তালিকায় ধরা হয় না (নিজেরটা ছাড়া)।
function rankBoard(docs, tab, today, myId, topN) {
  topN = topN || 20;
  const rows = [];
  docs.forEach(d => { const v = rankValue(d.days, tab, today); if (v > 0 || d._id === myId) rows.push({ id: d._id, v, pub: !!d.pub, nick: d.nick || '' }); });
  rows.sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let prev = null, rk = 0;
  rows.forEach((r, i) => { if (r.v !== prev) { rk = i + 1; prev = r.v; } r.rank = rk; });
  const total = rows.filter(r => r.v > 0).length;
  const shape = r => ({ rank: r.rank, v: r.v, me: r.id === myId, name: (r.pub || r.id === myId) ? r.nick : '', hidden: !r.pub && r.id !== myId });
  const mi = rows.findIndex(r => r.id === myId), mine = mi >= 0 ? rows[mi] : null;
  const top = rows.filter(r => r.v > 0).slice(0, topN).map(shape);
  let near = [];
  if (mine && mine.v > 0 && mi >= topN) near = rows.slice(Math.max(topN, mi - 2), mi + 3).filter(r => r.v > 0).map(shape);
  return { top, near, total, me: { rank: mine && mine.v > 0 ? mine.rank : null, v: mine ? mine.v : 0, pub: mine ? mine.pub : false, nick: mine ? mine.nick : '' } };
}
module.exports.rankDays = rankDays;
module.exports.rankValue = rankValue;
module.exports.rankBoard = rankBoard;
module.exports.cleanNick = cleanNick;
module.exports.TABS = TABS;
