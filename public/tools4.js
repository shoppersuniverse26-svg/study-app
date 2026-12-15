// StudyTrack: মতামত বাক্স, পরীক্ষার তাড়ার রঙ, কঠিন কার্ড বেশি করে দেখানো
// এই ফাইল tools3.js-এর পরে চলে।
(function(){
'use strict';

/* ---------- ১. মতামত বাক্স ---------- */
var FB_T=[['idea','নতুন আইডিয়া'],['problem','সমস্যা পেয়েছি'],['praise','ভালো লেগেছে'],['other','অন্য কিছু']];
var FB_W=[['playstore','প্লে স্টোর অ্যাপ'],['quiz','কুইজ প্রতিযোগিতা'],['teacher','শিক্ষকের জন্য ক্লাস মোড'],['voice','ভয়েস নোট'],['photo','ছবি দিয়ে নোট'],['pdf','PDF নোট রাখা'],['offline','নেট ছাড়া চালানো'],['widget','ফোনের হোম স্ক্রিনে উইজেট'],['ai','প্রশ্ন বানিয়ে দেওয়া'],['group','বড় গ্রুপ স্টাডি'],['lang','আরও ভাষা'],['dark','আরও থিম']];
var fb={type:'idea',rating:0,wants:{},reply:false,sent:false,busy:false};

function fbReset(){fb={type:'idea',rating:0,wants:{},reply:false,sent:false,busy:false}}
function fbHtml(){
  if(fb.sent){
    return '<div class="card fbDone"><div class="fbTick"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2>ধন্যবাদ!</h2>'+
      '<div class="mute" style="text-align:center">তোমার মতামত পৌঁছে গেছে। অ্যাপ ভালো করতে এগুলোই কাজে লাগে।</div>'+
      '<button style="width:100%;margin-top:16px" onclick="fbAgain()">আরও একটা পাঠাও</button></div>';
  }
  var t=FB_T.map(function(x){return '<button class="chip'+(fb.type===x[0]?' on':'')+'" onclick="fbType(\''+x[0]+'\')">'+x[1]+'</button>'}).join('');
  var st='';for(var i=1;i<=5;i++)st+='<button class="fbStar'+(i<=fb.rating?' on':'')+'" onclick="fbRate('+i+')" aria-label="'+i+' তারা">★</button>';
  var w=FB_W.map(function(x){return '<button class="chip fbw'+(fb.wants[x[0]]?' on':'')+'" onclick="fbWant(\''+x[0]+'\')">'+x[1]+'</button>'}).join('');
  return '<div class="card fbHero"><h2>তোমার কথা আমাদের জানাও</h2><div class="mute">কী ভালো লাগছে, কী লাগছে না, আর কী কী লাগবে, সব লিখতে পারো।</div></div>'+
    '<div class="card"><h2>কী ধরনের মতামত?</h2><div class="chips">'+t+'</div>'+
    '<h2 style="margin-top:16px">অ্যাপটা কেমন লাগছে?</h2><div class="fbStars" role="group" aria-label="তারা দাও">'+st+'</div></div>'+
    '<div class="card"><h2>তোমার কথা</h2><textarea id="fbText" maxlength="1000" rows="5" placeholder="যেমন: পরীক্ষার সময় এটা থাকলে ভালো হতো…" oninput="fbCount()"></textarea><div class="mute" id="fbCnt" style="text-align:right">০ / ১০০০</div></div>'+
    '<div class="card"><h2>এর মধ্যে কোনগুলো চাও?</h2><div class="mute">যতগুলো ইচ্ছা বেছে নাও। বেশি ভোট পাওয়াগুলো আগে বানানো হবে।</div><div class="chips" style="margin-top:10px">'+w+'</div></div>'+
    '<div class="card"><label class="swrow"><span class="l">আমাকে উত্তর দিলে ভালো হয়<br><span class="mute">চালু করলে অ্যাডমিন তোমার ইমেইল দেখতে পাবে।</span></span><span class="sw"><input type="checkbox" id="fbReply"'+(fb.reply?' checked':'')+' onchange="fbRep(this.checked)"><i></i></span></label></div>'+
    '<button id="fbSend" style="width:100%;margin:6px 0 24px" onclick="fbSend()">মতামত পাঠাও</button>';
}
function fbRender(){var b=pb('pgFb');if(!b)return;var keep=($('fbText')||{}).value||'';b.innerHTML=fbHtml();if($('fbText')&&keep){$('fbText').value=keep;fbCount()}}
window.fbType=function(t){fb.type=t;fbRender()};
window.fbRate=function(n){fb.rating=fb.rating===n?0:n;fbRender()};
window.fbWant=function(k){if(fb.wants[k])delete fb.wants[k];else fb.wants[k]=1;fbRender()};
window.fbCount=function(){var n=$('fbText').value.length;$('fbCnt').textContent=bn(n)+' / ১০০০'};
window.fbRep=function(v){fb.reply=!!v};
window.fbAgain=function(){fbReset();fbRender()};
window.fbSend=async function(){
  if(fb.busy)return;
  var text=($('fbText').value||'').trim(),wants=Object.keys(fb.wants);
  if(!text&&!fb.rating&&!wants.length){toast('কিছু লিখো, তারা দাও বা পছন্দ বেছে নাও');return}
  fb.busy=true;var btn=$('fbSend');btn.disabled=true;btn.textContent='পাঠানো হচ্ছে…';
  try{
    await api('/api/feedback',{type:fb.type,rating:fb.rating,text:text,wants:wants,reply:!!fb.reply});
    fb.sent=true;fb.busy=false;fbRender();
  }catch(e){fb.busy=false;btn.disabled=false;btn.textContent='মতামত পাঠাও';toast(e.message||'পাঠানো যায়নি, আবার চেষ্টা করো')}
};
PAGE_R.pgFb=function(){fbReset();fbRender()};
IC.fb='<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>';
addAfter('হিসাব ও সঙ্গী','tour',{id:'fb',t:'মতামত দিন',ic:'fb',go:"openPage('pgFb')",sub:function(){return 'কী কী লাগবে আমাদের জানাও'}});

/* ---------- ২. পরীক্ষার তাড়ার রঙ ---------- */
// ৮+ দিন সবুজ, ৪–৭ দিন হলুদ, ০–৩ দিন লাল (১ দিনের মধ্যে স্পন্দন)
function urg(n){return n<0?'':n>7?'ug':n>3?'uy':'ur'}
window.examUrg=urg;
var _renderExams=renderExams;
renderExams=function(){
  _renderExams();
  try{
    document.querySelectorAll('#examList .item').forEach(function(it){
      var m=/delExam\('([^']+)'\)/.exec(it.innerHTML);if(!m)return;
      var e=D.exams.filter(function(x){return x.id===m[1]})[0];if(!e)return;
      var n=daysLeft(e.date),c=urg(n);if(!c)return;
      it.classList.add('ux',c);if(n<=1)it.classList.add('uxp');
      var p=it.querySelector('.pill');if(p){p.classList.remove('warn');p.classList.add('upill',c)}
    });
  }catch(e){}
};

/* ---------- ৩. কঠিন কার্ড বেশি করে ---------- */
// "ভুলে গেছি" বললে কার্ডের lapse বাড়ে। কঠিন কার্ড আগে আসে, আর "জানতাম" বললেও ২ দিনের বেশি পিছায় না।
var _startCards=startCards;
startCards=function(){
  _startCards();
  try{
    if(!cardQ||cardQ.length<2)return;
    cardQ=cardQ.map(function(id,i){return {id:id,i:i,l:(cardById(id)||{}).lapse||0}})
      .sort(function(a,b){return b.l-a.l||a.i-b.i}).map(function(x){return x.id});
    var hard=cardQ.filter(function(id){return ((cardById(id)||{}).lapse||0)>=2}).length;
    if(hard)setTimeout(function(){toast(bn(hard)+'টি কঠিন কার্ড আগে আসবে')},300);
  }catch(e){}
};
var _rateCard=rateCard;
rateCard=function(ok){
  var c=cardById(cardQ[cardI]);
  if(c){
    if(!ok)c.lapse=(c.lapse||0)+1;
    else if(c.lapse)c.lapse=Math.max(0,c.lapse-1);
  }
  var wasHard=c&&(c.lapse>=2||(!ok&&c.lapse>=2));
  _rateCard(ok);
  if(c&&ok&&wasHard){c.next=addDays(dayKey(),Math.min(2,CBOX[c.box]||1));save()}
};
var _renderCards=renderCards;
renderCards=function(){
  _renderCards();
  try{
    document.querySelectorAll('#cdList .item').forEach(function(it){
      var m=/delCard\('([^']+)'\)/.exec(it.innerHTML);if(!m)return;
      var c=cardById(m[1]);if(!c||!(c.lapse>=2))return;
      var b=it.querySelector('b');if(b&&!it.querySelector('.hardTag'))b.insertAdjacentHTML('afterend','<span class="hardTag">কঠিন ('+bn(c.lapse)+' বার ভুল)</span>');
    });
    var hd=D.cards.filter(function(c){return c.lapse>=2}).length;
    var top=$('cdTop');if(top&&hd&&!top.querySelector('.hardNote'))top.insertAdjacentHTML('beforeend','<div class="mute hardNote" style="margin-top:6px">'+bn(hd)+'টি কার্ড কঠিন, এগুলো পরীক্ষায় আগে আসে।</div>');
  }catch(e){}
};

/* ---------- ৪. কম মূল্যায়ন দিলে ছোট পরামর্শ ---------- */
var _saveRate=saveRate;
saveRate=function(){
  var v=window.rateVal;_saveRate();
  if(v&&v<=2)setTimeout(function(){toast('কঠিন লাগলে সিলেবাসে ☆ চেপে কঠিন চিহ্নিত করো, প্ল্যানার বেশি সময় দেবে')},900);
};

/* ---------- পেজ তৈরি ---------- */
var _onStart4=onStart;
onStart=function(){
  if(!$('pgFb'))mkPage('pgFb','মতামত দিন',PAGE_R.pgFb);
  _onStart4();
};

/* ---------- নকশা ---------- */
var st=document.createElement('style');
st.textContent=
'.item.ux{border-left:4px solid var(--ux,#22c55e);padding-left:10px;position:relative}'+
'.item.ug{--ux:#22c55e}.item.uy{--ux:#f59e0b}.item.ur{--ux:#ef4444}'+
'.item.ug{background-image:linear-gradient(90deg,rgba(34,197,94,.10),transparent 45%)}'+
'.item.uy{background-image:linear-gradient(90deg,rgba(245,158,11,.13),transparent 45%)}'+
'.item.ur{background-image:linear-gradient(90deg,rgba(239,68,68,.14),transparent 45%)}'+
'.upill{font-weight:700}.upill.ug{background:rgba(34,197,94,.16);color:#15803d}.upill.uy{background:rgba(245,158,11,.18);color:#b45309}.upill.ur{background:rgba(239,68,68,.16);color:#b91c1c}'+
'@media (prefers-color-scheme:dark){.upill.ug{color:#86efac}.upill.uy{color:#fcd34d}.upill.ur{color:#fca5a5}}'+
':root[data-theme="dark"] .upill.ug{color:#86efac}:root[data-theme="dark"] .upill.uy{color:#fcd34d}:root[data-theme="dark"] .upill.ur{color:#fca5a5}'+
'.item.uxp{animation:uxp 1.6s ease-in-out infinite}'+
'@keyframes uxp{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0)}50%{box-shadow:0 0 18px 2px rgba(239,68,68,.35)}}'+
'.hardTag{display:inline-block;margin:2px 0 0 6px;padding:1px 8px;border-radius:10px;font-size:11.5px;font-weight:700;background:rgba(239,68,68,.15);color:#b91c1c}'+
':root[data-theme="dark"] .hardTag{color:#fca5a5}'+
'.fbHero{background:linear-gradient(135deg,rgba(21,88,255,.14),rgba(34,196,255,.10));position:relative;overflow:hidden}'+
'.fbHero:after{content:"";position:absolute;right:-30px;top:-30px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(34,196,255,.35),transparent 70%);animation:fbf 5s ease-in-out infinite}'+
'@keyframes fbf{0%,100%{transform:translate(0,0)}50%{transform:translate(-12px,14px)}}'+
'#pgFbB textarea{width:100%;box-sizing:border-box;border-radius:14px;padding:12px;font:inherit;resize:vertical;min-height:110px}'+
'.fbStars{display:flex;gap:6px;margin-top:8px}'+
'.fbStar{background:none;border:0;font-size:34px;line-height:1;color:var(--mute,#9aa);cursor:pointer;padding:2px 4px;transition:transform .15s,color .15s;opacity:.55}'+
'.fbStar.on{color:#f5b83d;opacity:1;text-shadow:0 0 14px rgba(245,184,61,.6)}.fbStar:active{transform:scale(1.25)}'+
'.fbw.on{box-shadow:0 0 0 2px #1558ff inset}'+
'.fbDone{text-align:center;animation:fbup .5s both}'+
'.fbTick{width:72px;height:72px;margin:6px auto 10px;border-radius:50%;background:linear-gradient(135deg,#22c55e,#16a34a);display:grid;place-items:center;box-shadow:0 8px 26px rgba(34,197,94,.45);animation:fbpop .6s cubic-bezier(.2,1.4,.4,1) both}'+
'.fbTick svg{width:38px;height:38px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:30;stroke-dashoffset:30;animation:fbdraw .5s .35s forwards}'+
'@keyframes fbdraw{to{stroke-dashoffset:0}}@keyframes fbpop{from{transform:scale(0)}to{transform:scale(1)}}@keyframes fbup{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}'+
'@media (prefers-reduced-motion:reduce){.item.uxp,.fbHero:after,.fbDone,.fbTick,.fbTick svg{animation:none!important}.fbTick svg{stroke-dashoffset:0}}';
document.head.appendChild(st);
})();
