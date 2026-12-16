/* StudyTrack - tools3.js
   ১) শ্রেণি ও বিভাগ অ্যাপের ভেতরে (সেটিংসে পরিচয়, হোমে শুভেচ্ছা কার্ড, শ্রেণি অনুযায়ী বিষয়ের প্রস্তাব)
   ২) নকশা ও আলোর ছোঁয়া (কার্ডের ওঠা, জ্বলজ্বলে বৃত্ত, শিখা, বোতাম, কনফেটি)  */

var ME = { name: '', cls: '', grp: '' };
var CLS_LIST = ['৬ষ্ঠ–৮ম', 'নবম–দশম (এসএসসি)', 'একাদশ–দ্বাদশ (এইচএসসি)', 'ভর্তি প্রস্তুতি', 'বিশ্ববিদ্যালয়', 'অন্যান্য'];
var GRP_LIST = ['বিজ্ঞান', 'মানবিক', 'ব্যবসায় শিক্ষা', 'অন্যান্য'];

/* ---------- শ্রেণি অনুযায়ী প্রস্তাবিত বিষয় (প্রস্তাব মাত্র, নিজের মতো বদলানো যায়) ---------- */
var CORE = ['বাংলা', 'ইংরেজি', 'গণিত'];
var SUG = {
  '৬ষ্ঠ–৮ম': { '*': ['বাংলা', 'ইংরেজি', 'গণিত', 'বিজ্ঞান', 'বাংলাদেশ ও বিশ্বপরিচয়', 'ধর্ম ও নৈতিক শিক্ষা', 'তথ্য ও যোগাযোগ প্রযুক্তি'] },
  'নবম–দশম (এসএসসি)': {
    'বিজ্ঞান': ['বাংলা', 'ইংরেজি', 'গণিত', 'পদার্থবিজ্ঞান', 'রসায়ন', 'জীববিজ্ঞান', 'উচ্চতর গণিত', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'ধর্ম ও নৈতিক শিক্ষা'],
    'মানবিক': ['বাংলা', 'ইংরেজি', 'গণিত', 'বিজ্ঞান', 'ইতিহাস ও বিশ্বসভ্যতা', 'ভূগোল ও পরিবেশ', 'পৌরনীতি ও নাগরিকতা', 'অর্থনীতি', 'তথ্য ও যোগাযোগ প্রযুক্তি'],
    'ব্যবসায় শিক্ষা': ['বাংলা', 'ইংরেজি', 'গণিত', 'হিসাববিজ্ঞান', 'ফিন্যান্স ও ব্যাংকিং', 'ব্যবসায় উদ্যোগ', 'তথ্য ও যোগাযোগ প্রযুক্তি'],
    '*': ['বাংলা', 'ইংরেজি', 'গণিত', 'বিজ্ঞান', 'তথ্য ও যোগাযোগ প্রযুক্তি']
  },
  'একাদশ–দ্বাদশ (এইচএসসি)': {
    'বিজ্ঞান': ['বাংলা', 'ইংরেজি', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'পদার্থবিজ্ঞান', 'রসায়ন', 'উচ্চতর গণিত', 'জীববিজ্ঞান'],
    'মানবিক': ['বাংলা', 'ইংরেজি', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'অর্থনীতি', 'পৌরনীতি ও সুশাসন', 'সমাজবিজ্ঞান', 'যুক্তিবিদ্যা', 'ইতিহাস'],
    'ব্যবসায় শিক্ষা': ['বাংলা', 'ইংরেজি', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'হিসাববিজ্ঞান', 'ব্যবসায় সংগঠন ও ব্যবস্থাপনা', 'ফিন্যান্স, ব্যাংকিং ও বিমা', 'প্রডাকশন ম্যানেজমেন্ট ও মার্কেটিং'],
    '*': ['বাংলা', 'ইংরেজি', 'তথ্য ও যোগাযোগ প্রযুক্তি']
  },
  'ভর্তি প্রস্তুতি': {
    'বিজ্ঞান': ['বাংলা', 'ইংরেজি', 'পদার্থবিজ্ঞান', 'রসায়ন', 'জীববিজ্ঞান', 'উচ্চতর গণিত', 'সাধারণ জ্ঞান'],
    'মানবিক': ['বাংলা', 'ইংরেজি', 'সাধারণ জ্ঞান', 'গণিত', 'বিশ্লেষণধর্মী দক্ষতা'],
    'ব্যবসায় শিক্ষা': ['বাংলা', 'ইংরেজি', 'গণিত', 'সাধারণ জ্ঞান', 'হিসাববিজ্ঞান'],
    '*': ['বাংলা', 'ইংরেজি', 'গণিত', 'সাধারণ জ্ঞান']
  }
};
function sugList() {
  var c = SUG[ME.cls];
  if (!c) return [];
  var l = c[ME.grp] || c['*'] || [];
  return l.length ? l : CORE;
}

/* ---------- ছোট সাহায্যকারী ---------- */
function t3opts(list, cur, ph) {
  return '<option value="">' + ph + '</option>' + list.map(function (x) { return '<option value="' + ea(x) + '"' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('');
}
function firstName() { return (ME.name || '').trim().split(/\s+/)[0] || ''; }
function ensureEl(id, tag, parent, before) {
  var e = $(id);
  if (!e) { e = document.createElement(tag || 'div'); e.id = id; parent.insertBefore(e, before || null); }
  return e;
}
function setHTML(el, key, html) { if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = html; } }

/* ---------- ProfInit: নিজের তথ্য আনা ---------- */
function profLoad() {
  return fetch('/api/me').then(function (r) { return r.ok ? r.json() : null; }).then(function (me) {
    if (!me) return;
    ME = { name: me.name || '', cls: me.cls || '', grp: me.grp || '' };
    try { render(); } catch (e) {}
  }).catch(function () {});
}

/* ---------- সেটিংসে "আমার পরিচয়" ---------- */
function pfInject() {
  if ($('pfCard')) return;
  var db = document.querySelector('#dSet .db');
  if (!db) return;
  var first = db.querySelector('.card');
  var wrap = document.createElement('div');
  wrap.innerHTML =
    '<h3>আমার পরিচয়</h3><div class="card" id="pfCard">' +
    '<label class="mute" for="pfName">নাম</label><input id="pfName" maxlength="60" autocomplete="name">' +
    '<label class="mute" for="pfCls" style="display:block;margin-top:8px">শ্রেণি</label><select id="pfCls"></select>' +
    '<label class="mute" for="pfGrp" style="display:block;margin-top:8px">বিভাগ</label><select id="pfGrp"></select>' +
    '<button style="width:100%;margin-top:10px" onclick="pfSave()" id="pfBtn">সেভ করুন</button>' +
    '<div class="mute" style="margin-top:8px">শ্রেণি দিলে হোমে তোমার জন্য বিষয়ের প্রস্তাব আসে, আর র‍্যাংকে নিজের শ্রেণির মধ্যে অবস্থান দেখা যায়।</div></div>';
  var ref = first ? first.nextSibling : db.firstChild;
  while (wrap.firstChild) db.insertBefore(wrap.firstChild, ref);
}
function pfFill() {
  pfInject();
  if (!$('pfCard')) return;
  $('pfName').value = ME.name;
  $('pfCls').innerHTML = t3opts(CLS_LIST, ME.cls, 'শ্রেণি বেছে নিন');
  $('pfGrp').innerHTML = t3opts(GRP_LIST, ME.grp, 'বিভাগ বেছে নিন');
}
async function pfSave(cls, grp) {
  var body = {};
  if (typeof cls === 'string') { body.cls = cls; body.grp = grp; }
  else { body.name = $('pfName').value.trim(); body.cls = $('pfCls').value; body.grp = $('pfGrp').value; }
  if (body.name === '') { toast('নাম খালি রাখা যায় না'); return; }
  try {
    var j = await api('/api/profile', body);
    if (!j) return;
    ME = { name: j.name, cls: j.cls, grp: j.grp };
    $('pName').textContent = ME.name; $('avatar').textContent = (ME.name || '?').trim().charAt(0).toUpperCase();
    try { RK.data = null; } catch (e) {}
    toast('সেভ হয়েছে');
    pfFill(); render(); renderMore();
  } catch (e) { toast(e.message || 'সেভ করা যায়নি'); }
}
var _renderSettings3 = renderSettings;
renderSettings = function () { _renderSettings3(); pfFill(); };

/* ---------- হোম: শুভেচ্ছা কার্ড, পরিচয় পূরণ, বিষয়ের প্রস্তাব ---------- */
function greetWord() {
  var h = new Date().getHours();
  return h < 5 ? 'শুভ রাত্রি' : h < 12 ? 'শুভ সকাল' : h < 15 ? 'শুভ দুপুর' : h < 18 ? 'শুভ বিকেল' : h < 20 ? 'শুভ সন্ধ্যা' : 'শুভ রাত্রি';
}
function nextExamLine() {
  try {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var best = null;
    (D.exams || []).forEach(function (e) {
      var d = new Date(e.date + 'T00:00:00'); var n = Math.round((d - now) / 86400000);
      if (n >= 0 && (!best || n < best.n)) best = { n: n, name: e.name };
    });
    if (!best) return '';
    return '<div class="gex"><span class="gdot"></span>' + esc(best.name) + ': ' + (best.n === 0 ? 'আজই পরীক্ষা, শুভকামনা!' : 'আর ' + bn(best.n) + ' দিন বাকি') + '</div>';
  } catch (e) { return ''; }
}
function greetMsg() {
  var tot = dayTotals(), ts = tot[dayKey()] || 0, gs = D.goal * 60;
  if (ts >= gs) return 'আজকের লক্ষ্য পূরণ হয়ে গেছে। দারুণ!';
  if (ts === 0) return 'আজ আর ' + fmt(gs) + ' পড়লেই লক্ষ্য পূরণ। শুরু করে ফেলো!';
  return 'লক্ষ্য পূরণে আর ' + fmt(gs - ts) + ' বাকি। চালিয়ে যাও!';
}
function homeExtras() {
  var home = $('s-home'); if (!home) return;
  var g = ensureEl('greetCard', 'div', home, home.firstElementChild);
  g.className = 'greet';
  var chips = (ME.cls ? '<span>' + esc(ME.cls) + '</span>' : '') + (ME.grp && ME.grp !== 'অন্যান্য' ? '<span>' + esc(ME.grp) + '</span>' : '');
  var gh = '<i class="go1"></i><i class="go2"></i><div class="gt1">' + greetWord() + '</div><div class="gt2">' + esc(firstName() || 'বন্ধু') + '</div>' +
    (chips ? '<div class="gch">' + chips + '</div>' : '') + '<div class="gmsg">' + greetMsg() + '</div>' + nextExamLine();
  setHTML(g, gh, gh);

  var ex = ensureEl('homeExtra', 'div', home, g.nextSibling);
  var pc = ensureEl('profCard', 'div', ex); var sc = ensureEl('sugCard', 'div', ex);
  // পরিচয় পূরণ
  if (!ME.cls && ME.name) {
    setHTML(pc, 'p0', '<div class="card pcard"><h2>তোমার শ্রেণি ও বিভাগ বেছে নাও</h2><div class="mute" style="margin-bottom:8px">এতে তোমার জন্য বিষয়ের প্রস্তাব ও শ্রেণি অনুযায়ী র‍্যাংক পাবে।</div>' +
      '<select id="hpCls">' + t3opts(CLS_LIST, '', 'শ্রেণি') + '</select><select id="hpGrp" style="margin-top:6px">' + t3opts(GRP_LIST, '', 'বিভাগ') + '</select>' +
      '<button style="width:100%;margin-top:8px" onclick="if(!$(\'hpCls\').value){toast(\'শ্রেণি বেছে নিন\');return}pfSave($(\'hpCls\').value,$(\'hpGrp\').value)">সেভ করুন</button></div>');
  } else setHTML(pc, 'p1', '');
  // বিষয়ের প্রস্তাব
  var list = (!D.subjects.length && ME.cls) ? sugList() : [];
  if (list.length) {
    if (sc.dataset.k !== 's:' + ME.cls + '|' + ME.grp) { SUGSEL = {}; list.forEach(function (x) { SUGSEL[x] = 1; }); }
    setHTML(sc, 's:' + ME.cls + '|' + ME.grp, '<div class="card scard"><h2>তোমার জন্য প্রস্তাবিত বিষয়</h2><div class="mute" style="margin-bottom:8px">' + esc(ME.cls) + (ME.grp && ME.grp !== 'অন্যান্য' ? ' · ' + esc(ME.grp) : '') + '। যেগুলো দরকার নেই চেপে বাদ দাও।</div>' +
      '<div class="sugs">' + list.map(function (x) { return '<button type="button" class="sg on" data-n="' + ea(x) + '" onclick="sugTog(this)">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<button style="width:100%;margin-top:10px" onclick="sugAdd()">বাছাই করা বিষয়গুলো যোগ করো</button></div>');
  } else setHTML(sc, 's0', '');
  ringAnim(); flameOn(); confettiCheck();
}
var SUGSEL = {};
function sugTog(b) { b.classList.toggle('on'); var n = b.dataset.n; if (b.classList.contains('on')) SUGSEL[n] = 1; else delete SUGSEL[n]; }
function sugAdd() {
  var names = Object.keys(SUGSEL);
  if (!names.length) { toast('অন্তত একটি বিষয় রাখো'); return; }
  names.forEach(function (n) { if (!D.subjects.some(function (s) { return s.name === n; })) D.subjects.push({ id: uid(), name: n }); });
  save(); render(); toast(bn(names.length) + 'টি বিষয় যোগ হয়েছে');
}
var _renderHome3 = renderHome;
renderHome = function () { _renderHome3(); try { homeExtras(); } catch (e) { console.error(e); } };

/* ---------- র‍্যাংকে শ্রেণি অনুযায়ী দেখা ---------- */
function rkScope(s) { RK.scope = s; RK.data = null; renderRank(); loadRank(); }

/* ---------- আলো ও চলন ---------- */
var ringLast = null;
function ringAnim() {
  var c = document.querySelector('#goalCard .goal svg circle:nth-of-type(2)');
  if (!c) return;
  var to = c.getAttribute('stroke-dashoffset'), from = ringLast == null ? c.getAttribute('stroke-dasharray') : ringLast;
  ringLast = to;
  if (from === to) return;
  c.style.transition = 'none'; c.setAttribute('stroke-dashoffset', from);
  void c.getBoundingClientRect();
  c.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)'; c.setAttribute('stroke-dashoffset', to);
}
function flameOn() {
  var st = document.querySelector('#goalCard .streak');
  if (st) st.classList.toggle('live', !/শুরু হয়নি|not started/i.test(st.textContent));
}
function confettiCheck() {
  try {
    var tot = dayTotals(), ts = tot[dayKey()] || 0;
    if (ts >= D.goal * 60 && D.goal > 0) {
      var key = 'st-conf-' + dayKey();
      if (!localStorage.getItem(key)) { localStorage.setItem(key, '1'); confetti(); }
    }
  } catch (e) {}
}
function confetti() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
  var W = cv.width = innerWidth, H = cv.height = innerHeight;
  document.body.appendChild(cv);
  var x = cv.getContext('2d'), cols = ['#1d5fe0', '#22b8f0', '#f5b82e', '#ff7a7a', '#3ee0a0', '#8a5cff'], ps = [];
  for (var i = 0; i < 130; i++) ps.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 4, w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length] });
  var t0 = performance.now();
  (function f(n) {
    var el = n - t0; x.clearRect(0, 0, W, H);
    ps.forEach(function (p) { p.vy += .35; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.globalAlpha = Math.max(0, 1 - el / 2800); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); });
    if (el < 2800) requestAnimationFrame(f); else cv.remove();
  })(t0);
}

(function () {
  var st = document.createElement('style');
  st.textContent =
    /* শুভেচ্ছা কার্ড */
    '.greet{position:relative;overflow:hidden;border-radius:18px;padding:18px 18px 16px;margin:12px 0;color:#fff;background:linear-gradient(135deg,#0a1f66,#1558ff 62%,#22b8f0);box-shadow:0 10px 30px rgba(21,88,255,.35);animation:grIn .6s cubic-bezier(.2,.9,.25,1) both}' +
    '.greet .go1,.greet .go2{position:absolute;border-radius:50%;pointer-events:none;filter:blur(18px)}' +
    '.greet .go1{width:150px;height:150px;right:-40px;top:-50px;background:rgba(255,216,107,.55);animation:grFl 7s ease-in-out infinite alternate}' +
    '.greet .go2{width:130px;height:130px;left:-30px;bottom:-60px;background:rgba(39,211,255,.55);animation:grFl 9s ease-in-out -3s infinite alternate}' +
    '.greet::after{content:"";position:absolute;top:0;left:-50%;width:30%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent);transform:skewX(-20deg);animation:grSh 6s ease-in-out infinite}' +
    '.greet>*{position:relative;z-index:1}.greet .go1,.greet .go2{position:absolute}' +
    '.greet .gt1{font-size:14px;opacity:.85;font-weight:500}.greet .gt2{font-size:28px;font-weight:700;line-height:1.2;text-shadow:0 2px 14px rgba(0,0,0,.25)}' +
    '.greet .gch{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 2px}.greet .gch span{font-size:12px;font-weight:700;padding:3px 11px;border-radius:12px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35)}' +
    '.greet .gmsg{margin-top:8px;font-size:15px;font-weight:500}' +
    '.greet .gex{display:inline-flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;font-weight:700;padding:5px 12px;border-radius:14px;background:rgba(10,22,51,.35);border:1px solid rgba(255,216,107,.6)}' +
    '.greet .gdot{width:8px;height:8px;border-radius:50%;background:#ffd86b;box-shadow:0 0 10px 2px rgba(255,216,107,.9);animation:grPu 1.6s ease-in-out infinite}' +
    '@keyframes grIn{from{opacity:0;transform:translateY(-14px) scale(.98)}to{opacity:1;transform:none}}' +
    '@keyframes grFl{from{transform:translate(0,0)}to{transform:translate(-26px,22px)}}' +
    '@keyframes grSh{0%,55%{left:-50%}100%{left:130%}}@keyframes grPu{0%,100%{opacity:.5;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}' +
    /* প্রস্তাবিত বিষয় */
    '.sugs{display:flex;flex-wrap:wrap;gap:8px}.sugs .sg{background:var(--acc2);color:var(--mute);border:1.5px dashed var(--line);box-shadow:none;border-radius:20px;padding:7px 14px;font-weight:600;font-size:14px;transition:all .2s}' +
    '.sugs .sg.on{background:linear-gradient(135deg,#1d5fe0,#22b8f0);color:#fff;border:1.5px solid transparent;box-shadow:0 4px 14px rgba(29,95,224,.35)}' +
    '.pcard,.scard{border-color:var(--cy);box-shadow:0 0 0 3px rgba(34,184,240,.12),0 8px 24px rgba(29,95,224,.12);animation:grIn .5s both}' +
    /* কার্ড ও বোতাম */
    'section.on>.card{animation:cdIn .5s cubic-bezier(.2,.9,.25,1) both}' +
    'section.on>.card:nth-child(2){animation-delay:.04s}section.on>.card:nth-child(3){animation-delay:.08s}section.on>.card:nth-child(4){animation-delay:.12s}section.on>.card:nth-child(5){animation-delay:.16s}section.on>.card:nth-child(n+6){animation-delay:.2s}' +
    '@keyframes cdIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '.card{transition:box-shadow .25s,border-color .25s}@media(hover:hover){.card:hover{box-shadow:0 8px 26px rgba(29,95,224,.16);border-color:var(--cy)}.mi:hover{transform:translateY(-2px);border-color:var(--cy);box-shadow:0 8px 22px rgba(29,95,224,.16)}}' +
    '.mi{transition:transform .2s,box-shadow .25s,border-color .25s}' +
    'button:not(.plain):not(.outline):not(.ib):not(.sg):not(.mi):not(.rmbtn):not(.hFab):not(.attX):not(.attImg):not(.hLink):not(.hCp):not(.fbStar){position:relative;overflow:hidden;transition:transform .15s,box-shadow .25s,filter .2s}' +
    '@media(hover:hover){button:not(.plain):not(.outline):not(.ib):not(.sg):not(.mi):not(.rmbtn):not(.hFab):not(.attX):not(.attImg):not(.hLink):not(.hCp):not(.fbStar):not(nav button):hover{filter:brightness(1.08);box-shadow:0 6px 18px rgba(29,95,224,.35)}}' +
    'button:active{transform:scale(.97)}' +
    /* হোম বৃত্ত ও শিখা */
    '#goalCard .goal svg circle:nth-of-type(2){filter:drop-shadow(0 0 6px rgba(34,184,240,.65))}' +
    '#goalCard .streak.live svg{animation:flm 1.8s ease-in-out infinite;transform-origin:50% 90%;filter:drop-shadow(0 0 7px rgba(255,150,40,.75))}' +
    '@keyframes flm{0%,100%{transform:scale(1) rotate(0)}30%{transform:scale(1.1) rotate(-3deg)}60%{transform:scale(.96) rotate(3deg)}}' +
    /* হেডার, নেভ, পাতা খোলা */
    '.top{box-shadow:0 6px 26px rgba(10,22,51,.35)}.brand img{filter:drop-shadow(0 0 8px rgba(34,184,240,.65))}' +
    'nav button.on svg{filter:drop-shadow(0 0 6px rgba(29,95,224,.55));animation:nvp .35s cubic-bezier(.3,1.6,.5,1)}@keyframes nvp{from{transform:scale(.7)}to{transform:scale(1)}}' +
    '.page.on{animation:pgIn .3s cubic-bezier(.2,.9,.25,1)}@keyframes pgIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.greet,.greet *,.greet::after,section.on>.card,.page.on,#goalCard .streak.live svg,.pcard,.scard{animation:none!important}}';
  document.head.appendChild(st);
})();

/* ---------- চালুর সময় ---------- */
var _onStart4 = onStart;
onStart = function () { _onStart4(); profLoad(); };
