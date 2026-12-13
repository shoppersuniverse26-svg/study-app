/* StudyTrack - অ্যাপ খোলার স্প্ল্যাশ স্ক্রিন (৫ সেকেন্ড)
   কম্পিউটারে চওড়া ছবি, মোবাইলে লম্বা ছবি। প্রতিবার অ্যাপ নতুন করে খুললে একবার দেখায়। */
(function () {
  try { if (sessionStorage.getItem('st-splash-done')) return; } catch (e) {}
  if (window.__stSplash) return; window.__stSplash = 1;

  var mobile = false;
  try { mobile = matchMedia('(max-width:780px),(orientation:portrait)').matches; } catch (e) {}
  var SRC = mobile ? 'img/splash-mobile.jpg' : 'img/splash-desktop.jpg';
  var AR = mobile ? 483 / 941 : 1188 / 941;
  var lang = 'bn';
  try { lang = localStorage.getItem('st-lang') || localStorage.getItem('st-login-lang') || 'bn'; } catch (e) {}
  var SKIP = lang === 'en' ? 'Skip' : 'এড়িয়ে যান';

  /* আলোর জায়গা: ছবির ওপর শতকরা অবস্থান (x, y, আকার) */
  var SPOTS = mobile
    ? [['logo', 52.8, 44.6, 46], ['star', 72, 23, 15], ['ic', 56, 12.8, 20], ['ic', 87, 20, 20], ['ic', 19.7, 58, 22], ['ic', 78, 59.5, 22], ['ic', 86, 67, 20], ['cap', 61, 78, 44]]
    : [['logo', 57, 32, 30], ['star', 67, 16, 9], ['lamp', 8.8, 23, 22], ['ic', 24.4, 30.3, 9], ['ic', 28.6, 43.6, 9], ['ic', 88.6, 26, 9], ['ic', 91.9, 39.9, 9], ['ic', 87.8, 52.8, 9], ['book', 78, 82, 26]];

  var css =
    '#stSplash{position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:#030921;opacity:0;animation:spIn .5s ease forwards;font-family:"Hind Siliguri",system-ui,sans-serif;touch-action:none}' +
    '#stSplash.out{animation:spOut .7s ease forwards;pointer-events:none}' +
    '@keyframes spIn{to{opacity:1}}@keyframes spOut{from{opacity:1}to{opacity:0}}' +
    '#stSplash .bd{position:absolute;inset:-6%;background-size:cover;background-position:center;filter:blur(28px) brightness(.7) saturate(1.2);transform:scale(1.1)}' +
    '#stSplash .stage{position:absolute;left:50%;top:50%;aspect-ratio:var(--ar);transform:translate(-50%,-50%);overflow:visible}' +
    '#stSplash.dk .stage{width:min(100vw,calc(100vh * var(--ar)))}' +
    '#stSplash.mb .stage{width:max(100vw,calc(100vh * var(--ar)))}' +
    '@supports (height:100dvh){#stSplash.dk .stage{width:min(100vw,calc(100dvh * var(--ar)))}#stSplash.mb .stage{width:max(100vw,calc(100dvh * var(--ar)))}}' +
    '#stSplash .zoom{position:absolute;inset:0;transform-origin:50% 42%}' +
    '#stSplash.go .zoom{animation:spKb 5.6s cubic-bezier(.25,.6,.3,1) forwards}' +
    '@keyframes spKb{from{transform:scale(1)}to{transform:scale(1.07)}}' +
    '#stSplash .img{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;filter:blur(10px) brightness(.5);user-select:none;-webkit-user-drag:none}' +
    '#stSplash.go .img{animation:spReveal 1.3s cubic-bezier(.2,.8,.25,1) forwards}' +
    '@keyframes spReveal{to{opacity:1;filter:blur(0) brightness(1)}}' +
    /* আলোর গোলক */
    '#stSplash .gl{position:absolute;border-radius:50%;pointer-events:none;mix-blend-mode:screen;opacity:0;transform:translate(-50%,-50%);width:calc(var(--s) * 1%);aspect-ratio:1;filter:blur(7px);will-change:opacity,transform}' +
    '#stSplash.go .gl{animation:spPulse var(--d,2.6s) ease-in-out var(--dl,.8s) infinite}' +
    '#stSplash .gl.logo{background:radial-gradient(circle,rgba(120,220,255,.7),rgba(70,170,255,.42) 20%,rgba(40,130,255,.2) 40%,rgba(30,100,255,.07) 58%,rgba(30,100,255,0) 72%);--d:3s}' +
    '#stSplash .gl.ic{background:radial-gradient(circle,rgba(70,190,255,.8),rgba(50,150,255,.4) 22%,rgba(30,110,255,.16) 44%,rgba(30,110,255,.04) 60%,rgba(30,110,255,0) 72%)}' +
    '#stSplash .gl.lamp{background:radial-gradient(circle,rgba(255,200,90,.8),rgba(255,170,50,.42) 22%,rgba(255,140,30,.16) 44%,rgba(255,140,30,.04) 60%,rgba(255,140,30,0) 72%);animation-name:spFlick!important;--d:3.4s}' +
    '#stSplash .gl.cap,#stSplash .gl.book{background:radial-gradient(circle,rgba(255,215,120,.6),rgba(150,170,255,.3) 24%,rgba(60,140,255,.12) 46%,rgba(60,140,255,.03) 62%,rgba(60,140,255,0) 72%);--d:3.2s}' +
    '@keyframes spPulse{0%,100%{opacity:.12;transform:translate(-50%,-50%) scale(.82)}50%{opacity:.95;transform:translate(-50%,-50%) scale(1.18)}}' +
    '@keyframes spFlick{0%,100%{opacity:.55}8%{opacity:.9}14%{opacity:.5}30%{opacity:.85}52%{opacity:.6}70%{opacity:1}86%{opacity:.65}}' +
    /* তারার ঝলক */
    '#stSplash .star{position:absolute;width:calc(var(--s) * 1%);aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;opacity:0}' +
    '#stSplash .star::before,#stSplash .star::after{content:"";position:absolute;left:50%;top:50%;background:linear-gradient(90deg,transparent,#fff 50%,transparent);border-radius:2px;box-shadow:0 0 12px 2px rgba(255,220,120,.9)}' +
    '#stSplash .star::before{width:100%;height:2px;transform:translate(-50%,-50%)}' +
    '#stSplash .star::after{width:2px;height:100%;background:linear-gradient(180deg,transparent,#fff 50%,transparent);transform:translate(-50%,-50%)}' +
    '#stSplash.go .star{animation:spStar 2.2s ease-in-out 1s infinite}' +
    '@keyframes spStar{0%,100%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(0)}40%,60%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(45deg)}}' +
    /* আলোর ঝলক (তির্যক রেখা) */
    '#stSplash .sweep{position:absolute;inset:0;overflow:hidden;pointer-events:none}' +
    '#stSplash .sweep::before{content:"";position:absolute;top:-20%;bottom:-20%;left:-45%;width:32%;background:linear-gradient(100deg,transparent,rgba(160,215,255,.28) 45%,rgba(255,255,255,.4) 50%,rgba(160,215,255,.28) 55%,transparent);transform:skewX(-18deg);filter:blur(6px);opacity:0}' +
    '#stSplash.go .sweep::before{animation:spSweep 1.7s ease-in-out var(--sd,1.1s) 2}' +
    '@keyframes spSweep{0%{left:-45%;opacity:0}15%{opacity:1}85%{opacity:1}100%{left:125%;opacity:0}}' +
    /* ভাসমান কণা */
    '#stSplash .fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}' +
    '#stSplash .fx i{position:absolute;bottom:-3%;border-radius:50%;background:radial-gradient(circle,#fff,rgba(90,200,255,.9) 45%,transparent 70%);opacity:0;animation:spUp var(--t,5s) linear var(--dl,0s) infinite}' +
    '#stSplash .fx i.g{background:radial-gradient(circle,#fff6d0,rgba(255,200,80,.9) 45%,transparent 70%)}' +
    '@keyframes spUp{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.95}85%{opacity:.7}100%{transform:translate(var(--dx,20px),-105vh) scale(1);opacity:0}}' +
    '#stSplash .vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(2,6,24,.55) 100%)}' +
    /* নিচের লোডিং দাগ */
    '#stSplash .bar{position:absolute;left:50%;bottom:max(26px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(280px,60vw);height:4px;border-radius:4px;background:rgba(120,170,255,.25);overflow:hidden;backdrop-filter:blur(4px);opacity:0}' +
    '#stSplash.go .bar{animation:spIn .6s ease .5s forwards}' +
    '#stSplash .bar i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:4px;background:linear-gradient(90deg,#1558ff,#27d3ff,#f5b82e);box-shadow:0 0 14px 2px rgba(39,211,255,.9)}' +
    '#stSplash.go .bar i{animation:spBar 4.35s cubic-bezier(.4,.1,.3,1) forwards}' +
    '@keyframes spBar{to{width:100%}}' +
    '#stSplash .skip{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));border:1px solid rgba(140,190,255,.45);background:rgba(8,24,80,.5);color:#dbe8ff;font:600 14px inherit;font-family:inherit;padding:7px 16px;border-radius:18px;cursor:pointer;backdrop-filter:blur(8px);opacity:0;transition:box-shadow .25s,border-color .25s}' +
    '#stSplash.go .skip{animation:spIn .6s ease 1.2s forwards}' +
    '#stSplash .skip:hover{border-color:#27d3ff;box-shadow:0 0 18px rgba(39,211,255,.7)}' +
    '@media (prefers-reduced-motion:reduce){#stSplash .gl,#stSplash .star,#stSplash .fx i,#stSplash .sweep::before{animation:none!important}#stSplash.go .zoom{animation:none}}';

  var st = document.createElement('style'); st.textContent = css;
  var root = document.createElement('div'); root.id = 'stSplash'; root.className = mobile ? 'mb' : 'dk';
  root.setAttribute('role', 'presentation');
  root.style.setProperty('--ar', AR);

  var h = '<div class="bd" style="background-image:url(' + SRC + ')"></div><div class="stage"><div class="zoom"><img class="img" alt="" draggable="false" src="' + SRC + '">';
  SPOTS.forEach(function (s, i) {
    var pos = 'left:' + s[1] + '%;top:' + s[2] + '%;--s:' + s[3] + ';';
    if (s[0] === 'star') h += '<i class="star" style="' + pos + '"></i>';
    else h += '<i class="gl ' + s[0] + '" style="' + pos + '--dl:' + (0.6 + (i * 0.37) % 2.2).toFixed(2) + 's"></i>';
  });
  h += '<div class="sweep"></div></div><div class="fx">';
  for (var k = 0; k < 30; k++) {
    var sz = 2 + Math.random() * 4;
    h += '<i class="' + (k % 4 === 0 ? 'g' : '') + '" style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;--t:' + (3.6 + Math.random() * 3.4).toFixed(1) + 's;--dl:' + (Math.random() * 3.5).toFixed(1) + 's;--dx:' + ((Math.random() - .5) * 90).toFixed(0) + 'px"></i>';
  }
  h += '</div></div><div class="vig"></div><div class="bar"><i></i></div><button class="skip" type="button">' + SKIP + ' ›</button>';
  root.innerHTML = h;

  function mount() {
    (document.head || document.documentElement).appendChild(st);
    document.documentElement.appendChild(root);
  }
  mount();

  var started = false, ended = false, t1, t2, t0 = Date.now();
  function finish() {
    if (ended) return; ended = true;
    clearTimeout(t1); clearTimeout(t2);
    try { sessionStorage.setItem('st-splash-done', '1'); } catch (e) {}
    root.classList.add('out');
    setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); if (st.parentNode) st.parentNode.removeChild(st); }, 750);
  }
  function go() {
    if (started) return; started = true;
    root.classList.add('go');
    t1 = setTimeout(finish, Math.max(1800, Math.min(4300, 5000 - (Date.now() - t0))));   // মোট প্রায় ৫ সেকেন্ড
  }
  var im = root.querySelector('.img');
  if (im.complete && im.naturalWidth) go(); else { im.addEventListener('load', go); im.addEventListener('error', go); t2 = setTimeout(go, 3000); }
  root.querySelector('.skip').addEventListener('click', finish);
})();
