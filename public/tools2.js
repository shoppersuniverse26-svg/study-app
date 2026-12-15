// StudyTrack: অতিরিক্ত টুল (প্ল্যানার, মূল্যায়ন, MCQ, ক্যালেন্ডার, শব্দ, স্বাস্থ্য, অভিভাবক লিংক, বন্ধু, ব্যাকআপ)
// এই ফাইল মূল স্ক্রিপ্টের পরে চলে এবং তার ফাংশন ব্যবহার করে।
var PAGE_R={};
function mkPage(id,title,render,right){
  var d=document.createElement('div');d.className='page';d.id=id;d.setAttribute('aria-hidden','true');d.setAttribute('role','dialog');d.setAttribute('aria-label',title);
  d.innerHTML='<div class="ph"><button class="bk" onclick="closePage()" aria-label="পিছনে"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h2>'+title+'</h2>'+(right||'')+'</div><div class="pb" id="'+id+'B"></div>';
  document.body.appendChild(d);if(render)PAGE_R[id]=render;return d;
}
var _refreshPage=refreshPage;
refreshPage=function(id){if(PAGE_R[id])PAGE_R[id]();else _refreshPage(id)};
function pb(id){return $(id+'B')}
function closeAllPages(cb){
  var n=pages.length;if(!n){cb&&cb();return}
  try{history.go(-n)}catch(e){}
  setTimeout(function(){while(pages.length)hidePage();cb&&cb()},150);
}
function goStudy(sub){closeAllPages(function(){showTab('s-time');if(sub&&!D.timer)$('timerSub').value=sub})}
function mkSheet(){
  if($('sheet'))return;
  var o=document.createElement('div');o.id='shov';o.className='shov';o.onclick=function(){closeSheet()};
  var s=document.createElement('div');s.id='sheet';s.className='sheet';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');
  document.body.appendChild(o);document.body.appendChild(s);
}
function openSheet(html){mkSheet();$('sheet').innerHTML=html;$('shov').classList.add('on');$('sheet').classList.add('on')}
function closeSheet(){var s=$('sheet');if(s){s.classList.remove('on');$('shov').classList.remove('on')}}
function stars(n){var s='';for(var i=1;i<=5;i++)s+=i<=n?'★':'☆';return s}
function hostOf(ep){try{return new URL(ep).host}catch(e){return ''}}
function longDate(k){return new Date(k+'T00:00:00').toLocaleDateString(LANG()==='en'?'en-GB':'bn-BD',{weekday:'long',day:'numeric',month:'long'})}
function secOfDay(k){return dayTotals()[k]||0}

// ---------- ডেটার ডিফল্ট ----------
Object.assign(DS,{askRate:true,ambSound:'rain',ambVol:0.5,ambAuto:false,waterGoal:8,sleepGoal:8,nWater:false,nSleep:false,bedTime:'23:00'});
function ensureData(){
  D.plan=D.plan||{rest:[]};if(!D.plan.rest)D.plan.rest=[];
  D.mcq=D.mcq||[];D.mcqLog=D.mcqLog||[];D.health=D.health||{};
}
var _applyLang=applyLang;
applyLang=function(){MQL=LANG()==='en'?['A','B','C','D','E','F']:['ক','খ','গ','ঘ','ঙ','চ'];return _applyLang.apply(this,arguments)};
function onStart(){buildMenu();buildPages();extendSettings();mkSheet();document.addEventListener('keydown',function(e){if(e.key==='Escape')closeSheet()})}

// ---------- ৩-ডট মেনু (ভাগ করা) ----------
var IC={
 notes:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 cards:'<rect x="3" y="7" width="14" height="12" rx="2"/><path d="M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>',
 mist:'<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M9 9l5 5M14 9l-5 5"/>',
 syl:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>',
 rep:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 cls:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 14h2M14 14h2"/>',
 foc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
 bdg:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
 plan:'<path d="M9 11l3 3 7-7"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9"/>',
 cal:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/><circle cx="8" cy="14" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="16" cy="14" r="1"/>',
 mcq:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
 snd:'<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
 rate:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
 fr:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 3-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.2c2.2.7 3.5 2.6 3.5 5.8"/>',
 lnk:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 hlt:'<path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>'
};
var MENU=[
 {g:'পড়া ও পরিকল্পনা',items:[
  {id:'plan',t:'স্টাডি প্ল্যানার',ic:'plan',go:"openPage('pgPlan')",sub:function(){return D.subjects.length?'সাত দিনের পড়ার পরিকল্পনা':'বিষয় যোগ করলে পরিকল্পনা পাবেন'}},
  {id:'cal',t:'ক্যালেন্ডার',ic:'cal',go:"openPage('pgCal')",sub:function(){return 'পরীক্ষা, টাস্ক ও রিভিশন এক পাতায়'}},
  {id:'cls',t:'ক্লাস রুটিন',ic:'cls',go:"openPage('pgCls')",sub:function(){return D.classes.length?'আজ '+bn(todayClasses())+' ক্লাস':'সপ্তাহের ক্লাসের সময়সূচি'}},
  {id:'syl',t:'সিলেবাস ট্র্যাকার',ic:'syl',go:"openPage('pgSyl')",sub:function(){var ch=D.chapters,dn=ch.filter(function(c){return c.st===2}).length;return ch.length?bn(dn)+'/'+bn(ch.length)+'টি অধ্যায় শেষ':'কোন অধ্যায় শেষ হলো দেখুন'}}]},
 {g:'অনুশীলন',items:[
  {id:'cards',t:'ফ্ল্যাশকার্ড',ic:'cards',go:"openPage('pgCards')",sub:function(){var cd=cardsDue('').length;return D.cards.length?'আজ '+bn(cd)+' কার্ড দেখার বাকি':'প্রশ্ন ও উত্তর বানিয়ে নিজেকে পরীক্ষা করুন'}},
  {id:'mcq',t:'প্র্যাকটিস MCQ',ic:'mcq',go:"openPage('pgMcq')",sub:function(){return D.mcq.length?bn(D.mcq.length)+'টি প্রশ্ন জমা আছে':'নিজের MCQ বানিয়ে সময় ধরে পরীক্ষা দিন'}},
  {id:'mist',t:'ভুল খাতা',ic:'mist',go:"openPage('pgMist')",sub:function(){var mo=D.mistakes.filter(function(x){return !x.fixed}).length;return D.mistakes.length?bn(mo)+' প্রশ্ন আবার দেখার বাকি':'ভুল হওয়া প্রশ্ন জমিয়ে রাখুন'}},
  {id:'notes',t:'নোট',ic:'notes',go:"openPage('pgNotes')",sub:function(){return D.notes.length?bn(D.notes.length)+'টি নোট':'নোট লিখে রাখুন'}}]},
 {g:'মনোযোগ',items:[
  {id:'foc',t:'ফোকাস মোড',ic:'foc',go:'openFocus()',sub:function(){return D.timer?'টাইমার চলছে':'মন না সরিয়ে পড়ার স্ক্রিন'}},
  {id:'snd',t:'পড়ার সময়ের শব্দ',ic:'snd',go:"openPage('pgSound')",sub:function(){return ambNow?'চলছে: '+ambName(ambNow):'বৃষ্টি, ঢেউ, বাতাসের শব্দ'}},
  {id:'rate',t:'পড়ার মূল্যায়ন',ic:'rate',go:"openPage('pgRate')",sub:function(){var a=avgRating('',30);return a?'গত ৩০ দিনের গড় '+bn(a.avg.toFixed(1))+'/৫':'কোন বিষয়ে দুর্বল তা ধরুন'}}]},
 {g:'হিসাব ও সঙ্গী',items:[
  {id:'rep',t:'মাসিক রিপোর্ট',ic:'rep',go:"openPage('pgRep')",sub:function(){var m=monthTotal(monthKeyOf(new Date()));return m?'এই মাসে '+fmt(m):'মাসের পড়ার হিসাব ও গ্রাফ'}},
  {id:'bdg',t:'ব্যাজ ও অর্জন',ic:'bdg',go:"openPage('pgBadge')",sub:function(){var bd=badgeDefs(),bg=bd.filter(function(b){return b.cur>=b.max}).length;return bn(bg)+'/'+bn(bd.length)+' ব্যাজ পেয়েছেন'}},
  {id:'fr',t:'বন্ধুদের সাথে প্রতিযোগিতা',ic:'fr',go:"openPage('pgFr')",sub:function(){return 'স্ট্রিক ও পড়ার সময়ে বন্ধুদের সাথে পাল্লা'}},
  {id:'lnk',t:'অভিভাবকের রিপোর্ট লিংক',ic:'lnk',go:"openPage('pgShare')",sub:function(){return 'শুধু দেখার জন্য একটি লিংক'}}]},
 {g:'স্বাস্থ্য',items:[
  {id:'hlt',t:'ঘুম ও পানি',ic:'hlt',go:"openPage('pgHealth')",sub:function(){var h=D.health[dayKey()]||{};return h.w?'আজ '+bn(h.w)+'/'+bn(S().waterGoal)+' গ্লাস পানি':'পানি ও ঘুমের হিসাব'}}]}
];
function buildMenu(){
  var h='';MENU.forEach(function(g){
    h+='<h3>'+g.g+'</h3>';
    g.items.forEach(function(it){h+='<button class="mi" onclick="'+it.go+'"><span class="ic"><svg viewBox="0 0 24 24">'+IC[it.ic]+'</svg></span><span class="t"><b>'+it.t+'</b><span id="mi_'+it.id+'"></span></span><span class="ar">›</span></button>'});
  });
  $('menuBody').innerHTML=h;
}
renderMore=function(){
  if(!$('menuBody')||!$('mi_plan'))return;
  MENU.forEach(function(g){g.items.forEach(function(it){var e=$('mi_'+it.id);if(e){try{e.textContent=it.sub()}catch(x){}}})});
};

// ---------- সেটিংসে নতুন অংশ ----------
function opts(a,b,fmtf){var s='';for(var i=a;i<=b;i++)s+='<option value="'+i+'">'+(fmtf?fmtf(i):bn(i))+'</option>';return s}
function bindS(el){
  el.addEventListener('change',function(){
    var k=el.dataset.s,v=el.type==='checkbox'?el.checked:(el.dataset.num?+el.value:el.value);setS(k,v);renderSettings();
  });
}
function extendSettings(){
  var db=document.querySelector('#dSet .db'),hs=db.querySelectorAll('h3'),anchor=null;
  for(var i=0;i<hs.length;i++){if(hs[i].textContent.indexOf('অ্যাপ ও ডেটা')>=0)anchor=hs[i]}
  var html='<h3>পড়ার সহায়ক</h3><div class="card">'+
   '<label class="swrow"><span class="l">পড়া শেষে মূল্যায়ন জিজ্ঞেস করো</span><span class="sw"><input type="checkbox" data-s="askRate"><i></i></span></label>'+
   '<label class="swrow"><span class="l">টাইমার চালালে পড়ার শব্দ নিজে বাজুক</span><span class="sw"><input type="checkbox" data-s="ambAuto"><i></i></span></label></div>'+
   '<h3>স্বাস্থ্য</h3><div class="card">'+
   '<div class="swrow"><label class="l" for="sWG">দিনে পানির লক্ষ্য (গ্লাস)</label><select id="sWG" data-s="waterGoal" data-num="1">'+opts(4,16)+'</select></div>'+
   '<div class="swrow"><label class="l" for="sSG">ঘুমের লক্ষ্য (ঘণ্টা)</label><select id="sSG" data-s="sleepGoal" data-num="1">'+opts(5,10)+'</select></div>'+
   '<label class="swrow"><span class="l">পানি খাওয়ার রিমাইন্ডার</span><span class="sw"><input type="checkbox" data-s="nWater"><i></i></span></label>'+
   '<label class="swrow"><span class="l">ঘুমানোর রিমাইন্ডার</span><input type="time" data-s="bedTime" aria-label="সময়"><span class="sw"><input type="checkbox" data-s="nSleep"><i></i></span></label>'+
   '<div class="mute" style="margin-top:6px">রিমাইন্ডার পেতে উপরের "নোটিফিকেশন চালু" থাকতে হবে।</div></div>';
  anchor.insertAdjacentHTML('beforebegin',html);
  db.querySelectorAll('[data-s]').forEach(function(el){if(!el.__b){el.__b=1;if(['askRate','ambAuto','waterGoal','sleepGoal','nWater','nSleep','bedTime'].indexOf(el.dataset.s)>=0)bindS(el)}});
  // নোটিফিকেশনের ডায়াগনস্টিক বক্স
  var tb=document.querySelector('#nOpts button[onclick="testNotif()"]');
  if(tb)tb.insertAdjacentHTML('afterend','<div id="nDiag" class="diag"></div>');
  // ডেটা ফেরত আনার বাটন
  var eb=document.querySelector('#dSet button[onclick="exportData()"]');
  if(eb)eb.insertAdjacentHTML('afterend','<button class="plain" style="margin-top:8px" onclick="$(\'restoreFile\').click()">ব্যাকআপ ফাইল থেকে ডেটা ফেরত আনুন</button>'+
    '<input type="file" id="restoreFile" accept=".json,application/json" style="display:none" onchange="pickRestore(this)">'+
    '<button class="plain" style="margin-top:8px" onclick="exportCsv()">পড়ার হিসাব CSV (Excel-এর জন্য)</button>'+
    '<button class="plain" id="undoRestore" style="margin-top:8px;display:none" onclick="undoRestore()">শেষ ফেরত আনা বাতিল করুন</button>');
  try{if(localStorage.getItem('st-undo'))$('undoRestore').style.display='block'}catch(e){}
}
// ---------- নোটিফিকেশন ডায়াগনস্টিক ----------
function dgl(ok,t){return '<div class="dg '+(ok?'ok':'bad')+'">'+(ok?'✓ ':'✗ ')+t+'</div>'}
var DG_TIPS='<details class="dgt"><summary>ফোনে না এলে কী করবেন</summary><ol>'+
 '<li>ফোনের সেটিংস, অ্যাপ, Chrome (বা StudyTrack অ্যাপ), নোটিফিকেশন: চালু আছে কিনা দেখুন।</li>'+
 '<li>ব্যাটারি সেটিংসে Chrome-কে "Unrestricted" বা "সীমাহীন" করুন। সেভার মোড বন্ধ রাখুন।</li>'+
 '<li>রিসেন্ট অ্যাপের তালিকা থেকে অ্যাপ সোয়াইপ করে বন্ধ করা ঠিক আছে, কিন্তু সেটিংস থেকে "Force stop" করবেন না।</li>'+
 '<li>Xiaomi, Realme, Oppo, Vivo, Tecno, Infinix ফোনে "Autostart" বা "ব্যাকগ্রাউন্ডে চলুক" অনুমতি চালু করুন।</li>'+
 '<li>ডেটা সেভার বন্ধ রাখুন এবং ফোন ইন্টারনেটে যুক্ত রাখুন।</li>'+
 '<li>সবশেষে ওপরের "নোটিফিকেশন চালু" বন্ধ করে আবার চালু করে পরীক্ষা করুন।</li></ol></details>';
testNotif=async function(){
  var box=$('nDiag');
  if(!S().notif){toast('আগে নোটিফিকেশন চালু করুন');return}
  var h='',ep='',sb=null;
  box.innerHTML='<div class="mute">পরীক্ষা চলছে...</div>';
  var perm=window.Notification?Notification.permission:'none';
  h+=dgl(perm==='granted','ব্রাউজারের অনুমতি: '+(perm==='granted'?'দেওয়া আছে':'দেওয়া নেই'));
  var swok=false;try{var reg=await navigator.serviceWorker.getRegistration();swok=!!(reg&&reg.active)}catch(e){}
  h+=dgl(swok,'সার্ভিস ওয়ার্কার: '+(swok?'চালু':'চালু নেই, পেজ রিফ্রেশ করুন'));
  try{sb=await getSub(false);ep=sb?sb.endpoint:''}catch(e){}
  h+=dgl(!!ep,'এই ফোনের পুশ সাবস্ক্রিপশন: '+(ep?'আছে ('+hostOf(ep)+')':'নেই, নোটিফিকেশন বন্ধ করে আবার চালু করুন'));
  box.innerHTML=h;
  var st=null;
  async function getStatus(){try{var r=await fetch('/api/push/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:ep})});return r.ok?await r.json():null}catch(e){return null}}
  st=await getStatus();
  if(!st){h+=dgl(false,'সার্ভারে সংযোগ হয়নি');box.innerHTML=h;return}
  if(!st.enabled){h+=dgl(false,'সার্ভারে পুশ চালু নেই। GitHub-এ package.json, server.js ও notify.js নতুনটা আপলোড হয়েছে কিনা দেখুন এবং Render-এর deploy শেষ হতে দিন।');box.innerHTML=h;return}
  if(ep&&!st.mine){try{await postSub(sb);st=await getStatus()}catch(e){}}
  h+=dgl(st&&st.mine,'এই ফোনের সাবস্ক্রিপশন সার্ভারে '+(st&&st.mine?'সেভ আছে':'সেভ হয়নি'));
  box.innerHTML=h;
  if(!(st&&st.mine))return;
  var t0=Date.now();
  try{await fetch('/api/push/test?delay=8',{method:'POST'})}catch(e){h+=dgl(false,'টেস্ট পাঠানো যায়নি');box.innerHTML=h;return}
  toast('৮ সেকেন্ড পরে বার্তা আসবে। এখনই অ্যাপ বন্ধ করে ফোনের স্ক্রিন বন্ধ করে দিন।');
  box.innerHTML=h+'<div class="mute">সার্ভার ৮ সেকেন্ড পরে পাঠাবে, ফল দেখাচ্ছি...</div>';
  var res=null;
  for(var k=0;k<4&&!res;k++){
    await new Promise(function(r){setTimeout(r,k?3000:11000)});
    var s2=await getStatus();if(s2&&s2.last&&s2.last.at>=t0)res=s2.last;
  }
  if(!res){box.innerHTML=h+dgl(false,'সার্ভার থেকে ফল পাওয়া যায়নি।')+DG_TIPS;return}
  var okc=res.results.filter(function(x){return x.ok}).length,bad=res.results.filter(function(x){return !x.ok});
  if(okc){h+=dgl(true,'সার্ভার বার্তা পাঠিয়েছে এবং '+hostOf(ep)+' তা গ্রহণ করেছে (কোড '+res.results[0].status+')। তাই এখন ফোনে আসার কথা।')}
  bad.forEach(function(b){
    var t;if(b.status===401||b.status===403)t='পুশ সার্ভার চাবি মানেনি। নোটিফিকেশন বন্ধ করে আবার চালু করুন।';
    else if(b.status===404||b.status===410)t='এই সাবস্ক্রিপশনের মেয়াদ শেষ হয়ে গেছে। নোটিফিকেশন বন্ধ করে আবার চালু করুন।';
    else if(b.status===429||b.status>=500)t='পুশ সার্ভার এখন ব্যস্ত। একটু পরে আবার চেষ্টা করুন।';
    else t='পাঠানো যায়নি ('+(b.status||'সংযোগ ত্রুটি')+(b.msg?': '+b.msg:'')+')';
    h+=dgl(false,t)});
  box.innerHTML=h+(okc?'<div class="mute">যদি অ্যাপ বন্ধ থাকা অবস্থায় বার্তা না আসে, তাহলে সমস্যা ফোনের সেটিংসে।</div>':'')+DG_TIPS;
};

// ---------- ডেটা ব্যাকআপ: ডাউনলোড, CSV, ফেরত আনা ----------
exportData=function(){
  var o=Object.assign({app:'StudyTrack',version:2,exportedAt:new Date().toISOString()},JSON.parse(JSON.stringify(D)));delete o.timer;
  var blob=new Blob([JSON.stringify(o,null,2)],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='studytrack-'+dayKey()+'.json';document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);
};
function exportCsv(){
  var q=function(t){return '"'+String(t==null?'':t).replace(/"/g,'""')+'"'};
  var rows=[['তারিখ','বিষয়','মিনিট','মূল্যায়ন','নোট']];
  D.sessions.slice().sort(function(a,b){return a.day<b.day?-1:1}).forEach(function(s){
    var sb=D.subjects.filter(function(x){return x.id===s.sub})[0];rows.push([s.day,sb?sb.name:'',Math.round(s.sec/60),s.rate||'',s.note||''])});
  var csv='﻿'+rows.map(function(r){return r.map(q).join(',')}).join('\r\n');
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='studytrack-study-'+dayKey()+'.csv';
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);
}
var RARR=['subjects','sessions','exams','routine','revisions','tasks','notes','chapters','cards','mistakes','classes','mcq','mcqLog'];
var RKEEP=RARR.concat(['routineDone','settings','goal','goalDay','tmode','tpreset','earned','stat','plan','health']);
var pendingRestore=null;
function cleanImport(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  var r={};
  RARR.forEach(function(k){if(o[k]!==undefined){if(!Array.isArray(o[k]))r.__bad=k;else r[k]=o[k].filter(function(x){return x&&typeof x==='object'})}});
  if(r.__bad)return null;
  ['routineDone','settings','earned','stat','plan','health'].forEach(function(k){if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))r[k]=o[k]});
  if(typeof o.goal==='number'&&o.goal>=15&&o.goal<=1440)r.goal=o.goal;
  ['tmode','tpreset','goalDay'].forEach(function(k){if(typeof o[k]==='string')r[k]=o[k].slice(0,40)});
  var known=RARR.concat(['routineDone','settings','earned','stat','plan','health']).some(function(k){return r[k]!==undefined});
  return known?r:null;
}
function pickRestore(inp){
  var f=inp.files&&inp.files[0];inp.value='';if(!f)return;
  if(f.size>8*1024*1024){alert('ফাইলটি অনেক বড়। ব্যাকআপ ফাইল ৮ এমবির কম হতে হবে।');return}
  var rd=new FileReader();
  rd.onload=function(){
    var o;try{o=JSON.parse(rd.result)}catch(e){alert('ফাইলটি পড়া যায়নি। এটি StudyTrack থেকে ডাউনলোড করা .json ব্যাকআপ ফাইল কিনা দেখুন।');return}
    var c=cleanImport(o);if(!c){alert('এটি StudyTrack-এর সঠিক ব্যাকআপ ফাইল নয়।');return}
    pendingRestore=c;
    var cnt=function(k){return (c[k]||[]).length};
    var when=o.exportedAt?'<div class="mute">ব্যাকআপের সময়: '+bn(String(o.exportedAt).slice(0,10))+'</div>':'';
    openSheet('<h2>ডেটা ফেরত আনুন</h2>'+when+
      '<div class="kp"><div><b>'+bn(cnt('subjects'))+'</b><span>বিষয়</span></div><div><b>'+bn(cnt('sessions'))+'</b><span>পড়ার সেশন</span></div><div><b>'+bn(cnt('notes'))+'</b><span>নোট</span></div><div><b>'+bn(cnt('cards')+cnt('mcq')+cnt('mistakes'))+'</b><span>কার্ড, MCQ ও ভুল খাতা</span></div></div>'+
      '<div class="seg3" style="grid-template-columns:1fr 1fr;margin-top:12px"><button id="rmMerge" class="on" onclick="setRMode(\'merge\')">যোগ করুন</button><button id="rmRep" onclick="setRMode(\'replace\')">সব বদলে দিন</button></div>'+
      '<div class="mute" id="rmNote">বর্তমান ডেটা থাকবে, ফাইলের যা নেই শুধু সেগুলো যোগ হবে।</div>'+
      '<div class="row" style="margin-top:14px"><button class="plain" onclick="closeSheet()">বাতিল</button><button onclick="doRestore()">ফেরত আনুন</button></div>');
    restoreMode='merge';
  };
  rd.readAsText(f);
}
var restoreMode='merge';
function setRMode(m){restoreMode=m;$('rmMerge').classList.toggle('on',m==='merge');$('rmRep').classList.toggle('on',m==='replace');
  $('rmNote').textContent=m==='merge'?'বর্তমান ডেটা থাকবে, ফাইলের যা নেই শুধু সেগুলো যোগ হবে।':'বর্তমান সব ডেটা মুছে ফাইলের ডেটা বসবে। চাইলে পরে "বাতিল" করে আগের অবস্থায় ফেরা যাবে।'}
function mergeById(a,b){var seen={};a.forEach(function(x){if(x&&x.id!=null)seen[x.id]=1});return a.concat(b.filter(function(x){return !(x&&x.id!=null&&seen[x.id])}))}
function doRestore(){
  var c=pendingRestore;if(!c)return;
  try{localStorage.setItem('st-undo',JSON.stringify(D))}catch(e){}
  var cur=JSON.parse(JSON.stringify(D));
  if(restoreMode==='replace'){
    var n=Object.assign({},D);
    RARR.forEach(function(k){n[k]=c[k]||[]});
    ['routineDone','settings','earned','stat','plan','health'].forEach(function(k){if(c[k])n[k]=c[k]});
    ['goal','tmode','tpreset','goalDay'].forEach(function(k){if(c[k]!==undefined)n[k]=c[k]});
    n.timer=null;D=n;
  }else{
    RARR.forEach(function(k){if(c[k])D[k]=mergeById(D[k]||[],c[k])});
    if(c.routineDone)Object.keys(c.routineDone).forEach(function(d){D.routineDone[d]=Object.assign({},c.routineDone[d],D.routineDone[d]||{})});
    if(c.health)Object.keys(c.health).forEach(function(d){D.health[d]=Object.assign({},c.health[d],D.health[d]||{})});
    if(c.earned)D.earned=Object.assign({},c.earned,D.earned||{});
    if(c.settings)D.settings=Object.assign({},c.settings,D.settings||{});
  }
  ensureData();D.notifs=D.notifs||[];pendingRestore=null;save();closeSheet();render();renderSettings();applyTheme();applyLang();
  var u=$('undoRestore');if(u)u.style.display='block';toast('ডেটা ফেরত আনা হয়েছে');
}
function undoRestore(){
  var raw=null;try{raw=localStorage.getItem('st-undo')}catch(e){}
  if(!raw){toast('বাতিল করার মতো কিছু নেই');return}
  if(!confirm('শেষ ফেরত আনা বাতিল করে আগের অবস্থায় যাবেন?'))return;
  try{var o=JSON.parse(raw);D=Object.assign({subjects:[]},o);D.timer=null;ensureData();localStorage.removeItem('st-undo');save();render();renderSettings();applyTheme();applyLang();
    $('undoRestore').style.display='none';toast('আগের অবস্থায় ফেরা হয়েছে')}catch(e){toast('বাতিল করা যায়নি')}
}
// ---------- পড়ার মূল্যায়ন ----------
var RLAB=['কঠিন লেগেছে','একটু কঠিন','মোটামুটি','ভালো বুঝেছি','দারুণ'];
function avgRating(sub,days){
  var from=addDays(dayKey(),-days),s=0,n=0;
  D.sessions.forEach(function(x){if(x.rate&&x.day>=from&&(!sub||x.sub===sub)){s+=x.rate;n++}});
  return n>=1?{avg:s/n,n:n}:null;
}
var rateFor=null,rateVal=0;
function askRating(id){if(S().askRate===false)return;openRate(id)}
function openRate(id){
  var s=D.sessions.filter(function(x){return x.id===id})[0];if(!s)return;
  rateFor=id;rateVal=s.rate||0;
  var b='';for(var i=1;i<=5;i++)b+='<button class="rb'+(rateVal===i?' on':'')+'" onclick="setRate('+i+')"><b>'+bn(i)+'</b><span>'+RLAB[i-1]+'</span></button>';
  openSheet('<h2>এই সেশন কেমন হলো?</h2><div class="mute">'+eu(subName(s.sub))+', '+fmt(s.sec)+'</div>'+
    '<div class="rbs">'+b+'</div>'+
    '<input id="rtNote" maxlength="200" placeholder="কী পড়লেন? (এক লাইনে, না দিলেও চলবে)" value="'+esc(s.note||'').replace(/"/g,'&quot;')+'">'+
    '<div class="row" style="margin-top:12px"><button class="plain" onclick="closeSheet()">বাদ দিন</button><button onclick="saveRate()">সেভ করুন</button></div>');
}
function setRate(v){rateVal=v;document.querySelectorAll('#sheet .rb').forEach(function(b,i){b.classList.toggle('on',i+1===v)})}
function saveRate(){
  var s=D.sessions.filter(function(x){return x.id===rateFor})[0];
  if(s){if(rateVal)s.rate=rateVal;s.note=($('rtNote').value||'').trim().slice(0,200);save();toast('মূল্যায়ন সেভ হয়েছে');}
  closeSheet();if(pages.indexOf('pgRate')>=0)renderRate();renderMore();checkBadges();
}
function onSessionEnd(rs){if(rs&&rs.sec>=600)setTimeout(function(){askRating(rs.id)},500);ambAutoStop()}
function renderRate(){
  var b=pb('pgRate'),all=D.sessions.filter(function(s){return s.rate}),a30=avgRating('',30);
  var per={};D.sessions.forEach(function(s){if(s.rate&&s.day>=addDays(dayKey(),-30)){var p=per[s.sub]=per[s.sub]||{s:0,n:0};p.s+=s.rate;p.n++}});
  var list=Object.keys(per).map(function(k){return {id:k,n:subName(k),avg:per[k].s/per[k].n,c:per[k].n}}).sort(function(x,y){return x.avg-y.avg});
  var h='<div class="card"><h2>গত ৩০ দিনের হিসাব</h2>'+(a30?'<div class="kp"><div><b>'+bn(a30.avg.toFixed(1))+' / ৫</b><span>গড় মূল্যায়ন</span></div><div><b>'+bn(a30.n)+'</b><span>মূল্যায়ন করা সেশন</span></div></div>':'<div class="empty">এখনো কোনো মূল্যায়ন নেই। পড়া শেষ করলে এখানে হিসাব জমবে।</div>')+'</div>';
  if(list.length){
    var weak=list[0];
    if(weak.avg<3&&weak.c>=2)h+='<div class="card" style="border-color:var(--warn)"><b>দুর্বল বিষয়: '+eu(weak.n)+'</b><div class="mute">গড় '+bn(weak.avg.toFixed(1))+'/৫। এই বিষয়ে একটু বেশি সময় ও রিভিশন দিন। স্টাডি প্ল্যানার এটি মাথায় রাখে।</div></div>';
    h+='<div class="card"><h2>বিষয় অনুযায়ী</h2>'+list.map(function(x){return '<div class="sb"><div class="sbh"><span>'+eu(x.n)+'</span><span class="mute">'+bn(x.avg.toFixed(1))+'/৫ ('+bn(x.c)+'টি সেশন)</span></div><div class="sbt"><div class="sbf" style="width:'+Math.round(x.avg/5*100)+'%;'+(x.avg<3?'background:var(--warn)':'')+'"></div></div></div>'}).join('')+'</div>';
  }
  var recent=D.sessions.slice(-25).reverse();
  h+='<div class="card"><h2>সাম্প্রতিক সেশন</h2>'+(recent.length?recent.map(function(s){
    return '<div class="item" style="align-items:flex-start"><div style="min-width:0"><b>'+eu(subName(s.sub))+'</b> <span class="mute">'+fmt(s.sec)+', '+bn(s.day)+'</span>'+(s.note?'<div class="mute">'+eu(s.note)+'</div>':'')+'</div>'+
     (s.rate?'<button class="lnk" onclick="openRate(\''+s.id+'\')"><span style="color:var(--gold);font-size:16px">'+stars(s.rate)+'</span></button>':'<button class="small plain" style="width:auto" onclick="openRate(\''+s.id+'\')">মূল্যায়ন দিন</button>')+'</div>'}).join(''):'<div class="empty">এখনো কোনো সেশন নেই।</div>')+'</div>';
  b.innerHTML=h;
}

// ---------- স্টাডি প্ল্যানার ----------
function planCompute(){
  var today=dayKey(),subs=D.subjects,res={days:[],rank:[],bs:30};if(!subs.length)return res;
  var revDue=revLists().due;
  var info=subs.map(function(s){
    var rem=D.chapters.filter(function(c){return c.sub===s.id&&c.st<2});
    var ex=D.exams.filter(function(e){return e.sub===s.id&&daysLeft(e.date)>=0}).map(function(e){return daysLeft(e.date)}).sort(function(a,b){return a-b});
    var nd=ex.length?ex[0]:null,rt=avgRating(s.id,30),rv=revDue.filter(function(o){return o.r.sub===s.id}).length;
    var hardN=rem.filter(function(c){return c.hard}).length,w=(Math.min(rem.length,10)+hardN*0.7)||1;
    if(nd!==null)w*=1+6/(1+nd);
    var weak=rt&&rt.n>=2&&rt.avg<3;if(weak)w*=1.4;
    w+=rv*0.5;
    var why=[];if(nd!==null&&nd<=14)why.push(nd===0?'আজ পরীক্ষা':'পরীক্ষা '+bn(nd)+' দিন পরে');
    if(rem.length)why.push(bn(rem.length)+'টি অধ্যায় বাকি');if(hardN)why.push(bn(hardN)+'টি কঠিন অধ্যায়');if(weak)why.push('মূল্যায়ন কম');if(rv)why.push(bn(rv)+'টি রিভিশন বাকি');
    return {id:s.id,name:s.name,w:w,rem:rem,why:why,ptr:0};
  });
  var G=D.goal,bs=G>=60?30:15,perDay=Math.max(1,Math.round(G/bs)),rest=(D.plan&&D.plan.rest)||[],carry={};
  info.forEach(function(x){carry[x.id]=0});
  for(var i=0;i<7;i++){
    var dk=addDays(today,i),wd=new Date(dk+'T00:00:00').getDay(),isRest=rest.indexOf(wd)>=0,d={date:dk,wd:wd,rest:isRest,n:isRest?0:perDay,blocks:[]};
    d.exams=D.exams.filter(function(e){return e.date===dk});
    if(d.n){
      var act=info.filter(function(x){return !d.exams.some(function(e){return e.sub===x.id})}).map(function(x){
        var tom=D.exams.some(function(e){return e.sub===x.id&&e.date===addDays(dk,1)});return {x:x,w:x.w*(tom?2:1)}});
      if(act.length){
        var tw=act.reduce(function(a,q){return a+q.w},0);
        act.forEach(function(q){q.v=d.n*q.w/tw+carry[q.x.id]});
        act.sort(function(a,b){return b.v-a.v});
        var top=act.slice(0,4),sv=top.reduce(function(a,q){return a+q.v},0)||1;
        top.forEach(function(q){q.v0=q.v;q.v=q.v*d.n/sv;q.a=Math.floor(q.v)});
        var left=d.n-top.reduce(function(a,q){return a+q.a},0);
        top.slice().sort(function(a,b){return (b.v-b.a)-(a.v-a.a)}).forEach(function(q){if(left>0){q.a++;left--}});
        act.forEach(function(q){var inTop=top.indexOf(q)>=0;carry[q.x.id]=inTop?Math.max(-1,Math.min(3,q.v-q.a)):Math.min(3,q.v)});
        d.blocks=top.filter(function(q){return q.a>0}).map(function(q){return {x:q.x,min:q.a*bs}}).sort(function(a,b){return b.min-a.min});
        d.blocks.forEach(function(b){var n=Math.max(1,Math.round(b.min/45)),ch=[];for(var k=0;k<n&&b.x.ptr<b.x.rem.length;k++)ch.push(b.x.rem[b.x.ptr++].name);b.ch=ch});
      }
    }
    res.days.push(d);
  }
  res.rank=info.slice().sort(function(a,b){return b.w-a.w});res.bs=bs;return res;
}
function doneToday(sub){var t=dayKey(),s=0;D.sessions.forEach(function(x){if(x.day===t&&x.sub===sub)s+=x.sec});var i=tinfo();if(i&&D.timer.sub===sub)s+=i.focus;return s}
function toggleRest(d){var r=D.plan.rest,i=r.indexOf(d);if(i<0)r.push(d);else r.splice(i,1);save();renderPlan()}
function renderPlan(){
  var b=pb('pgPlan');
  if(!D.subjects.length){b.innerHTML='<div class="card"><h2>স্টাডি প্ল্যানার</h2><div class="mute">আগে "বিষয়" ট্যাবে আপনার বিষয়গুলো যোগ করুন। পরীক্ষা ও সিলেবাসের অধ্যায় যোগ করলে পরিকল্পনা আরও ভালো হবে।</div><button style="width:100%;margin-top:10px" onclick="closeAllPages(function(){showTab(\'s-sub\')})">বিষয় যোগ করুন</button></div>';return}
  var P=planCompute(),t=P.days[0],h='';
  h+='<div class="card"><h2>আজকের পরিকল্পনা</h2>';
  if(t.rest)h+='<div class="empty">আজ আপনার ছুটির দিন। বিশ্রাম নিন।</div>';
  else if(!t.blocks.length)h+='<div class="empty">আজ পড়ার কোনো বিষয় বাকি নেই।</div>';
  else{
    var tp=0,td=0;
    t.blocks.forEach(function(bk){var dn=Math.round(doneToday(bk.x.id)/60),pct=Math.min(100,Math.round(dn/bk.min*100));tp+=bk.min;td+=Math.min(dn,bk.min);
      h+='<div class="sb"><div class="sbh"><b>'+eu(bk.x.name)+'</b><span class="mute">'+bn(dn)+'/'+bn(bk.min)+' মিনিট</span></div><div class="sbt"><div class="sbf" style="width:'+pct+'%;'+(pct>=100?'background:var(--ok)':'')+'"></div></div>'+
       (bk.ch.length?'<div class="mute" style="margin-top:4px">পড়ুন: '+bk.ch.map(eu).join(', ')+'</div>':'')+
       '<button class="small plain" style="width:auto;margin-top:6px" onclick="goStudy(\''+bk.x.id+'\')">এই বিষয়ে পড়া শুরু করুন</button></div>'});
    h+='<div class="mute" style="margin-top:6px">আজ মোট পরিকল্পনা '+fmt(tp*60)+', শেষ হয়েছে '+bn(Math.round(td/tp*100))+'%</div>';
  }
  if(t.exams.length)h+='<div class="mute" style="margin-top:8px;color:var(--warn)">আজ পরীক্ষা: '+t.exams.map(function(e){return eu(e.name)}).join(', ')+'</div>';
  h+='</div>';
  h+='<div class="card"><h2>কোন বিষয়ে বেশি জোর</h2>'+P.rank.map(function(x,i){return '<div class="item" style="align-items:flex-start"><div style="min-width:0"><b>'+bn(i+1)+'. '+eu(x.name)+'</b><div class="mute">'+(x.why.length?x.why.join(', '):'নিয়মিত অনুশীলন')+'</div></div></div>'}).join('')+'<div class="mute" style="margin-top:6px">পরীক্ষার তারিখ, বাকি অধ্যায়, রিভিশন ও আপনার মূল্যায়ন দেখে অগ্রাধিকার ঠিক হয়।</div></div>';
  h+='<div class="card"><h2>আগামী ৬ দিন</h2>'+P.days.slice(1).map(function(d){
    return '<div class="item" style="align-items:flex-start"><div style="width:78px;flex:none"><b>'+dname(d.date)+'</b><div class="mute">'+bn(d.date.slice(5))+'</div></div><div style="flex:1;min-width:0">'+
     (d.rest?'<span class="mute">ছুটির দিন</span>':d.blocks.map(function(bk){return '<div>'+eu(bk.x.name)+' <span class="pill">'+bn(bk.min)+' মি.</span></div>'}).join('')||'<span class="mute">কিছু নেই</span>')+
     (d.exams.length?'<div style="color:var(--warn);font-size:13px">পরীক্ষা: '+d.exams.map(function(e){return eu(e.name)}).join(', ')+'</div>':'')+'</div></div>'}).join('')+'</div>';
  h+='<div class="card"><h2>ছুটির দিন</h2><div class="mute">যেসব দিন পড়ার চাপ রাখতে চান না, সেগুলো বেছে নিন।</div><div class="chips">'+
   CLORD.map(function(d){return '<button class="chip'+(D.plan.rest.indexOf(d)>=0?' on':'')+'" onclick="toggleRest('+d+')">'+DN[d]+'</button>'}).join('')+'</div></div>';
  b.innerHTML=h;
}
// ---------- প্র্যাকটিস MCQ ----------
var MQL=['ক','খ','গ','ঘ','ঙ','চ'];
function letterIdx(c){
  c=String(c).trim();var m={'ক':0,'খ':1,'গ':2,'ঘ':3,'ঙ':4,'চ':5,'a':0,'b':1,'c':2,'d':3,'e':4,'f':5,'A':0,'B':1,'C':2,'D':3,'E':4,'F':5,'1':0,'2':1,'3':2,'4':3,'5':4,'6':5,'১':0,'২':1,'৩':2,'৪':3,'৫':4,'৬':5};
  return m[c]!==undefined?m[c]:-1;
}
function parseMcq(text){
  var blocks=String(text).replace(/\r/g,'').split(/\n\s*\n+/),items=[],bad=0;
  var optRe=/^\(?([কখগঘঙচA-Fa-f1-6১-৬])[\)\.।:\-]\s*(.+)$/,ansRe=/^(?:সঠিক\s*উত্তর|উত্তর|ans(?:wer)?)\s*[:\-=]?\s*\(?([কখগঘঙচA-Fa-f1-6১-৬])/i,expRe=/^(?:ব্যাখ্যা|exp(?:lanation)?)\s*[:\-]\s*(.+)$/i;
  blocks.forEach(function(b){
    var lines=b.split('\n').map(function(x){return x.trim()}).filter(Boolean);if(!lines.length)return;
    var q=[],o=[],ans=-1,ex='';
    lines.forEach(function(l){
      var m;
      if((m=ansRe.exec(l))){ans=letterIdx(m[1])}
      else if((m=expRe.exec(l))){ex=m[1]}
      else if((m=optRe.exec(l))&&(o.length>0||q.length>0)){var ix=letterIdx(m[1]);if(ix===o.length)o.push(m[2].trim());else if(o.length===0&&ix===0)o.push(m[2].trim());else q.push(l)}
      else if(o.length===0)q.push(l);
      else o[o.length-1]+=' '+l;
    });
    var qq=q.join(' ').replace(/^[\(\[]?[\d১-৯০]+[\)\]\.।:]\s*/,'').trim();
    if(qq&&o.length>=2&&ans>=0&&ans<o.length)items.push({q:qq,o:o.slice(0,6),a:ans,e:ex});else bad++;
  });
  return {items:items,bad:bad};
}
function mcqAcc(){var r=0,w=0;D.mcq.forEach(function(q){r+=q.r||0;w+=q.w||0});return r+w?Math.round(r/(r+w)*100):null}
function addMcq(){
  var q=$('mqQ').value.trim(),o=[0,1,2,3].map(function(i){return $('mqO'+i).value.trim()}).filter(Boolean),ans=+$('mqA').value;
  if(!q||o.length<2){alert('প্রশ্ন ও অন্তত দুটি অপশন লিখুন');return}
  var vals=[0,1,2,3].map(function(i){return $('mqO'+i).value.trim()}),correct=vals[ans];
  if(!correct){alert('সঠিক উত্তরের ঘরটি ফাঁকা রাখা যাবে না');return}
  D.mcq.push({id:uid(),sub:$('mqSub').value||'',q:q,o:o,a:o.indexOf(correct),e:$('mqE').value.trim(),r:0,w:0});
  ['mqQ','mqO0','mqO1','mqO2','mqO3','mqE'].forEach(function(i){$(i).value=''});save();renderMcq();renderMore();toast('প্রশ্ন যোগ হয়েছে');
}
function importMcq(){
  var r=parseMcq($('mqBulk').value);
  if(!r.items.length){alert('কোনো প্রশ্ন পাওয়া যায়নি। নিচের নিয়মে লিখেছেন কিনা দেখুন।');return}
  var sub=$('mqSub').value||'';
  r.items.forEach(function(x){D.mcq.push({id:uid(),sub:sub,q:x.q,o:x.o,a:x.a,e:x.e,r:0,w:0})});
  $('mqBulk').value='';save();renderMcq();renderMore();
  toast(bn(r.items.length)+'টি প্রশ্ন যোগ হয়েছে'+(r.bad?', '+bn(r.bad)+'টি বাদ গেছে':''));
}
function delMcq(id){D.mcq=D.mcq.filter(function(q){return q.id!==id});save();renderMcq();renderMore()}
var mqSetup={n:10,t:0,wrongFirst:true};
function renderMcq(){
  var b=pb('pgMcq'),h='',acc=mcqAcc(),f=($('mqFilter')&&$('mqFilter').value)||'';
  var keep={q:'',bulk:'',sub:'',st:null};if($('mqQ')){keep.q=$('mqQ').value;keep.bulk=$('mqBulk').value;keep.sub=$('mqSub').value;keep.st=['mqO0','mqO1','mqO2','mqO3','mqE','mqA'].map(function(i){return $(i).value})}
  var cnt=D.mcq.filter(function(q){return !f||q.sub===f}).length;
  h+='<div class="card"><div class="kp"><div><b>'+bn(D.mcq.length)+'</b><span>মোট প্রশ্ন</span></div><div><b>'+(acc===null?'-':bn(acc)+'%')+'</b><span>সঠিক হারের গড়</span></div></div></div>';
  h+='<div class="card"><h2>পরীক্ষা দিন</h2><label class="mute" for="mqRunSub">বিষয়</label><select id="mqRunSub">'+subOpts('<option value="">সব বিষয়</option>')+'</select>'+
   '<div class="row"><div><label class="mute" for="mqN">প্রশ্নের সংখ্যা</label><select id="mqN"><option value="5">৫</option><option value="10">১০</option><option value="20">২০</option><option value="0">সব</option></select></div>'+
   '<div><label class="mute" for="mqT">প্রতি প্রশ্নে সময়</label><select id="mqT"><option value="0">সীমা নেই</option><option value="20">২০ সেকেন্ড</option><option value="30">৩০ সেকেন্ড</option><option value="60">৬০ সেকেন্ড</option></select></div></div>'+
   '<label class="swrow"><span class="l">আগে ভুল হওয়া প্রশ্নগুলো দাও</span><span class="sw"><input type="checkbox" id="mqWF" checked><i></i></span></label>'+
   '<button style="width:100%;margin-top:6px" onclick="startMcq()" '+(D.mcq.length>=1?'':'disabled')+'>পরীক্ষা শুরু করুন</button></div>';
  if(D.mcqLog.length)h+='<div class="card"><h2>সাম্প্রতিক ফলাফল</h2>'+D.mcqLog.slice(-6).reverse().map(function(l){return '<div class="item"><div><b>'+bn(l.right)+'/'+bn(l.n)+'</b> <span class="mute">('+bn(Math.round(l.right/l.n*100))+'%)</span><div class="mute">'+(l.sub?eu(subName(l.sub))+', ':'')+bn(l.day)+', '+fmt(l.sec)+'</div></div></div>'}).join('')+'</div>';
  h+='<div class="card"><h2>নতুন প্রশ্ন যোগ করুন</h2><select id="mqSub" aria-label="বিষয়">'+subOpts('<option value="">বিষয় ছাড়া</option>')+'</select>'+
   '<textarea class="ta" id="mqQ" placeholder="প্রশ্ন" style="min-height:64px"></textarea>'+
   [0,1,2,3].map(function(i){return '<input id="mqO'+i+'" placeholder="অপশন '+MQL[i]+'">'}).join('')+
   '<label class="mute" for="mqA">সঠিক উত্তর</label><select id="mqA">'+[0,1,2,3].map(function(i){return '<option value="'+i+'">'+MQL[i]+'</option>'}).join('')+'</select>'+
   '<input id="mqE" placeholder="ব্যাখ্যা (না দিলেও চলবে)"><button onclick="addMcq()" style="width:100%;margin-top:6px">প্রশ্ন যোগ করুন</button></div>';
  h+='<div class="card"><h2>একসাথে অনেক প্রশ্ন যোগ করুন</h2><div class="mute">বই বা নোট থেকে কপি করে বসান। প্রতিটি প্রশ্নের মাঝে একটি ফাঁকা লাইন রাখুন।</div>'+
   '<pre class="fmt">১। বাংলাদেশের রাজধানী কোনটি?\nক) চট্টগ্রাম\nখ) ঢাকা\nগ) খুলনা\nঘ) সিলেট\nউত্তর: খ\nব্যাখ্যা: ঢাকা রাজধানী।\n\n২। ...</pre>'+
   '<textarea class="ta" id="mqBulk" placeholder="এখানে বসান" style="min-height:120px"></textarea><button class="plain" onclick="importMcq()">প্রশ্নগুলো যোগ করুন</button><div class="mute" style="margin-top:6px">ক, খ, গ, ঘ বা A, B, C, D, দুই রকমই চলবে। উপরে বেছে নেওয়া বিষয়ে যোগ হবে।</div></div>';
  h+='<div class="card"><h2>আমার প্রশ্নভাণ্ডার</h2><select id="mqFilter" onchange="renderMcq()" aria-label="বিষয়">'+subOpts('<option value="">সব বিষয়</option>')+'</select>'+
   (cnt?D.mcq.filter(function(q){return !f||q.sub===f}).slice().reverse().map(function(q){var t=(q.r||0)+(q.w||0);
     return '<div class="item" style="align-items:flex-start"><div style="min-width:0"><b>'+eu(q.q)+'</b><div class="mute">'+(q.sub?eu(subName(q.sub))+', ':'')+(t?'সঠিক '+bn(q.r||0)+'/'+bn(t):'এখনো দেওয়া হয়নি')+'</div></div><button class="ghost" onclick="delMcq(\''+q.id+'\')">মুছুন</button></div>'}).join(''):'<div class="empty">এখনো কোনো প্রশ্ন নেই।</div>')+'</div>';
  b.innerHTML=h;
  if(keep.st){$('mqQ').value=keep.q;$('mqBulk').value=keep.bulk;$('mqSub').value=keep.sub;['mqO0','mqO1','mqO2','mqO3','mqE','mqA'].forEach(function(i,k){$(i).value=keep.st[k]})}
  $('mqFilter').value=f;if($('mqFilter').value!==f)$('mqFilter').value='';
  $('mqN').value=String(mqSetup.n);$('mqT').value=String(mqSetup.t);$('mqWF').checked=mqSetup.wrongFirst;
}
var MQ=null,mqTick=null;
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function startMcq(){
  var sub=$('mqRunSub').value,n=+$('mqN').value,tm=+$('mqT').value,wf=$('mqWF').checked;mqSetup={n:n,t:tm,wrongFirst:wf};
  var pool=D.mcq.filter(function(q){return !sub||q.sub===sub});
  if(!pool.length){toast('এই বিষয়ে কোনো প্রশ্ন নেই');return}
  shuffle(pool);
  if(wf)pool.sort(function(a,b){return ((b.w||0)>(b.r||0)?1:0)-((a.w||0)>(a.r||0)?1:0)});
  if(n&&n<pool.length)pool=pool.slice(0,n);
  MQ={ids:pool.map(function(q){return q.id}),i:0,right:0,wrong:[],t0:Date.now(),tm:tm,sub:sub,pick:-1,perm:null,left:0};
  openPage('pgMcqRun');mqShow();
}
function mqQ(){return D.mcq.filter(function(q){return q.id===MQ.ids[MQ.i]})[0]}
function mqShow(){
  clearInterval(mqTick);var b=pb('pgMcqRun');
  if(MQ.i>=MQ.ids.length){mqFinish();return}
  var q=mqQ();if(!q){MQ.i++;mqShow();return}
  MQ.perm=shuffle(q.o.map(function(_,i){return i}));MQ.pick=-1;MQ.left=MQ.tm;
  b.innerHTML='<div class="row"><div class="mute" style="flex:1">'+bn(MQ.i+1)+' / '+bn(MQ.ids.length)+'</div>'+(MQ.tm?'<div class="pill" id="mqClock">'+bn(MQ.left)+'</div>':'')+'</div><div class="prg"><i style="width:'+Math.round(MQ.i/MQ.ids.length*100)+'%"></i></div>'+
   '<div class="card"><b style="font-size:19px;line-height:1.5;overflow-wrap:anywhere;display:block">'+eu(q.q)+'</b></div>'+
   MQ.perm.map(function(oi,k){return '<button class="opt" id="mo'+k+'" onclick="mqPick('+k+')"><span class="ol">'+MQL[k]+'</span><span class="ot">'+eu(q.o[oi])+'</span></button>'}).join('')+'<div id="mqFb"></div>';
  if(MQ.tm)mqTick=setInterval(function(){MQ.left--;var c=$('mqClock');if(c)c.textContent=bn(Math.max(0,MQ.left));if(MQ.left<=0){clearInterval(mqTick);mqPick(-2)}},1000);
}
function mqPick(k){
  if(MQ.pick!==-1)return;clearInterval(mqTick);MQ.pick=k;
  var q=mqQ(),ci=MQ.perm.indexOf(q.a),ok=k===ci;
  document.querySelectorAll('#pgMcqRunB .opt').forEach(function(e,i){e.disabled=true;if(i===ci)e.classList.add('good');else if(i===k)e.classList.add('bad')});
  if(ok){MQ.right++;q.r=(q.r||0)+1}else{q.w=(q.w||0)+1;MQ.wrong.push({id:q.id,pick:k>=0?q.o[MQ.perm[k]]:''})}
  save();
  $('mqFb').innerHTML='<div class="card" style="border-color:'+(ok?'var(--ok)':'var(--warn)')+'"><b style="color:'+(ok?'var(--ok)':'var(--warn)')+'">'+(ok?'সঠিক!':(k===-2?'সময় শেষ':'ভুল হয়েছে'))+'</b>'+(ok?'':'<div>সঠিক উত্তর: '+MQL[ci]+') '+eu(q.o[q.a])+'</div>')+(q.e?'<div class="mute" style="margin-top:4px">'+eu(q.e)+'</div>':'')+'</div>'+
   '<button style="width:100%" onclick="mqNext()">'+(MQ.i+1>=MQ.ids.length?'ফলাফল দেখুন':'পরের প্রশ্ন')+'</button>';
}
function mqNext(){MQ.i++;mqShow()}
function mqFinish(){
  var n=MQ.ids.length,sec=Math.round((Date.now()-MQ.t0)/1000),pct=Math.round(MQ.right/n*100);
  D.mcqLog.push({day:dayKey(),sub:MQ.sub,n:n,right:MQ.right,sec:sec});D.mcqLog=D.mcqLog.slice(-40);D.stat.mcq=(D.stat.mcq||0)+n;save();checkBadges();
  var msg=pct>=80?'অসাধারণ! এভাবেই চালিয়ে যান।':pct>=50?'ভালো হয়েছে। ভুলগুলো দেখে নিলে আরও ভালো হবে।':'চিন্তা নেই, ভুলগুলো থেকেই শেখা হয়। ভুলগুলো ভুল খাতায় রেখে আবার চেষ্টা করুন।';
  pb('pgMcqRun').innerHTML='<div class="card" style="text-align:center"><h2>ফলাফল</h2><div style="font-size:44px;font-weight:700">'+bn(MQ.right)+'/'+bn(n)+'</div><div class="mute">'+bn(pct)+'% সঠিক, সময় '+fmt(sec)+'</div><div style="margin-top:8px">'+msg+'</div></div>'+
   (MQ.wrong.length?'<button style="width:100%;margin-bottom:8px" onclick="mqRetry()">ভুলগুলো আবার করুন ('+bn(MQ.wrong.length)+'টি)</button><button class="plain" style="margin-bottom:8px" onclick="mqToMist()">ভুলগুলো ভুল খাতায় রাখুন</button>':'')+
   '<button class="plain" onclick="closePage()">শেষ করুন</button>';
}
function mqRetry(){var ids=MQ.wrong.map(function(w){return w.id});MQ={ids:shuffle(ids),i:0,right:0,wrong:[],t0:Date.now(),tm:MQ.tm,sub:MQ.sub,pick:-1,perm:null,left:0};mqShow()}
function mqToMist(){
  var add=0;MQ.wrong.forEach(function(w){var q=D.mcq.filter(function(x){return x.id===w.id})[0];if(!q)return;
    if(D.mistakes.some(function(m){return m.q===q.q}))return;
    D.mistakes.unshift({id:uid(),sub:q.sub,q:q.q,mine:w.pick,a:q.o[q.a]+(q.e?'। '+q.e:''),date:dayKey(),fixed:false});add++});
  save();renderMore();toast(add?bn(add)+'টি ভুল খাতায় যোগ হয়েছে':'সবগুলো আগেই ভুল খাতায় আছে');
}

// ---------- ক্যালেন্ডার ----------
var calM=null,calSel=null;
function calEvents(mk){
  var ev={},get=function(k){return ev[k]=ev[k]||{ex:[],tk:[],rv:[]}};
  D.exams.forEach(function(e){if(e.date&&e.date.slice(0,7)===mk)get(e.date).ex.push(e)});
  D.tasks.forEach(function(t){if(t.due&&t.due.slice(0,7)===mk)get(t.due).tk.push(t)});
  D.revisions.forEach(function(r){for(var i=0;i<RINT.length;i++){if(r.done.indexOf(i)>=0)continue;var d=addDays(r.date,RINT[i]);if(d.slice(0,7)===mk)get(d).rv.push({r:r,stage:i})}});
  return ev;
}
function calShift(n){var p=calM.split('-'),d=new Date(+p[0],+p[1]-1+n,1);calM=monthKeyOf(d);calSel=null;renderCal()}
function calPick(k){calSel=k;renderCal()}
function calAddTask(){var t=$('calTk').value.trim();if(!t)return;D.tasks.push({id:uid(),title:t,sub:'',due:calSel,done:false});save();render();renderCal()}
function calToggleTask(id){toggleTask(id);renderCal()}
function calRev(id){revDone(id);renderCal()}
function renderCal(){
  var b=pb('pgCal'),now=new Date(),cm=monthKeyOf(now);if(!calM)calM=cm;
  var p=calM.split('-'),y=+p[0],m=+p[1]-1,nd=new Date(y,m+1,0).getDate(),first=new Date(y,m,1).getDay(),ev=calEvents(calM),tot=dayTotals(),today=dayKey();
  if(!calSel||calSel.slice(0,7)!==calM)calSel=calM===cm?today:calM+'-01';
  var label=new Date(y,m,1).toLocaleDateString(LANG()==='en'?'en-GB':'bn-BD',{month:'long',year:'numeric'});
  var h='<div class="mnav"><button class="small" onclick="calShift(-1)" aria-label="আগের মাস">‹</button><b>'+label+'</b><button class="small" onclick="calShift(1)" aria-label="পরের মাস">›</button></div><div class="card" style="padding:10px">'+
   '<div class="cg cgh">'+[0,1,2,3,4,5,6].map(function(d){return '<span>'+DN[d]+'</span>'}).join('')+'</div><div class="cg">';
  for(var i=0;i<first;i++)h+='<i></i>';
  for(var d=1;d<=nd;d++){
    var k=calM+'-'+pad2(d),e=ev[k]||{ex:[],tk:[],rv:[]},s=tot[k]||0,lv=s>=7200?4:s>=3600?3:s>=1800?2:s>0?1:0;
    h+='<button class="cd l'+lv+(k===today?' td':'')+(k===calSel?' sel':'')+'" onclick="calPick(\''+k+'\')" aria-label="'+d+'"><b>'+bn(d)+'</b><span class="dots">'+(e.ex.length?'<u class="x"></u>':'')+(e.tk.length?'<u class="t"></u>':'')+(e.rv.length?'<u class="r"></u>':'')+'</span></button>';
  }
  h+='</div><div class="leg"><span><u class="x"></u> পরীক্ষা</span><span><u class="t"></u> টাস্ক</span><span><u class="r"></u> রিভিশন</span><span><u class="g"></u> পড়া (গাঢ় মানে বেশি)</span></div></div>';
  var e=ev[calSel]||{ex:[],tk:[],rv:[]},ss=tot[calSel]||0,wd=new Date(calSel+'T00:00:00').getDay(),cl=D.classes.filter(function(c){return c.day===wd}).sort(function(a,b){return a.from<b.from?-1:1});
  h+='<div class="card"><h2>'+longDate(calSel)+'</h2>'+
   '<div class="mute">'+(ss?'পড়া: '+fmt(ss):(calSel<=today?'এই দিন পড়া জমা হয়নি':'এখনো আসেনি'))+'</div>';
  if(e.ex.length)h+='<h3 class="ch3">পরীক্ষা</h3>'+e.ex.map(function(x){return '<div class="item"><div><b>'+eu(x.name)+'</b><div class="mute">'+eu(subName(x.sub))+'</div></div>'+(x.got!=null?'<span class="pill">'+bn(x.got)+'/'+bn(x.total)+'</span>':'')+'</div>'}).join('');
  if(e.tk.length)h+='<h3 class="ch3">টাস্কের ডেডলাইন</h3>'+e.tk.map(function(t){return '<div class="tk"><input type="checkbox" '+(t.done?'checked':'')+' onchange="calToggleTask(\''+t.id+'\')" aria-label="শেষ হয়েছে"><div class="tx"><div class="'+(t.done?'done':'')+'"><b>'+eu(t.title)+'</b></div><div class="mute">'+eu(subName(t.sub))+'</div></div></div>'}).join('');
  if(e.rv.length)h+='<h3 class="ch3">রিভিশন</h3>'+e.rv.map(function(o){var nx=revNext(o.r),can=nx&&nx.stage===o.stage&&calSel<=today;
    return '<div class="item"><div><b>'+eu(o.r.topic)+'</b><div class="mute">'+eu(subName(o.r.sub))+', '+ordn(o.stage)+' রিভিশন</div></div>'+(can?'<button class="small ok" onclick="calRev(\''+o.r.id+'\')">করেছি</button>':'')+'</div>'}).join('');
  if(cl.length)h+='<h3 class="ch3">ওই দিনের ক্লাস</h3>'+cl.map(function(c){return '<div class="item"><span>'+t12(c.from)+(c.to?' - '+t12(c.to):'')+'</span><b>'+eu(c.title||subName(c.sub))+'</b></div>'}).join('');
  if(!e.ex.length&&!e.tk.length&&!e.rv.length&&!cl.length)h+='<div class="empty">এই দিনে কিছু নেই।</div>';
  h+='<div class="row" style="margin-top:10px"><input id="calTk" placeholder="এই দিনের জন্য টাস্ক লিখুন"><button class="fit small" onclick="calAddTask()">যোগ</button></div></div>';
  b.innerHTML=h;
}

// ---------- পড়ার সময়ের শব্দ (ইন্টারনেট ছাড়াই, ফোনেই তৈরি) ----------
var AMB=[
 {id:'rain',n:'বৃষ্টি',d:'ঝিরিঝিরি বৃষ্টির শব্দ'},
 {id:'waves',n:'সমুদ্রের ঢেউ',d:'ধীরে আসা-যাওয়া ঢেউ'},
 {id:'wind',n:'বাতাস',d:'নরম ঠান্ডা বাতাস'},
 {id:'brown',n:'গভীর শব্দ',d:'ভারী ও শান্ত, মনোযোগের জন্য ভালো'},
 {id:'white',n:'সাদা শব্দ',d:'চারপাশের আওয়াজ ঢেকে দেয়'},
 {id:'crickets',n:'ঝিঁঝিঁ পোকা',d:'রাতের গ্রামের শব্দ'}
];
var ambSleepSel=0,ambNow=null,ambCtx=null,ambGain=null,ambNodes=[],ambTimers=[],ambSleepT=null,ambSleepEnd=0,ambByAuto=false;
function ambName(id){var a=AMB.filter(function(x){return x.id===id})[0];return a?a.n:''}
function ambNoise(kind){
  var len=ambCtx.sampleRate*4,buf=ambCtx.createBuffer(1,len,ambCtx.sampleRate),d=buf.getChannelData(0),last=0;
  for(var i=0;i<len;i++){
    var w=Math.random()*2-1;
    if(kind==='brown'){last=(last+0.02*w)/1.02;d[i]=last*3.5}else d[i]=w*0.6;
  }
  // লুপের জোড়ায় ক্লিক এড়াতে শেষ অংশ মিশিয়ে দেওয়া
  var f=2000;for(var j=0;j<f;j++){var t=j/f;d[len-f+j]=d[len-f+j]*(1-t)+d[j]*t}
  var s=ambCtx.createBufferSource();s.buffer=buf;s.loop=true;return s;
}
function ambAdd(n){ambNodes.push(n);return n}
function ambBuild(id){
  var c=ambCtx,out=ambGain,s,f,g;
  if(id==='white'){s=ambAdd(ambNoise('white'));g=c.createGain();g.gain.value=0.35;s.connect(g);g.connect(out);s.start()}
  else if(id==='brown'){s=ambAdd(ambNoise('brown'));s.connect(out);s.start()}
  else if(id==='rain'){
    s=ambAdd(ambNoise('white'));f=c.createBiquadFilter();f.type='highpass';f.frequency.value=900;
    var f2=c.createBiquadFilter();f2.type='lowpass';f2.frequency.value=9000;g=c.createGain();g.gain.value=0.5;
    s.connect(f);f.connect(f2);f2.connect(g);g.connect(out);s.start();
    var s2=ambAdd(ambNoise('brown'));var g2=c.createGain();g2.gain.value=0.5;s2.connect(g2);g2.connect(out);s2.start();
  }else if(id==='waves'){
    s=ambAdd(ambNoise('brown'));f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;g=c.createGain();g.gain.value=0.6;
    var lfo=ambAdd(c.createOscillator());lfo.frequency.value=0.11;var lg=c.createGain();lg.gain.value=0.45;
    lfo.connect(lg);lg.connect(g.gain);s.connect(f);f.connect(g);g.connect(out);s.start();lfo.start();
    var s3=ambAdd(ambNoise('white'));var hf=c.createBiquadFilter();hf.type='bandpass';hf.frequency.value=2500;var hg=c.createGain();hg.gain.value=0.05;
    var l2=ambAdd(c.createOscillator());l2.frequency.value=0.11;var l2g=c.createGain();l2g.gain.value=0.04;l2.connect(l2g);l2g.connect(hg.gain);
    s3.connect(hf);hf.connect(hg);hg.connect(out);s3.start();l2.start();
  }else if(id==='wind'){
    s=ambAdd(ambNoise('white'));f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=500;f.Q.value=0.8;g=c.createGain();g.gain.value=0.9;
    var l3=ambAdd(c.createOscillator());l3.frequency.value=0.07;var l3g=c.createGain();l3g.gain.value=300;l3.connect(l3g);l3g.connect(f.frequency);
    var l4=ambAdd(c.createOscillator());l4.frequency.value=0.13;var l4g=c.createGain();l4g.gain.value=0.3;l4.connect(l4g);l4g.connect(g.gain);
    s.connect(f);f.connect(g);g.connect(out);s.start();l3.start();l4.start();
  }else if(id==='crickets'){
    var o=ambAdd(c.createOscillator());o.frequency.value=4300;var og=c.createGain();og.gain.value=0;o.connect(og);og.connect(out);o.start();
    var o2=ambAdd(c.createOscillator());o2.frequency.value=4700;var og2=c.createGain();og2.gain.value=0;o2.connect(og2);og2.connect(out);o2.start();
    var chirp=function(gn,freqScale){
      var t=c.currentTime;for(var k=0;k<3;k++){var a=t+k*0.09;gn.gain.setValueAtTime(0,a);gn.gain.linearRampToValueAtTime(0.08*freqScale,a+0.02);gn.gain.linearRampToValueAtTime(0,a+0.06)}
    };
    ambTimers.push(setInterval(function(){chirp(og,1)},1100));
    ambTimers.push(setInterval(function(){chirp(og2,0.8)},1700));
    var s4=ambAdd(ambNoise('brown'));var g4=c.createGain();g4.gain.value=0.08;s4.connect(g4);g4.connect(out);s4.start();
  }
}
function ambStart(id,auto){
  try{
    ambStop(true);
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC){toast('এই ব্রাউজারে শব্দ চলবে না');return}
    ambCtx=ambCtx||new AC();if(ambCtx.state==='suspended')ambCtx.resume();
    ambGain=ambCtx.createGain();ambGain.gain.value=0;ambGain.connect(ambCtx.destination);
    ambBuild(id);ambNow=id;ambByAuto=!!auto;
    ambGain.gain.linearRampToValueAtTime(Math.pow(S().ambVol,1.6)*0.9,ambCtx.currentTime+1.5);
    ambMedia(true);
  }catch(e){ambNow=null;toast('শব্দ চালু করা যায়নি')}
  ambUi();
}
function ambStop(quick){
  ambTimers.forEach(clearInterval);ambTimers=[];clearTimeout(ambSleepT);ambSleepEnd=0;
  var nodes=ambNodes,gn=ambGain;ambNodes=[];ambGain=null;
  if(gn&&ambCtx&&!quick){try{gn.gain.cancelScheduledValues(ambCtx.currentTime);gn.gain.setValueAtTime(gn.gain.value,ambCtx.currentTime);gn.gain.linearRampToValueAtTime(0,ambCtx.currentTime+0.8)}catch(e){}}
  var kill=function(){nodes.forEach(function(n){try{n.stop&&n.stop()}catch(e){}try{n.disconnect()}catch(e){}});try{gn&&gn.disconnect()}catch(e){}};
  if(quick)kill();else setTimeout(kill,900);
  ambNow=null;ambByAuto=false;ambMedia(false);ambUi();
}
function ambMedia(on){
  try{if('mediaSession' in navigator){
    if(on){navigator.mediaSession.metadata=new MediaMetadata({title:ambName(ambNow),artist:'StudyTrack',album:'পড়ার শব্দ'});navigator.mediaSession.setActionHandler('pause',function(){ambStop()});navigator.mediaSession.setActionHandler('play',function(){})}
    else{navigator.mediaSession.metadata=null}
  }}catch(e){}
}
function ambVol(v){setS('ambVol',v/100);if(ambGain&&ambCtx)ambGain.gain.setTargetAtTime(Math.pow(v/100,1.6)*0.9,ambCtx.currentTime,0.1)}
function ambSleep(m){
  clearTimeout(ambSleepT);ambSleepEnd=0;ambSleepSel=m;
  if(m&&ambNow){ambSleepEnd=Date.now()+m*60000;ambSleepT=setTimeout(function(){ambStop();toast('টাইমার শেষ, শব্দ বন্ধ হয়েছে')},m*60000)}
  ambUi();
}
function ambToggle(id){if(ambNow===id)ambStop();else ambStart(id)}
// টাইমারের সাথে নিজে চালু/বন্ধ
function ambAutoStart(){if(S().ambAuto&&!ambNow)ambStart(S().ambSound||'rain',true)}
function ambAutoStop(){if(ambNow&&ambByAuto)ambStop()}
function onSessionStart(){ambAutoStart()}
function onPhase(ph){
  if(!(ambNow&&ambByAuto)&&!(ph==='focus'&&S().ambAuto&&D.timer))return;
  if(ph==='break'){ambStop();ambByAuto=false}else if(ph==='focus')ambAutoStart();
}
function ambUi(){
  var h=$('pgSoundB');if(h&&$('pgSound').classList.contains('on'))renderSound();
  var b=$('fmSnd');if(b){b.textContent=ambNow?'শব্দ বন্ধ':'শব্দ';b.classList.toggle('on',!!ambNow)}
  renderMore();
}
function ambPick(id){setS('ambSound',id);if(ambNow)ambStart(id,ambByAuto);else ambStart(id);renderSound()}
function renderSound(){
  var b=pb('pgSound'),sel=S().ambSound||'rain',left=ambSleepEnd?Math.max(0,Math.ceil((ambSleepEnd-Date.now())/60000)):0;
  var h='<div class="card snd"><div class="sndh"><div class="sndw'+(ambNow?' on':'')+'"><i></i><i></i><i></i><i></i><i></i></div><div><b>'+(ambNow?'চলছে: '+ambName(ambNow):'বন্ধ আছে')+'</b><div class="mute">ইন্টারনেট লাগে না। হেডফোনে আরও ভালো লাগে।</div></div></div>'+
   '<button class="'+(ambNow?'outline':'')+'" style="width:100%;margin-top:10px" onclick="ambNow?ambStop():ambStart(\''+sel+'\')">'+(ambNow?'বন্ধ করুন':'চালু করুন: '+ambName(sel))+'</button></div>';
  h+='<div class="card"><h2>শব্দ বেছে নিন</h2><div class="sndg">'+AMB.map(function(a){return '<button class="sndb'+(a.id===sel?' on':'')+(a.id===ambNow?' play':'')+'" onclick="ambPick(\''+a.id+'\')"><b>'+a.n+'</b><span>'+a.d+'</span></button>'}).join('')+'</div></div>';
  h+='<div class="card"><h2>আওয়াজ</h2><input type="range" min="5" max="100" value="'+Math.round((S().ambVol||0.5)*100)+'" oninput="ambVol(this.value)" aria-label="আওয়াজ"></div>';
  h+='<div class="card"><h2>নিজে বন্ধ হওয়ার টাইমার</h2><div class="chips">'+[0,15,30,60].map(function(m){return '<button class="chip'+(m===(left?ambSleepSel:0)?' on':'')+'" onclick="ambSleep('+m+')">'+(m?bn(m)+' মিনিট':'বন্ধ')+'</button>'}).join('')+'</div>'+(left?'<div class="mute">আর প্রায় '+bn(left)+' মিনিট পরে বন্ধ হবে।</div>':'')+'</div>';
  h+='<div class="card"><label class="swrow"><span class="l">টাইমার চালালে নিজে বাজুক, বিরতিতে থামুক</span><span class="sw"><input type="checkbox" '+(S().ambAuto?'checked':'')+' onchange="setS(\'ambAuto\',this.checked);renderSettings()"><i></i></span></label>'+
   '<div class="mute" style="margin-top:6px">ফোনের স্ক্রিন বন্ধ হলে বা অন্য অ্যাপে গেলে কিছু ফোনে শব্দ থেমে যেতে পারে। পড়ার সময় স্ক্রিন চালু রাখুন।</div></div>';
  b.innerHTML=h;
}
PAGE_R.pgSound=renderSound;

// ---------- ঘুম ও পানি ----------
function hday(k){D.health[k]=D.health[k]||{};return D.health[k]}
function addWater(n){
  var h=hday(dayKey());h.w=Math.max(0,Math.min(30,(h.w||0)+n));save();renderHealth();renderMore();
  if(n>0&&h.w===S().waterGoal)toast('পানির লক্ষ্য পূরণ হয়েছে, দারুণ!');
}
function setSleep(){
  var v=+$('slH').value;if(!(v>=0&&v<=16)){toast('ঘুমের ঘণ্টা ০ থেকে ১৬-র মধ্যে দিন');return}
  var h=hday(dayKey());h.s=v;save();renderHealth();renderMore();
}
function clearSleep(){delete hday(dayKey()).s;save();renderHealth()}
function hBars(key,goal,unit){
  var days=[];for(var i=6;i>=0;i--)days.push(addDays(dayKey(),-i));
  var vals=days.map(function(d){return (D.health[d]||{})[key]||0}),mx=Math.max(goal,Math.max.apply(null,vals))||1;
  return '<div class="hp">'+days.map(function(d,i){
    var v=vals[i],pc=Math.round(v/mx*100),hit=v>=goal&&v>0;
    return '<div class="hc'+(d===dayKey()?' today':'')+'"><span class="hv">'+(v?bn(+(+v).toFixed(1)):'')+'</span><div class="hbw"><i class="'+(hit?'hit':'')+'" style="height:'+pc+'%"></i></div><span class="hd">'+dname(d)+'</span></div>';
  }).join('')+'<div class="hl" style="bottom:calc('+Math.round(goal/mx*100)+'% * .72 + 28px)"></div></div>';
}
function avgOf(key,n){var s=0,c=0;for(var i=0;i<n;i++){var v=(D.health[addDays(dayKey(),-i)]||{})[key];if(v){s+=v;c++}}return c?s/c:0}
function renderHealth(){
  var b=pb('pgHealth'),t=hday(dayKey()),wg=S().waterGoal,sg=S().sleepGoal,w=t.w||0;
  var wp=Math.min(100,Math.round(w/wg*100)),sp=t.s?Math.min(100,Math.round(t.s/sg*100)):0;
  var glasses='';for(var i=0;i<wg;i++)glasses+='<i class="gl2'+(i<w?' f':'')+'"></i>';
  var h='<div class="card"><h2>আজকের পানি</h2><div class="wtr"><div class="wbig"><b>'+bn(w)+'</b><span>/ '+bn(wg)+' গ্লাস</span></div><div class="mute">'+(w>=wg?'লক্ষ্য পূরণ হয়েছে ✓':bn(wg-w)+' গ্লাস বাকি')+'</div></div>'+
   '<div class="glw">'+glasses+'</div>'+
   '<div class="hbtn"><button class="plain" onclick="addWater(-1)" '+(w?'':'disabled')+' aria-label="একটি কমান">−</button><button onclick="addWater(1)" style="flex:3">+ এক গ্লাস খেলাম</button></div>'+
   '<div class="mute" style="margin-top:6px">গত ৭ দিনের গড় '+bn(avgOf('w',7).toFixed(1))+' গ্লাস</div>'+hBars('w',wg)+'</div>';
  h+='<div class="card"><h2>গত রাতের ঘুম</h2>'+(t.s?'<div class="wtr"><div class="wbig"><b>'+bn(+t.s.toFixed(1))+'</b><span>ঘণ্টা</span></div><div class="mute">'+(t.s>=sg?'লক্ষ্য পূরণ হয়েছে ✓':'লক্ষ্যের চেয়ে '+bn(+(sg-t.s).toFixed(1))+' ঘণ্টা কম')+'</div></div><div class="sb"><div class="sbt"><div class="sbf" style="width:'+sp+'%"></div></div></div>':'<div class="mute">আজ এখনো ঘুমের হিসাব দেননি।</div>')+
   '<div class="row" style="margin-top:8px;gap:8px"><select id="slH" aria-label="ঘুমের ঘণ্টা" style="flex:1">'+(function(){var o='';for(var v=2;v<=12;v+=0.5)o+='<option value="'+v+'"'+(v===(t.s||7)?' selected':'')+'>'+bn(v)+' ঘণ্টা</option>';return o})()+'</select><button onclick="setSleep()">সেভ</button></div>'+
   (t.s?'<button class="ghost" onclick="clearSleep()">মুছুন</button>':'')+
   '<div class="mute" style="margin-top:6px">গত ৭ দিনের গড় '+bn(avgOf('s',7).toFixed(1))+' ঘণ্টা, লক্ষ্য '+bn(sg)+' ঘণ্টা</div>'+hBars('s',sg)+'</div>';
  // পড়া ও ঘুমের সম্পর্ক
  var tot=dayTotals(),pairs=[];Object.keys(D.health).forEach(function(d){var s=D.health[d].s;if(s&&tot[d])pairs.push({s:s,t:tot[d]})});
  if(pairs.length>=5){
    var good=pairs.filter(function(p){return p.s>=sg}),low=pairs.filter(function(p){return p.s<sg});
    var av=function(a){return a.reduce(function(x,p){return x+p.t},0)/a.length};
    if(good.length>=2&&low.length>=2)h+='<div class="card"><h2>ঘুম আর পড়া</h2><div class="kp"><div><b>'+fmt(Math.round(av(good)))+'</b><span>ভালো ঘুমের দিনে গড় পড়া</span></div><div><b>'+fmt(Math.round(av(low)))+'</b><span>কম ঘুমের দিনে গড় পড়া</span></div></div></div>';
  }
  h+='<div class="mute" style="text-align:center;margin:6px 0 14px">রিমাইন্ডার চালু বা বন্ধ করতে সেটিংস, "স্বাস্থ্য" অংশে যান।</div>';
  b.innerHTML=h;
}
PAGE_R.pgHealth=renderHealth;

// ---------- বন্ধু ও স্ট্রিক প্রতিযোগিতা ----------
var FR=null,frTab='week',frErr='';
async function api(path,body){
  try{
    var r=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(r.status===401){location.href='/login.html';return null}
    var j=await r.json().catch(function(){return {}});
    if(!r.ok)throw new Error(j.error||'সার্ভারে সমস্যা');
    return j;
  }catch(e){throw e}
}
async function loadFr(){
  try{FR=await api('/api/friends');frErr=''}catch(e){frErr=e.message||'লোড করা যায়নি';FR=FR||null}
  if($('pgFr').classList.contains('on'))renderFr();
}
function frCopy(txt,msg){
  var done=function(){toast(msg||'কপি হয়েছে')};
  try{navigator.clipboard.writeText(txt).then(done,function(){frCopyOld(txt,done)})}catch(e){frCopyOld(txt,done)}
}
function frCopyOld(txt,cb){var t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity=0;document.body.appendChild(t);t.select();try{document.execCommand('copy');cb()}catch(e){toast('কপি করা যায়নি')}t.remove()}
async function frAdd(){
  var c=$('frCode').value.trim();if(!c)return;
  try{var r=await api('/api/friends/add',{code:c});$('frCode').value='';toast(r.accepted?r.name+' এখন আপনার বন্ধু':r.name+'-কে অনুরোধ পাঠানো হয়েছে');loadFr()}
  catch(e){toast(e.message)}
}
async function frResp(id,ok){try{await api('/api/friends/respond',{id:id,accept:ok});loadFr()}catch(e){toast(e.message)}}
async function frRemove(id,name){
  if(!confirm(name+'-কে তালিকা থেকে সরাবেন?'))return;
  try{await api('/api/friends/remove',{id:id});loadFr()}catch(e){toast(e.message)}
}
async function frShare(on){try{await api('/api/friends/share',{on:on});loadFr()}catch(e){toast(e.message);loadFr()}}
function frInvite(){
  if(!FR)return;var t='StudyTrack-এ আমার বন্ধু হও! আমার কোড: '+FR.code+'। অ্যাপ: '+location.origin;
  if(navigator.share)navigator.share({text:t}).catch(function(){});else frCopy(t,'আমন্ত্রণ কপি হয়েছে');
}
function frTabSet(t){frTab=t;renderFr()}
function frRows(){
  var all=[Object.assign({me:true},FR.me,{name:FR.me.name||'আমি'})].concat(FR.friends.filter(function(f){return !f.hidden}));
  var k=frTab==='streak'?'streak':frTab==='today'?'today':'week';
  all.sort(function(a,b){return (b[k]||0)-(a[k]||0)||(b.week||0)-(a.week||0)});
  return {rows:all,k:k};
}
function renderFr(){
  var b=pb('pgFr');
  if(!FR){b.innerHTML='<div class="card"><div class="mute">'+(frErr?eu(frErr):'লোড হচ্ছে...')+'</div>'+(frErr?'<button class="plain" style="margin-top:8px" onclick="loadFr()">আবার চেষ্টা করুন</button>':'')+'</div>';return}
  var h='<div class="card frcode"><div class="mute">আপনার বন্ধু-কোড</div><div class="frc">'+FR.code+'</div><div class="row" style="gap:8px"><button class="plain" onclick="frCopy(\''+FR.code+'\',\'কোড কপি হয়েছে\')">কপি</button><button onclick="frInvite()">বন্ধুকে ডাকুন</button></div></div>';
  h+='<div class="card"><h2>বন্ধু যোগ করুন</h2><div class="row" style="gap:8px"><input id="frCode" placeholder="বন্ধুর কোড লিখুন" autocapitalize="characters" maxlength="12" style="text-transform:uppercase" aria-label="বন্ধুর কোড"><button onclick="frAdd()" style="margin:4px 0">যোগ</button></div></div>';
  if(FR.incoming.length)h+='<div class="card"><h2>নতুন অনুরোধ</h2>'+FR.incoming.map(function(x){return '<div class="item"><span><b>'+eu(x.name)+'</b> বন্ধু হতে চায়</span><span style="display:flex;gap:6px"><button class="small ok" onclick="frResp(\''+x.id+'\',true)">নিন</button><button class="small plain" style="width:auto" onclick="frResp(\''+x.id+'\',false)">না</button></span></div>'}).join('')+'</div>';
  var R=frRows(),rows=R.rows,k=R.k,mx=Math.max.apply(null,rows.map(function(r){return r[k]||0}).concat([1]));
  var val=function(r){return k==='streak'?bn(r.streak||0)+' দিন':fmt(r[k]||0)};
  h+='<div class="card"><h2>লিডারবোর্ড</h2><div class="seg3"><button class="'+(frTab==='week'?'on':'')+'" onclick="frTabSet(\'week\')">এই সপ্তাহ</button><button class="'+(frTab==='streak'?'on':'')+'" onclick="frTabSet(\'streak\')">স্ট্রিক</button><button class="'+(frTab==='today'?'on':'')+'" onclick="frTabSet(\'today\')">আজ</button></div>';
  if(rows.length===1)h+='<div class="mute" style="margin-top:10px">এখনো কোনো বন্ধু নেই। কোড পাঠিয়ে বন্ধুকে ডাকুন, তারপর দেখুন কে এগিয়ে।</div>';
  h+='<div class="lb">'+rows.map(function(r,i){
    var m=['🥇','🥈','🥉'][i]||bn(i+1);
    return '<div class="lbr'+(r.me?' me':'')+'"><span class="lbn">'+m+'</span><div class="lbm"><div class="lbt"><b>'+eu(r.me?(r.name+' (আপনি)'):r.name)+'</b><span>'+val(r)+'</span></div><div class="sbt"><div class="sbf" style="width:'+Math.round((r[k]||0)/mx*100)+'%"></div></div></div></div>';
  }).join('')+'</div>';
  var hid=FR.friends.filter(function(f){return f.hidden});
  if(hid.length)h+='<div class="mute" style="margin-top:8px">'+bn(hid.length)+' জন বন্ধু নিজের হিসাব লুকিয়ে রেখেছেন।</div>';
  h+='</div>';
  if(FR.outgoing.length)h+='<div class="card"><h2>পাঠানো অনুরোধ</h2>'+FR.outgoing.map(function(x){return '<div class="item"><span>'+eu(x.name)+'</span><span class="mute">অপেক্ষায়</span></div>'}).join('')+'</div>';
  h+='<div class="card"><label class="swrow"><span class="l">বন্ধুরা আমার পড়ার সময় ও স্ট্রিক দেখতে পাক</span><span class="sw"><input type="checkbox" '+(FR.share?'checked':'')+' onchange="frShare(this.checked)"><i></i></span></label><div class="mute" style="margin-top:6px">বন্ধুরা শুধু সময় আর স্ট্রিক দেখে। নোট, বিষয় বা পরীক্ষা কখনো দেখে না।</div></div>';
  if(FR.friends.length)h+='<div class="card"><h2>বন্ধুদের তালিকা</h2>'+FR.friends.map(function(f){return '<div class="item"><span>'+eu(f.name)+'</span><button class="ghost" onclick="frRemove(\''+f.id+'\',\''+String(f.name).replace(/[\\\'"<>&]/g,'')+'\')">সরান</button></div>'}).join('')+'</div>';
  b.innerHTML=h;
}
PAGE_R.pgFr=function(){renderFr();loadFr()};

// ---------- অভিভাবকের রিপোর্ট লিংক ----------
var SH=null,shOpt={study:true,exams:true,goal:true},shDays=30,shErr='';
async function loadSh(){
  try{SH=await api('/api/share/mine');shErr='';if(SH.active){shOpt=Object.assign({study:true,exams:true,goal:true},SH.opts)}}catch(e){shErr=e.message||'লোড করা যায়নি'}
  if($('pgShare').classList.contains('on'))renderShare();
}
function shUrl(){return location.origin+'/r/'+SH.token}
async function shCreate(){
  var o={study:$('shS').checked,exams:$('shE').checked,goal:$('shG').checked};
  if(!o.study&&!o.exams&&!o.goal){toast('অন্তত একটি জিনিস বেছে নিন');return}
  shOpt=o;shDays=+$('shD').value;
  try{SH=await api('/api/share/create',{opts:o,days:shDays});renderShare();toast('লিংক তৈরি হয়েছে')}catch(e){toast(e.message)}
}
async function shRevoke(){
  if(!confirm('লিংক বন্ধ করলে আগের লিংকে আর কিছু দেখা যাবে। বন্ধ করবেন?'))return;
  try{await api('/api/share/revoke',{});SH={active:false};renderShare();toast('লিংক বন্ধ হয়েছে')}catch(e){toast(e.message)}
}
function shSend(){
  var t='আমার পড়ার রিপোর্ট দেখতে এই লিংকে যান: '+shUrl();
  if(navigator.share)navigator.share({title:'StudyTrack রিপোর্ট',text:t}).catch(function(){});else frCopy(t,'লিংক কপি হয়েছে');
}
function shWa(){window.open('https://wa.me/?text='+encodeURIComponent('আমার পড়ার রিপোর্ট: '+shUrl()),'_blank','noopener')}
function renderShare(){
  var b=pb('pgShare');
  if(!SH){b.innerHTML='<div class="card"><div class="mute">'+(shErr?eu(shErr):'লোড হচ্ছে...')+'</div>'+(shErr?'<button class="plain" style="margin-top:8px" onclick="loadSh()">আবার চেষ্টা করুন</button>':'')+'</div>';return}
  var h='<div class="card"><h2>কী এটি?</h2><div class="mute">একটি লিংক বানান, যা বাবা-মা বা শিক্ষককে পাঠাতে পারেন। লিংকে ঢুকলে তাঁরা শুধু আপনার পড়ার রিপোর্ট দেখতে পাবেন। লগইন লাগবে না, কিছু বদলানোও যাবে না। নোট, ভুল খাতা বা কার্ড কখনো যায় না।</div></div>';
  if(SH.active){
    var exp=SH.expiresAt?new Date(SH.expiresAt).toLocaleDateString(LANG()==='en'?'en-GB':'bn-BD',{day:'numeric',month:'long',year:'numeric'}):'';
    h+='<div class="card"><h2>আপনার লিংক চালু আছে</h2><input readonly value="'+shUrl()+'" onclick="this.select()" aria-label="লিংক"><div class="row" style="gap:8px;margin-top:6px"><button class="plain" onclick="frCopy(shUrl(),\'লিংক কপি হয়েছে\')">কপি</button><button onclick="shSend()">পাঠান</button></div><button class="ok" style="width:100%;margin-top:8px" onclick="shWa()">WhatsApp-এ পাঠান</button>'+
     '<div class="mute" style="margin-top:8px">'+(exp?'মেয়াদ: '+exp+' পর্যন্ত। ':'মেয়াদ: যতদিন বন্ধ না করেন। ')+bn(SH.views||0)+' বার দেখা হয়েছে।</div>'+
     '<div class="mute">দেখানো হচ্ছে: '+[SH.opts.study?'পড়ার সময়':'',SH.opts.goal?'লক্ষ্য ও স্ট্রিক':'',SH.opts.exams?'পরীক্ষার ফল':''].filter(Boolean).join(', ')+'</div></div>';
  }
  h+='<div class="card"><h2>'+(SH.active?'নতুন করে বানান':'লিংক বানান')+'</h2>'+
   '<label class="swrow"><span class="l">পড়ার সময় ও বিষয়ভিত্তিক হিসাব</span><span class="sw"><input type="checkbox" id="shS" '+(shOpt.study?'checked':'')+'><i></i></span></label>'+
   '<label class="swrow"><span class="l">লক্ষ্য ও স্ট্রিক</span><span class="sw"><input type="checkbox" id="shG" '+(shOpt.goal?'checked':'')+'><i></i></span></label>'+
   '<label class="swrow"><span class="l">পরীক্ষার তালিকা ও নম্বর</span><span class="sw"><input type="checkbox" id="shE" '+(shOpt.exams?'checked':'')+'><i></i></span></label>'+
   '<div class="swrow"><label class="l" for="shD">লিংকের মেয়াদ</label><select id="shD">'+[[7,'৭ দিন'],[30,'৩০ দিন'],[90,'৯০ দিন'],[0,'বন্ধ না করা পর্যন্ত']].map(function(x){return '<option value="'+x[0]+'"'+(x[0]===shDays?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></div>'+
   '<button style="width:100%;margin-top:8px" onclick="shCreate()">'+(SH.active?'নতুন লিংক বানান (পুরোনোটি বন্ধ হবে)':'লিংক বানান')+'</button></div>';
  if(SH.active)h+='<button class="outline" onclick="shRevoke()">লিংক বন্ধ করুন</button>';
  b.innerHTML=h;
}
PAGE_R.pgShare=function(){renderShare();loadSh()};

// ---------- পেজ তৈরি ----------
function buildPages(){
  mkPage('pgPlan','স্টাডি প্ল্যানার',renderPlan);
  mkPage('pgRate','পড়ার মূল্যায়ন',renderRate);
  mkPage('pgMcq','প্র্যাকটিস MCQ',renderMcq);
  mkPage('pgMcqRun','MCQ পরীক্ষা',null);
  mkPage('pgCal','ক্যালেন্ডার',renderCal);
  mkPage('pgSound','পড়ার সময়ের শব্দ',renderSound);
  mkPage('pgHealth','ঘুম ও পানি',renderHealth);
  mkPage('pgFr','বন্ধুদের সাথে প্রতিযোগিতা',null);
  mkPage('pgShare','অভিভাবকের রিপোর্ট লিংক',null);
  var fm=document.querySelector('#pgFocus .fm');
  if(fm)fm.insertAdjacentHTML('beforeend','<button id="fmSnd" onclick="ambNow?ambStop():ambStart(S().ambSound||\'rain\')">শব্দ</button>');
  // সার্ভার-নির্ভর পেজ আগে থেকে লোড
  PAGE_R.pgFr=function(){renderFr();loadFr()};
}

// =====================================================================
// ধাপ ৩: রিভিশন মোড, নম্বর বিশ্লেষণ, চ্যালেঞ্জ, অভ্যাস, কঠিন অধ্যায়, ফোন-মুক্ত মোড,
// লক্ষ্য, সাপ্তাহিক মূল্যায়ন, স্টাডি রুম, সবার র‍্যাংক, রঙ ও লেখার আকার
// =====================================================================
Object.assign(DS,{accent:'blue',amoled:false,fscale:100,phoneFree:false,keepAwake:true,chalOn:true});
var _ensure3=ensureData;
ensureData=function(){_ensure3();D.chal=D.chal||{};D.reflect=D.reflect||{};D.dream=D.dream||{};D.stat=D.stat||{rev:0};D.stat.cd=D.stat.cd||{}};
var _cleanImport3=cleanImport;
cleanImport=function(o){var r=_cleanImport3(o);if(!r)return r;['chal','reflect','dream'].forEach(function(k){if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))r[k]=o[k]});return r};
var _doRestore3=doRestore;
doRestore=function(){
  var c=pendingRestore,mode=restoreMode;_doRestore3();
  if(!c)return;
  if(mode==='replace'){['chal','reflect','dream'].forEach(function(k){if(c[k])D[k]=c[k]})}
  else{
    if(c.chal)D.chal=Object.assign({},c.chal,D.chal||{});
    if(c.reflect)D.reflect=Object.assign({},c.reflect,D.reflect||{});
    if(c.dream&&!D.dream.title)D.dream=c.dream;
  }
  ensureData();save();
};
var WDN=function(){var loc=LANG()==='en'?'en-GB':'bn-BD',a=[];for(var i=0;i<7;i++)a.push(new Date(2024,0,7+i).toLocaleDateString(loc,{weekday:'long'}));return a};
function ea(t){return esc(t==null?'':t).replace(/"/g,'&quot;')}
function pct(a,b){return b>0?Math.round(a/b*100):0}
function sumSec(fn){var s=0;D.sessions.forEach(function(x){if(fn(x))s+=x.sec});return s}
function chapById(id){return D.chapters.filter(function(c){return c.id===id})[0]}
function bar(p,cls){return '<div class="sbt"><div class="sbf '+(cls||'')+'" style="width:'+Math.max(0,Math.min(100,p))+'%"></div></div>'}
function seeded(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return function(){h+=0x6D2B79F5;var t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}

// ---------- রঙ ও লেখার আকার ----------
var PAL=[
 {id:'blue',n:'নীল',c:'#1d5fe0'},
 {id:'green',n:'সবুজ',c:'#0f8a5f',l:{acc:'#0f8a5f',acc2:'#e3f6ee',cy:'#34c38f'},d:{acc:'#3ed598',acc2:'#12372c',cy:'#5de3b0'}},
 {id:'purple',n:'বেগুনি',c:'#6d4bd8',l:{acc:'#6d4bd8',acc2:'#efe9ff',cy:'#a78bfa'},d:{acc:'#9b82ff',acc2:'#2a2060',cy:'#c4b5fd'}},
 {id:'rose',n:'গোলাপি',c:'#d6336c',l:{acc:'#d6336c',acc2:'#ffe8f0',cy:'#ff7aa8'},d:{acc:'#ff6b9a',acc2:'#4a1730',cy:'#ff9ec0'}},
 {id:'orange',n:'কমলা',c:'#e8590c',l:{acc:'#e8590c',acc2:'#fff0e6',cy:'#ffa94d'},d:{acc:'#ff8a3d',acc2:'#4a2410',cy:'#ffb870'}},
 {id:'teal',n:'ফিরোজা',c:'#0c8599',l:{acc:'#0c8599',acc2:'#e3f9fc',cy:'#3bc9db'},d:{acc:'#3bc9db',acc2:'#0f3a42',cy:'#66d9e8'}}
];
function isDark(){var t=S().theme;return t==='dark'||(t!=='light'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)}
function applyLook(){
  var s=S(),r=document.documentElement.style,dk=isDark(),p=PAL.filter(function(x){return x.id===s.accent})[0]||PAL[0];
  ['--acc','--acc2','--cy','--bg','--card','--line'].forEach(function(k){r.removeProperty(k)});
  var v=p.id==='blue'?null:(dk?p.d:p.l);
  if(v){r.setProperty('--acc',v.acc);r.setProperty('--acc2',v.acc2);r.setProperty('--cy',v.cy)}
  if(dk&&s.amoled){r.setProperty('--bg','#000');r.setProperty('--card','#0b0c12');r.setProperty('--line','#1b1d29')}
  applyFont();
  document.querySelectorAll('.swa').forEach(function(b){var on=b.dataset.acc===(s.accent||'blue');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
}
var FSBASE=null;
function fontBase(){
  if(FSBASE)return FSBASE;FSBASE=[];
  function walk(rules,inPrint){
    for(var i=0;i<rules.length;i++){var r=rules[i];
      if(r.type===1){var fs=r.style&&r.style.getPropertyValue('font-size');if(!inPrint&&fs&&/^[0-9.]+px$/.test(fs))FSBASE.push([r.selectorText,parseFloat(fs)])}
      else if(r.type===4){walk(r.cssRules,inPrint||/print/.test(r.media.mediaText))}
    }
  }
  try{for(var j=0;j<document.styleSheets.length;j++){var ss=document.styleSheets[j];if(ss.ownerNode&&ss.ownerNode.id==='fsx')continue;try{walk(ss.cssRules,false)}catch(e){}}}catch(e){}
  return FSBASE;
}
function applyFont(){
  var f=(+S().fscale||100)/100,st=$('fsx');
  if(f===1){if(st)st.textContent='';return}
  if(!st){st=document.createElement('style');st.id='fsx';document.head.appendChild(st)}
  var base=fontBase(),css='@media screen{';
  base.forEach(function(b){css+=b[0]+'{font-size:'+(Math.round(b[1]*f*10)/10)+'px!important}'});
  st.textContent=css+'}';
}
var _applyTheme3=applyTheme;
applyTheme=function(){_applyTheme3();applyLook()};
try{if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){applyLook()})}catch(e){}
function setAccent(id){setS('accent',id);applyLook()}

// ---------- আজকের কথা ----------
var QUOTES=[
 'আজকের ছোট পড়াটাই কালকের বড় আত্মবিশ্বাস।','প্রতিদিন একটু একটু করে এগোলে পাহাড়ও পার হওয়া যায়।','কঠিন লাগছে মানে তুমি নতুন কিছু শিখছ।',
 'নিয়মিত ২০ মিনিট, অনিয়মিত ৫ ঘণ্টার চেয়ে ভালো।','ভুল করা দোষ নয়, একই ভুল বারবার না ধরাই আসল সমস্যা।','শুরুটাই সবচেয়ে কঠিন। টাইমার চালিয়ে দাও, বাকিটা সহজ হয়ে যাবে।',
 'অন্যের সাথে নয়, গতকালের নিজের সাথে প্রতিযোগিতা করো।','বিশ্রামও পড়ার অংশ। ঘুম ভালো হলে মনে থাকে বেশি।','যা আজ কঠিন, পরীক্ষার হলে সেটাই তোমার সবচেয়ে বড় শক্তি হবে।',
 'ফোনটা একটু দূরে রাখো, মনটা কাছে আসবে।','একটি অধ্যায় শেষ মানে এক ধাপ এগিয়ে যাওয়া।','স্বপ্ন দেখাই যথেষ্ট নয়। আজকের পড়াটা সেই স্বপ্নের ইট।',
 'যে প্রশ্নে আটকে যাও, সেটাই লিখে রাখো। পরে সেটাই তোমার সেরা প্রস্তুতি।','হাল ছেড়ো না। আজ যা পারছ না, কয়েকদিন পরে তা সহজ লাগবে।','ছোট জয়গুলো উদযাপন করো। প্রতিটি স্ট্রিক একটি অভ্যাস।',
 'রিভিশন মানে ভুলে যাওয়ার আগে আবার মনে করিয়ে দেওয়া।','নিজের ওপর বিশ্বাস রাখো। তুমি যতটা ভাবো তার চেয়ে বেশি পারো।','পড়ার সময় পুরো মন দাও, বিরতির সময় পুরো বিশ্রাম নাও।',
 'পরিকল্পনা ছাড়া পড়া, দিকহীন হাঁটার মতো।','আজ না পারলেও কাল আবার শুরু করো। থেমে যেও না।','তোমার সময়ই তোমার সবচেয়ে বড় সম্পদ। বুদ্ধি করে খরচ করো।',
 'একটু একটু করে জমানো জ্ঞানই একদিন বড় সাফল্য হয়ে ফেরত আসে।','প্রশ্ন করতে লজ্জা পেও না। না জানাটা লজ্জার নয়, না জানতে চাওয়াটাই লজ্জার।','মনোযোগ হলো সবচেয়ে দামি দক্ষতা। প্রতিদিন একটু একটু অনুশীলন করো।',
 'বন্ধুদের সাথে ভালো প্রতিযোগিতা সবাইকে এগিয়ে নেয়।','কাল সকালে উঠে আজকের নিজেকে ধন্যবাদ দিতে পারবে, যদি আজ পড়ো।','সফল মানুষেরা বেশি প্রতিভাবান নয়, বেশি নিয়মিত।','ধৈর্য ধরো। ফল আসবেই, শুধু পথে থাকো।',
 'আজ যে পরিশ্রম তুমি করছ, ভবিষ্যতের তুমি সেটা মনে রাখবে।','পরীক্ষা মানে নিজের শেখা যাচাই করার সুযোগ, ভয় পাওয়ার কিছু নয়।','জল খাও, ঘুমাও, পড়ো। এই তিনটিই তোমাকে সামনে নিয়ে যাবে।'
];
function quoteOfDay(){var d=dayKey(),n=0;for(var i=0;i<d.length;i++)n=(n*31+d.charCodeAt(i))%100003;return QUOTES[n%QUOTES.length]}

// ---------- দৈনিক ছোট চ্যালেঞ্জ ----------
function todaySess(){var t=dayKey();return D.sessions.filter(function(s){return s.day===t})}
var CH_POOL=[
 {id:'sess',ok:function(){return true},t:function(c){return bn(c.target)+'টি ফোকাস সেশন শেষ করো'},mk:function(r){return 2},cur:function(){return todaySess().filter(function(s){return s.sec>=600}).length},u:''},
 {id:'cards',ok:function(){return D.cards.length>=3},t:function(c){return bn(c.target)+'টি ফ্ল্যাশকার্ড দেখো'},mk:function(){return Math.min(10,D.cards.length)},cur:function(){return (D.stat.cd||{})[dayKey()]||0},u:''},
 {id:'mcq',ok:function(){return D.mcq.length>=3},t:function(c){return bn(c.target)+'টি MCQ-র উত্তর দাও'},mk:function(){return Math.min(10,D.mcq.length)},cur:function(){var t=dayKey(),n=0;D.mcqLog.forEach(function(l){if(l.day===t)n+=l.n||0});return n},u:''},
 {id:'mist',ok:function(){return D.mistakes.filter(function(m){return !m.fixed}).length>0},t:function(c){return bn(c.target)+'টি ভুল ঠিক করে "এখন পারি" দাও'},mk:function(){return Math.min(3,D.mistakes.filter(function(m){return !m.fixed}).length)},cur:function(){var t=dayKey();return D.mistakes.filter(function(m){return m.fixedAt===t}).length},u:''},
 {id:'chap',ok:function(){return D.chapters.some(function(c){return c.st<2})},t:function(){return 'একটি অধ্যায় শেষ করো'},mk:function(){return 1},cur:function(){var t=dayKey();return D.chapters.filter(function(c){return c.doneAt===t}).length},u:''},
 {id:'subj',ok:function(){return D.subjects.length>=2},t:function(){return 'আজ দুটি আলাদা বিষয় পড়ো'},mk:function(){return 2},cur:function(){var m={};todaySess().forEach(function(s){m[s.sub]=1});return Object.keys(m).length},u:''},
 {id:'rate',ok:function(){return true},t:function(){return 'একটি সেশনের মূল্যায়ন দাও'},mk:function(){return 1},cur:function(){return todaySess().filter(function(s){return s.rate}).length},u:''},
 {id:'water',ok:function(){return true},t:function(c){return bn(c.target)+' গ্লাস পানি খাও'},mk:function(){return S().waterGoal},cur:function(){return (D.health[dayKey()]||{}).w||0},u:''},
 {id:'sleep',ok:function(){return true},t:function(){return 'ঘুমের হিসাব লিখে রাখো'},mk:function(){return 1},cur:function(){return (D.health[dayKey()]||{}).s?1:0},u:''},
 {id:'clean',ok:function(){return S().phoneFree},t:function(){return 'একটি সেশন একবারও অ্যাপ না ছেড়ে শেষ করো'},mk:function(){return 1},cur:function(){return todaySess().filter(function(s){return s.sec>=600&&s.leaves===0}).length},u:''}
];
function studyTarget(){var g=D.goal||240,m=Math.round(g/2/15)*15;return Math.max(30,Math.min(m,180))}
function chalToday(){
  var t=dayKey(),e=D.chal[t];
  if(!e||!e.ids){
    var rnd=seeded(t+':'+D.subjects.length),pool=CH_POOL.filter(function(c){return c.ok()}),pick=['study'];
    while(pick.length<3&&pool.length){var i=Math.floor(rnd()*pool.length);pick.push(pool[i].id);pool.splice(i,1)}
    e=D.chal[t]={ids:pick,done:[],tg:{}};
    pick.forEach(function(id){if(id==='study')e.tg[id]=studyTarget();else{var c=CH_POOL.filter(function(x){return x.id===id})[0];e.tg[id]=c.mk()}});
  }
  return e.ids.map(function(id){
    var tg=e.tg[id],cur,title;
    if(id==='study'){cur=Math.floor(secOfDay(t)/60);title='আজ '+bn(tg)+' মিনিট পড়ো'}
    else{var c=CH_POOL.filter(function(x){return x.id===id})[0];cur=c.cur();title=c.t({target:tg})}
    return {id:id,title:title,target:tg,cur:cur,done:cur>=tg||e.done.indexOf(id)>=0};
  });
}
var chalTimer=null;
function chalSync(silent){
  if(S().chalOn===false)return;
  var t=dayKey(),L=chalToday(),e=D.chal[t],ch=false,fin=[];
  L.forEach(function(c){if(c.done&&e.done.indexOf(c.id)<0){e.done.push(c.id);fin.push(c);ch=true}});
  var all=L.every(function(c){return c.done});
  if(all&&!e.all){e.all=true;ch=true}
  if(ch){
    var keys=Object.keys(D.chal).sort();if(keys.length>130)keys.slice(0,keys.length-120).forEach(function(k){delete D.chal[k]});
    _save3();
    if(!silent&&fin.length){toast(e.all?'আজকের সব চ্যালেঞ্জ শেষ! +'+bn(10*fin.length+20)+' XP':'চ্যালেঞ্জ পূর্ণ: '+fin[0].title+' (+১০ XP)');renderMore();if($('pgChal')&&$('pgChal').classList.contains('on'))renderChal()}
  }
}
var _save3=save;
save=function(){_save3();clearTimeout(chalTimer);chalTimer=setTimeout(function(){try{chalSync(false)}catch(e){}},700)};
function chalXp(){var x=0;Object.keys(D.chal).forEach(function(k){var e=D.chal[k];x+=10*(e.done||[]).length+(e.all?20:0)});return x}
function chalLevel(xp){var l=Math.floor(Math.sqrt(xp/30))+1;return {l:l,from:30*(l-1)*(l-1),to:30*l*l}}
function chalStreak(){var d=dayKey(),n=0;if(!(D.chal[d]&&D.chal[d].all))d=addDays(d,-1);while(D.chal[d]&&D.chal[d].all){n++;d=addDays(d,-1)}return n}
function renderChal(){
  var b=pb('pgChal');chalToday();var L=chalToday(),xp=chalXp(),lv=chalLevel(xp),st=chalStreak(),dn=L.filter(function(c){return c.done}).length;
  var h='<div class="card chhero"><div class="chr">'+ring3(dn,L.length)+'</div><div><b style="font-size:19px">আজ '+bn(dn)+'/'+bn(L.length)+' চ্যালেঞ্জ শেষ</b><div class="mute">'+(dn===L.length?'দারুণ! আজকের সব শেষ। কাল নতুন চ্যালেঞ্জ আসবে।':'ছোট ছোট কাজ, বড় অভ্যাস')+'</div></div></div>';
  h+=L.map(function(c){var p=pct(Math.min(c.cur,c.target),c.target);return '<div class="card chc'+(c.done?' ok':'')+'"><div class="sbh"><span><b>'+c.title+'</b></span><span class="chk">'+(c.done?'✓':'')+'</span></div>'+bar(p,c.done?'g':'')+'<div class="mute">'+bn(Math.min(c.cur,c.target))+' / '+bn(c.target)+'</div></div>'}).join('');
  var days='';for(var i=6;i>=0;i--){var k=addDays(dayKey(),i*-1),e=D.chal[k],n=e?(e.done||[]).length:0;days+='<div class="cdot'+(e&&e.all?' all':n?' some':'')+(k===dayKey()?' td':'')+'"><i></i><span>'+dname(k)+'</span></div>'}
  h+='<div class="card"><h2>স্তর ও XP</h2><div class="kp"><div><b>স্তর '+bn(lv.l)+'</b><span>মোট '+bn(xp)+' XP</span></div><div><b>'+bn(st)+' দিন</b><span>টানা সব চ্যালেঞ্জ শেষের ধারা</span></div></div><div style="margin-top:10px" class="mute">পরের স্তরে যেতে আরও '+bn(lv.to-xp)+' XP বাকি</div>'+bar(pct(xp-lv.from,lv.to-lv.from))+'</div>';
  h+='<div class="card"><h2>গত ৭ দিন</h2><div class="cdots">'+days+'</div><div class="mute" style="margin-top:8px">প্রতিটি চ্যালেঞ্জ ১০ XP। তিনটিই শেষ করলে আরও ২০ XP।</div></div>';
  b.innerHTML=h;
}
function ring3(a,n){var p=n?a/n:0,c=2*Math.PI*26;return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="var(--acc2)" stroke-width="8"/><circle cx="32" cy="32" r="26" fill="none" stroke="var(--acc)" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+(c*p).toFixed(1)+' '+c.toFixed(1)+'" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" font-size="16" font-weight="700" fill="var(--ink)">'+bn(a)+'</text></svg>'}
PAGE_R.pgChal=renderChal;
// কার্ড, অধ্যায় ও ভুল খাতার কাজ গুনে রাখা
var _rateCard3=rateCard;
rateCard=function(ok){var k=dayKey();D.stat.cd=D.stat.cd||{};D.stat.cd[k]=(D.stat.cd[k]||0)+1;var ks=Object.keys(D.stat.cd);if(ks.length>20)ks.sort().slice(0,ks.length-14).forEach(function(x){delete D.stat.cd[x]});_rateCard3(ok)};
var _cycleCh3=cycleCh;
cycleCh=function(id){_cycleCh3(id);var c=chapById(id);if(c){if(c.st===2)c.doneAt=dayKey();else delete c.doneAt}};
var _fixMist3=fixMist;
fixMist=function(id){_fixMist3(id);var m=D.mistakes.filter(function(x){return x.id===id})[0];if(m){if(m.fixed)m.fixedAt=dayKey();else delete m.fixedAt}};

// ---------- পরীক্ষার আগের রিভিশন মোড ----------
function revExams(){return D.exams.filter(function(e){var n=daysLeft(e.date);return n>=0&&n<=14}).sort(function(a,b){return a.date<b.date?-1:1})}
function revActive(){return revExams().filter(function(e){return daysLeft(e.date)<=7})}
function readiness(sub){
  var ch=D.chapters.filter(function(c){return c.sub===sub}),ms=D.mistakes.filter(function(m){return m.sub===sub}),rt=avgRating(sub,30),parts=[];
  if(ch.length)parts.push([60,pct(ch.filter(function(c){return c.st===2}).length,ch.length)]);
  if(ms.length)parts.push([25,pct(ms.filter(function(m){return m.fixed}).length,ms.length)]);
  if(rt&&rt.n>=2)parts.push([15,Math.round(rt.avg/5*100)]);
  if(!parts.length)return null;
  var w=0,s=0;parts.forEach(function(p){w+=p[0];s+=p[0]*p[1]});return Math.round(s/w);
}
function rvRow(ok,txt,btn){return '<div class="rvr'+(ok?' ok':'')+'"><span class="rvc">'+(ok?'✓':'•')+'</span><span class="rvt">'+txt+'</span>'+(btn||'')+'</div>'}
function renderRevMode(){
  var b=pb('pgRevM'),L=revExams(),h='';
  if(!L.length){
    var nx=D.exams.filter(function(e){return daysLeft(e.date)>14}).sort(function(a,c){return a.date<c.date?-1:1})[0];
    h='<div class="card"><h2>রিভিশন মোড</h2><div class="mute">পরীক্ষার ৭ দিন আগে থেকে এখানে শুধু ওই পরীক্ষার দরকারি সবকিছু এক জায়গায় দেখাবে: বাকি অধ্যায়, কার্ড, ভুল খাতা, MCQ ও আজকের লক্ষ্য।</div>'+
     (nx?'<div class="pill" style="margin-top:10px;display:inline-block">পরের পরীক্ষা: '+eu(nx.name)+', '+bn(daysLeft(nx.date))+' দিন পরে</div>':'<div class="mute" style="margin-top:10px">এখনো কোনো পরীক্ষা যোগ করা হয়নি। "পরীক্ষা" ট্যাবে যোগ করুন।</div>')+'</div>';
    b.innerHTML=h;return;
  }
  var rv=revLists().due;
  L.forEach(function(e){
    var n=daysLeft(e.date),on=n<=7,sub=e.sub,rd=readiness(sub);
    var rem=D.chapters.filter(function(c){return c.sub===sub&&c.st<2}).sort(function(a,c){return (c.hard?1:0)-(a.hard?1:0)});
    var cd=cardsDue(sub).length,mo=D.mistakes.filter(function(m){return m.sub===sub&&!m.fixed}).length,mq=D.mcq.filter(function(q){return q.sub===sub}).length,rvn=rv.filter(function(o){return o.r.sub===sub}).length;
    var perDay=n>=2?Math.ceil(rem.length/(n-1)):rem.length,today=sumSec(function(s){return s.sub===sub&&s.day===dayKey()});
    h+='<div class="card rvm'+(on?' on':'')+'"><div class="sbh"><div><b style="font-size:18px">'+eu(e.name)+'</b><div class="mute">'+eu(subName(sub))+', '+bn(e.date)+'</div></div>'+
      '<div class="rvd"><b>'+bn(n)+'</b><span>'+(n===0?'আজ পরীক্ষা':'দিন বাকি')+'</span></div></div>'+
      '<div class="pill'+(on?' warn':'')+'" style="display:inline-block;margin:6px 0">'+(on?'রিভিশন মোড চালু':'রিভিশন মোড শুরু হবে '+bn(n-7)+' দিন পরে')+'</div>';
    if(rd!==null)h+='<div class="sbh"><span class="mute">প্রস্তুতি</span><b>'+bn(rd)+'%</b></div>'+bar(rd,rd>=70?'g':'')+'<div class="mute" style="margin-bottom:6px">অধ্যায়, ভুল খাতা ও মূল্যায়ন মিলিয়ে হিসাব</div>';
    else h+='<div class="mute" style="margin-bottom:6px">প্রস্তুতির শতকরা হিসাব দেখতে সিলেবাসে অধ্যায় যোগ করুন।</div>';
    if(n===0){h+=rvRow(false,'আজ নতুন কিছু না পড়ে ভুল খাতা আর কার্ড একবার দেখে নাও। শান্ত থাকো।')}
    else{
      h+=rvRow(!rem.length,rem.length?'বাকি অধ্যায় '+bn(rem.length)+'টি, আজ লক্ষ্য '+bn(perDay)+'টি'+(n>=2?' (শেষ দিনটা রিভিশনের জন্য রাখা)':''):'সব অধ্যায় শেষ',rem.length?'<button class="small" onclick="goStudy(\''+sub+'\')">পড়ুন</button>':'');
      rem.slice(0,4).forEach(function(c){h+='<div class="rvs">'+(c.hard?'★ ':'')+eu(c.name)+'</div>'});
      if(rem.length>4)h+='<div class="rvs mute">আরও '+bn(rem.length-4)+'টি</div>';
      h+=rvRow(!cd,cd?bn(cd)+'টি ফ্ল্যাশকার্ড দেখার বাকি':'ফ্ল্যাশকার্ড বাকি নেই',cd?'<button class="small plain" style="width:auto" onclick="openPage(\'pgCards\')">কার্ড</button>':'');
      h+=rvRow(!mo,mo?bn(mo)+'টি ভুল আবার দেখো':'ভুল খাতায় বাকি নেই',mo?'<button class="small plain" style="width:auto" onclick="openPage(\'pgMist\')">খাতা</button>':'');
      h+=rvRow(!rvn,rvn?bn(rvn)+'টি রিভিশন আজ করার কথা':'আজকের রিভিশন শেষ');
      if(mq)h+=rvRow(false,bn(mq)+'টি MCQ প্রশ্ন আছে, নিজেকে পরীক্ষা করো','<button class="small plain" style="width:auto" onclick="openPage(\'pgMcq\')">MCQ</button>');
    }
    h+='<div class="mute" style="margin-top:8px">এই বিষয়ে আজ পড়া হয়েছে: <b>'+fmt(today)+'</b></div>';
    if(n<=3&&n>0)h+='<div class="rvtip">পরীক্ষার আগের কয়েক দিন নতুন বড় কিছু না ধরে আগের পড়া ঝালিয়ে নাও। রাতে ভালো করে ঘুমাও।</div>';
    h+='</div>';
  });
  b.innerHTML=h;
}
PAGE_R.pgRevM=renderRevMode;

// ---------- মডেল টেস্টের নম্বর বিশ্লেষণ ----------
var scSub='';
function scoreRows(){
  return D.exams.filter(function(e){return e.got!=null&&e.total>0}).map(function(e){
    var pre=sumSec(function(s){return s.sub===e.sub&&s.day>=addDays(e.date,-14)&&s.day<e.date});
    return {e:e,p:Math.round(e.got/e.total*100),pre:pre};
  }).sort(function(a,b){return a.e.date<b.e.date?-1:a.e.date>b.e.date?1:0});
}
function avgP(a){return a.length?a.reduce(function(s,x){return s+x.p},0)/a.length:0}
function corr(xs,ys){
  var n=xs.length,mx=xs.reduce(function(a,b){return a+b},0)/n,my=ys.reduce(function(a,b){return a+b},0)/n,sxy=0,sxx=0,syy=0;
  for(var i=0;i<n;i++){sxy+=(xs[i]-mx)*(ys[i]-my);sxx+=(xs[i]-mx)*(xs[i]-mx);syy+=(ys[i]-my)*(ys[i]-my)}
  return sxx&&syy?sxy/Math.sqrt(sxx*syy):0;
}
function scoreChart(rows){
  var W=320,H=150,px=26,py=14,n=rows.length;
  if(n<2)return '<div class="mute">লাইন গ্রাফ দেখতে অন্তত দুটি ফলাফল লাগবে।</div>';
  var X=function(i){return px+(W-px-8)*i/(n-1)},Y=function(p){return py+(H-py-22)*(1-p/100)};
  var g='';[0,25,50,75,100].forEach(function(v){g+='<line x1="'+px+'" x2="'+(W-8)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="var(--line)" stroke-width="1"/><text x="'+(px-4)+'" y="'+(Y(v)+4)+'" text-anchor="end" font-size="9" fill="var(--mute)">'+bn(v)+'</text>'});
  var pts=rows.map(function(r,i){return X(i).toFixed(1)+','+Y(r.p).toFixed(1)}).join(' ');
  var dots=rows.map(function(r,i){return '<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(r.p).toFixed(1)+'" r="4" fill="var(--card)" stroke="var(--acc)" stroke-width="2.5"/>'+(n<=10?'<text x="'+X(i).toFixed(1)+'" y="'+(Y(r.p)-8).toFixed(1)+'" text-anchor="middle" font-size="10" font-weight="600" fill="var(--ink)">'+bn(r.p)+'</text>':'')}).join('');
  var lab='<text x="'+px+'" y="'+(H-4)+'" font-size="9" fill="var(--mute)">'+bn(rows[0].e.date.slice(5))+'</text><text x="'+(W-8)+'" y="'+(H-4)+'" text-anchor="end" font-size="9" fill="var(--mute)">'+bn(rows[n-1].e.date.slice(5))+'</text>';
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="নম্বরের লাইন গ্রাফ">'+g+'<polyline points="'+pts+'" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'+dots+lab+'</svg>';
}
function renderScore(){
  var b=pb('pgScore'),all=scoreRows(),h='';
  h+='<button style="width:100%;margin-bottom:10px" onclick="openScoreAdd()">+ নতুন ফলাফল যোগ করুন</button>';
  if(!all.length){b.innerHTML=h+'<div class="card"><div class="mute">এখনো কোনো ফলাফল নেই। মডেল টেস্ট বা পরীক্ষার নম্বর যোগ করলে এখানে গ্রাফ, দুর্বল বিষয় ও উন্নতির হিসাব দেখাবে।</div></div>';return}
  var subs={};all.forEach(function(r){(subs[r.e.sub]=subs[r.e.sub]||[]).push(r)});
  if(scSub&&!subs[scSub])scSub='';
  var rows=scSub?subs[scSub]:all,avg=Math.round(avgP(rows)),last=rows[rows.length-1].p;
  h+='<div class="card"><div class="chips"><button class="chip'+(!scSub?' on':'')+'" onclick="scPick(\'\')">সব বিষয়</button>'+Object.keys(subs).map(function(k){return '<button class="chip'+(scSub===k?' on':'')+'" onclick="scPick(\''+k+'\')">'+eu(subName(k))+'</button>'}).join('')+'</div>'+scoreChart(rows)+'</div>';
  var tr='';
  if(rows.length>=4){var k=Math.min(3,Math.floor(rows.length/2)),a=avgP(rows.slice(-k)),p=avgP(rows.slice(-2*k,-k)),d=Math.round(a-p);tr=d>0?'▲ '+bn(d)+'% বেড়েছে':d<0?'▼ '+bn(-d)+'% কমেছে':'অপরিবর্তিত'}
  h+='<div class="card"><div class="kp"><div><b>'+bn(avg)+'%</b><span>গড় নম্বর</span></div><div><b>'+bn(last)+'%</b><span>সবশেষ ফলাফল</span></div><div><b>'+bn(Math.max.apply(null,rows.map(function(r){return r.p})))+'%</b><span>সবচেয়ে ভালো</span></div><div><b>'+bn(rows.length)+'টি</b><span>মোট পরীক্ষা</span></div></div>'+(tr?'<div class="mute" style="margin-top:8px">গত '+bn(Math.min(3,Math.floor(rows.length/2)))+'টির গড় আগের '+bn(Math.min(3,Math.floor(rows.length/2)))+'টির তুলনায়: <b>'+tr+'</b></div>':'')+'</div>';
  var sk=Object.keys(subs).map(function(k){var l=subs[k];return {id:k,avg:Math.round(avgP(l)),n:l.length,tr:l.length>=2?l[l.length-1].p-l[0].p:0}}).sort(function(x,y){return x.avg-y.avg});
  h+='<div class="card"><h2>বিষয় অনুযায়ী গড়</h2>'+sk.map(function(x){return '<div class="sb"><div class="sbh"><span>'+eu(subName(x.id))+'</span><span class="mute">'+bn(x.avg)+'% ('+bn(x.n)+'টি)'+(x.n>=2?(x.tr>0?' ▲':x.tr<0?' ▼':''):'')+'</span></div>'+bar(x.avg,x.avg>=70?'g':x.avg<50?'w':'')+'</div>'}).join('')+
   (sk.length>=2?'<div class="mute" style="margin-top:6px">সবচেয়ে দুর্বল: <b>'+eu(subName(sk[0].id))+'</b> ('+bn(sk[0].avg)+'%), সবচেয়ে ভালো: <b>'+eu(subName(sk[sk.length-1].id))+'</b> ('+bn(sk[sk.length-1].avg)+'%)</div>':'')+'</div>';
  // পড়া আর নম্বরের সম্পর্ক
  var cr=all.filter(function(r){return r.pre>0}),ins='';
  if(cr.length>=4){var r=corr(cr.map(function(x){return x.pre}),cr.map(function(x){return x.p}));
    ins=r>0.4?'তোমার হিসাবে পরীক্ষার আগের ১৪ দিনে যত বেশি পড়েছ, নম্বরও তত বেশি পেয়েছ। পরীক্ষার আগে সময় বাড়ালে কাজ হচ্ছে।':r<-0.4?'শুধু বেশি সময় পড়লেই নম্বর বাড়ছে না। সময়ের সাথে কার্ড, MCQ আর ভুল খাতা ধরে অনুশীলন বাড়িয়ে দেখো।':'পড়ার সময় আর নম্বরের মধ্যে স্পষ্ট মিল পাওয়া যায়নি। কত ঘণ্টা নয়, কীভাবে পড়ছ সেটাও দেখো।'}
  else ins='পরীক্ষার আগের পড়ার সাথে নম্বরের সম্পর্ক বোঝার জন্য অন্তত ৪টি ফলাফলে ওই বিষয়ে আগের ১৪ দিনের পড়ার তথ্য লাগবে।';
  h+='<div class="card"><h2>পড়া আর নম্বর</h2><div class="mute">'+ins+'</div></div>';
  h+='<div class="card"><h2>সব ফলাফল</h2>'+all.slice().reverse().map(function(r){return '<div class="item"><div style="min-width:0"><b>'+eu(r.e.name)+'</b><div class="mute">'+eu(subName(r.e.sub))+', '+bn(r.e.date)+(r.pre?', আগের ১৪ দিনে পড়া '+fmt(r.pre):'')+'</div></div><span class="pill">'+bn(r.e.got)+'/'+bn(r.e.total)+' ('+bn(r.p)+'%)</span></div>'}).join('')+'</div>';
  b.innerHTML=h;
}
function scPick(k){scSub=k;renderScore()}
function openScoreAdd(){
  openSheet('<h2>নতুন ফলাফল</h2><label class="mute" for="scN">পরীক্ষার নাম</label><input id="scN" value="মডেল টেস্ট" maxlength="60">'+
   '<label class="mute" for="scS">বিষয়</label><select id="scS">'+subOpts('')+'</select>'+
   '<label class="mute" for="scD">তারিখ</label><input type="date" id="scD" value="'+dayKey()+'" max="'+dayKey()+'">'+
   '<div class="res"><input id="scG" type="number" min="0" step="any" inputmode="decimal" placeholder="পেয়েছি" aria-label="পাওয়া নম্বর"><span>/</span><input id="scT" type="number" min="1" step="any" inputmode="decimal" value="100" aria-label="মোট নম্বর"></div>'+
   '<div class="row" style="gap:8px;margin-top:10px"><button class="plain" onclick="closeSheet()">বাতিল</button><button onclick="saveScoreAdd()">সেভ করুন</button></div>');
}
function saveScoreAdd(){
  var n=$('scN').value.trim(),s=$('scS').value,d=$('scD').value,g=parseFloat($('scG').value),t=parseFloat($('scT').value);
  if(!n||!d){alert('পরীক্ষার নাম ও তারিখ দিন');return}
  if(!s){alert('আগে "বিষয়" ট্যাবে একটি বিষয় যোগ করুন');return}
  if(!(g>=0)||!(t>0)||g>t){alert('পাওয়া নম্বর ও মোট নম্বর ঠিকমতো দিন (পাওয়া নম্বর মোটের বেশি হবে না)');return}
  D.exams.push({id:uid(),name:n,sub:s,date:d,got:g,total:t});save();closeSheet();render();renderScore();renderMore();toast('ফলাফল যোগ হয়েছে');
}
PAGE_R.pgScore=renderScore;

// ---------- পড়ার অভ্যাস ধরে দেওয়া ----------
var PARTS=[{n:'ভোর',a:4,b:7},{n:'সকাল',a:7,b:12},{n:'দুপুর',a:12,b:15},{n:'বিকাল',a:15,b:18},{n:'সন্ধ্যা',a:18,b:21},{n:'রাত',a:21,b:28}];
function partOf(h){var x=h<4?h+24:h;for(var i=0;i<PARTS.length;i++)if(x>=PARTS[i].a&&x<PARTS[i].b)return i;return 5}
function habitStats(){
  var tot=dayTotals(),t=dayKey(),wd=[0,0,0,0,0,0,0],wn=[0,0,0,0,0,0,0],act30=0,i;
  for(i=0;i<56;i++){var k=addDays(t,-i),w=new Date(k+'T00:00:00').getDay();wd[w]+=tot[k]||0;wn[w]++;if(i<30&&(tot[k]||0)>=MINSTREAK)act30++}
  var wavg=wd.map(function(v,j){return wn[j]?v/wn[j]:0});
  var ps=[0,0,0,0,0,0],pn=0;D.sessions.forEach(function(s){if(typeof s.h==='number'&&s.day>=addDays(t,-90)){ps[partOf(s.h)]+=s.sec;pn++}});
  var recent=D.sessions.filter(function(s){return s.day>=addDays(t,-30)}),avgLen=recent.length?recent.reduce(function(a,s){return a+s.sec},0)/recent.length:0;
  var w1=0,w0=0;for(i=0;i<7;i++){w1+=tot[addDays(t,-i)]||0;w0+=tot[addDays(t,-7-i)]||0}
  var bySub={},all=0;recent.forEach(function(s){bySub[s.sub]=(bySub[s.sub]||0)+s.sec;all+=s.sec});
  var topSub=Object.keys(bySub).sort(function(a,b){return bySub[b]-bySub[a]})[0];
  return {wavg:wavg,act30:act30,ps:ps,pn:pn,avgLen:avgLen,w1:w1,w0:w0,topSub:topSub,topShare:all?bySub[topSub]/all:0,subCount:Object.keys(bySub).length,n30:recent.length,total:Object.keys(tot).length};
}
function habitTips(H){
  var tips=[],W=WDN(),mx=Math.max.apply(null,H.wavg),mi=H.wavg.indexOf(mx),mn=Math.min.apply(null,H.wavg),ni=H.wavg.indexOf(mn);
  if(H.total<5)return ['আরও কয়েকদিন পড়লে এখানে তোমার পড়ার ধরন, ভালো সময় ও পরামর্শ দেখা যাবে। নিয়মিত টাইমার চালিয়ে যাও।'];
  if(H.act30>=24)tips.push('গত ৩০ দিনের '+bn(H.act30)+' দিন তুমি পড়েছ। এই নিয়মিততাই তোমার সবচেয়ে বড় শক্তি।');
  else if(H.act30>=12)tips.push('গত ৩০ দিনে '+bn(H.act30)+' দিন পড়েছ। মাঝে মাঝে ফাঁক পড়ছে। যেদিন সময় কম, অন্তত ১৫ মিনিট পড়ে স্ট্রিক ধরে রাখো।');
  else tips.push('গত ৩০ দিনে মাত্র '+bn(H.act30)+' দিন পড়া হয়েছে। আগে নিয়মিত হও: প্রতিদিন একই সময়ে ২০ মিনিট দিয়ে শুরু করো।');
  if(mx>0&&mi!==ni&&mn<mx*0.4)tips.push('তুমি সবচেয়ে বেশি পড়ো '+W[mi]+' (গড়ে '+fmt(Math.round(mx))+'), আর সবচেয়ে কম '+W[ni]+' (গড়ে '+fmt(Math.round(mn))+')। '+W[ni]+' ছোট একটি লক্ষ্য রাখলে ধারাবাহিকতা আসবে।');
  else if(mx>0)tips.push('তোমার সেরা দিন '+W[mi]+', গড়ে '+fmt(Math.round(mx))+'। ওই দিন কঠিন বিষয় রাখতে পারো।');
  if(H.n30>=3){
    if(H.avgLen<20*60)tips.push('গড় সেশন মাত্র '+fmt(Math.round(H.avgLen))+'। ২৫ মিনিটের পোমোডোরো মোড চেষ্টা করো, মনোযোগ বাড়বে।');
    else if(H.avgLen>100*60)tips.push('গড় সেশন '+fmt(Math.round(H.avgLen))+', বেশ লম্বা। মাঝে ৫–১০ মিনিট বিরতি নিলে মনে থাকবে বেশি।');
    else tips.push('গড় সেশন '+fmt(Math.round(H.avgLen))+', এটি পড়ার জন্য ভালো দৈর্ঘ্য।');
  }
  if(H.pn>=5){var bi=H.ps.indexOf(Math.max.apply(null,H.ps));tips.push('তুমি সবচেয়ে বেশি পড়ো '+PARTS[bi].n+'য়। কঠিন বিষয় ওই সময়ে রাখলে ভালো ফল পাবে।'+(bi===5&&H.ps[5]>0.45*H.ps.reduce(function(a,b){return a+b},0)?' তবে রাত জাগলে ঘুম কমে যায়, ঘুমের লক্ষ্যও খেয়াল রেখো।':''))}
  if(H.w0>0){var d=Math.round((H.w1-H.w0)/H.w0*100);tips.push(d>=0?'এই সপ্তাহে গত সপ্তাহের চেয়ে '+bn(d)+'% বেশি পড়েছ।':'এই সপ্তাহে গত সপ্তাহের চেয়ে '+bn(-d)+'% কম পড়েছ।')}
  if(H.subCount>=3&&H.topShare>0.6)tips.push('গত ৩০ দিনের '+bn(Math.round(H.topShare*100))+'% সময় গেছে '+subName(H.topSub)+'-এ। অন্য বিষয়গুলোকেও সময় দাও।');
  return tips;
}
function renderHabit(){
  var b=pb('pgHabit'),H=habitStats(),W=WDN(),mx=Math.max.apply(null,H.wavg.concat([1])),h='';
  h+='<div class="card"><h2>তোমার জন্য পরামর্শ</h2>'+habitTips(H).map(function(x){return '<div class="tip">'+x+'</div>'}).join('')+'</div>';
  h+='<div class="card"><h2>সপ্তাহের কোন দিন কেমন</h2><div class="mute">গত ৮ সপ্তাহের গড়</div><div class="wk7">'+[6,0,1,2,3,4,5].map(function(i){var v=H.wavg[i];return '<div class="wc"><span class="wv">'+(v?bn(+(v/3600).toFixed(1)):'')+'</span><div class="wbw"><i style="height:'+Math.round(v/mx*100)+'%"></i></div><span class="wd">'+W[i].slice(0,LANG()==='en'?3:2)+'</span></div>'}).join('')+'</div><div class="mute">ঘণ্টায় হিসাব</div></div>';
  var pm=Math.max.apply(null,H.ps.concat([1]));
  h+='<div class="card"><h2>দিনের কোন সময়ে পড়ো</h2>'+(H.pn>=3?'<div class="wk7">'+H.ps.map(function(v,i){return '<div class="wc"><span class="wv">'+(v?bn(Math.round(v/60)):'')+'</span><div class="wbw"><i style="height:'+Math.round(v/pm*100)+'%"></i></div><span class="wd">'+PARTS[i].n+'</span></div>'}).join('')+'</div><div class="mute">মিনিটে হিসাব, গত ৯০ দিন</div>':'<div class="mute">এখন থেকে টাইমারে পড়লে কোন সময়ে পড়ো তা জমতে থাকবে। কয়েক দিন পর এখানে দেখা যাবে।</div>')+'</div>';
  h+='<div class="card"><div class="kp"><div><b>'+bn(H.act30)+'/৩০</b><span>গত ৩০ দিনে পড়ার দিন</span></div><div><b>'+(H.n30?fmt(Math.round(H.avgLen)):'০')+'</b><span>গড় সেশন</span></div></div></div>';
  b.innerHTML=h;
}
PAGE_R.pgHabit=renderHabit;

// ---------- কঠিন অধ্যায় চিহ্নিত করা ----------
function toggleHard(id){var c=chapById(id);if(!c)return;if(c.hard)delete c.hard;else c.hard=true;save();renderSyl();renderMore()}
var _renderSyl3=renderSyl;
renderSyl=function(){_renderSyl3();decorateSyl()};
function decorateSyl(){
  var l=$('sylList');if(!l)return;
  l.querySelectorAll('.ch').forEach(function(row){
    var sb=row.querySelector('.stb');if(!sb)return;
    var m=/cycleCh\('([^']+)'/.exec(sb.getAttribute('onclick')||'');if(!m)return;
    var c=chapById(m[1]),on=!!(c&&c.hard),b=document.createElement('button');
    b.className='hardb'+(on?' on':'');b.type='button';b.textContent=on?'★':'☆';
    b.setAttribute('aria-label','কঠিন চিহ্নিত করুন');b.setAttribute('aria-pressed',on?'true':'false');b.title='কঠিন চিহ্নিত করুন';
    b.setAttribute('onclick',"toggleHard('"+m[1]+"')");
    var g=row.querySelector('.ghost');if(g)row.insertBefore(b,g);else row.appendChild(b);
  });
}
function hardCount(){return D.chapters.filter(function(c){return c.hard&&c.st<2}).length}

// ---------- ফোন-মুক্ত পড়ার মোড ----------
var pfAway=0,pfLeaves=0,pfLeaveAt=0,pfWL=null;
function pfPhaseFocus(){var i=tinfo();return !!i&&i.phase!=='break'}
function pfVis(){
  if(!D.timer)return;
  if(document.visibilityState==='hidden'){if(!pfLeaveAt)pfLeaveAt=Date.now();return}
  pfLock();
  if(!pfLeaveAt)return;
  var away=Math.round((Date.now()-pfLeaveAt)/1000);pfLeaveAt=0;
  if(S().phoneFree&&pfPhaseFocus()&&away>=10){
    pfAway+=away;pfLeaves++;D.timer.away=pfAway;D.timer.leaves=pfLeaves;save();
    try{if(S().vibrate&&navigator.vibrate)navigator.vibrate([120,60,120])}catch(e){}
    toast('তুমি '+(away>=60?bn(Math.round(away/60))+' মিনিট':bn(away)+' সেকেন্ড')+' অ্যাপের বাইরে ছিলে। আবার মন দাও!');
  }
}
function pfLock(){
  try{
    if(!S().keepAwake||!D.timer||!('wakeLock' in navigator)||pfWL)return;
    navigator.wakeLock.request('screen').then(function(l){pfWL=l;l.addEventListener('release',function(){pfWL=null})}).catch(function(){});
  }catch(e){}
}
function pfUnlock(){try{if(pfWL){pfWL.release();pfWL=null}}catch(e){}}
function focusScore(s){if(s.leaves===undefined)return null;return Math.max(0,100-Math.min(100,s.leaves*8+Math.round((s.away||0)/Math.max(1,s.sec)*100)))}
document.addEventListener('visibilitychange',pfVis);
var _onSessionStart3=onSessionStart;
onSessionStart=function(){pfAway=0;pfLeaves=0;pfLeaveAt=0;pfLock();_onSessionStart3();roomBeat()};
var _onSessionEnd3=onSessionEnd;
onSessionEnd=function(rs){
  pfUnlock();
  if(rs){
    var pf=S().phoneFree;
    if(pf){rs.leaves=pfLeaves;rs.away=Math.round(pfAway);save();
      var sc=focusScore(rs);
      if(rs.sec>=300)setTimeout(function(){toast(pfLeaves===0?'দারুণ! একবারও অ্যাপ ছেড়ে যাওনি। ফোকাস ১০০%':'ফোকাস স্কোর '+bn(sc)+'% ('+bn(pfLeaves)+' বার অ্যাপের বাইরে গিয়েছিলে)')},300)}
    if(rs.h===undefined){rs.h=new Date(Date.now()-rs.sec*1000).getHours();save()}
  }
  pfAway=0;pfLeaves=0;pfLeaveAt=0;
  _onSessionEnd3(rs);roomBeat();
};
function pfRestore(){if(D.timer){pfAway=D.timer.away||0;pfLeaves=D.timer.leaves||0;pfLock()}}
function renderPhone(){
  var b=pb('pgPhone'),s=S(),tr=D.sessions.filter(function(x){return x.leaves!==undefined&&x.day>=addDays(dayKey(),-30)}),
      clean=tr.filter(function(x){return x.leaves===0}).length,away=tr.reduce(function(a,x){return a+(x.away||0)},0),
      sc=tr.length?Math.round(tr.reduce(function(a,x){return a+focusScore(x)},0)/tr.length):0,run=0;
  for(var i=tr.length-1;i>=0;i--){if(tr[i].leaves===0)run++;else break}
  var h='<div class="card"><label class="swrow"><span class="l"><b>ফোন-মুক্ত মোড</b><div class="mute">টাইমার চলার সময় তুমি অ্যাপ ছেড়ে অন্য কিছুতে গেলে সেটা গোনা হবে</div></span><span class="sw"><input type="checkbox" '+(s.phoneFree?'checked':'')+' onchange="setS(\'phoneFree\',this.checked);renderPhone();renderMore()"><i></i></span></label>'+
   '<label class="swrow"><span class="l">পড়ার সময় স্ক্রিন জাগিয়ে রাখো<div class="mute">স্ক্রিন বন্ধ হয়ে গেলে যেন ফোকাস না ভাঙে। ব্যাটারি একটু বেশি খরচ হবে।</div></span><span class="sw"><input type="checkbox" '+(s.keepAwake?'checked':'')+' onchange="setS(\'keepAwake\',this.checked);if(this.checked)pfLock();else pfUnlock()"><i></i></span></label></div>';
  h+='<div class="card"><h2>গত ৩০ দিন</h2>'+(tr.length?'<div class="kp"><div><b>'+bn(sc)+'%</b><span>গড় ফোকাস স্কোর</span></div><div><b>'+bn(clean)+'/'+bn(tr.length)+'</b><span>একবারও না ছেড়ে শেষ করা সেশন</span></div><div><b>'+bn(run)+'</b><span>টানা পরিষ্কার সেশন</span></div><div><b>'+fmt(away)+'</b><span>অ্যাপের বাইরে কাটানো সময়</span></div></div>':'<div class="mute">'+(s.phoneFree?'এখন থেকে টাইমারে পড়লে এখানে হিসাব জমবে।':'মোডটি চালু করলে প্রতিটি সেশনের ফোকাস স্কোর এখানে দেখা যাবে।')+'</div>')+'</div>';
  if(tr.length)h+='<div class="card"><h2>সাম্প্রতিক সেশন</h2>'+tr.slice(-8).reverse().map(function(x){var f=focusScore(x);return '<div class="item"><div><b>'+eu(subName(x.sub))+'</b><div class="mute">'+bn(x.day)+', '+fmt(x.sec)+'</div></div><span class="pill'+(f<70?' warn':'')+'">'+bn(f)+'%</span></div>'}).join('')+'</div>';
  h+='<div class="card"><h2>জেনে রাখো</h2><div class="mute">ওয়েব অ্যাপ ফোনের অন্য অ্যাপ বন্ধ করতে পারে না। এটি শুধু বুঝতে পারে তুমি কখন অ্যাপ ছেড়ে গেছ। সবচেয়ে ভালো ফল পেতে পড়ার সময় ফোনের "বিরক্ত করবেন না" (Do Not Disturb) চালু রাখো আর ফোন দূরে রাখো।</div></div>';
  b.innerHTML=h;
}
PAGE_R.pgPhone=renderPhone;

// ---------- লক্ষ্য ও প্রেরণা ----------
function dreamStats(){
  var d=D.dream,r={};if(!d||!d.title)return null;
  r.left=d.date?daysLeft(d.date):null;
  if(d.hours>0){r.done=sumSec(function(s){return s.day>=(d.start||'0000')})/3600;r.p=Math.min(100,Math.round(r.done/d.hours*100));
    if(r.left!==null&&r.left>0)r.need=Math.max(0,(d.hours-r.done)/r.left);
    if(d.date&&d.start&&d.date>d.start){var tot=daysBetween(d.start,d.date),el=Math.max(0,Math.min(tot,daysBetween(d.start,dayKey())));r.exp=d.hours*el/tot}}
  return r;
}
function renderGoal(){
  var b=pb('pgGoal'),d=D.dream,st=dreamStats(),h='';
  if(!st){
    h+='<div class="card"><h2>তোমার স্বপ্ন বা লক্ষ্য</h2><div class="mute">কেন পড়ছ তা লিখে রাখলে কঠিন দিনেও টিকে থাকা সহজ হয়। যেমন: মেডিকেলে ভর্তি, এসএসসিতে জিপিএ ৫, বুয়েট।</div><button style="width:100%;margin-top:10px" onclick="openGoalEdit()">লক্ষ্য লিখুন</button></div>';
  }else{
    h+='<div class="card goalc"><div class="mute">আমার লক্ষ্য</div><div class="gt">'+eu(d.title)+'</div>'+(d.why?'<div class="gw">"'+eu(d.why)+'"</div>':'')+
     (st.left!==null?'<div class="gcd"><b>'+(st.left>=0?bn(st.left):'০')+'</b><span>'+(st.left>0?'দিন বাকি':st.left===0?'আজই সেই দিন':'সময় পার হয়েছে')+'</span></div>':'')+
     (d.hours>0?'<div class="sbh" style="margin-top:8px"><span class="mute">পড়ার লক্ষ্য: '+bn(d.hours)+' ঘণ্টা</span><b>'+bn(st.p)+'%</b></div>'+bar(st.p,st.p>=100?'g':'')+'<div class="mute">এ পর্যন্ত '+bn(+st.done.toFixed(1))+' ঘণ্টা'+(st.need?'। শেষ করতে দিনে গড়ে '+bn(+st.need.toFixed(1))+' ঘণ্টা দরকার':'')+'</div>'+(st.exp!==undefined?'<div class="pill'+(st.done>=st.exp?'':' warn')+'" style="display:inline-block;margin-top:6px">'+(st.done>=st.exp?'পরিকল্পনার চেয়ে এগিয়ে আছ':'পরিকল্পনার চেয়ে '+bn(+(st.exp-st.done).toFixed(1))+' ঘণ্টা পিছিয়ে')+'</div>':''):'')+
     '<div class="row" style="gap:8px;margin-top:12px"><button class="plain" onclick="openGoalEdit()">বদলান</button><button class="plain" onclick="clearGoal()">মুছুন</button></div></div>';
  }
  h+='<div class="card"><h2>আজকের কথা</h2><div class="qt">'+quoteOfDay()+'</div></div>';
  b.innerHTML=h;
}
function openGoalEdit(){
  var d=D.dream||{};
  openSheet('<h2>আমার লক্ষ্য</h2><label class="mute" for="gT">লক্ষ্য (যেমন: মেডিকেলে চান্স)</label><input id="gT" maxlength="60" value="'+ea(d.title||'')+'">'+
   '<label class="mute" for="gW">কেন এটা চাই? (ঐচ্ছিক)</label><textarea id="gW" class="ta" rows="2" maxlength="200">'+esc(d.why||'')+'</textarea>'+
   '<label class="mute" for="gD">কবে নাগাদ (ঐচ্ছিক)</label><input type="date" id="gD" value="'+ea(d.date||'')+'" min="'+dayKey()+'">'+
   '<label class="mute" for="gH">মোট কত ঘণ্টা পড়তে চাও (ঐচ্ছিক)</label><input type="number" id="gH" min="1" max="20000" inputmode="numeric" value="'+(d.hours||'')+'">'+
   '<div class="row" style="gap:8px;margin-top:10px"><button class="plain" onclick="closeSheet()">বাতিল</button><button onclick="saveGoal()">সেভ করুন</button></div>');
}
function saveGoal(){
  var t=$('gT').value.trim();if(!t){alert('লক্ষ্যটি লিখুন');return}
  var h=parseInt($('gH').value,10),old=D.dream||{};
  D.dream={title:t.slice(0,60),why:$('gW').value.trim().slice(0,200),date:$('gD').value||'',hours:h>0?Math.min(h,20000):0,start:old.start||dayKey()};
  save();closeSheet();renderGoal();renderMore();toast('লক্ষ্য সেভ হয়েছে');
}
function clearGoal(){if(!confirm('লক্ষ্যটি মুছবেন?'))return;D.dream={};save();renderGoal();renderMore()}
PAGE_R.pgGoal=renderGoal;

// ---------- সাপ্তাহিক নিজের মূল্যায়ন ----------
function weekStart(k){var dw=new Date((k||dayKey())+'T00:00:00').getDay();return addDays(k||dayKey(),-((dw+1)%7))}
function weekStats(ws){
  var tot=dayTotals(),sum=0,act=0,gd=0,i;
  for(i=0;i<7;i++){var v=tot[addDays(ws,i)]||0;sum+=v;if(v>=MINSTREAK)act++;if(v>=D.goal*60)gd++}
  var rs=D.sessions.filter(function(s){return s.day>=ws&&s.day<=addDays(ws,6)&&s.rate}),ra=rs.length?rs.reduce(function(a,s){return a+s.rate},0)/rs.length:0,ch=0;
  for(i=0;i<7;i++){var e=D.chal[addDays(ws,i)];if(e)ch+=(e.done||[]).length}
  return {sum:sum,act:act,gd:gd,ra:ra,ch:ch};
}
function needsReflect(){
  var dw=new Date().getDay(),cur=weekStart(),prev=addDays(cur,-7);
  if(dw===4||dw===5)return !D.reflect[cur]?cur:null;
  if(dw===6||dw===0)return (!D.reflect[prev]&&weekStats(prev).sum>0)?prev:null;
  return null;
}
var rfWeek=null,rfMood=0;
var MOODS=[['😞','খুব খারাপ'],['🙁','খারাপ'],['😐','মোটামুটি'],['🙂','ভালো'],['😄','দারুণ']];
function rfDate(k){return new Date(k+'T00:00:00').toLocaleDateString(LANG()==='en'?'en-GB':'bn-BD',{day:'numeric',month:'short'})}
function rfShift(n){rfWeek=addDays(rfWeek||weekStart(),n*7);var e=D.reflect[rfWeek];rfMood=e?e.mood:0;renderReflect()}
function rfPickMood(i){rfMood=i;document.querySelectorAll('#pgReflectB .mood').forEach(function(b,j){b.classList.toggle('on',j+1===i);b.setAttribute('aria-pressed',j+1===i)})}
function saveReflect(){
  var wk=rfWeek||weekStart(),a=$('rfA').value.trim(),b=$('rfB').value.trim(),c=$('rfC').value.trim();
  if(!rfMood&&!a&&!b&&!c){alert('অন্তত একটি উত্তর বা মেজাজ বেছে নিন');return}
  D.reflect[wk]={mood:rfMood,a:a.slice(0,400),b:b.slice(0,400),c:c.slice(0,400),at:Date.now()};
  save();renderReflect();renderMore();toast('সাপ্তাহিক মূল্যায়ন সেভ হয়েছে');
}
function renderReflect(){
  var b=pb('pgReflect'),wk=rfWeek||(rfWeek=needsReflect()||weekStart()),e=D.reflect[wk],ws=weekStats(wk),isCur=wk===weekStart();
  if(e&&!rfMood)rfMood=e.mood||0;
  var h='<div class="card"><div class="sbh"><button class="ghost" onclick="rfShift(-1)" aria-label="আগের সপ্তাহ">‹</button><b>'+rfDate(wk)+' – '+rfDate(addDays(wk,6))+(isCur?' (এই সপ্তাহ)':'')+'</b><button class="ghost" onclick="rfShift(1)" aria-label="পরের সপ্তাহ" '+(isCur?'disabled':'')+'>›</button></div>'+
   '<div class="kp" style="margin-top:8px"><div><b>'+fmt(ws.sum)+'</b><span>মোট পড়া</span></div><div><b>'+bn(ws.act)+'/৭</b><span>পড়ার দিন</span></div><div><b>'+bn(ws.gd)+'</b><span>লক্ষ্য পূরণের দিন</span></div><div><b>'+(ws.ra?bn(ws.ra.toFixed(1))+'/৫':'-')+'</b><span>গড় মূল্যায়ন</span></div></div></div>';
  h+='<div class="card"><h2>সপ্তাহটা কেমন গেল?</h2><div class="moods">'+MOODS.map(function(m,i){return '<button class="mood'+(rfMood===i+1?' on':'')+'" aria-pressed="'+(rfMood===i+1)+'" aria-label="'+m[1]+'" onclick="rfPickMood('+(i+1)+')"><span>'+m[0]+'</span><small>'+m[1]+'</small></button>'}).join('')+'</div>'+
   '<label class="mute" for="rfA">এই সপ্তাহে কী ভালো হলো?</label><textarea id="rfA" class="ta" rows="2" maxlength="400">'+esc(e?e.a:'')+'</textarea>'+
   '<label class="mute" for="rfB">কোথায় আটকে গেলে বা কী ভালো হলো না?</label><textarea id="rfB" class="ta" rows="2" maxlength="400">'+esc(e?e.b:'')+'</textarea>'+
   '<label class="mute" for="rfC">পরের সপ্তাহে একটি জিনিস কী বদলাবে?</label><textarea id="rfC" class="ta" rows="2" maxlength="400">'+esc(e?e.c:'')+'</textarea>'+
   '<button style="width:100%;margin-top:8px" onclick="saveReflect()">'+(e?'আবার সেভ করুন':'সেভ করুন')+'</button></div>';
  var past=Object.keys(D.reflect).sort().reverse().filter(function(k){return k!==wk}).slice(0,6);
  if(past.length)h+='<div class="card"><h2>আগের সপ্তাহগুলো</h2>'+past.map(function(k){var r=D.reflect[k];return '<details class="dgt"><summary>'+rfDate(k)+' – '+rfDate(addDays(k,6))+' '+(r.mood?MOODS[r.mood-1][0]:'')+'</summary>'+(r.a?'<div class="rfq">ভালো: '+eu(r.a)+'</div>':'')+(r.b?'<div class="rfq">আটকে: '+eu(r.b)+'</div>':'')+(r.c?'<div class="rfq">বদলাব: '+eu(r.c)+'</div>':'')+'<button class="lnk" onclick="rfOpen(\''+k+'\')">দেখুন ও বদলান</button></details>'}).join('')+'</div>';
  b.innerHTML=h;
}
function rfOpen(k){rfWeek=k;rfMood=0;renderReflect();var p=pb('pgReflect');if(p)p.scrollTop=0}
PAGE_R.pgReflect=function(){rfMood=0;rfWeek=needsReflect()||weekStart();var e=D.reflect[rfWeek];rfMood=e?e.mood||0:0;renderReflect()};

// ---------- সবার র‍্যাংক ----------
var RK={tab:'week',data:null,err:'',menu:null,busy:false,scope:'all'};
async function loadRank(tab){
  if(tab)RK.tab=tab;
  try{RK.data=await api('/api/rank?tab='+RK.tab+(RK.scope==='cls'?'&scope=cls':''));RK.err='';if(RK.tab==='week')RK.menu=RK.data.me}catch(e){RK.err=e.message||'লোড করা যায়নি'}
  if($('pgRank')&&$('pgRank').classList.contains('on'))renderRank();
  renderMore();
}
function rkTab(t){RK.tab=t;RK.data=null;renderRank();loadRank()}
async function rkJoin(on){
  var n=$('rkNick');
  try{await api('/api/rank/join',{on:on,nick:n?n.value:''});toast(on?'তালিকায় তোমার নাম দেখানো হবে':'তোমার নাম লুকানো হয়েছে');RK.data=null;renderRank();loadRank()}catch(e){toast(e.message)}
}
function rkVal(v){return RK.tab==='streak'?bn(v)+' দিন':fmt(v)}
function rkRow(r,mx){
  var m=['🥇','🥈','🥉'][r.rank-1]||bn(r.rank);
  return '<div class="lbr'+(r.me?' me':'')+(r.hidden?' hid':'')+'"><span class="lbn">'+m+'</span><div class="lbm"><div class="lbt"><b>'+(r.hidden?'একজন শিক্ষার্থী':eu(r.name))+(r.me?' (আপনি)':'')+'</b><span>'+rkVal(r.v)+'</span></div>'+bar(pct(r.v,mx))+'</div></div>';
}
function renderRank(){
  var b=pb('pgRank'),d=RK.data;
  if(!d){b.innerHTML='<div class="card"><div class="mute">'+(RK.err?eu(RK.err):'লোড হচ্ছে...')+'</div>'+(RK.err?'<button class="plain" style="margin-top:8px" onclick="loadRank()">আবার চেষ্টা করুন</button>':'')+'</div>';return}
  var me=d.me,h='',mx=Math.max(1,d.top.length?d.top[0].v:1);
  h+='<div class="card rkme">'+(me.rank?'<div class="mute">'+(d.scope==='cls'?'তোমার শ্রেণির মধ্যে তোমার অবস্থান':'সব ব্যবহারকারীর মধ্যে তোমার অবস্থান')+'</div><div class="rkn">#'+bn(me.rank)+'<small> / '+bn(d.total)+' জন ব্যবহারকারী</small></div><div class="mute">'+(d.total>1?'সেরা '+bn(Math.max(1,Math.ceil(me.rank/d.total*100)))+'%-এর মধ্যে, ':'')+rkVal(me.v)+'</div>':'<div class="mute">এই তালিকায় এখনো তোমার কোনো হিসাব নেই। পড়া শুরু করলেই র‍্যাংক চলে আসবে।</div>')+'</div>';
  if(d.cls)h+='<div class="seg3" style="grid-template-columns:repeat(2,1fr)"><button class="'+(RK.scope!=='cls'?'on':'')+'" onclick="rkScope(\'all\')">সবার মধ্যে</button><button class="'+(RK.scope==='cls'?'on':'')+'" onclick="rkScope(\'cls\')">আমার শ্রেণি</button></div>';
  h+='<div class="seg3" style="grid-template-columns:repeat(4,1fr)"><button class="'+(RK.tab==='week'?'on':'')+'" onclick="rkTab(\'week\')">৭ দিন</button><button class="'+(RK.tab==='month'?'on':'')+'" onclick="rkTab(\'month\')">৩০ দিন</button><button class="'+(RK.tab==='streak'?'on':'')+'" onclick="rkTab(\'streak\')">স্ট্রিক</button><button class="'+(RK.tab==='today'?'on':'')+'" onclick="rkTab(\'today\')">আজ</button></div>';
  h+='<div class="card"><div class="lb">'+(d.top.length?d.top.map(function(r){return rkRow(r,mx)}).join(''):'<div class="mute">এখনো কেউ এই তালিকায় নেই।</div>')+
   (d.near.length?'<div class="rkdots">⋯</div>'+d.near.map(function(r){return rkRow(r,mx)}).join(''):'')+'</div></div>';
  if(!me.pub)h+='<div class="card"><h2>নাম দেখিয়ে অংশ নাও</h2><div class="mute">এখন সবাই তোমার অবস্থান ও সময় দেখে, কিন্তু নাম দেখে না, শুধু "একজন শিক্ষার্থী"। চাইলে নিজের পছন্দের একটি নাম দিয়ে তালিকায় দেখা দিতে পারো। এতে শুধু এই নাম ও পড়ার সময় সবাই দেখবে।</div><input id="rkNick" maxlength="20" value="'+ea(me.defNick||'')+'" aria-label="দেখানোর নাম"><button style="width:100%;margin-top:6px" onclick="rkJoin(true)">নাম দেখিয়ে অংশ নিন</button></div>';
  else h+='<div class="card"><h2>তোমার দেখানো নাম</h2><input id="rkNick" maxlength="20" value="'+ea(me.nick||'')+'" aria-label="দেখানোর নাম"><div class="row" style="gap:8px;margin-top:6px"><button class="plain" onclick="rkJoin(false)">নাম লুকিয়ে ফেলুন</button><button onclick="rkJoin(true)">নাম বদলান</button></div></div>';
  h+='<button class="plain" style="margin-top:4px" onclick="RK.data=null;renderRank();loadRank()">নতুন করে দেখুন</button>';
  b.innerHTML=h;
}
PAGE_R.pgRank=function(){renderRank();loadRank()};

// ---------- স্টাডি রুম ----------
var RM={list:null,code:null,data:null,err:'',at:0,beatT:null,poll:null};
function clock(s){s=Math.max(0,Math.floor(s));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60,p=function(n){return String(n).padStart(2,'0')};return bn(p(h)+':'+p(m)+':'+p(x))}
async function loadRooms(){
  try{var j=await api('/api/room');RM.list=j.rooms;RM.err=''}catch(e){RM.err=e.message||'লোড করা যায়নি'}
  if(RM.list&&RM.list.length)startBeat();
  if($('pgRoom')&&$('pgRoom').classList.contains('on')&&!RM.code)renderRoom();
  renderMore();
}
async function loadRoomData(){
  if(!RM.code)return;
  try{RM.data=await api('/api/room/'+encodeURIComponent(RM.code));RM.at=Date.now();RM.err=''}
  catch(e){RM.err=e.message||'লোড করা যায়নি';if(/পাওয়া/.test(RM.err)){RM.code=null;RM.data=null;loadRooms()}}
  if($('pgRoom')&&$('pgRoom').classList.contains('on'))renderRoom();
}
function roomState(){var i=D.timer?tinfo():null;return i&&i.phase!=='break'?'study':'idle'}
function roomBeat(){
  if(!RM.list||!RM.list.length)return;
  api('/api/room/beat',{state:roomState(),since:D.timer?D.timer.start:0}).catch(function(){});
}
function startBeat(){if(RM.beatT)return;RM.beatT=setInterval(roomBeat,30000);roomBeat()}
async function roomCreate(){
  var n=$('rmName').value.trim();if(!n){toast('রুমের একটি নাম দিন');return}
  try{var j=await api('/api/room/create',{name:n});toast('রুম তৈরি হয়েছে');await loadRooms();openRoomView(j.code)}catch(e){toast(e.message)}
}
async function roomJoin(){
  var c=$('rmCode').value.trim();if(!c)return;
  try{var j=await api('/api/room/join',{code:c});toast('রুমে যোগ দিয়েছ');await loadRooms();openRoomView(j.code)}catch(e){toast(e.message)}
}
function openRoomView(code){RM.code=code;RM.data=null;renderRoom();loadRoomData()}
function roomBack(){RM.code=null;RM.data=null;renderRoom();loadRooms()}
async function roomLeave(){
  if(!confirm('এই রুম ছেড়ে যাবে?'))return;
  try{await api('/api/room/leave',{code:RM.code});RM.code=null;RM.data=null;await loadRooms();renderRoom()}catch(e){toast(e.message)}
}
function roomInvite(){
  if(!RM.data)return;var t='StudyTrack-এ আমাদের স্টাডি রুমে যোগ দাও! রুমের কোড: '+RM.data.code+'। অ্যাপ: '+location.origin;
  if(navigator.share)navigator.share({text:t}).catch(function(){});else frCopy(t,'আমন্ত্রণ কপি হয়েছে');
}
function renderRoom(){
  var b=pb('pgRoom'),h='';
  if(RM.code){
    var d=RM.data;
    h+='<button class="ghost" onclick="roomBack()">‹ সব রুম</button>';
    if(!d){b.innerHTML=h+'<div class="card"><div class="mute">'+(RM.err?eu(RM.err):'লোড হচ্ছে...')+'</div></div>';return}
    var st=d.members.filter(function(m){return m.state==='study'}).length;
    h+='<div class="card frcode"><div class="mute">'+eu(d.name)+'</div><div class="frc">'+d.code+'</div><div class="row" style="gap:8px"><button class="plain" onclick="frCopy(\''+d.code+'\',\'কোড কপি হয়েছে\')">কপি</button><button onclick="roomInvite()">বন্ধুকে ডাকুন</button></div></div>';
    h+='<div class="card"><h2>'+(st?'এখন '+bn(st)+' জন পড়ছে':'এখন কেউ পড়ছে না')+'</h2>'+d.members.map(function(m){
      return '<div class="rmr"><span class="rdot '+m.state+'" aria-hidden="true"></span><div class="rmn"><b>'+eu(m.name)+(m.me?' (আপনি)':'')+'</b><div class="mute">'+(m.state==='study'?'পড়ছে <b class="rlive" data-s="'+m.live+'">'+clock(m.live)+'</b>':m.state==='online'?'অ্যাপে আছে':'অফলাইন')+'</div></div><div class="rmt"><b class="rtd" data-s="'+m.today+'" data-st="'+(m.state==='study'?1:0)+'">'+fmt(m.today)+'</b><span class="mute">আজ</span></div></div>'}).join('')+'</div>';
    h+='<div class="mute" style="text-align:center;margin:4px 0 10px">তালিকা প্রতি কয়েক সেকেন্ডে নিজে হালনাগাদ হয়। টাইমার চালালে বন্ধুরা তোমাকে "পড়ছে" দেখবে।</div>';
    h+='<button class="outline" onclick="roomLeave()">রুম ছেড়ে যান</button>';
    b.innerHTML=h;return;
  }
  if(!RM.list){b.innerHTML='<div class="card"><div class="mute">'+(RM.err?eu(RM.err):'লোড হচ্ছে...')+'</div>'+(RM.err?'<button class="plain" style="margin-top:8px" onclick="loadRooms()">আবার চেষ্টা করুন</button>':'')+'</div>';return}
  h+='<div class="card"><h2>আমার রুমগুলো</h2>'+(RM.list.length?RM.list.map(function(r){return '<button class="item rmbtn" onclick="openRoomView(\''+r.code+'\')"><span><b>'+eu(r.name)+'</b><div class="mute">'+bn(r.n)+' জন সদস্য</div></span><span class="pill'+(r.studying?' ok':'')+'">'+(r.studying?bn(r.studying)+' জন পড়ছে':'কেউ পড়ছে না')+'</span></button>'}).join(''):'<div class="mute">এখনো কোনো রুমে নেই। নিচে নতুন রুম বানাও বা বন্ধুর কোড দিয়ে যোগ দাও।</div>')+'</div>';
  h+='<div class="card"><h2>নতুন রুম বানাও</h2><div class="row" style="gap:8px"><input id="rmName" maxlength="30" placeholder="রুমের নাম, যেমন: এইচএসসি ব্যাচ" aria-label="রুমের নাম"><button onclick="roomCreate()" style="margin:4px 0">বানাও</button></div></div>';
  h+='<div class="card"><h2>কোড দিয়ে যোগ দাও</h2><div class="row" style="gap:8px"><input id="rmCode" maxlength="8" placeholder="রুমের কোড" autocapitalize="characters" style="text-transform:uppercase" aria-label="রুমের কোড"><button onclick="roomJoin()" style="margin:4px 0">যোগ</button></div></div>';
  h+='<div class="mute" style="text-align:center">রুমে শুধু যারা কোড জানে তারাই ঢুকতে পারে। সদস্যরা একে অপরের নাম, এখন পড়ছে কিনা আর আজকের পড়ার সময় দেখে। বিষয় বা নোট কখনো দেখে না।</div>';
  b.innerHTML=h;
}
PAGE_R.pgRoom=function(){RM.code=null;RM.data=null;renderRoom();loadRooms()};
function roomsInit(){
  api('/api/room').then(function(j){RM.list=j.rooms;if(RM.list.length)startBeat();renderMore()}).catch(function(){});
  RM.poll=setInterval(function(){
    var pg=$('pgRoom');if(!pg||!pg.classList.contains('on')||document.visibilityState==='hidden')return;
    if(RM.code)loadRoomData();else loadRooms();
  },15000);
  setInterval(function(){
    var pg=$('pgRoom');if(!pg||!pg.classList.contains('on')||!RM.data)return;
    var el=(Date.now()-RM.at)/1000;
    pg.querySelectorAll('.rlive').forEach(function(e){e.textContent=clock(+e.dataset.s+el)});
    pg.querySelectorAll('.rtd').forEach(function(e){if(e.dataset.st==='1')e.textContent=fmt(Math.floor(+e.dataset.s+el))});
  },1000);
}

// ---------- মেনুতে নতুন জিনিস ----------
Object.assign(IC,{
 chal:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 rev:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
 goal:'<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.8 6.4 20l1.3-6.2L3 9.5l6.3-.7z"/>',
 refl:'<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h8M8 13h5"/>',
 score:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 habit:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
 rank:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
 room:'<circle cx="12" cy="7" r="3"/><circle cx="5" cy="9" r="2.2"/><circle cx="19" cy="9" r="2.2"/><path d="M6.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M1.5 17c0-2.2 1.6-3.8 3.5-3.8M22.5 17c0-2.2-1.6-3.8-3.5-3.8"/>',
 phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 3l18 18"/>'
});
function grp(name){return MENU.filter(function(g){return g.g===name})[0]}
function addAfter(name,afterId,item){var g=grp(name),i=-1;g.items.forEach(function(x,j){if(x.id===afterId)i=j});g.items.splice(i+1,0,item)}
MENU.unshift({g:'আজকের কাজ',items:[
 {id:'chal',t:'দৈনিক চ্যালেঞ্জ',ic:'chal',go:"openPage('pgChal')",sub:function(){var L=chalToday(),dn=L.filter(function(c){return c.done}).length;return bn(dn)+'/'+bn(L.length)+' শেষ, স্তর '+bn(chalLevel(chalXp()).l)}},
 {id:'revm',t:'পরীক্ষার রিভিশন মোড',ic:'rev',go:"openPage('pgRevM')",warn:function(){return revActive().length>0},sub:function(){var a=revActive();return a.length?bn(a.length)+'টি পরীক্ষা ৭ দিনের মধ্যে, মোড চালু':'পরীক্ষার ৭ দিন আগে থেকে চালু হয়'}},
 {id:'goal',t:'লক্ষ্য ও প্রেরণা',ic:'goal',go:"openPage('pgGoal')",sub:function(){var d=D.dream;if(d&&d.title){var l=d.date?daysLeft(d.date):null;return d.title+(l!==null&&l>=0?', '+bn(l)+' দিন বাকি':'')}return 'কেন পড়ছ তা লিখে রাখো'}}]});
addAfter('পড়া ও পরিকল্পনা','syl',{id:'refl',t:'সাপ্তাহিক মূল্যায়ন',ic:'refl',go:"openPage('pgReflect')",warn:function(){return !!needsReflect()},sub:function(){return needsReflect()?'এই সপ্তাহের মূল্যায়ন বাকি':'সপ্তাহের শেষে নিজেকে যাচাই করো'}});
addAfter('মনোযোগ','foc',{id:'phone',t:'ফোন-মুক্ত মোড',ic:'phone',go:"openPage('pgPhone')",sub:function(){return S().phoneFree?'চালু, অ্যাপ ছাড়লে গোনা হবে':'বন্ধ, চালু করলে ফোকাস স্কোর পাবে'}});
addAfter('হিসাব ও সঙ্গী','rep',{id:'score',t:'নম্বর বিশ্লেষণ',ic:'score',go:"openPage('pgScore')",sub:function(){var r=scoreRows();return r.length?'গড় '+bn(Math.round(avgP(r)))+'%, '+bn(r.length)+'টি ফলাফল':'মডেল টেস্টের নম্বর যোগ করো'}});
addAfter('হিসাব ও সঙ্গী','score',{id:'habit',t:'পড়ার অভ্যাস',ic:'habit',go:"openPage('pgHabit')",sub:function(){return 'তোমার পড়ার ধরন ও পরামর্শ'}});
addAfter('হিসাব ও সঙ্গী','bdg',{id:'rank',t:'সবার র‍্যাংক',ic:'rank',go:"openPage('pgRank')",sub:function(){return RK.menu&&RK.menu.rank?'তোমার অবস্থান #'+bn(RK.menu.rank):'সব ব্যবহারকারীর মধ্যে তোমার অবস্থান'}});
addAfter('হিসাব ও সঙ্গী','fr',{id:'room',t:'স্টাডি রুম',ic:'room',go:"openPage('pgRoom')",sub:function(){if(RM.list&&RM.list.length){var s=RM.list.reduce(function(a,r){return a+r.studying},0);return bn(RM.list.length)+'টি রুম, এখন '+bn(s)+' জন পড়ছে'}return 'বন্ধুদের সাথে একসাথে পড়ো'}});
IC.tour='<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>';
addAfter('হিসাব ও সঙ্গী','room',{id:'tour',t:'অ্যাপ ট্যুর',ic:'tour',go:"location.href='/tour.html'",sub:function(){return 'অ্যাপের সব ফিচারের পরিচিতি আবার দেখো'}});
var _buildMenu3=buildMenu;
buildMenu=function(){_buildMenu3();var m=$('menuBody');if(m)m.insertAdjacentHTML('afterbegin','<div id="menuTop"></div>');renderMenuTop()};
// অ্যাডমিন বক্সের বিশেষ নকশা: ঘোরা আলোর ধার, ঝলক, জ্বলজ্বলে আইকন
(function(){
  var st=document.createElement('style');
  st.textContent=
  '@property --adang{syntax:"<angle>";inherits:false;initial-value:0deg}'+
  '.mi.mi-admin{position:relative;overflow:hidden;isolation:isolate;border:2px solid transparent;color:#fff;'+
   'background:linear-gradient(135deg,#071a5e,#0f3290 55%,#0a2470) padding-box,conic-gradient(from var(--adang),#27d3ff,#f5b82e,#8a5cff,#27d3ff) border-box;'+
   'animation:adSpin 4.5s linear infinite,adGlow 2.8s ease-in-out infinite;margin:14px 0}'+
  '.mi.mi-admin::before{content:"";position:absolute;top:-30%;bottom:-30%;left:-40%;width:28%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent);transform:skewX(-20deg);animation:adShine 3.6s ease-in-out infinite;z-index:1;pointer-events:none}'+
  '.mi.mi-admin::after{content:"মালিক";position:absolute;top:0;right:0;font-size:11px;font-weight:700;letter-spacing:.3px;color:#2b1a00;background:linear-gradient(90deg,#f5b82e,#ffd86b);padding:2px 12px 3px;border-radius:0 12px 0 12px;box-shadow:0 0 12px rgba(245,184,46,.8);z-index:2}'+
  '.mi.mi-admin .ic{position:relative;z-index:2;background:linear-gradient(135deg,#1558ff,#27d3ff);box-shadow:0 0 18px 2px rgba(39,211,255,.8);animation:adBob 3s ease-in-out infinite}'+
  '.mi.mi-admin .ic svg{stroke:#fff}'+
  '.mi.mi-admin .t{position:relative;z-index:2}'+
  '.mi.mi-admin .t b{color:#fff;text-shadow:0 0 14px rgba(39,211,255,.8)}'+
  '.mi.mi-admin .t span{color:#bcd6ff}.mi.mi-admin .ar{position:relative;z-index:2;color:#ffd86b;animation:adArr 1.4s ease-in-out infinite}'+
  '@keyframes adSpin{to{--adang:360deg}}'+
  '@keyframes adGlow{0%,100%{box-shadow:0 0 14px rgba(39,211,255,.45),0 0 30px rgba(245,184,46,.18)}50%{box-shadow:0 0 26px rgba(39,211,255,.8),0 0 54px rgba(245,184,46,.4)}}'+
  '@keyframes adShine{0%,55%{left:-40%}100%{left:130%}}'+
  '@keyframes adBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}'+
  '@keyframes adArr{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}'+
  '@media (prefers-reduced-motion:reduce){.mi.mi-admin,.mi.mi-admin::before,.mi.mi-admin .ic,.mi.mi-admin .ar{animation:none}}';
  document.head.appendChild(st);
})();
var _buildMenuAd=buildMenu;
buildMenu=function(){_buildMenuAd();var b=document.querySelector('#menuBody .mi[onclick*="admin.html"]');if(b)b.classList.add('mi-admin')};
function renderMenuTop(){
  var e=$('menuTop');if(!e)return;
  var L=S().chalOn===false?[]:chalToday(),dn=L.filter(function(c){return c.done}).length;
  e.innerHTML='<div class="mtop"><div class="mq">'+quoteOfDay()+'</div>'+(L.length?'<button class="mch" onclick="openPage(\'pgChal\')">'+ring3(dn,L.length)+'<span><b>আজকের চ্যালেঞ্জ</b><small>'+bn(dn)+'/'+bn(L.length)+' শেষ</small></span></button>':'')+'</div>';
}
var _renderMore3=renderMore;
renderMore=function(){
  _renderMore3();renderMenuTop();
  MENU.forEach(function(g){g.items.forEach(function(it){if(!it.warn)return;var e=$('mi_'+it.id),b=e&&e.closest('.mi');if(b){var on=false;try{on=it.warn()}catch(x){}b.classList.toggle('attn',on)}})});
};

// ---------- সেটিংসে নতুন অংশ ----------
function extendSettings3(){
  var db=document.querySelector('#dSet .db'),hs=db.querySelectorAll('h3'),anchor=null;
  for(var i=0;i<hs.length;i++){if(hs[i].textContent.indexOf('অ্যাপ ও ডেটা')>=0)anchor=hs[i]}
  var sw=PAL.map(function(p){return '<button type="button" class="swa" data-acc="'+p.id+'" style="background:'+p.c+'" title="'+p.n+'" aria-label="'+p.n+'" onclick="setAccent(\''+p.id+'\')"></button>'}).join('');
  var html='<h3>চেহারা ও লেখা</h3><div class="card"><div class="mute" style="margin-bottom:6px">অ্যাপের মূল রঙ</div><div class="swas">'+sw+'</div>'+
   '<label class="swrow"><span class="l">গাঢ় মোডে খাঁটি কালো (AMOLED)<div class="mute">ডার্ক থিম চালু থাকলে কাজ করে, ব্যাটারি বাঁচায়</div></span><span class="sw"><input type="checkbox" data-s="amoled"><i></i></span></label>'+
   '<div class="swrow"><label class="l" for="sFS">লেখার আকার</label><select id="sFS" data-s="fscale" data-num="1"><option value="90">ছোট</option><option value="100">স্বাভাবিক</option><option value="115">বড়</option><option value="130">অনেক বড়</option></select></div></div>'+
   '<h3>মনোযোগ ও চ্যালেঞ্জ</h3><div class="card">'+
   '<label class="swrow"><span class="l">ফোন-মুক্ত মোড<div class="mute">টাইমার চলার সময় অ্যাপ ছাড়লে গোনা হবে</div></span><span class="sw"><input type="checkbox" data-s="phoneFree"><i></i></span></label>'+
   '<label class="swrow"><span class="l">পড়ার সময় স্ক্রিন জাগিয়ে রাখো</span><span class="sw"><input type="checkbox" data-s="keepAwake"><i></i></span></label>'+
   '<label class="swrow"><span class="l">দৈনিক চ্যালেঞ্জ দেখাও</span><span class="sw"><input type="checkbox" data-s="chalOn"><i></i></span></label></div>';
  anchor.insertAdjacentHTML('beforebegin',html);
  db.querySelectorAll('[data-s]').forEach(function(el){
    if(['amoled','fscale','phoneFree','keepAwake','chalOn'].indexOf(el.dataset.s)>=0&&!el.__b3){el.__b3=1;bindS(el);
      if(el.dataset.s==='amoled'||el.dataset.s==='fscale')el.addEventListener('change',applyLook);
      if(el.dataset.s==='chalOn'||el.dataset.s==='phoneFree')el.addEventListener('change',function(){renderMore()});
      if(el.dataset.s==='keepAwake')el.addEventListener('change',function(){if(el.checked)pfLock();else pfUnlock()})}
  });
}

// ---------- পেজ তৈরি ও চালু ----------
function buildPages3(){
  mkPage('pgChal','দৈনিক চ্যালেঞ্জ',renderChal);
  mkPage('pgRevM','পরীক্ষার রিভিশন মোড',renderRevMode);
  mkPage('pgGoal','লক্ষ্য ও প্রেরণা',renderGoal);
  mkPage('pgReflect','সাপ্তাহিক মূল্যায়ন',PAGE_R.pgReflect);
  mkPage('pgPhone','ফোন-মুক্ত মোড',renderPhone);
  mkPage('pgScore','নম্বর বিশ্লেষণ',renderScore);
  mkPage('pgHabit','পড়ার অভ্যাস',renderHabit);
  mkPage('pgRank','সবার র‍্যাংক',PAGE_R.pgRank);
  mkPage('pgRoom','স্টাডি রুম',PAGE_R.pgRoom);
}
var _onStart3=onStart;
onStart=function(){
  try{
    if(!localStorage.getItem('st-tour-done')){
      var emp=!(D.subjects&&D.subjects.length)&&!(D.sessions&&D.sessions.length)&&!(D.exams&&D.exams.length);
      if(!emp)localStorage.setItem('st-tour-done','1');
      else if(!sessionStorage.getItem('st-tour-asked')){sessionStorage.setItem('st-tour-asked','1');location.href='/tour.html';return}
    }
  }catch(e){}
  _onStart3();buildPages3();extendSettings3();pfRestore();roomsInit();
  loadRank();
  try{chalSync(true)}catch(e){}
  renderMore();
  adminCheck();
};
// মালিকের জন্য অ্যাডমিন বক্সের মেনু (শুধু অ্যাডমিন হলে দেখা যায়)
IC.admin='<path d="M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>';
function adminCheck(){
  try{
    fetch('/api/admin/me',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(j){
      if(!j||!j.admin)return;
      var g=grp('হিসাব ও সঙ্গী');
      if(!g.items.some(function(x){return x.id==='admin'}))
        addAfter('হিসাব ও সঙ্গী','tour',{id:'admin',t:'অ্যাডমিন বক্স',ic:'admin',go:"location.href='/admin.html'",sub:function(){return 'ব্যবহারকারী, সারসংক্ষেপ ও ব্যবস্থাপনা'}});
      try{buildMenu();renderMore()}catch(e){}
    }).catch(function(){});
  }catch(e){}
}
// চালু করা
if(window.boot)boot();
