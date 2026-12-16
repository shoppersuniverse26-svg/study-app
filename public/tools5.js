// StudyTrack: নোটে ছবি ও ভয়েস, সাহায্য বোতাম ও পাতা, মতামত ও সাহায্য মেনু, গোপনীয়তা নীতির পাতা
// এই ফাইল tools4.js-এর পরে চলে।
(function(){
'use strict';

var HELP_EMAIL='riad.hasa751@gmail.com', HELP_TG='Riadhasan2025';
var MAX_ATT=6, MAX_REC=90;

/* ====================== ১. নোটে ছবি ও ভয়েস ====================== */
var urlCache={};          // মিডিয়া id -> Promise<blob url>
var rec=null;             // চলমান রেকর্ডিং
var busyUp=0;             // কয়টি আপলোড চলছে

function noteById(id){return findNote(id)}
function curN(){return curNote?findNote(curNote):null}

function mediaUrl(id){
  if(urlCache[id])return urlCache[id];
  urlCache[id]=fetch('/api/media/'+encodeURIComponent(id),{credentials:'same-origin'}).then(function(r){
    if(!r.ok)throw new Error('load');return r.blob();
  }).then(function(b){return URL.createObjectURL(b)});
  urlCache[id].catch(function(){delete urlCache[id]});
  return urlCache[id];
}
function mediaDel(id){
  delete urlCache[id];
  try{fetch('/api/media/'+encodeURIComponent(id),{method:'DELETE',credentials:'same-origin'}).catch(function(){})}catch(e){}
}
function mediaUp(kind,mime,b64,dur){
  return fetch('/api/media',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:kind,mime:mime,data:b64,dur:dur||0})})
    .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.error||'আপলোড হয়নি');return j})});
}
function blobB64(blob){
  return new Promise(function(res,rej){var f=new FileReader();f.onload=function(){res(String(f.result).split(',')[1]||'')};f.onerror=function(){rej(new Error('ফাইল পড়া যায়নি'))};f.readAsDataURL(blob)});
}
function addAtt(noteId,a){
  var n=noteById(noteId);if(!n)return false;
  n.att=n.att||[];n.att.push(a);n.ts=Date.now();save();
  if(curNote===noteId)renderAtt();
  return true;
}
function setBusy(on){busyUp+=on?1:-1;var e=$('attBusy');if(e)e.style.display=busyUp>0?'flex':'none'}

/* --- ছবি --- */
function loadImg(file){
  if(window.createImageBitmap){
    return createImageBitmap(file,{imageOrientation:'from-image'}).catch(function(){return viaImg(file)});
  }
  return viaImg(file);
}
function viaImg(file){
  return new Promise(function(res,rej){var u=URL.createObjectURL(file),i=new Image();i.onload=function(){URL.revokeObjectURL(u);res(i)};i.onerror=function(){URL.revokeObjectURL(u);rej(new Error('ছবিটি খোলা যায়নি'))};i.src=u});
}
function shrink(img,maxDim,q){
  var w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,k=Math.min(1,maxDim/Math.max(w,h));
  var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
  var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  return new Promise(function(res,rej){c.toBlob(function(b){b?res(b):rej(new Error('ছবি ছোট করা যায়নি'))},'image/jpeg',q)});
}
function pickPhoto(){
  var n=curN();if(!n)return;
  if((n.att||[]).length>=MAX_ATT){toast('একটি নোটে সর্বোচ্চ '+bn(MAX_ATT)+'টি ছবি বা ভয়েস রাখা যায়');return}
  $('attFile').value='';$('attFile').click();
}
function onPhoto(inp){
  var f=inp.files&&inp.files[0];if(!f)return;
  var nid=curNote;if(!nid)return;
  if(!/^image\//.test(f.type)){toast('শুধু ছবি বাছাই করো');return}
  setBusy(true);
  loadImg(f).then(function(img){
    return shrink(img,1280,.72).then(function(b){return b.size>600*1024?shrink(img,1000,.55):b});
  }).then(function(b){
    if(b.size>680*1024)throw new Error('ছবিটি বেশি বড়, অন্য ছবি বাছাই করো');
    return blobB64(b).then(function(s){return mediaUp('photo','image/jpeg',s,0)});
  }).then(function(j){
    if(!addAtt(nid,{id:j.id,k:'p'})){mediaDel(j.id)}else toast('ছবি যোগ হয়েছে');
  }).catch(function(e){toast(e.message||'ছবি যোগ করা যায়নি')}).then(function(){setBusy(false)});
}

/* --- ভয়েস --- */
function recMime(){
  if(!window.MediaRecorder)return '';
  var c=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'];
  for(var i=0;i<c.length;i++){try{if(MediaRecorder.isTypeSupported(c[i]))return c[i]}catch(e){}}
  return '';
}
function fmtT(s){s=Math.max(0,Math.round(s));var m=Math.floor(s/60),r=s%60;return bn(m)+':'+bn(r<10?'0'+r:r)}
function startRec(){
  var n=curN();if(!n)return;
  if(rec)return;
  if((n.att||[]).length>=MAX_ATT){toast('একটি নোটে সর্বোচ্চ '+bn(MAX_ATT)+'টি ছবি বা ভয়েস রাখা যায়');return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){toast('এই ফোন বা ব্রাউজারে ভয়েস রেকর্ড চলে না');return}
  var mime=recMime();
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(function(stream){
    var mr;try{mr=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:24000}:{audioBitsPerSecond:24000})}catch(e){try{mr=new MediaRecorder(stream)}catch(e2){stream.getTracks().forEach(function(t){t.stop()});toast('রেকর্ড শুরু করা যায়নি');return}}
    rec={mr:mr,stream:stream,chunks:[],t0:Date.now(),nid:curNote,cancel:false,mime:mr.mimeType||mime||'audio/webm',timer:null};
    mr.ondataavailable=function(e){if(e.data&&e.data.size)rec&&rec.chunks.push(e.data)};
    mr.onstop=function(){finishRec()};
    mr.start(1000);
    rec.timer=setInterval(tickRec,250);
    drawRec();
  }).catch(function(e){
    toast(e&&e.name==='NotAllowedError'?'মাইক্রোফোনের অনুমতি দাও, তারপর আবার চেষ্টা করো':'মাইক্রোফোন পাওয়া যায়নি');
  });
}
function tickRec(){
  if(!rec)return;
  var s=(Date.now()-rec.t0)/1000;
  var e=$('recT');if(e)e.textContent=fmtT(s)+' / '+fmtT(MAX_REC);
  if(s>=MAX_REC)stopRec(false);
}
function stopRec(cancel){
  if(!rec)return;
  rec.cancel=!!cancel;clearInterval(rec.timer);
  try{if(rec.mr.state!=='inactive')rec.mr.stop();else finishRec()}catch(e){finishRec()}
}
function finishRec(){
  var r=rec;if(!r)return;rec=null;
  try{r.stream.getTracks().forEach(function(t){t.stop()})}catch(e){}
  clearInterval(r.timer);drawRec();
  if(r.cancel||!r.chunks.length)return;
  var dur=Math.round((Date.now()-r.t0)/1000);
  if(dur<1){toast('রেকর্ড খুব ছোট হয়েছে');return}
  var blob=new Blob(r.chunks,{type:r.mime});
  if(blob.size>1250*1024){toast('রেকর্ড বেশি বড়, ছোট করে আবার করো');return}
  setBusy(true);
  blobB64(blob).then(function(s){return mediaUp('voice',r.mime.split(';')[0],s,dur)}).then(function(j){
    if(!addAtt(r.nid,{id:j.id,k:'v',dur:dur})){mediaDel(j.id)}else toast('ভয়েস যোগ হয়েছে');
  }).catch(function(e){toast(e.message||'ভয়েস যোগ করা যায়নি')}).then(function(){setBusy(false)});
}
function drawRec(){
  var p=$('recPanel');if(!p)return;
  if(rec){
    p.style.display='flex';
    p.innerHTML='<span class="recDot"></span><b id="recT">'+fmtT(0)+' / '+fmtT(MAX_REC)+'</b><button class="recB ok" onclick="recStop()">রাখো</button><button class="recB" onclick="recCancel()">বাতিল</button>';
  }else{p.style.display='none';p.innerHTML=''}
  var b=$('attBar');if(b)b.style.display=rec?'none':'flex';
}
window.recStop=function(){stopRec(false)};
window.recCancel=function(){stopRec(true)};

/* --- তালিকা ও বড় করে দেখা --- */
function renderAtt(){
  var box=$('attList');if(!box)return;
  var n=curN(),a=n&&n.att?n.att:[];
  if(!a.length){box.innerHTML='';return}
  box.innerHTML=a.map(function(x,i){
    if(x.k==='p')return '<div class="att ph" data-i="'+i+'"><button class="attImg" onclick="attOpen('+i+')" aria-label="ছবি বড় করো"><span class="attLoad">…</span></button><button class="attX" onclick="attDel('+i+')" aria-label="ছবিটি মুছো">×</button></div>';
    return '<div class="att vo" data-i="'+i+'"><span class="attIc"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></span><div class="attA"><div class="attT">ভয়েস নোট · '+fmtT(x.dur||0)+'</div><audio controls preload="none"></audio></div><button class="attX" onclick="attDel('+i+')" aria-label="ভয়েসটি মুছো">×</button></div>';
  }).join('');
  a.forEach(function(x,i){
    var el=box.querySelector('[data-i="'+i+'"]');if(!el)return;
    mediaUrl(x.id).then(function(u){
      if(x.k==='p'){var b=el.querySelector('.attImg');b.style.backgroundImage='url("'+u+'")';b.innerHTML=''}
      else{var au=el.querySelector('audio');au.src=u}
    }).catch(function(){
      var b=el.querySelector('.attImg')||el.querySelector('.attA');
      if(b)b.insertAdjacentHTML('beforeend','<button class="attRe" onclick="renderAttNow()">লোড হয়নি, আবার চেষ্টা</button>');
    });
  });
}
window.renderAttNow=function(){renderAtt()};
window.attDel=function(i){
  var n=curN();if(!n||!n.att||!n.att[i])return;
  if(!confirm(n.att[i].k==='p'?'এই ছবিটি মুছবেন?':'এই ভয়েসটি মুছবেন?'))return;
  var x=n.att.splice(i,1)[0];mediaDel(x.id);n.ts=Date.now();save();renderAtt();
};
window.attOpen=function(i){
  var n=curN();if(!n||!n.att||!n.att[i])return;
  mediaUrl(n.att[i].id).then(function(u){
    var o=document.createElement('div');o.className='lbx';o.innerHTML='<img alt="ছবি"><button aria-label="বন্ধ">×</button>';
    o.querySelector('img').src=u;
    o.onclick=function(){o.remove()};document.body.appendChild(o);
  }).catch(function(){toast('ছবি লোড হয়নি')});
};
window.attPhoto=pickPhoto;window.attPhotoPicked=onPhoto;window.attRec=startRec;

/* --- নোটের পাতায় বসানো --- */
function injectAtt(){
  var ned=document.querySelector('#pgNote .pb.ned');if(!ned||$('attWrap'))return;
  var w=document.createElement('div');w.id='attWrap';
  w.innerHTML='<div id="attList"></div>'+
    '<div id="attBusy" class="attBusy" style="display:none"><span class="attSp"></span>আপলোড হচ্ছে…</div>'+
    '<div id="recPanel" class="recPanel" style="display:none"></div>'+
    '<div id="attBar" class="attBar">'+
      '<button type="button" onclick="attPhoto()"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10.5" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>ছবি যোগ করো</button>'+
      '<button type="button" onclick="attRec()"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>ভয়েস রেকর্ড</button>'+
    '</div>'+
    '<input id="attFile" type="file" accept="image/*" style="display:none" onchange="attPhotoPicked(this)">';
  var st=$('nStat');ned.insertBefore(w,st||null);
}

/* --- মূল ফাংশনে জোড়া --- */
var _openNote=openNote;
openNote=function(id,isNew){injectAtt();_openNote(id,isNew);renderAtt();drawRec()};

var _finishNote=finishNote;
finishNote=function(){
  if(rec)stopRec(true);
  var n=curN();
  if(n&&n.att&&n.att.length&&!n.title.trim()&&!n.body.trim())n.title='ছবি ও ভয়েস নোট';
  _finishNote();
};
var _delNote=delNote;
delNote=function(){
  var n=curN(),id=curNote,ids=n&&n.att?n.att.map(function(a){return a.id}):[];
  _delNote();
  if(id&&!findNote(id))ids.forEach(mediaDel);
};
var _renderNotes=renderNotes;
renderNotes=function(){
  _renderNotes();
  try{
    document.querySelectorAll('#noteList .ncard').forEach(function(c){
      var m=/openNote\('([^']+)'\)/.exec(c.getAttribute('onclick')||'');if(!m)return;
      var n=findNote(m[1]);if(!n||!n.att||!n.att.length)return;
      var p=n.att.filter(function(a){return a.k==='p'}).length,v=n.att.length-p,mt=c.querySelector('.mt');if(!mt)return;
      if(p)mt.insertAdjacentHTML('afterbegin','<span class="pill">ছবি '+bn(p)+'</span>');
      if(v)mt.insertAdjacentHTML('afterbegin','<span class="pill">ভয়েস '+bn(v)+'</span>');
    });
  }catch(e){}
};

/* ====================== ২. সাহায্য বোতাম ও পাতা ====================== */
function copyTxt(t){
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){toast('কপি হয়েছে')}).catch(function(){toast(t)})}
  else toast(t);
}
window.hlpCopy=function(k){copyTxt(k==='m'?HELP_EMAIL:'@'+HELP_TG)};
var FAQ=[
 ['নোটিফিকেশন আসছে না','সেটিংসে নোটিফিকেশন চালু করে "টেস্ট নোটিফিকেশন" চাপো। ফোনের ব্যাটারি সেভার চালু থাকলে বন্ধ অ্যাপের বার্তা আটকে যেতে পারে, তাই এই অ্যাপকে ব্যাটারি সীমা থেকে বাদ দিয়ে দেখো।'],
 ['পাসওয়ার্ড ভুলে গেছি','নিচের ইমেইল বা টেলিগ্রামে জানাও। নতুন পাসওয়ার্ড বানিয়ে দেওয়া হবে, পরে সেটিংস থেকে নিজের পছন্দমতো বদলে নিতে পারবে।'],
 ['ডেটা হারিয়ে গেলে কী করব','সেটিংসে "ডেটা ব্যাকআপ" থেকে ফাইল নামিয়ে রাখো। দরকারে সেই ফাইল থেকে ফেরত আনা যায়। ব্যাকআপে নোটের ছবি ও ভয়েস থাকে না।'],
 ['ফোনে অ্যাপের মতো চালাতে','ব্রাউজারের মেনু থেকে "হোম স্ক্রিনে যোগ করো" বা "Install app" চাপো। তারপর হোম স্ক্রিন থেকে অ্যাপের মতো খুলবে।'],
 ['ছবি বা ভয়েস নোট কীভাবে যোগ করব','"আরও" মেনু থেকে নোট খুলে একটি নোট বানাও। নিচে "ছবি যোগ করো" ও "ভয়েস রেকর্ড" বোতাম পাবে। ভয়েসের জন্য মাইক্রোফোনের অনুমতি দিতে হবে।'],
 ['ভাষা বদলাতে','সেটিংসে ভাষা বাংলা বা English বেছে নাও।']
];
function helpHtml(){
  var faq=FAQ.map(function(f,i){return '<details class="hq"><summary>'+f[0]+'</summary><p>'+f[1]+'</p></details>'}).join('');
  return '<div class="card hHero"><h2>সাহায্য ও যোগাযোগ</h2><div class="mute">কিছু আটকে গেলে বা কিছু জানার থাকলে সরাসরি আমাদের জানাও।</div></div>'+
   '<div class="card hCon">'+
    '<div class="hRow"><a class="hBtn mail" href="mailto:'+HELP_EMAIL+'?subject='+encodeURIComponent('StudyTrack সাহায্য')+'"><span class="hIc"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></svg></span><span class="hT"><b>ইমেইল করো</b><span>'+HELP_EMAIL+'</span></span><span class="hGo">›</span></a><button class="hCp" onclick="hlpCopy(\'m\')" aria-label="ইমেইল কপি করো">কপি</button></div>'+
    '<div class="hRow"><a class="hBtn tg" href="https://t.me/'+HELP_TG+'" target="_blank" rel="noopener"><span class="hIc"><svg viewBox="0 0 24 24"><path d="M21 4 3 11l5.5 2L10 19l3-4 5 4z"/><path d="m8.5 13 9-6"/></svg></span><span class="hT"><b>টেলিগ্রামে লিখো</b><span>@'+HELP_TG+'</span></span><span class="hGo">›</span></a><button class="hCp" onclick="hlpCopy(\'t\')" aria-label="টেলিগ্রাম আইডি কপি করো">কপি</button></div>'+
   '</div>'+
   '<div class="card"><h2>প্রায়ই যা জানতে চাওয়া হয়</h2>'+faq+'</div>'+
   '<div class="card"><button class="hLink" onclick="openPage(\'pgFb\')">মতামত দিন ›</button><button class="hLink" onclick="openPage(\'pgPriv\')">গোপনীয়তা নীতি ›</button></div>';
}
PAGE_R.pgHelp=function(){var b=pb('pgHelp');if(b)b.innerHTML=helpHtml()};
PAGE_R.pgPriv=function(){
  var b=pb('pgPriv');if(!b)return;
  var l=(typeof LANG==='function'&&LANG()==='en')?'en':'bn';
  b.innerHTML='<iframe class="privF" title="গোপনীয়তা নীতি" src="privacy.html?embed=1&lang='+l+'"></iframe>';
};

IC.help='<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8M12 17h.01"/>';
IC.priv='<path d="M12 3 5 6v5c0 4.5 2.8 8 7 10 4.2-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>';

// "মতামত দিন" আগের গ্রুপ থেকে সরিয়ে নতুন "মতামত ও সাহায্য" গ্রুপে
MENU.forEach(function(g){g.items=g.items.filter(function(x){return x.id!=='fb'})});
MENU.push({g:'মতামত ও সাহায্য',items:[
 {id:'fb',t:'মতামত দিন',ic:'fb',go:"openPage('pgFb')",sub:function(){return 'কী কী লাগবে আমাদের জানাও'}},
 {id:'help',t:'সাহায্য ও যোগাযোগ',ic:'help',go:"openPage('pgHelp')",sub:function(){return 'ইমেইল ও টেলিগ্রামে যোগাযোগ'}},
 {id:'priv',t:'গোপনীয়তা নীতি',ic:'priv',go:"openPage('pgPriv')",sub:function(){return 'তোমার তথ্য কীভাবে থাকে'}}
]});

function placeFab(){
  var f=$('helpFab'),nv=document.querySelector('nav');if(!f||!nv)return;
  f.style.bottom=(nv.offsetHeight+12)+'px';
}
function injectFab(){
  if($('helpFab'))return;
  var f=document.createElement('button');f.id='helpFab';f.type='button';f.className='hFab';f.setAttribute('aria-label','সাহায্য');
  f.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="12" width="4" height="7" rx="2"/><rect x="17" y="12" width="4" height="7" rx="2"/><path d="M19 19c0 2-2 3-5 3"/></svg><span class="hPulse"></span>';
  f.onclick=function(){openPage('pgHelp')};
  document.body.appendChild(f);placeFab();
  window.addEventListener('resize',placeFab);window.addEventListener('orientationchange',function(){setTimeout(placeFab,300)});
}

/* ====================== পেজ তৈরি ====================== */
var _onStart5=onStart;
onStart=function(){
  if(!$('pgHelp'))mkPage('pgHelp','সাহায্য ও যোগাযোগ',PAGE_R.pgHelp);
  if(!$('pgPriv'))mkPage('pgPriv','গোপনীয়তা নীতি',PAGE_R.pgPriv);
  injectAtt();injectFab();
  _onStart5();
  setTimeout(placeFab,400);
};

/* ====================== নকশা ====================== */
var st=document.createElement('style');
st.textContent=
/* সাহায্য বোতাম */
'#helpFab.hFab{position:fixed!important;right:14px;bottom:76px;left:auto;top:auto;width:54px;height:54px;border-radius:50%;border:0;z-index:30;display:grid;place-items:center;cursor:pointer;color:#fff;background:linear-gradient(135deg,#1558ff,#22c4ff);box-shadow:0 8px 22px rgba(21,88,255,.45),0 0 0 3px rgba(255,255,255,.55);transition:transform .15s}'+
'.hFab:active{transform:scale(.92)}.hFab svg{width:27px;height:27px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'+
'.hPulse{position:absolute;inset:-4px;border-radius:50%;border:2px solid rgba(34,196,255,.7);animation:hpl 2.4s ease-out infinite;pointer-events:none}'+
'@keyframes hpl{0%{transform:scale(.9);opacity:.9}100%{transform:scale(1.5);opacity:0}}'+
/* সাহায্য পাতা */
'.hHero{background:linear-gradient(135deg,rgba(21,88,255,.14),rgba(34,196,255,.10));position:relative;overflow:hidden}'+
'.hRow{display:flex;gap:8px;align-items:stretch;margin:8px 0}'+
'.hBtn{flex:1;display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:16px;text-decoration:none;color:#fff;transition:transform .12s,box-shadow .2s;min-width:0}'+
'.hBtn:active{transform:scale(.985)}'+
'.hBtn.mail{background:linear-gradient(135deg,#ea4335,#f2761b);box-shadow:0 6px 18px rgba(234,67,53,.28)}'+
'.hBtn.tg{background:linear-gradient(135deg,#1c93e3,#2aabee);box-shadow:0 6px 18px rgba(42,171,238,.3)}'+
'.hIc{width:42px;height:42px;border-radius:12px;background:rgba(255,255,255,.22);display:grid;place-items:center;flex:none}'+
'.hIc svg{width:23px;height:23px;fill:none;stroke:#fff;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}'+
'.hT{display:flex;flex-direction:column;min-width:0;flex:1}.hT b{font-size:16px}.hT span{font-size:13.5px;opacity:.92;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'.hGo{font-size:26px;line-height:1;opacity:.85}'+
'.hCp{border:1px solid var(--line);background:var(--card);color:var(--acc);border-radius:14px;padding:0 14px;font-weight:700;cursor:pointer}'+
'.hq{border-top:1px solid var(--line);padding:10px 0}.hq:first-of-type{border-top:0}.hq summary{cursor:pointer;font-weight:600;list-style:none;display:flex;justify-content:space-between;gap:8px}.hq summary::after{content:"+";font-size:20px;line-height:1;color:var(--acc)}.hq[open] summary::after{content:"−"}.hq summary::-webkit-details-marker{display:none}'+
'.hq p{margin:8px 0 2px;color:var(--mute);line-height:1.6}'+
'.hLink{box-shadow:none!important;filter:none!important;display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:13px 2px;font:inherit;font-weight:600;color:var(--ink);cursor:pointer}.hLink:first-child{border-top:0}'+
'#pgPrivB{padding:0!important}.privF{display:block;width:100%;height:calc(100vh - 62px);height:calc(100dvh - 62px);border:0;background:var(--bg)}'+
/* নোটের ছবি ও ভয়েস */
'#attWrap{margin:10px 0}'+
'#attList{display:flex;flex-direction:column;gap:10px;margin-bottom:10px}'+
'.att{position:relative;border:1px solid var(--line);border-radius:16px;background:var(--card);padding:8px}'+
'.att.ph{padding:0;overflow:hidden}'+
'.attImg{display:block;width:100%;height:210px;border:0;background:#dfe7f6 center/cover no-repeat;cursor:zoom-in;position:relative;color:var(--mute)}'+
'.attLoad{position:absolute;inset:0;display:grid;place-items:center;font-size:26px}'+
'.attX{position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(10,22,51,.72);color:#fff;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center}'+
'.att.vo{display:flex;gap:10px;align-items:center;padding:10px 44px 10px 10px}'+
'.attIc{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#1558ff,#22c4ff);display:grid;place-items:center;flex:none}'+
'.attIc svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'+
'.attA{flex:1;min-width:0}.attT{font-size:13.5px;color:var(--mute);margin-bottom:2px}.attA audio{width:100%;height:36px}'+
'.attRe{display:block;margin:6px auto;border:1px solid var(--line);background:var(--card);color:var(--acc);border-radius:12px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}'+
'.attBar{display:flex;gap:10px}'+
'.attBar button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 8px;border-radius:14px;border:1.5px dashed var(--acc);background:rgba(29,95,224,.06);color:var(--acc);font:inherit;font-weight:700;cursor:pointer}'+
'.attBar svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}'+
'.recPanel{align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.4)}'+
'.recPanel b{flex:1;font-size:18px;font-variant-numeric:tabular-nums}'+
'.recDot{width:14px;height:14px;border-radius:50%;background:#ef4444;animation:rcp 1s ease-in-out infinite}'+
'@keyframes rcp{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.6)}50%{box-shadow:0 0 0 9px rgba(239,68,68,0)}}'+
'.recB{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer}.recB.ok{background:#1d5fe0;color:#fff;border-color:#1d5fe0}'+
'.attBusy{align-items:center;gap:10px;padding:10px 14px;margin-bottom:10px;border-radius:14px;background:rgba(29,95,224,.1);color:var(--acc);font-weight:600}'+
'.attSp{width:18px;height:18px;border-radius:50%;border:3px solid rgba(29,95,224,.25);border-top-color:var(--acc);animation:asp .8s linear infinite}@keyframes asp{to{transform:rotate(360deg)}}'+
'.lbx{position:fixed;inset:0;z-index:95;background:rgba(3,8,22,.92);display:grid;place-items:center;padding:14px}'+
'.lbx img{max-width:100%;max-height:100%;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6)}'+
'.lbx button{position:absolute;top:14px;right:14px;width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.2);color:#fff;font-size:28px;line-height:1}'+
'@media (prefers-reduced-motion:reduce){.hPulse,.recDot,.attSp{animation:none!important}}';
document.head.appendChild(st);
})();
