import {
  siteUrl,
  seoTitle,
  seoDescription,
  seoKeywords,
  ogDescription,
  ogSiteName,
  twitterTitle,
  ogImage,
  jsonLd,
} from '@/lib/seo';

/**
 * Static landing shell for `/`.
 *
 * Why this exists: Next's App Router always ships + evaluates the React
 * framework chunk (~220KB, ~55-65ms observed on a desktop CPU) to hydrate any
 * page. Lighthouse's mobile preset multiplies observed main-thread tasks by 4
 * (simulated slow CPU), turning that single framework evaluation into ~250ms
 * of Total Blocking Time — the one metric that kept mobile Performance at
 * 98-99 instead of 100.
 *
 * So `/` is served as a plain HTML document with inline CSS and a tiny vanilla
 * script: boot screen, login screen and their animations run with no React.
 * Clicking Log In navigates to `/desktop?enter=1` (the React app), which is
 * only downloaded and evaluated on that user interaction.
 *
 * Because this response bypasses the Next.js layout, metadata tags are
 * rendered here from the shared `src/lib/seo.ts` constants.
 */

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover, user-scalable=yes"/>
<title>${seoTitle}</title>
<meta name="description" content="${escapeAttr(seoDescription)}"/>
<meta name="author" content="Nischal Bhandari"/>
<link rel="manifest" href="/manifest.webmanifest"/>
<meta name="keywords" content="${seoKeywords.join(',')}"/>
<meta name="creator" content="Nischal Bhandari"/>
<meta name="robots" content="index, follow"/>
<link rel="canonical" href="${siteUrl}"/>
<meta property="og:title" content="${escapeAttr(seoTitle)}"/>
<meta property="og:description" content="${escapeAttr(ogDescription)}"/>
<meta property="og:url" content="${siteUrl}"/>
<meta property="og:site_name" content="${escapeAttr(ogSiteName)}"/>
<meta property="og:locale" content="en_US"/>
<meta property="og:image" content="${ogImage}"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="${escapeAttr(seoTitle)}"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${escapeAttr(twitterTitle)}"/>
<meta name="twitter:description" content="${escapeAttr(ogDescription)}"/>
<meta name="twitter:image" content="${ogImage}"/>
<link rel="icon" href="/favicon.ico" sizes="256x256" type="image/x-icon"/>
<link rel="icon" href="/icon.svg" sizes="any" type="image/svg+xml"/>
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
*,*::before,*::after{box-sizing:border-box}
html,body{height:100%;margin:0}
body{background:#000;overflow:hidden;font-family:Tahoma,"MS Sans Serif",Arial,sans-serif;font-size:14px;color:#fff;touch-action:none;-webkit-tap-highlight-color:transparent}
.xp-root{position:relative;width:100%;height:100vh;height:100dvh;overflow:hidden;background:#000}

/* ── Boot screen ─────────────────────────────────────────────────────────── */
.xp-boot{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#000;z-index:100;animation:xp-boot-out .8s ease 5.94s forwards}
html.xp-visited .xp-boot{display:none}
@keyframes xp-boot-out{to{opacity:0;visibility:hidden}}
.xp-scanlines{position:absolute;inset:0;pointer-events:none;opacity:.03;background:repeating-linear-gradient(to bottom,#fff 0 2px,transparent 2px 4px)}
.xp-boot-inner{display:flex;flex-direction:column;align-items:center;gap:12px;animation:xp-content-in .6s ease-out both}
@keyframes xp-content-in{from{transform:scale(.8)}to{transform:scale(1)}}
.xp-flag{display:flex;gap:2px;margin-bottom:4px;animation:xp-flag-in .8s cubic-bezier(.34,1.56,.64,1) both}
@keyframes xp-flag-in{from{opacity:0;transform:rotate(-180deg) scale(0)}to{opacity:1;transform:rotate(0) scale(1)}}
.xp-flag i{display:block;width:22px;height:22px}
.xp-flag .r{background:#ef4444;border-radius:9999px 0 0 0}
.xp-flag .g{background:#22c55e;border-radius:0 9999px 0 0}
.xp-flag .b{background:#3b82f6;border-radius:0 0 0 9999px}
.xp-flag .o{background:#fb923c;border-radius:0 0 9999px 0}
.xp-boot-title{animation:xp-rise .5s ease-out .3s both}
@keyframes xp-rise{from{transform:translateY(20px)}to{transform:translateY(0)}}
.xp-title-main{color:#fff;font-size:22px;letter-spacing:.025em}
.xp-title-orange{color:#fb923c;font-style:italic;font-weight:700}
@media(min-width:640px){.xp-title-main{font-size:28px}}
.xp-boot-sub{color:#9ca3af;font-size:13px;margin-top:-4px;animation:xp-fade-in .4s ease-out .6s both}
@keyframes xp-fade-in{from{opacity:0}to{opacity:1}}
.xp-bar{width:160px;height:14px;border:1px solid #4b5563;margin-top:32px;overflow:hidden;animation:xp-rise .4s ease-out .8s both}
.xp-segs{display:flex;gap:2px;padding:2px;height:100%}
.xp-seg{width:14px;height:100%;border-radius:1px;background:#3a78c9;opacity:0;animation:xp-seg 1.98s steps(1,end) infinite;animation-delay:calc(var(--i) * .22s)}
@keyframes xp-seg{0%{opacity:1}11.12%{opacity:0}100%{opacity:0}}
.xp-particle{position:absolute;width:4px;height:4px;background:#60a5fa;border-radius:9999px;opacity:.5;animation-name:xp-particle-float;animation-timing-function:ease-in-out;animation-iteration-count:infinite}
@keyframes xp-particle-float{0%,100%{transform:translateY(0) scale(.8);opacity:.3}50%{transform:translateY(-30px) scale(1.2);opacity:.8}}

/* ── Login screen ────────────────────────────────────────────────────────── */
.xp-login{position:absolute;inset:0;display:flex;flex-direction:column;z-index:90;overflow:hidden;background:linear-gradient(180deg,#1f4b8c 0%,#3a7bd5 40%,#2563b0 100%)}
.xp-matrix{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
.xp-login-top{width:100%;text-align:center;padding:12px 20px;color:#fff;border-bottom:2px solid #60a5fa;position:relative;z-index:1;background:linear-gradient(180deg,#2c5fa8 0%,#1a3c7a 100%)}
.xp-login-top h1{margin:0;font-size:14px;font-weight:700}
.xp-login-top p{margin:2px 0 0;font-size:13px;color:#bfdbfe}
.xp-login-main{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;overflow-y:auto;position:relative;z-index:1}
.xp-login-wordmark{padding:0 16px;text-align:center;-webkit-user-select:none;user-select:none;pointer-events:none;text-shadow:0 2px 12px rgba(3,12,35,.9)}
.xp-wordmark-title{display:block;font-weight:700;color:#fff;font-size:clamp(1.35rem,4.6vw,2.2rem);letter-spacing:.08em;line-height:1.2}
.xp-wordmark-sub{display:block;margin-top:4px;font-weight:700;color:#ffe8a6;font-size:clamp(.82rem,2.5vw,1.05rem);letter-spacing:.2em}
.xp-login-card{display:flex;flex-direction:column;align-items:center;gap:12px;padding:20px 36px;border-radius:6px;cursor:pointer;width:90vw;max-width:280px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.3);font-family:inherit;color:inherit;transition:transform .2s ease,background-color .2s ease,box-shadow .2s ease;opacity:1}
.xp-login-card:hover{transform:scale(1.05);background-color:rgba(255,255,255,.25);box-shadow:0 0 30px rgba(255,255,255,.2)}
.xp-login-card:active{transform:scale(.95)}
.xp-login-card:focus-visible,.xp-login-btn:focus-visible{outline:2px solid #316ac5;outline-offset:2px}
.xp-avatar{width:64px;height:64px;border-radius:50%;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;font-weight:700;background:linear-gradient(135deg,#f90,#ff6600)}
.xp-user-name{color:#fff;font-size:14px;font-weight:700}
.xp-login-hint{color:#bfdbfe;font-size:12px}
.xp-login-welcome{color:#bfdbfe;font-size:12px;margin:16px 0 0;text-align:center;max-width:300px}
.xp-login-bottom{width:100%;display:flex;justify-content:space-between;align-items:center;padding:10px 20px;border-top:2px solid #60a5fa;position:relative;z-index:1;background:linear-gradient(180deg,#1a3c7a 0%,#0f2752 100%)}
.xp-turnoff{color:#bfdbfe;font-size:12px}
.xp-login-btn{color:#fff;font-size:13px;padding:2px 14px;border-radius:12px;cursor:pointer;border:1px solid #1e3a8a;background:linear-gradient(180deg,#4a90d9 0%,#2163a8 50%,#1a5298 100%);font-family:inherit;transition:transform .15s ease}
.xp-login-btn:hover{transform:scale(1.05)}
.xp-login-btn:active{transform:scale(.95)}

/* Entrance animations run only once the shell is revealed (after boot fade,
   or immediately when revisiting in the same session). */
.xp-anim{opacity:0}
.xp-anim-card{opacity:1}

/* Login text is visible from the start; its entrance animates transform only
   (opacity is intentionally left at 1 so the wordmark and welcome line are
   never stranded at the base .xp-anim opacity:0). */
.xp-anim-rise{opacity:1}

/* Keep the login screen out of the initial layout while the boot screen is
   showing: laying out both screens up front tripled the first Layout task
   under mobile CPU emulation / Lighthouse's simulated throttling. The login
   is display:flex again the moment "xp-revealed" is set (boot finished or
   returning visitor), so its entrance animations still play as designed. */
html:not(.xp-revealed) .xp-login{display:none}
html.xp-revealed:not(.xp-visited) .xp-anim-top{animation:xp-slide-down .55s cubic-bezier(.34,1.4,.64,1) .2s both}
html.xp-revealed:not(.xp-visited) .xp-anim-bottom{animation:xp-slide-up .55s cubic-bezier(.34,1.4,.64,1) .3s both}
html.xp-revealed:not(.xp-visited) .xp-anim-rise{animation:xp-rise .5s ease-out .35s both}
html.xp-revealed:not(.xp-visited) .xp-anim-welcome{animation:xp-rise .5s ease-out .8s both}
html.xp-revealed:not(.xp-visited) .xp-anim-card{animation:xp-card-in .7s cubic-bezier(.34,1.56,.64,1) .4s backwards}
@keyframes xp-slide-down{from{opacity:0;transform:translateY(-50px)}to{opacity:1;transform:translateY(0)}}
@keyframes xp-slide-up{from{opacity:0;transform:translateY(50px)}to{opacity:1;transform:translateY(0)}}
@keyframes xp-card-in{from{opacity:0;transform:scale(0) rotate(-10deg)}to{opacity:1;transform:scale(1) rotate(0)}}
html.xp-visited .xp-anim{animation:none!important;opacity:1!important;transform:none!important}
html.xp-visited .xp-anim-card{transform:none!important}
html.xp-revealed .xp-login-hint{animation:xp-hint 1.5s ease-in-out infinite}
@keyframes xp-hint{0%,100%{opacity:.5}50%{opacity:1}}
html.xp-revealed .xp-avatar{animation:xp-glow 2s ease-in-out infinite}
@keyframes xp-glow{0%,100%{box-shadow:0 0 0 rgba(255,153,0,.4)}50%{box-shadow:0 0 20px rgba(255,153,0,.6)}}

@media(max-width:640px){
  .xp-login-top{padding-top:10px;padding-bottom:10px}
  .xp-login-bottom{padding-top:9px;padding-bottom:9px}
  .xp-login-card{padding-top:16px;padding-bottom:16px}
}
@media(orientation:landscape) and (max-height:480px){
  .xp-login-top{padding-top:7px;padding-bottom:7px}
  .xp-login-bottom{padding-top:6px;padding-bottom:6px}
  .xp-login-main{gap:8px;padding-top:8px;padding-bottom:8px}
  .xp-login-card{padding-top:12px;padding-bottom:12px;gap:6px}
  .xp-wordmark-title{font-size:1rem}
  .xp-wordmark-sub{font-size:.68rem;letter-spacing:.12em}
  .xp-avatar{width:40px;height:40px;font-size:14px}
}
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important}
  .xp-boot{display:none}
  .xp-anim{opacity:1!important}
}
</style>
<script>
(function(){try{var v=sessionStorage.getItem('nischal-portfolio-visited');if(v){v=JSON.parse(v)}if(v==='1'){document.documentElement.classList.add('xp-visited','xp-revealed')}}catch(e){}})();
</script>
</head>
<body>
<div class="xp-root">
  <div class="xp-boot" role="img" aria-label="Windows XP Professional boot screen">
    <div class="xp-scanlines" aria-hidden="true"></div>
    <div class="xp-boot-inner">
      <div class="xp-flag" aria-hidden="true"><i class="r"></i><i class="g"></i><i class="b"></i><i class="o"></i></div>
      <div class="xp-boot-title"><span class="xp-title-main">Microsoft <span class="xp-title-orange">Windows XP</span></span></div>
      <div class="xp-boot-sub">Professional</div>
      <div class="xp-bar" aria-hidden="true"><div class="xp-segs">
        <div class="xp-seg" style="--i:0"></div><div class="xp-seg" style="--i:1"></div><div class="xp-seg" style="--i:2"></div><div class="xp-seg" style="--i:3"></div><div class="xp-seg" style="--i:4"></div><div class="xp-seg" style="--i:5"></div><div class="xp-seg" style="--i:6"></div><div class="xp-seg" style="--i:7"></div>
      </div></div>
    </div>
    <div class="xp-particle" aria-hidden="true" style="left:20%;top:70%;animation-duration:2s;animation-delay:0s"></div>
    <div class="xp-particle" aria-hidden="true" style="left:32%;top:70%;animation-duration:2.3s;animation-delay:.2s"></div>
    <div class="xp-particle" aria-hidden="true" style="left:44%;top:78%;animation-duration:2.6s;animation-delay:.4s"></div>
    <div class="xp-particle" aria-hidden="true" style="left:56%;top:70%;animation-duration:2.9s;animation-delay:.6s"></div>
    <div class="xp-particle" aria-hidden="true" style="left:68%;top:78%;animation-duration:3.2s;animation-delay:.8s"></div>
    <div class="xp-particle" aria-hidden="true" style="left:80%;top:70%;animation-duration:3.5s;animation-delay:1s"></div>
  </div>

  <div class="xp-login">
    <canvas id="xp-matrix" class="xp-matrix" aria-hidden="true"></canvas>
    <div class="xp-login-top xp-anim xp-anim-top">
      <h1>Welcome</h1>
      <p>To begin, click your user name</p>
    </div>
    <div class="xp-login-main">
      <div class="xp-login-wordmark xp-anim xp-anim-rise">
        <span id="xp-glitch-main" class="xp-wordmark-title" data-text="&quot;Guru Knows&quot;">&quot;Guru Knows&quot;</span>
        <span id="xp-glitch-sub" class="xp-wordmark-sub" data-text="- GuruCOOL">- GuruCOOL</span>
      </div>
      <div id="xp-login-card" class="xp-login-card xp-anim xp-anim-card" role="button" tabindex="0" data-xp-login>
        <span class="xp-avatar" aria-hidden="true">NB</span>
        <span class="xp-user-name">Nischal Bhandari</span>
        <span class="xp-login-hint">Click to log in</span>
      </div>
      <p class="xp-login-welcome xp-anim xp-anim-rise xp-anim-welcome">Welcome to Nischal&apos;s Portfolio Experience</p>
    </div>
    <div class="xp-login-bottom xp-anim xp-anim-bottom">
      <span class="xp-turnoff">Turn off computer</span>
      <button type="button" id="xp-login-btn" class="xp-login-btn" data-xp-login>Log In &#9654;</button>
    </div>
  </div>
</div>
<script>
(function(){
  var doc=document.documentElement;
  var KEY='nischal-portfolio-visited';
  var VISITED=doc.classList.contains('xp-visited');
  var REDUCED=false;
  try{REDUCED=window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var ambientStarted=false;

  function startAmbient(){
    if(ambientStarted||REDUCED)return;
    ambientStarted=true;
    startMatrix();
    startGlitch();
  }
  function reveal(){
    if(doc.classList.contains('xp-revealed'))return;
    doc.classList.add('xp-revealed');
    try{sessionStorage.setItem(KEY,JSON.stringify('1'))}catch(e){}
    startAmbient();
  }
  if(VISITED){startAmbient()}else{setTimeout(reveal,6740)}

  /* Log In -> hand over to the React desktop app at /desktop */
  function go(){
    try{sessionStorage.setItem(KEY,JSON.stringify('1'))}catch(e){}
    window.location.replace('/desktop?enter=1');
  }
  var triggers=document.querySelectorAll('[data-xp-login]');
  for(var i=0;i<triggers.length;i++){
    (function(el){
      el.addEventListener('click',go);
      el.addEventListener('keydown',function(ev){
        if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();go()}
      });
    })(triggers[i]);
  }

  /* ── Glitch character matrix (canvas) ── */
  function startMatrix(){
    var canvas=document.getElementById('xp-matrix');
    if(!canvas)return;
    var ctx=canvas.getContext&&canvas.getContext('2d');
    if(!ctx)return;
    var CHARS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&!?<>/\\\\[]{}|';
    var cols=1,rows=1,cellSize=18,cells=[];
    function pickKind(){var r=Math.random();return r<0.07?'highlight':r<0.30?'bright':'normal'}
    function pickCell(){return{ch:CHARS[Math.floor(Math.random()*CHARS.length)],op:Math.random()*0.55,dir:Math.random()>0.5?1:-1,speed:0.004+Math.random()*0.014,timer:Math.floor(Math.random()*80),kind:pickKind()}}
    function rebuild(){
      var w=Math.max(1,Math.round(canvas.clientWidth)),h=Math.max(1,Math.round(canvas.clientHeight));
      canvas.width=w;canvas.height=h;
      cellSize=w<480?16:18;
      cols=Math.max(1,Math.ceil(w/cellSize));
      rows=Math.max(1,Math.ceil(h/cellSize));
      cells=[];
      for(var n=0;n<cols*rows;n++)cells.push(pickCell());
    }
    rebuild();
    window.addEventListener('resize',rebuild);
    window.addEventListener('orientationchange',rebuild);
    function draw(){
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.font='bold '+Math.max(12,cellSize-3)+'px monospace';
      for(var n=0;n<cells.length;n++){
        var c=cells[n];
        c.op+=c.speed*c.dir;
        var maxOp=c.kind==='highlight'?0.85:c.kind==='bright'?0.6:0.4;
        if(c.op>=maxOp){c.op=maxOp;c.dir=-1}
        if(c.op<=0){c.op=0;c.dir=1;c.kind=pickKind()}
        c.timer--;
        if(c.timer<=0){c.ch=CHARS[Math.floor(Math.random()*CHARS.length)];c.timer=8+Math.floor(Math.random()*70)}
        var x=(n%cols)*cellSize+2,y=Math.floor(n/cols)*cellSize+(cellSize-4);
        var colour=c.kind==='highlight'?(Math.random()>0.5?'rgba(80,220,255,':'rgba(255,160,60,'):c.kind==='bright'?'rgba(220,235,255,':'rgba(140,185,255,';
        ctx.fillStyle=colour+c.op+')';
        ctx.fillText(c.ch,x,y);
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ── Wordmark scramble (vanilla port of GlitchText) ── */
  function scramble(el,text,duration){
    if(!el)return;
    var CHARS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&!?';
    var chars=text.split('');
    var startTs=null;
    function frame(ts){
      if(startTs===null)startTs=ts;
      var p=Math.min((ts-startTs)/duration,1);
      var revealed=Math.floor(p*chars.length);
      var markup='';
      for(var n=0;n<chars.length;n++){
        var orig=chars[n];
        if(orig===' '){markup+='<span style="display:inline-block;min-width:.3em">&nbsp;</span>';continue}
        var ch=orig,style='display:inline-block;opacity:1';
        if(n<revealed){}
        else if(n===revealed){ch=CHARS[Math.floor(Math.random()*CHARS.length)];style+=';color:#ff4444'}
        else{ch=CHARS[Math.floor(Math.random()*CHARS.length)];style='display:inline-block;opacity:.35'}
        markup+='<span style="'+style+'">'+ch+'</span>';
      }
      el.innerHTML=markup;
      if(p<1){requestAnimationFrame(frame)}else{el.textContent=text}
    }
    requestAnimationFrame(frame);
  }
  function startGlitch(){
    var main=document.getElementById('xp-glitch-main');
    var sub=document.getElementById('xp-glitch-sub');
    if(!main||!sub)return;
    var mainText=main.getAttribute('data-text')||'';
    var subText=sub.getAttribute('data-text')||'';
    function run(){
      scramble(main,mainText,1300);
      setTimeout(function(){scramble(sub,subText,1650)},120);
    }
    run();
    setInterval(run,4800);
  }
})();
</script>
</body>
</html>`;

export const dynamic = 'force-static';

export function GET() {
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=31536000, must-revalidate',
    },
  });
}
