/* NIYAM — Soul Work: the Gurbani door (1 Dec 2026)
   The Geeta tab becomes "Soul Work" with two doors: Bhagavad Gita (exactly as before) and Gurbani.
   Gurbani has three levels (Pehla Kadam · Japji Sahib · Gutka Sahib), today's Hukamnama from
   Sri Harmandir Sahib, and a Gurmukhi letter of the day. A parent (with the PIN) picks the level,
   where to start, and marks steps Mastered after listening.
   - The Gurbani text lives in the private bucket "content" as gurbani.js (window.NIYAM_GURBANI),
     downloaded on first open and kept on this device. Gurmukhi is copied from BaniDB, never typed.
   - Progress is saved in profile_data.gurbani. No points: Gurbani is never a game. */
(function(){
  if(window.__niyamGurbani) return; window.__niyamGurbani = true;

  var LEVELS = null, ST = null, V = { view:'home', n:0, script:'en', hk:null, hkErr:false, pin:'', pinErr:'', parent:false, busy:false, open:{} };
  var $ = function(id){ return document.getElementById(id); };
  var esc = function(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  // Gurbani: keep ॥ and the verse numbers with the last word, never alone on a line
  var gk = function(s){ return esc(s).replace(/ (?=[॥੦-੯])/g, ' '); };
  var first = function(){ return String(window.niyamChildName || '').trim().split(/\s+/)[0] || ''; };
  function today(){ var d = new Date(Date.now() + 5.5 * 3600000); return d.toISOString().slice(0, 10); }

  // ---------- styles ----------
  function css(){
    if($('gb-css')) return;
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Noto+Serif+Gurmukhi:wght@500;600;700&family=Tiro+Devanagari+Hindi&family=Nunito:wght@600;700;800;900&display=swap';
    document.head.appendChild(l);
    var s = document.createElement('style'); s.id = 'gb-css';
    s.textContent = ''
    + '#tab-geeta.sw-home>*:not(#sw-home){display:none!important}#tab-geeta:not(.sw-home)>#sw-home{display:none!important}#tab-geeta.sw-gita>#gb-root{display:none!important}'
    + '#tab-geeta.sw-gb>*:not(#sw-bar):not(#gb-root){display:none!important}#tab-geeta.sw-in>*{animation:swIn .6s ease both}'
    + '@keyframes swIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes swUp{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}'
    + '@keyframes swRise{0%{transform:translate(0,0) scale(var(--s));opacity:0}12%{opacity:.95}85%{opacity:.6}100%{transform:translate(26px,-380px) scale(var(--s));opacity:0}}'
    + '@keyframes swGlow{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.08);opacity:1}}@keyframes swFloat{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,-7px)}}'
    + '@keyframes swShine{from{transform:translateX(-120%)}to{transform:translateX(120%)}}@keyframes swBurst{to{transform:translate(-50%,-50%) scale(70);opacity:0}}@keyframes swEq{0%,100%{height:4px}50%{height:13px}}'
    + '#tab-geeta #sw-home,#tab-geeta #sw-home *,#tab-geeta #sw-bar,#tab-geeta #sw-bar *{font-family:Nunito,system-ui,sans-serif;box-sizing:border-box}'
    + '#tab-geeta #sw-home .ser,#tab-geeta #sw-bar .ser{font-family:Fraunces,Georgia,serif;font-weight:600}#tab-geeta #sw-home .gm,#tab-geeta #sw-bar .gm{font-family:"Noto Serif Gurmukhi",serif}#tab-geeta #sw-home .hi,#tab-geeta #sw-bar .hi{font-family:"Tiro Devanagari Hindi",serif}'
    + '#sw-home{max-width:1120px;margin:0 auto;color:#1D2333}'
    + '#sw-home .sw-sky{position:relative;overflow:hidden;border-radius:24px;padding:18px 26px 20px;color:#fff;display:flex;align-items:center;gap:18px;background:linear-gradient(100deg,#0C1236 0%,#262062 38%,#6E3A79 66%,#D9745E 88%,#F4B55E 100%);box-shadow:0 14px 34px rgba(30,20,80,.24)}'
    + '#sw-home .sun{position:absolute;right:-40px;top:50%;margin-top:-130px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,#FFF0C2 0%,#FFD27A 30%,rgba(255,180,90,.35) 55%,transparent 70%);animation:swGlow 7s ease-in-out infinite}'
    + ''
    + '#sw-home .sparks i{position:absolute;bottom:-8px;width:4px;height:4px;border-radius:50%;background:#FFE7A8;box-shadow:0 0 9px 2px rgba(255,214,130,.8);animation:swRise linear infinite}'
    + '#sw-home .sw-head{position:relative;z-index:2;flex:1;min-width:0}#sw-home .sw-head>*{animation:swUp .9s both}#sw-home .sw-head>*:nth-child(2){animation-delay:.08s}#sw-home .sw-head>*:nth-child(3){animation-delay:.16s}'
    + '#sw-home .ey{font-size:11.5px;font-weight:900;letter-spacing:.2em;text-transform:uppercase;color:#F7D27A;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}#sw-home .ey .hi,#sw-home .ey .gm{letter-spacing:0;text-transform:none;font-size:15px;color:#FFE7B8;font-weight:600}'
    + '#sw-home h1{font-size:38px;line-height:1.05;margin:4px 0 4px;color:#fff;text-shadow:0 4px 20px rgba(0,0,0,.25)}'
    + '#sw-home .sw-head p{font-size:14.5px;line-height:1.45;font-weight:700;color:rgba(255,255,255,.9);margin:0;max-width:640px}'
    + '#sw-home .sw-paths{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:14px 0 0;position:relative;z-index:3}'
    + '#sw-home .sw-card{position:relative;overflow:hidden;-webkit-mask-image:-webkit-radial-gradient(white,black);outline:none;border:0;padding:0;margin:0;text-align:left;border-radius:22px;cursor:pointer;color:#fff;font:inherit;display:grid;grid-template-columns:40% 1fr;min-height:204px;box-shadow:0 14px 32px rgba(16,20,60,.22);transition:transform .4s cubic-bezier(.2,.8,.2,1),box-shadow .4s;animation:swUp .9s var(--d) both;-webkit-tap-highlight-color:transparent}'
    + '#sw-home .sw-card.gita{background:linear-gradient(135deg,#0E4A5A,#0A2440)}#sw-home .sw-card.gb{background:linear-gradient(135deg,#1C2A62,#0E1534)}'
    + '#sw-home .sw-card:hover{transform:translateY(-5px)}#sw-home .sw-card.gita:hover{box-shadow:0 22px 44px rgba(14,74,90,.45),0 0 0 2px #F2C964}#sw-home .sw-card.gb:hover{box-shadow:0 22px 44px rgba(28,42,98,.45),0 0 0 2px #F2C964}#sw-home .sw-card:focus-visible{box-shadow:0 0 0 3px #F2C964}'
    + '#sw-home .sw-card.chosen{transform:scale(.97)}'
    + '#sw-home .pic{position:relative;overflow:hidden;background:#0E1634;min-height:150px}#sw-home .pic .ph{position:absolute;left:0;top:0;right:0;bottom:0;background-size:cover;background-repeat:no-repeat;transform:scale(1.03);transition:transform 7s ease}#sw-home .sw-card:hover .pic .ph{transform:scale(1.14)}'
    + '#sw-home .gita .pic .ph{background-position:60% 35%}#sw-home .gb .pic .ph{background-position:30% 58%}'
    + '#sw-home .pic:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(to right,transparent 55%,var(--c) 100%)}#sw-home .gita{--c:#0E4A5A}#sw-home .gb{--c:#1A2860}'
    + '#sw-home .pic .tag{position:absolute;left:10px;bottom:10px;z-index:2;font-size:11px;font-weight:800;background:rgba(10,14,40,.55);border:1px solid rgba(255,255,255,.3);border-radius:99px;padding:4px 10px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);white-space:nowrap}'
    + '#sw-home .shine{position:absolute;left:0;top:0;right:0;bottom:0;z-index:4;pointer-events:none;background:linear-gradient(115deg,transparent 32%,rgba(255,255,255,.22) 46%,transparent 60%);transform:translateX(-120%);animation:swShine 1.6s calc(var(--d) + 1s) ease both}#sw-home .sw-card:hover .shine{animation:swShine 1.1s ease}'
    + '#sw-home .body{position:relative;z-index:2;padding:16px 18px 16px 8px;display:flex;flex-direction:column;min-width:0}'
    + '#sw-home .sc{font-size:17px;color:#F7D27A;line-height:1.3}#sw-home .sw-card h2{font-size:27px;margin:0;color:#fff;line-height:1.1}'
    + '#sw-home blockquote{margin:10px 0 0;padding:7px 11px;border-left:3px solid #F2C964;background:rgba(255,255,255,.08);border-radius:0 12px 12px 0}#sw-home blockquote span{display:block;font-size:16px;color:#FFE7A8;line-height:1.35}#sw-home blockquote small{display:block;font-size:12.5px;font-weight:700;color:rgba(255,255,255,.85);margin-top:1px;line-height:1.35}'
    + '#sw-home .ft{margin-top:auto;padding-top:12px;display:flex;align-items:center;gap:12px}'
    + '#sw-home .go{flex:none;display:inline-flex;gap:7px;align-items:center;background:linear-gradient(135deg,#F9DA8B,#E9A23B);color:#2A1A00;font-weight:900;border-radius:99px;padding:9px 16px;font-size:14px;box-shadow:0 6px 16px rgba(233,162,59,.35)}#sw-home .go b{transition:transform .3s}#sw-home .sw-card:hover .go b{transform:translateX(5px)}'
    + '#sw-home .pr{flex:1;min-width:0}#sw-home .pr .bar{height:6px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}#sw-home .pr .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#F7D27A,#E9A23B);min-width:6px}#sw-home .pr span{display:block;font-size:11.5px;font-weight:800;color:rgba(255,255,255,.8);margin-top:4px;line-height:1.3}'
    + '#sw-home .burst{position:absolute;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle,#FFF8E0,rgba(255,214,120,.7) 40%,transparent 70%);transform:translate(-50%,-50%) scale(0);animation:swBurst .6s ease-out forwards;z-index:6;pointer-events:none}'
    + '#sw-home .sw-values{display:flex;align-items:center;gap:8px;margin:14px 0 4px;flex-wrap:wrap;justify-content:center}#sw-home .sw-values .vl{font-size:11px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#C8922E;margin-right:4px}'
    + '#sw-home .v{display:inline-flex;align-items:center;gap:6px;background:#FFFDF8;border:1px solid #ECE3D2;border-radius:99px;padding:6px 12px 6px 9px;font-size:13px;font-weight:900;color:#1D2333;animation:swUp .8s var(--d) both;cursor:default}#sw-home .v i{font-style:normal;font-size:16px}'
    + '#sw-bar{position:-webkit-sticky;position:sticky;top:8px;z-index:50;display:flex;align-items:center;gap:10px;margin:0 auto 14px;padding:10px 12px;border-radius:22px;color:#fff;max-width:1180px;box-shadow:0 10px 26px rgba(16,20,60,.18)}#sw-bar.gita{background:linear-gradient(120deg,#0E4A5A,#0A2440)}#sw-bar.gb{background:linear-gradient(120deg,#1C2A62,#0E1534);max-width:900px}'
    + '#sw-bar button{border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.12);color:#fff;border-radius:99px;padding:8px 14px;font-weight:900;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;transition:background .2s}#sw-bar button:hover{background:rgba(255,255,255,.22)}'
    + '#sw-bar .sp{visibility:hidden;border:1px solid transparent;border-radius:99px;padding:8px 14px;font-weight:900;font-size:13.5px;white-space:nowrap}#sw-bar .nm.hey{font-size:22px;color:#fff}#sw-bar .nm.hey>.gm{font-size:24px;font-weight:700}#sw-bar .nm small.ss{color:#F7D27A;opacity:.95;margin-top:1px}#sw-bar .nm small.ss .rest{color:#fff;opacity:.75}#sw-bar .nm.hey small .gm{color:#F7D27A;font-size:12px;letter-spacing:0;margin-right:4px}#sw-bar .nm{flex:1;text-align:center;font-weight:900;font-size:16px;line-height:1.2}#sw-bar .nm .gm,#sw-bar .nm .hi{color:#F7D27A;margin-right:4px}#sw-bar .nm small{display:block;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;opacity:.7;font-weight:800}'
    + '@media(max-width:760px){#sw-home .sw-sky{padding:18px 18px 18px;border-radius:22px;flex-direction:column;align-items:flex-start;gap:12px}#sw-home h1{font-size:32px}#sw-home .sw-head p{font-size:14px}#sw-home .sun{width:200px;height:200px;right:-60px;top:auto;bottom:-90px;margin:0}'
    +   '#sw-home .sw-paths{grid-template-columns:1fr;gap:14px;margin:14px 0 0}#sw-home .sw-card{min-height:178px;grid-template-columns:38% 1fr}#sw-home .sw-card h2{font-size:24px}#sw-home .body{padding:14px 14px 14px 6px}#sw-home .ft{flex-direction:column;align-items:flex-start;gap:8px}#sw-home .pr{width:100%}'
    +   '#sw-home .sw-values .vl{width:100%;text-align:center;margin:0}#sw-bar{border-radius:18px;padding:8px}#sw-bar button{padding:7px 10px;font-size:12.5px}#sw-bar .nm{font-size:14px}#sw-bar .nm.hey{font-size:16px}#sw-bar .nm.hey>.gm{font-size:17px}#sw-bar .nm small.ss{display:block;font-size:9.5px;letter-spacing:.12em}#sw-bar .nm small .rest{display:none}#sw-bar .sp{display:none}}'
    + '@media(prefers-reduced-motion:reduce){#sw-home *,#tab-geeta.sw-in>*{animation:none!important;transition:none!important}}'
    + '#tab-geeta #gb-root,#tab-geeta #gb-root *,#gb-modal,#gb-modal *{font-family:Nunito,system-ui,sans-serif;box-sizing:border-box}'
    + '#tab-geeta #gb-root .gm,#gb-modal .gm{font-family:"Noto Serif Gurmukhi",serif}#tab-geeta #gb-root .hi{font-family:"Tiro Devanagari Hindi",serif}'
    + '#tab-geeta #gb-root .ser,#gb-modal .ser{font-family:Fraunces,Georgia,serif;font-weight:600}'
    + '#gb-root{max-width:900px;margin:0 auto;color:#1D2333}'
    + '#gb-root .hero{position:relative;border-radius:26px;overflow:hidden;height:320px;background:#0E1634;box-shadow:0 14px 34px rgba(14,22,52,.25)}'
    + '#gb-root .hero img{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:30% 60%;display:block}'
    + '#gb-root .hero:after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(10,15,38,.92),rgba(10,15,38,.35) 48%,rgba(10,15,38,.05) 75%);pointer-events:none}'
    + '#gb-root .hero .tx{position:absolute;left:24px;right:24px;bottom:22px;color:#fff;z-index:2}'
    + '#gb-root .hero .tx .gm{font-size:30px;font-weight:700;text-shadow:0 2px 14px rgba(0,0,0,.4);line-height:1.3}'
    + '#gb-root .hero .tx small{display:block;font-size:14px;font-weight:700;opacity:.92;margin-top:2px}'
    + '#gb-root .hero .tag{position:absolute;right:16px;top:16px;z-index:2;background:rgba(255,255,255,.16);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.28);border-radius:99px;padding:6px 12px;font-size:12.5px;font-weight:800;color:#fff}'
    + '#gb-root .hero.sm{height:220px}#gb-root .hero .back{position:absolute;left:16px;top:16px;z-index:2;background:rgba(255,255,255,.16);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.28);border-radius:99px;padding:6px 12px;font-size:12.5px;font-weight:800;color:#fff;cursor:pointer}'
    + '#gb-root .grid{display:grid;grid-template-columns:1fr;gap:14px;margin-top:16px}@media(min-width:760px){#gb-root .grid.two{grid-template-columns:1.1fr 1fr}}'
    + '#gb-root .card{background:#FFFDF8;border:1px solid #ECE3D2;border-radius:22px;padding:18px;box-shadow:0 8px 24px rgba(60,40,10,.06)}'
    + '#gb-root .eb{font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#C8922E}'
    + '#gb-root h2{font-size:22px;margin:3px 0 0;color:#1D2333}#gb-root h3{font-size:17px;margin:2px 0 0}'
    + '#gb-root .mu{color:#6A6F80;font-size:13px;font-weight:700}'
    + '#gb-root .bar{height:8px;border-radius:99px;background:#F1E8D6;overflow:hidden;margin:10px 0 5px}#gb-root .bar i{display:block;height:100%;background:linear-gradient(90deg,#F2C964,#E9832B);border-radius:99px}'
    + '#gb-root .btn,#gb-modal .btn{display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:16px;padding:13px 16px;font-weight:900;font-size:14.5px;color:#fff;background:linear-gradient(135deg,#25306A,#101A3F);width:100%;margin-top:12px;cursor:pointer}'
    + '#gb-root .btn.gold,#gb-modal .btn.gold{background:linear-gradient(135deg,#F0B54A,#D98525);color:#3A2205}#gb-root .btn.soft,#gb-modal .btn.soft{background:#F3EADA;color:#4A3B1E}'
    + '#gb-root .btn:disabled{opacity:.6;cursor:default}'
    + '#gb-root .l1{font-size:20px;font-weight:600;line-height:1.75;color:#2A1D07;margin:10px 0 2px}'
    + '#gb-root .hk{background:linear-gradient(160deg,#16224F,#0F1735);color:#fff;border:0}#gb-root .hk .eb{color:#F2C964}#gb-root .hk .gm{color:#FFE7A8}#gb-root .hk .mu{color:#B9C0DA}'
    + '#gb-root .ak{display:flex;gap:16px;align-items:center}#gb-root .ak .big{width:70px;height:70px;border-radius:20px;background:linear-gradient(160deg,#FFF1CF,#F8DC9C);display:flex;align-items:center;justify-content:center;font-size:42px;color:#6B430A;flex:none}'
    + '#gb-root .steps{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#gb-root .steps button{border:1.5px solid #E7DDC8;background:#fff;border-radius:11px;padding:6px 9px;font-size:12px;font-weight:800;color:#6A6F80;cursor:pointer}'
    + '#gb-root .steps button.ok{background:#E6F4EA;border-color:#BFE3C9;color:#1F7A3A}#gb-root .steps button.rd{background:#FFF1D6;border-color:#F0D49A;color:#8A5A0F}#gb-root .steps button.nx{background:#1D2333;border-color:#1D2333;color:#fff}'
    + '#gb-root .top{display:flex;justify-content:space-between;align-items:center;margin:4px 0 12px}#gb-root .top a{font-weight:900;color:#26336B;cursor:pointer;font-size:14.5px}'
    + '#gb-root .gb{background:linear-gradient(180deg,#FFFBF1,#FFF4DC);border:1px solid #F0DDB2;border-radius:24px;padding:16px;margin:10px 0 14px}'
    + '#gb-root .ln{padding:8px 10px;border-radius:14px;margin:0 -4px 6px;cursor:pointer;transition:background .2s}'
    + '#gb-root .ln .gm{font-size:22px;font-weight:600;line-height:1.65;color:#2A1D07}#gb-root .ln .s{font-size:13px;color:#8A6A35;font-weight:700;font-style:italic;line-height:1.4}#gb-root .ln .s.hi{font-style:normal;font-size:15px}'
    + '#gb-root .wbw{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}#gb-root .wd{background:#fff;border:1px solid #F0DDB2;border-radius:12px;padding:6px 9px;min-width:72px;max-width:220px;text-align:left}'
    + '#gb-root .wd b{display:block;font-size:17px;font-weight:700;color:#2A1D07;line-height:1.35}#gb-root .wd i{display:block;font-style:normal;font-size:11.5px;font-weight:800;color:#B4782A;line-height:1.3}#gb-root .wd i.hi{font-size:13.5px;font-weight:400}'
    + '#gb-root .wd span{display:block;font-size:12.5px;font-weight:700;color:#4A5064;line-height:1.3;margin-top:2px}#gb-root .ln.hd .wbw{justify-content:center}'
    + '#gb-root .hkheart{margin-top:14px;background:linear-gradient(160deg,#FFF6DF,#FFEFD0);border-color:#F0D49A}#gb-root .hkheart .hh{font-size:21px;font-weight:600;line-height:1.6;color:#2A1D07;margin-top:8px}#gb-root .hkheart .hm{font-size:15px;font-weight:700;color:#5A3D0A;line-height:1.45}'
    + '#gb-root .wd.nm{background:#FBF7EE;border-style:dashed}#gb-root .wd .pa{font-size:13.5px;font-weight:500;color:#3A4057;line-height:1.45}'
    + '#gb-root .lm{margin-top:8px;font-size:14px;font-weight:600;color:#2B3567;background:#EEF1FB;border-radius:12px;padding:8px 11px;line-height:1.45}#gb-root .lm b{font-size:10.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#6A74A8;margin-right:6px}'
    + '#gb-root .hero.home{height:190px}#gb-root .hero.home img{object-position:30% 58%}#gb-root .hero.home .tx{bottom:16px;right:260px}#gb-root .hero.home .tx .gm{font-size:27px}'
    + '#gb-root .lvb{position:absolute;right:14px;top:14px;z-index:3;display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;border:0;border-radius:18px;padding:10px 16px 11px;cursor:pointer;background:linear-gradient(135deg,#FFF6DC,#F7D688);color:#3A2205;box-shadow:0 10px 24px rgba(0,0,0,.28),0 0 0 2px rgba(255,255,255,.55);transition:transform .2s}#gb-root .lvb:hover{transform:translateY(-2px)}'
    + '#gb-root .lvb .lk{font-size:11px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#8A5A0F}#gb-root .lvb b{font-size:16px;font-weight:900;line-height:1.3}#gb-root .lvb b .gm{font-size:15px}#gb-root .lvb .ch{margin-top:5px;font-size:12.5px;font-weight:900;background:#1D2333;color:#fff;border-radius:99px;padding:4px 11px}'
    + '#gb-root .now{margin-top:14px;border:1.5px solid #F0D49A;background:linear-gradient(160deg,#FFFDF6,#FFF6E2)}#gb-root .nw{display:flex;gap:18px;align-items:center}#gb-root .nl{flex:1;min-width:0}#gb-root .nr{flex:0 0 240px}#gb-root .now h2{font-size:24px}#gb-root .now .l1{margin:8px 0 0}'
    + '#gb-root .btn.big{font-size:16px;padding:15px 18px;margin-top:0;background:linear-gradient(135deg,#F0B54A,#D98525);color:#2A1700;box-shadow:0 10px 22px rgba(217,133,37,.3)}'
    + '#gb-root .how{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px}#gb-root .how div{display:grid;grid-template-columns:auto 1fr;column-gap:10px;align-items:center;background:#F4F6FD;border:1px solid #DFE4F5;border-radius:16px;padding:10px 12px}'
    + '#gb-root .how i{grid-row:span 2;font-style:normal;width:30px;height:30px;border-radius:50%;background:#26336B;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px}#gb-root .how b{font-size:13.5px;font-weight:900;color:#1D2333;line-height:1.25}#gb-root .how span{font-size:12px;font-weight:700;color:#5A6080;line-height:1.3}'
    + '#gb-root .how.sm{margin:0 0 12px}#gb-root .how.sm div{padding:8px 10px}#gb-root .how.sm i{width:24px;height:24px;font-size:12px}'
    + '#gb-root .all{margin-top:14px;background:#FFFDF8;border:1px solid #ECE3D2;border-radius:18px;padding:12px 16px}#gb-root .all summary{cursor:pointer;font-weight:900;font-size:14px;color:#26336B}'
    + '@media(max-width:700px){#gb-root .hero.home{height:230px}#gb-root .hero.home .tx{right:16px}#gb-root .hero.home .tx .gm{font-size:23px}#gb-root .lvb{left:12px;right:auto;top:12px;padding:8px 13px 9px}#gb-root .nw{flex-direction:column;align-items:stretch;gap:10px}#gb-root .nr{flex:none}#gb-root .how{grid-template-columns:1fr;gap:6px}#gb-root .how.sm{grid-template-columns:repeat(3,1fr)}#gb-root .how.sm span{display:none}}'
    + '#gb-root.wide{max-width:1280px}#sw-bar.gb.wide{max-width:1280px}'
    + '#gb-root .hero.home{height:150px}#gb-root .hero.home .tx{right:24px;bottom:16px}#gb-root .hero.home .tx .gm{font-size:30px}'
    + '#gb-root .hkt{margin-top:14px;background:linear-gradient(160deg,#16224F,#0F1735);color:#fff;border-radius:22px;padding:18px 22px 20px;box-shadow:0 10px 26px rgba(14,22,52,.2);text-align:center}'
    + '#gb-root .hkh .gm{display:block;font-size:22px;font-weight:700;color:#F2C964}#gb-root .hkh small{display:block;font-size:12px;font-weight:800;color:#B9C0DA;letter-spacing:.04em;margin-top:1px}'
    + '#gb-root .hkb{margin:12px auto 0;max-width:1000px;font-size:20px;line-height:1.9;color:#FFF1CC;font-weight:600}#gb-root .hkb .hd{font-size:16px;color:#F2C964;line-height:1.6}'
    + '#gb-root .hkgo{width:auto;display:inline-flex;margin:14px auto 0;padding:12px 22px}#gb-root .hkgo .gm{font-size:15px}'
    + '#gb-root .g3{display:grid;grid-template-columns:270px minmax(0,1fr) 370px;gap:16px;margin-top:16px;align-items:start}'
    + '#gb-root .lvcol{position:sticky;top:90px}#gb-root .lvc{background:#FFFDF8;border:1.5px solid #ECE3D2;border-radius:18px;padding:12px 12px 10px;margin-bottom:10px;cursor:pointer;transition:border-color .2s,box-shadow .2s}'
    + '#gb-root .lvc:hover{border-color:#E2C88E;box-shadow:0 8px 20px rgba(60,40,10,.08)}#gb-root .lvc.on{border-color:#26336B;background:linear-gradient(160deg,#F3F5FF,#FFFDF8);box-shadow:0 0 0 3px rgba(38,51,107,.1)}'
    + '#gb-root .lt{display:flex;align-items:center;gap:10px}#gb-root .lt>i{font-style:normal;flex:none;width:32px;height:32px;border-radius:50%;background:#F3EADA;color:#6B5530;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px}#gb-root .lvc.on .lt>i{background:#26336B;color:#fff}'
    + '#gb-root .ln2{flex:1;min-width:0}#gb-root .ln2 b{display:block;font-size:17px;font-weight:700;color:#2A1D07;line-height:1.3}#gb-root .ln2 span{display:block;font-size:12.5px;font-weight:800;color:#6A6F80}'
    + '#gb-root .ar{flex:none;width:28px;height:28px;border-radius:50%;background:#F3EADA;color:#6B5530;display:flex;align-items:center;justify-content:center;font-size:13px;transition:transform .25s}#gb-root .lvc:hover .ar,#gb-root .lvc.open .ar{transform:rotate(180deg)}'
    + '#gb-root .lp .bar{height:6px;margin:9px 0 3px}#gb-root .lp small{font-size:11.5px;font-weight:800;color:#8A8576}'
    + '#gb-root .more{max-height:0;overflow:hidden;transition:max-height .35s ease}#gb-root .lvc:hover .more,#gb-root .lvc.open .more{max-height:260px}'
    + '#gb-root .more p{margin:8px 0 0;font-size:12.8px;font-weight:700;color:#3A4057;line-height:1.45}#gb-root .more .fr{font-size:12px;color:#8A8576}#gb-root .more .fr b{color:#1F7A3A}#gb-root .pick{display:inline-block;margin-top:8px;font-size:12.5px;font-weight:900;color:#26336B}'
    + '#gb-root .mid>.card{margin-top:12px}#gb-root .lvh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}#gb-root .lvh b{font-size:19px;color:#2A1D07}#gb-root .lvh span{font-weight:900;font-size:14px;color:#6A6F80}#gb-root .lvh .eb{font-size:11px}'
    + '#gb-root .mid .now{margin-top:8px}#gb-root .mid .now .btn.big{margin-top:14px}#gb-root .mid .now .bar{margin-top:14px}'
    + '#gb-root .flow{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:12px}#gb-root .flow span{display:inline-flex;align-items:center;gap:6px;background:#F4F6FD;border:1px solid #DFE4F5;border-radius:99px;padding:5px 11px 5px 5px;font-size:12.5px;font-weight:900;color:#1D2333}#gb-root .flow i{font-style:normal;width:22px;height:22px;border-radius:50%;background:#26336B;color:#fff;display:flex;align-items:center;justify-content:center;font-size:11.5px}#gb-root .flow em{font-style:normal;color:#9AA0B8;font-weight:900}'
    + '#gb-root .paath{position:sticky;top:90px;background:linear-gradient(180deg,#FFFBF1,#FFF4DC);border:1px solid #F0DDB2;border-radius:22px;overflow:hidden;display:flex;flex-direction:column;max-height:calc(100vh - 110px)}'
    + '#gb-root .pth{padding:14px 16px 10px;border-bottom:1px solid #F0DDB2;background:#FFF8E8}#gb-root .pth .tog{margin:8px 0 0}#gb-root .pth .tog button{padding:5px 10px;font-size:12px}'
    + '#gb-root .pbody{overflow-y:auto;padding:6px 14px 18px;-webkit-overflow-scrolling:touch}#gb-root .pgt{text-align:center;font-size:20px;font-weight:700;color:#7A5313;margin-top:10px}#gb-root .pgn{text-align:center;font-size:11px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#B4782A;margin-bottom:4px}'
    + '#gb-root .pp{position:relative;padding:6px 8px;border-radius:12px;margin:2px -4px}#gb-root .pp.tap{cursor:pointer}#gb-root .pp.tap:hover{background:#fff;box-shadow:0 0 0 1px #F0D49A}#gb-root .pp.cur{background:#fff;box-shadow:0 0 0 2px #F2C964}'
    + '#gb-root .pl .gm{font-size:17.5px;font-weight:600;line-height:1.7;color:#2A1D07}#gb-root .pl .s{font-size:12px;color:#8A6A35;font-weight:700;font-style:italic;line-height:1.35;margin-bottom:3px}#gb-root .pl .s.hi{font-style:normal;font-size:13.5px}#gb-root .pl.hd{text-align:center}#gb-root .pl.hd .gm{font-size:15px;color:#8A6A35}'
    + '#gb-root .pp .lk{display:none;font-size:11.5px;font-weight:900;color:#26336B;margin-top:2px}#gb-root .pp.tap:hover .lk,#gb-root .pp.cur .lk{display:block}'
    + '@media(max-width:1180px){#gb-root .g3{grid-template-columns:240px minmax(0,1fr)}#gb-root .paath{grid-column:1 / -1;position:relative;top:0;max-height:620px}}'
    + '@media(max-width:760px){#gb-root .hero.home{height:170px}#gb-root .hero.home .tx .gm{font-size:24px}#gb-root .hkt{padding:16px 14px}#gb-root .hkb{font-size:18px}#gb-root .hkgo{width:100%;flex-wrap:wrap}#gb-root .g3{grid-template-columns:1fr}#gb-root .lvcol{position:relative;top:0}#gb-root .paath{max-height:70vh}}'
    + '#gb-root .hero.sl{height:auto!important;display:flex;align-items:center;gap:14px;padding:14px 18px;background:linear-gradient(120deg,#FFF6DF,#FFEFD0);border:1px solid #F0D49A;box-shadow:none}#gb-root .hero.sl:after{display:none}'
    + '#gb-root .hero.sl .tx{position:static;color:#2A1D07}#gb-root .hero.sl .tx .gm{font-size:24px;text-shadow:none}#gb-root .hero.sl .tx small{opacity:1;color:#7A5313}#gb-root .hero.sl .back{position:static;flex:none;background:#fff;color:#26336B;border:1px solid #F0D49A;cursor:pointer}'
    + '#gb-root .lvcol{position:relative!important;top:0!important}#gb-root .lvc{padding:10px 12px;margin-bottom:8px}'
    + '#gb-root .stw{margin-top:6px;background:#FFFDF8;border:1.5px solid #ECE3D2;border-radius:18px;overflow:hidden}#gb-root .sth{display:flex;align-items:baseline;justify-content:space-between;padding:10px 12px 8px;border-bottom:1px solid #F1E9D8}#gb-root .sth small{font-size:12px;font-weight:800;color:#8A8576}'
    + '#gb-root .stl{position:relative;max-height:460px;overflow-y:auto;padding:6px;-webkit-overflow-scrolling:touch}'
    + '#gb-root .si{display:flex;align-items:center;gap:9px;width:100%;text-align:left;border:0;background:transparent;border-radius:12px;padding:6px 8px;margin:1px 0;cursor:pointer;font:inherit;color:#1D2333}#gb-root .si:hover{background:#F6F1E6}'
    + '#gb-root .si i{font-style:normal;flex:none;width:26px;height:26px;border-radius:50%;border:1.5px solid #E7DDC8;background:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#6A6F80}'
    + '#gb-root .si span{flex:1;min-width:0;font-size:13px;font-weight:800;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#gb-root .si b{flex:none;font-size:13px}'
    + '#gb-root .si.ok{background:#E6F4EA}#gb-root .si.ok i{background:#2E9E52;border-color:#2E9E52;color:#fff}#gb-root .si.ok span{color:#1F6B35}#gb-root .si.ok b{color:#1F7A3A}#gb-root .si.ok:hover{background:#D8EEDF}'
    + '#gb-root .si.rd i{background:#FFF1D6;border-color:#F0D49A;color:#8A5A0F}'
    + '#gb-root .si.cur{background:#EEF1FB;box-shadow:inset 0 0 0 1.5px #26336B}#gb-root .si.cur i{background:#26336B;border-color:#26336B;color:#fff}#gb-root .si .td{font-size:10.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#26336B}'
    + '@media(max-width:760px){#gb-root .mid{order:-1}#gb-root .stl{max-height:340px}#gb-root .hero.sl .tx .gm{font-size:20px}}'
    + '#gb-root .now .l1{font-size:22px;margin:8px 0 0}#gb-root .now h2.en{font-size:19px;margin:6px 0 0;color:#3A4057}'
    + '#gb-root .si{align-items:flex-start}#gb-root .si i{margin-top:2px}#gb-root .si span{font-size:12px;color:#6A6F80}#gb-root .si span em{display:block;font-style:normal;font-size:14.5px;font-weight:600;color:#2A1D07;line-height:1.5;overflow:hidden;text-overflow:ellipsis}#gb-root .si b{margin-top:5px}#gb-root .si.ok span{color:#3C7A4E}#gb-root .si.ok span em{color:#1F6B35}'
    + '#gb-root .pgd{height:1px;background:#E8D3A6;margin:16px 30px 8px}'
    + '#gb-root .mean{margin-top:14px;background:#F4F6FD;border-color:#DFE4F5}#gb-root .mean h2{font-size:21px;margin:4px 0 0}'
    + '#gb-root .words .wg{font-size:18px;font-weight:600;color:#2A1D07;line-height:1.4}#gb-root .words i{display:block;font-size:12.5px;font-weight:800;font-style:italic;color:#8A6A35;margin:1px 0 3px}'
    + '#gb-root .lvr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:16px}'
    + '#gb-root .lv3{position:relative;text-align:left;font:inherit;color:#1D2333;cursor:pointer;background:#FFFDF8;border:1.5px solid #ECE3D2;border-radius:20px;padding:16px 16px 14px;display:flex;flex-direction:column;transition:border-color .2s,box-shadow .2s,transform .2s}'
    + '#gb-root .lv3:hover{border-color:#E2C88E;box-shadow:0 10px 24px rgba(60,40,10,.09);transform:translateY(-2px)}'
    + '#gb-root .lv3.on{border-color:#26336B;background:linear-gradient(160deg,#F3F5FF,#FFFDF8);box-shadow:0 0 0 3px rgba(38,51,107,.12)}'
    + '#gb-root .lv3 .no{position:absolute;right:14px;top:14px;width:30px;height:30px;border-radius:50%;background:#F3EADA;color:#6B5530;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px}#gb-root .lv3.on .no{background:#26336B;color:#fff}'
    + '#gb-root .lv3 b.gm{font-size:24px;font-weight:700;color:#2A1D07;line-height:1.3;padding-right:36px}#gb-root .lv3 .en{font-size:14px;font-weight:900;color:#6A6F80}'
    + '#gb-root .lv3 p{margin:8px 0 10px;font-size:13px;font-weight:700;line-height:1.45;color:#4A5068}'
    + '#gb-root .lv3 .pr{margin-top:auto}#gb-root .lv3 .bar{display:block;height:6px;margin:0 0 4px}#gb-root .lv3 small{font-size:12px;font-weight:800;color:#8A8576}'
    + '#gb-root .lv3 .sg{align-self:flex-start;margin-top:8px;font-size:11px;font-weight:900;color:#1F7A3A;background:#E6F4EA;border-radius:99px;padding:3px 9px}'
    + '#gb-root .stp{position:relative;margin-top:16px;background:#FFFDF8;border:1.5px solid #26336B;border-radius:22px;padding:16px;box-shadow:0 10px 26px rgba(38,51,107,.08)}'
    + '#gb-root .stp:before{content:"";position:absolute;top:-10px;left:var(--p);margin-left:-9px;width:18px;height:18px;background:#FFFDF8;border-left:1.5px solid #26336B;border-top:1.5px solid #26336B;transform:rotate(45deg)}'
    + '#gb-root .sph{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}#gb-root .sht{flex:1;min-width:0}#gb-root .sht b{font-size:22px;color:#2A1D07;margin-right:8px}#gb-root .sht span{font-size:14px;font-weight:900;color:#6A6F80}'
    + '#gb-root .pbtn{width:auto;margin:0;padding:9px 16px;font-size:13.5px}'
    + '#gb-root .stg{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}'
    + '#gb-root .st3{display:flex;align-items:flex-start;gap:10px;text-align:left;font:inherit;color:#1D2333;cursor:pointer;background:#fff;border:1.5px solid #ECE3D2;border-radius:14px;padding:10px 12px;transition:border-color .2s,box-shadow .2s}'
    + '#gb-root .st3:hover{border-color:#E2C88E;box-shadow:0 6px 16px rgba(60,40,10,.08)}'
    + '#gb-root .st3 .n{flex:none;width:28px;height:28px;border-radius:50%;border:1.5px solid #E7DDC8;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:900;color:#6A6F80}'
    + '#gb-root .st3 .t{flex:1;min-width:0}#gb-root .st3 em{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-style:normal;font-size:16px;font-weight:600;line-height:1.5;color:#2A1D07}#gb-root .st3 .t>span{display:block;font-size:12.5px;font-weight:800;color:#6A6F80;margin-top:2px}'
    + '#gb-root .st3 b{flex:none;font-size:14px;margin-top:4px}#gb-root .st3 .td{font-size:10.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#26336B}'
    + '#gb-root .st3.ok{background:#E6F4EA;border-color:#BFE3C9}#gb-root .st3.ok .n{background:#2E9E52;border-color:#2E9E52;color:#fff}#gb-root .st3.ok em{color:#1F6B35}#gb-root .st3.ok .t>span{color:#3C7A4E}#gb-root .st3.ok b{color:#1F7A3A}'
    + '#gb-root .st3.rd{background:#FFF8E8;border-color:#F0D49A}#gb-root .st3.rd .n{background:#FFF1D6;border-color:#F0D49A;color:#8A5A0F}'
    + '#gb-root .st3.cur{border-color:#26336B;box-shadow:0 0 0 2px rgba(38,51,107,.15)}#gb-root .st3.cur .n{background:#26336B;border-color:#26336B;color:#fff}'
    + '#gb-root .hk5{position:relative;margin-top:14px;background:linear-gradient(180deg,#FFFCF5 0%,#FBF4E4 100%);border:1px solid #EEDFC0;border-radius:26px;padding:26px 28px 22px;text-align:center;box-shadow:0 1px 0 #fff inset,0 12px 30px rgba(120,84,20,.07)}'
    + '#gb-root .hk5h .orn{display:block;width:120px;height:2px;margin:0 auto 14px;background:linear-gradient(90deg,transparent,#D9A441,transparent);border-radius:2px}'
    + '#gb-root .hk5h .t1{font-size:28px;font-weight:700;color:#8A5A12;line-height:1.3}#gb-root .hk5h .t2{font-size:15px;font-weight:900;color:#3B3F55;letter-spacing:.02em;margin-top:2px}#gb-root .hk5h .t3{font-size:12.5px;font-weight:700;color:#9A8F78;margin-top:4px}'
    + '#gb-root .hk5t{display:inline-flex;gap:2px;margin:16px auto 6px;background:#F3E8D2;border-radius:99px;padding:4px}#gb-root .hk5t button{border:0;background:none;font:inherit;font-size:13.5px;font-weight:800;color:#7A6A4E;padding:7px 16px;border-radius:99px;cursor:pointer;transition:background .2s,color .2s}#gb-root .hk5t button.gm{font-size:15px;font-weight:600}#gb-root .hk5t button.hi{font-size:15px}#gb-root .hk5t button.on{background:#fff;color:#2A1D07;box-shadow:0 1px 4px rgba(90,60,10,.15)}'
    + '#gb-root .hk5b{max-width:820px;margin:8px auto 0;position:relative}#gb-root .hk5b.cl{max-height:none}#gb-root .hk5b.cl:after{content:"";position:absolute;left:0;right:0;bottom:0;height:70px;background:linear-gradient(rgba(251,244,228,0),#FBF4E4);pointer-events:none}'
    + '#gb-root .hk5b .hd{font-size:15.5px;font-weight:600;color:#A0782E;margin:6px 0 8px}'
    + '#gb-root .hk5b .pk{padding:7px 14px;border-radius:16px}#gb-root .hk5b .pk .gm{font-size:21px;font-weight:500;line-height:1.75;color:#33240C}'
    + '#gb-root .hk5b .pk .tr{font-size:14.5px;font-weight:700;line-height:1.5;color:#5D6480;margin:1px auto 4px;max-width:680px}#gb-root .hk5b .pk .tr.hi{font-size:16px;font-weight:400;color:#565C78}'
    + '#gb-root .hk5b .rl{font-size:11.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#B07D22;margin:10px 0 2px}#gb-root .hk5b .rl .gm{font-size:13px;letter-spacing:0;text-transform:none}'
    + '#gb-root .hk5b .pk.rh{background:rgba(242,201,100,.18)}#gb-root .hk5b .pk.rh .gm{color:#5A3A00;font-weight:600}#gb-root .hk5b .pk.rh+.pk:not(.rh){margin-top:6px}'
    + '#gb-root .hk5m{border:0;background:none;font:inherit;font-size:13.5px;font-weight:900;color:#8A5A12;cursor:pointer;padding:8px 14px;margin-top:2px}#gb-root .hk5m:hover{text-decoration:underline}'
    + '#gb-root .hk5f{margin-top:8px}#gb-root .hk5 .hkgo{width:auto;display:inline-flex;margin:6px auto 0;padding:12px 22px;box-shadow:0 8px 18px rgba(217,133,37,.22)}'
    + '#gb-root .lv3 p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#gb-root .stg{grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}#gb-root .st3{padding:12px 14px}'
    + '@media(max-width:760px){#gb-root .hk5{padding:20px 14px 16px;border-radius:22px}#gb-root .hk5h .t1{font-size:23px}#gb-root .hk5t{display:flex;margin:14px 0 4px}#gb-root .hk5t button{flex:1;padding:7px 6px}#gb-root .hk5b .pk{padding:6px 6px}#gb-root .hk5b .pk .gm{font-size:18.5px}#gb-root .hk5b .pk .tr{font-size:13.5px}#gb-root .hk5 .hkgo{width:100%;flex-wrap:wrap}#gb-root .stg{grid-template-columns:1fr}}'
    + '#gb-root .stp{animation:gbIn .28s ease both}#gb-root .stp.bye{animation:gbOut .25s ease both}@keyframes gbIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}@keyframes gbOut{from{opacity:1;transform:none}to{opacity:0;transform:translateY(-8px)}}'
    + '#gb-root .paath.full{position:relative;top:0;max-height:none;margin-top:10px}#gb-root .paath.full .pbody{overflow:visible}'
    + '@media(max-width:760px){#gb-root .lvr{gap:8px}#gb-root .lv3{padding:12px 10px;border-radius:16px}#gb-root .lv3 b.gm{font-size:17px;padding-right:0}#gb-root .lv3 .en{font-size:12px}#gb-root .lv3 .no{display:none}#gb-root .lv3 p,#gb-root .lv3 .sg{display:none}#gb-root .lv3 .pr{margin-top:8px}#gb-root .lv3 small{font-size:11px}#gb-root .stp{padding:12px}#gb-root .sht b{font-size:19px}#gb-root .pbtn{width:100%}}'
    + '#gb-root .ln.cur{background:#fff;box-shadow:0 0 0 2px #F2C964}#gb-root .ln.hd{text-align:center}#gb-root .ln.hd .gm{font-size:16px;color:#8A6A35}#gb-root .ln.hd .s{font-size:12px}'
    + '#gb-root .tog{display:inline-flex;background:#F3EADA;border-radius:99px;padding:3px;margin:0 0 8px}#gb-root .tog button{border:0;background:none;font-size:12.5px;font-weight:800;padding:6px 12px;border-radius:99px;color:#7A6A4E;cursor:pointer}#gb-root .tog button.on{background:#fff;color:#1D2333;box-shadow:0 1px 3px rgba(0,0,0,.1)}'
    + '#gb-root .words{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:8px}#gb-root .words div{background:#fff;border:1px solid #ECE3D2;border-radius:14px;padding:10px 12px}#gb-root .words b{display:block;font-size:13.5px}#gb-root .words span{font-size:12.5px;color:#6A6F80;font-weight:700;line-height:1.35;display:block}'
    + '#gb-root .p{font-size:14.5px;line-height:1.55;font-weight:600;margin-top:6px}'
    + '#gb-root .tip{display:flex;gap:10px;background:#EEF1FB;border-radius:16px;padding:12px 14px;font-size:13.5px;font-weight:700;color:#2B3567;line-height:1.45;margin-top:12px}'
    + '#gb-root .meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#gb-root .meta span{font-size:12px;font-weight:800;background:#F3EADA;color:#6B5530;border-radius:99px;padding:4px 10px}'
    + '#gb-root .hl{padding:9px 4px;border-bottom:1px dashed #EADFC9}#gb-root .hl .gm{font-size:20px;font-weight:600;line-height:1.6;color:#2A1D07}#gb-root .hl .s{font-size:12.5px;color:#8A6A35;font-weight:700;font-style:italic}#gb-root .hl .s.hi{font-style:normal;font-size:14.5px}#gb-root .hl .en{font-size:13px;color:#4A5064;font-weight:600;margin-top:3px}'
    + '#gb-root .hl.rh{background:linear-gradient(90deg,#FFF1CC,#FFF8E6);border-radius:14px;padding:10px 12px;margin:4px -6px;border:0}#gb-root .rhl{display:inline-block;font-size:10.5px;font-weight:900;letter-spacing:.05em;background:#D98525;color:#fff;border-radius:99px;padding:2px 9px;margin:10px 0 2px}'
    + '#gb-root .hd{text-align:center}#gb-root .src{font-size:12px;text-align:center;color:#6A6F80;font-weight:700;margin-top:12px}#gb-root .src a{color:#26336B}'
    + '#gb-root .ready{background:#E6F4EA;border:1px solid #BFE3C9;color:#1F5F32;border-radius:16px;padding:12px 14px;font-weight:800;font-size:14px;margin-top:12px;text-align:center}'
    + '#gb-root .ready.w{background:#FFF6E0;border-color:#F0D49A;color:#7A4E0C}'
    + '#gb-root .pa{display:flex;justify-content:center;margin:18px 0 6px}#gb-root .pa button{border:1.5px dashed #CFC4AE;background:none;border-radius:99px;padding:8px 16px;font-weight:800;font-size:13px;color:#6A6F80;cursor:pointer}'
    // parent sheet
    + '#gb-modal{position:fixed;inset:0;z-index:2147483000;background:rgba(14,22,52,.55);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:24px 12px 40px}'
    + '#gb-modal .sh{background:#F6F3EC;border-radius:26px;max-width:560px;width:100%;padding:22px 20px 24px;box-shadow:0 30px 70px rgba(0,0,0,.3);position:relative}'
    + '#gb-modal h1{font-size:25px;margin:2px 0 4px;color:#1D2333}#gb-modal .mu{color:#5C6070;font-size:13.5px;font-weight:700}'
    + '#gb-modal .x{position:absolute;right:14px;top:14px;width:34px;height:34px;border-radius:50%;border:0;background:#E9E3D6;font-size:18px;cursor:pointer;color:#4A4535}'
    + '#gb-modal .opt{display:flex;gap:12px;background:#fff;border:1.5px solid #E5DFD2;border-radius:18px;padding:14px;margin-top:10px;cursor:pointer}#gb-modal .opt.on{border-color:#1D2333;box-shadow:0 0 0 3px rgba(29,35,51,.08)}'
    + '#gb-modal .opt .r{width:20px;height:20px;border-radius:50%;border:2px solid #C9C2B2;flex:none;margin-top:2px}#gb-modal .opt.on .r{border:6px solid #1D2333}'
    + '#gb-modal .opt h4{margin:0;font-size:15.5px;font-weight:900}#gb-modal .opt p{margin:3px 0 0;font-size:12.8px;color:#5C6070;line-height:1.4;font-weight:600}#gb-modal .tag{display:inline-block;font-size:10.5px;font-weight:900;border-radius:99px;padding:2px 8px;margin-left:6px;background:#E6F4EA;color:#1F7A3A;vertical-align:2px}'
    + '#gb-modal select,#gb-modal input{width:100%;border:1.5px solid #E5DFD2;border-radius:14px;padding:11px 12px;font-weight:800;font-size:15px;background:#fff;margin-top:8px}'
    + '#gb-modal .sec{margin-top:20px;font-weight:900;font-size:15px}#gb-modal .err{color:#B42318;font-weight:800;font-size:13px;margin-top:6px}'
    + '#gb-modal .row{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #E5DFD2;border-radius:14px;padding:10px 12px;margin-top:8px}#gb-modal .row .t{flex:1;font-weight:800;font-size:13.5px}#gb-modal .row .t small{display:block;font-weight:700;color:#7A7466;font-size:12px}'
    + '#gb-modal .row button{border:0;border-radius:11px;padding:8px 11px;font-weight:900;font-size:12.5px;cursor:pointer}#gb-modal .row .yes{background:#1F7A3A;color:#fff}#gb-modal .row .no{background:#F0ECE3;color:#4A4535}'
    + '#gb-modal .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#gb-modal .chips button{border:1.5px solid #E5DFD2;background:#fff;border-radius:10px;padding:6px 9px;font-size:12px;font-weight:800;color:#8A8576;cursor:pointer}#gb-modal .chips button.ok{background:#E6F4EA;border-color:#BFE3C9;color:#1F7A3A}'
    + '@media(max-width:640px){#gb-root .hero{height:300px}#gb-root .hero img{object-position:16% 55%}#gb-root .hero .tx .gm{font-size:26px}}';
    document.head.appendChild(s);
  }

  // ---------- progress (profile_data.gurbani) ----------
  function load(){
    var pd = (typeof window.niyamProfileData === 'function' && window.niyamProfileData()) || {};
    var g = pd.gurbani || {};
    ST = { level:g.level || '', from:g.from || {}, done:g.done || {}, ready:g.ready || {} };
  }
  async function save(){
    try{ if(typeof window.niyamSaveProfileData === 'function') await window.niyamSaveProfileData({ gurbani:ST }); return true; }
    catch(e){ console.warn('[gurbani] save:', e); return false; }
  }
  function cls(){ var c = String(window.niyamChildClass || '').match(/\d+/); return c ? +c[0] : 0; }
  function suggested(){ var c = cls(); return c >= 8 ? 'gutka' : c >= 6 ? 'japji' : 'pehla'; }
  function lv(key){ return (LEVELS || []).filter(function(x){ return x.key === (key || ST.level || 'pehla'); })[0] || LEVELS[0]; }
  function isDone(k, n){ return !!((ST.done[k] || {})[n]) || n < (ST.from[k] || 1); }
  function isReady(k, n){ return !!((ST.ready[k] || {})[n]) && !((ST.done[k] || {})[n]); }
  function nextStep(L){ var p = L.parts.filter(function(p){ return !isDone(L.key, p.n); })[0]; return p || null; }
  function countDone(L){ return L.parts.filter(function(p){ return isDone(L.key, p.n); }).length; }

  // ---------- content: gurbani.js from the private bucket, kept on this device ----------
  var loading = null, NEED = '2026-12-02';   // the oldest lessons file this page expects (word by word for Japji Sahib)
  function idb(){ return new Promise(function(res){ try{ var q = indexedDB.open('niyam-content', 1); q.onupgradeneeded = function(){ q.result.createObjectStore('files', { keyPath:'name' }); }; q.onsuccess = function(){ res(q.result); }; q.onerror = q.onblocked = function(){ res(null); }; }catch(e){ res(null); } }); }
  function idbGet(db){ return new Promise(function(res){ if(!db) return res(null); try{ var q = db.transaction('files').objectStore('files').get('gurbani.js'); q.onsuccess = function(){ res(q.result || null); }; q.onerror = function(){ res(null); }; }catch(e){ res(null); } }); }
  function run(text){ var el = document.createElement('script'); el.textContent = text + '\n//# sourceURL=niyam-content/gurbani.js'; document.head.appendChild(el); el.remove(); }
  function content(){
    if(window.NIYAM_GURBANI) return Promise.resolve(true);
    if(loading) return loading;
    loading = (async function(){
      var db = await idb(), old = await idbGet(db), stamp = null;
      try{
        var L = await window.sb.storage.from('content').list('', { limit:100, search:'gurbani.js' });
        var o = L && L.data && L.data.filter(function(x){ return x.name === 'gurbani.js'; })[0];
        if(o) stamp = String((o.metadata && (o.metadata.eTag || o.metadata.size)) || '') + '|' + String(o.updated_at || '');
      }catch(e){}
      // a fresh copy: a signed link with a unique ending, so no browser or server cache can hand back an old file
      async function fresh(){
        try{
          var s = await window.sb.storage.from('content').createSignedUrl('gurbani.js', 120);
          if(s && s.data && s.data.signedUrl){ var r = await fetch(s.data.signedUrl + '&fresh=' + Date.now(), { cache:'no-store' }); if(r.ok) return await r.text(); }
        }catch(e){ console.warn('[gurbani] signed link:', e); }
        try{ var d = await window.sb.storage.from('content').download('gurbani.js'); if(d && d.data) return await d.data.text(); }catch(e){ console.warn('[gurbani] download:', e); }
        return null;
      }
      function keep(t){ try{ if(db) db.transaction('files', 'readwrite').objectStore('files').put({ name:'gurbani.js', stamp:stamp, text:t }); }catch(e){} }
      if(stamp && old && old.stamp === stamp && old.text && (old.text.match(/"v":"([\d-]+)"/) || [])[1] >= NEED){ run(old.text); }
      else if(stamp || !old){
        var t = await fresh();
        if(t){ run(t); keep(t); }
      }
      if(!window.NIYAM_GURBANI && old && old.text) run(old.text);          // offline: the copy on this device
      loading = null;
      return !!window.NIYAM_GURBANI;
    })();
    return loading;
  }

  // ---------- English letters for the Hukamnama (same rules as the content file) ----------
  function say(t, g){
    t = String(t || '').replace('ikOankaar', 'Ik Onkaar').replace(/\(n\)/g, 'n').replace(/\|\|/g, '').replace(/'/g, '').replace(/(^|\s)\d+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    var gw = String(g || '').replace(/॥/g, ' ').replace('ੴ', 'ਇਕ ਓਅੰਕਾਰ').split(/\s+/).filter(function(w){ return w && !/^[੦-੯]+$/.test(w); }), rw = t.split(' ');
    if(gw.length === rw.length) rw = rw.map(function(b, i){ return (/ਦ/.test(gw[i]) && !/ਧ/.test(gw[i])) ? b.replace(/dh/g, 'd') : b; });
    t = rw.map(function(b){ b = b.replace(/Th/g, 'th').replace(/T/g, 't').replace(/R/g, 'r'); if(b === 'k') b = 'ki'; if(/^naanak/.test(b)) b = b.charAt(0).toUpperCase() + b.slice(1); return b.replace(/^anmirat/, 'amrit'); }).join(' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  var fix = function(g){ return String(g || '').replace(/ਂ([ਾ-ੌ])/g, '$1ਂ'); };

  // ---------- today's Hukamnama (BaniDB publishes Sri Darbar Sahib's daily Hukamnama) ----------
  function hukam(){
    var key = 'niyam_hukam2_' + today();
    try{ var c = localStorage.getItem(key); if(c){ V.hk = JSON.parse(c); return Promise.resolve(); } }catch(e){}
    return fetch('https://api.banidb.com/v2/hukamnamas/today').then(function(r){ return r.json(); }).then(function(d){
      var S = (d.shabads || []).map(function(s){
        var i = s.shabadInfo || {};
        return { ang:i.pageNo, raag:(i.raag && i.raag.english) || '', by:(i.writer && i.writer.english) || '',
          lines:(s.verses || []).map(function(v){ return { g:fix(v.verse.unicode), say:say(v.transliteration && v.transliteration.english, v.verse.unicode), hi:fix(v.transliteration && v.transliteration.hindi), en:String((v.translation && v.translation.en && (v.translation.en.bdb || v.translation.en.ssk)) || '').replace(/\s*\|\|[^|]*\|\|/g, '').trim(), pss:(v.translation && v.translation.pu && v.translation.pu.pss && v.translation.pu.pss.unicode) || '', him:(v.translation && v.translation.hi && v.translation.hi.ss) || '' }; }) };
      });
      var dt = d.date && d.date.gregorian ? d.date.gregorian : null;
      V.hk = { date:dt ? (dt.year + '-' + String(dt.month).padStart(2, '0') + '-' + String(dt.date).padStart(2, '0')) : today(), shabads:S };
      try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf('niyam_hukam') === 0 && k !== key) localStorage.removeItem(k); }); if(V.hk.date === today()) localStorage.setItem(key, JSON.stringify(V.hk)); }catch(e){}
    }).catch(function(){ V.hkErr = true; });
  }
  // the Rahao lines: the line with ਰਹਾਉ and the lines just before it, back to the last verse number
  function rahao(lines){
    var out = {}, r = -1; lines.forEach(function(l, i){ if(r < 0 && /ਰਹਾਉ/.test(l.g)) r = i; });
    if(r < 0) return out; out[r] = 1;
    for(var i = r - 1; i > 0; i--){ if(/॥[੦-੯]+॥\s*$/.test(lines[i].g) || /ਮਹਲਾ|ਸਲੋਕੁ?\s*॥?$/.test(lines[i].g)) break; out[i] = 1; }
    return out;
  }
  function isHead(l, i){ return i === 0 && /ਮਹਲਾ|ਰਾਗੁ|ਸਲੋਕ|ਭਗਤ|ਬਾਣੀ/.test(l.g) && !/॥[੦-੯]+॥/.test(l.g); }
  function fmtDate(s){ try{ return new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short', year:'numeric' }); }catch(e){ return s; } }

  // ---------- Gurmukhi letter of the day: the 35 letters (Painti) ----------
  var PAINTI = [['ੳ','Oorhaa'],['ਅ','Airhaa'],['ੲ','Eeree'],['ਸ','Sassaa'],['ਹ','Haahaa'],['ਕ','Kakkaa'],['ਖ','Khakhkhaa'],['ਗ','Gaggaa'],['ਘ','Ghaggaa'],['ਙ','Nganngaa'],['ਚ','Chachchaa'],['ਛ','Chhachhchhaa'],['ਜ','Jajjaa'],['ਝ','Jhajjaa'],['ਞ','Nyannyaa'],['ਟ','Tainkaa'],['ਠ','Thaththaa'],['ਡ','Daddaa'],['ਢ','Dhaddaa'],['ਣ','Naanaa'],['ਤ','Tattaa'],['ਥ','Thatthaa'],['ਦ','Daddaa'],['ਧ','Dhaddaa'],['ਨ','Nannaa'],['ਪ','Pappaa'],['ਫ','Phaphphaa'],['ਬ','Babbaa'],['ਭ','Bhabbaa'],['ਮ','Mammaa'],['ਯ','Yayyaa'],['ਰ','Raaraa'],['ਲ','Lallaa'],['ਵ','Vaavaa'],['ੜ','Rhaarhaa']];
  function letter(){ var d = Math.floor((Date.now() + 5.5 * 3600000) / 86400000); return { i:d % 35, l:PAINTI[d % 35] }; }

  // ---------- drawing ----------
  function hero(sm, back, tag, big, sub){
    return '<div class="hero sl">' + (back ? '<span class="back" data-gb="home">← Gurbani</span>' : '')
      + '<div class="tx"><div class="gm">' + big + '</div><small>' + esc(sub) + (tag ? ' · ' + esc(tag) : '') + '</small></div></div>';
  }
  // BaniDB marks the Mool Mantar as a heading; for a child it is the line to learn, not a heading
  function isHd(l){ return !!l.head && !/^ੴ ਸਤਿ ਨਾਮੁ/.test(l.g); }
  // the Gurbani home (Pooja, 2 Dec): the greeting; today's Hukamnama in Gurmukhi; then three columns —
  // the levels on the left, the chosen level's lessons in the middle, the whole Bani on the right to recite
  // today's Hukamnama (Pooja, 3 Dec): one line at a time, Gurmukhi always on top;
  // English or Hindi meaning beneath each line only when the child asks for it
  function hukamTop(){
    var lg = V.hkLang || 'gm', hk = V.hk;
    var h = '<section class="hk5"><div class="hk5h"><span class="orn" aria-hidden="true"></span>'
      + '<div class="gm t1">ਅੱਜ ਦਾ ਹੁਕਮਨਾਮਾ</div><div class="t2">Today’s Hukamnama</div>'
      + '<div class="t3">' + (hk ? esc(fmtDate(hk.date)) + ' · ' : '') + 'Sri Darbar Sahib, Amritsar' + (hk && hk.shabads && hk.shabads[0] && hk.shabads[0].ang ? ' · Ang ' + esc(hk.shabads[0].ang) : '') + '</div></div>';
    if(hk && hk.shabads && hk.shabads.length){
      h += '<div class="hk5t" role="group" aria-label="Show the meaning in"><button class="gm' + (lg === 'gm' ? ' on' : '') + '" data-gb="hklang" data-s="gm">' + 'ਗੁਰਮੁਖੀ' + '</button><button class="' + (lg === 'en' ? 'on' : '') + '" data-gb="hklang" data-s="en">English</button><button class="hi' + (lg === 'hi' ? ' on' : '') + '" data-gb="hklang" data-s="hi">हिंदी</button></div>';
      var rows = [], cut = 0;
      hk.shabads.forEach(function(s){
        var R = rahao(s.lines), shown = false;
        s.lines.forEach(function(l, i){
          if(isHead(l, i)){ rows.push('<div class="gm hd">' + gk(l.g) + '</div>'); return; }
          var m = lg === 'en' ? l.en : lg === 'hi' ? (l.him || '') : '';
          rows.push((R[i] && !shown ? '<div class="rl"><span class="gm">ਰਹਾਉ</span> · the heart of today’s Hukamnama</div>' : '')
            + '<div class="pk' + (R[i] ? ' rh' : '') + '"><div class="gm">' + gk(l.g) + '</div>' + (m ? '<div class="tr' + (lg === 'hi' ? ' hi' : '') + '">' + esc(m) + '</div>' : '') + '</div>');
          if(R[i]) shown = true;
          if(R[i]) cut = rows.length;
        });
      });
      var lim = Math.max(cut + 1, lg === 'gm' ? 6 : 4), all = V.hkAll || rows.length <= lim + 2;
      h += '<div class="hk5b' + (all ? '' : ' cl') + '">' + (all ? rows : rows.slice(0, lim)).join('') + '</div>'
        + (all ? (rows.length > lim + 2 ? '<button class="hk5m" data-gb="hkall">Show less ▴</button>' : '') : '<button class="hk5m" data-gb="hkall">Read the full Hukamnama ▾</button>')
        + '<div class="hk5f"><button class="btn gold hkgo" data-gb="hukam"><span class="gm">ਅਰਥਾਂ ਸਹਿਤ ਪੜ੍ਹੋ</span> · Read with meaning, word by word →</button></div>';
    } else if(V.hkErr){
      h += '<div class="mu" style="margin-top:8px">Could not load today’s Hukamnama.</div><a class="btn gold hkgo" href="https://hs.sgpc.net/" target="_blank" rel="noopener" style="text-decoration:none">Open the SGPC website ↗</a>';
    } else h += '<div class="mu" style="margin-top:8px">Loading today’s Hukamnama…</div>';
    return h + '</section>';
  }
  function levelsCol(L){
    return '<div class="lvcol"><div class="eb" style="margin:0 0 8px 4px">Choose your level</div>' + LEVELS.map(function(l, i){
      var d = countDone(l), on = l.key === L.key;
      return '<div class="lvc' + (on ? ' on' : '') + (V.lvOpen === l.key ? ' open' : '') + '" data-gb="lvl" data-k="' + l.key + '" role="button" tabindex="0">'
        + '<div class="lt"><i>' + (i + 1) + '</i><div class="ln2"><b class="gm">' + l.gm + '</b><span>' + esc(l.name) + '</span></div><span class="ar" data-gb="lvx" data-k="' + l.key + '" role="button" aria-label="What is in this level">▾</span></div>'
        + '<div class="more"><p>' + esc(l.what) + '</p><p class="fr">' + l.parts.length + ' steps' + (d ? ' · ' + d + ' learned' : '') + '</p><p class="fr">' + esc(l.for) + (l.key === suggested() && cls() ? ' · <b>Suggested for Class ' + cls() + '</b>' : '') + '</p>' + (on ? '' : '<span class="pick">Choose this level →</span>') + '</div></div>';
    }).join('') + stepList(L) + '</div>';
  }
  function firstLine(p){ return p.lines.filter(function(l){ return !isHd(l); })[0] || p.lines[0]; }
  function stepList(L){
    var nx = nextStep(L), dn = countDone(L);
    return '<div class="stw"><div class="sth"><span class="eb">Steps</span><small>' + dn + ' of ' + L.parts.length + ' learned</small></div><div class="stl">'
      + L.parts.map(function(p){
        var ok = isDone(L.key, p.n), rd = isReady(L.key, p.n), cur = nx && nx.n === p.n;
        return '<button class="si' + (ok ? ' ok' : '') + (rd ? ' rd' : '') + (cur ? ' cur' : '') + '" data-gb="step" data-n="' + p.n + '" title="Step ' + p.n + ' · ' + esc(p.title) + (ok ? ' · learned' : rd ? ' · waiting for Mummy or Papa' : '') + '">'
          + '<i>' + p.n + '</i><span><em class="gm">' + gk(firstLine(p).g) + '</em>' + esc(p.title) + '</span>' + (ok ? '<b>✓</b>' : rd ? '<b>⏳</b>' : cur ? '<b class="td">Today</b>' : '') + '</button>';
      }).join('') + '</div></div>';
  }
  function centerCol(L){
    var nx = nextStep(L), dn = countDone(L), pct = Math.round(dn / L.parts.length * 100), h = '<div class="mid">';
    h += '<div class="lvh"><span class="eb">Level ' + (LEVELS.indexOf(L) + 1) + '</span> <b class="gm">' + L.gm + '</b> <span>' + esc(L.name) + '</span></div>';
    h += '<div class="card now">';
    if(nx){
      var l2 = nx.lines.filter(function(l){ return !isHd(l); }).slice(0, 2), rd = isReady(L.key, nx.n); if(!l2.length) l2 = nx.lines.slice(0, 1);
      h += '<div class="eb">' + (dn ? 'Today’s step' : 'Your first step') + ' · Step ' + nx.n + ' of ' + L.parts.length + '</div>'
        + '<div class="gm l1">' + l2.map(function(l){ return gk(l.g); }).join('<br>') + '</div>'
        + '<h2 class="ser en">' + esc(nx.title) + '</h2>' + (nx.value && nx.value !== nx.title ? '<div class="mu">' + esc(nx.value) + '</div>' : '')
        + '<button class="btn big" data-gb="step" data-n="' + nx.n + '">Click to learn →</button>'
        + '<div class="bar"><i style="width:' + pct + '%"></i></div><div class="mu" style="text-align:center">' + dn + ' of ' + L.parts.length + ' steps learned</div>'
        + (rd ? '<div class="ready w">⏳ You are ready to recite step ' + nx.n + '. Say it to Mummy or Papa — they mark it Mastered in the Parent Zone.</div>' : '');
    } else h += '<div class="ready" style="margin-top:0">ਵਾਹਿਗੁਰੂ! You have learned every step of ' + esc(L.name) + '. Keep reciting it every day — or choose the next level.</div>';
    h += '</div>';
    h += '<div class="flow"><span><i>1</i>Read &amp; listen</span><em>→</em><span><i>2</i>Learn by heart</span><em>→</em><span><i>3</i>Recite to Mummy or Papa</span></div>';
    var a = letter();
    h += '<div class="card"><div class="ak"><div class="big gm">' + a.l[0] + '</div><div><div class="eb">Gurmukhi letter of the day</div><h3 class="ser">' + esc(a.l[1]) + '</h3><div class="mu">Letter ' + (a.i + 1) + ' of 35 (Painti). Write it three times, saying its name.</div></div></div></div>';
    return h + '</div>';
  }
  // the whole Bani, to recite: Japji Sahib for levels 1 and 2; the Banis of level 3 for level 3
  function paathCol(L){
    var src = L.key === 'gutka' ? L : (LEVELS.filter(function(x){ return x.key === 'japji'; })[0] || L), mine = src === L;
    var groups = []; src.parts.forEach(function(p){ var w = String(p.where || '').split(' · ')[0]; var g = groups[groups.length - 1]; if(!g || g.w !== w){ g = { w:w, parts:[] }; groups.push(g); } g.parts.push(p); });
    var sc = V.pscript || 'gm';
    var h = '<div class="paath"><div class="pth"><div class="eb">ਪੂਰਾ ਪਾਠ · The full Paath</div>'
      + '<div class="mu" style="margin-top:3px">Learn step by step in the middle. Here you can read and recite the whole Bani.</div>'
      + '<div class="tog"><button class="' + (sc === 'gm' ? 'on' : '') + '" data-gb="pscript" data-s="gm">ਗੁਰਮੁਖੀ</button><button class="' + (sc === 'en' ? 'on' : '') + '" data-gb="pscript" data-s="en">+ English letters</button><button class="hi ' + (sc === 'hi' ? 'on' : '') + '" data-gb="pscript" data-s="hi">+ हिंदी</button></div></div><div class="pbody">';
    groups.forEach(function(g){
      var jp = src.key === 'japji', nh = 0; if(!jp) while(nh < g.parts[0].lines.length && g.parts[0].lines[nh].head) nh++;
      h += '<div class="pg">' + (jp ? '<div class="pgt gm">' + src.gm + '</div><div class="pgn">' + esc(g.w) + '</div>' : nh ? '' : '<div class="pgd" title="' + esc(g.w) + '"></div>');
      g.parts.forEach(function(p, pi){
        var cur = mine && nextStep(L) && nextStep(L).n === p.n;
        h += '<div class="pp' + (mine ? ' tap' : '') + (cur ? ' cur' : '') + '"' + (mine ? ' data-gb="step" data-n="' + p.n + '" title="Step ' + p.n + ' · ' + esc(p.title) + '"' : '') + '>'
          + p.lines.map(function(l, li){ return '<div class="pl' + (isHd(l) ? ' hd' : '') + '"><div class="gm">' + gk(l.g) + '</div>' + (sc === 'en' && l.say ? '<div class="s">' + esc(l.say) + '</div>' : sc === 'hi' && l.hi ? '<div class="s hi">' + esc(l.hi) + '</div>' : '') + '</div>' + (!jp && pi === 0 && nh && li === nh - 1 ? '<div class="pgn">' + esc(g.w) + '</div>' : ''); }).join('')
          + (mine ? '<span class="lk">Step ' + p.n + (cur ? ' · your next step' : '') + ' →</span>' : '') + '</div>';
      });
      h += '</div>';
    });
    return h + '</div></div>';
  }
  function levelsRow(L){
    return '<div class="lvr">' + LEVELS.map(function(l, i){
      var d = countDone(l), n = l.parts.length;
      return '<button class="lv3' + (l.key === L.key && V.stOpen ? ' on' : '') + '" data-gb="lvl" data-k="' + l.key + '">'
        + '<span class="no">' + (i + 1) + '</span><b class="gm">' + l.gm + '</b><span class="en">' + esc(l.name) + '</span>'
        + '<p>' + esc(l.what) + '</p>'
        + '<span class="pr"><span class="bar"><i style="width:' + Math.round(d / n * 100) + '%"></i></span><small>' + d + ' of ' + n + ' learned</small></span>'
        + (l.key === suggested() && cls() ? '<span class="sg">Suggested for Class ' + cls() + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function stepsPanel(L){
    var nx = nextStep(L), dn = countDone(L), n = L.parts.length, ix = LEVELS.indexOf(L);
    var h = '<div class="stp" style="--p:' + ((ix * 2 + 1) / (LEVELS.length * 2) * 100).toFixed(2) + '%"><div class="sph"><div class="sht"><b class="gm">' + L.gm + '</b><span>' + esc(L.name) + ' · ' + dn + ' of ' + n + ' steps learned</span></div>'
      + (L.key !== 'pehla' ? '<button class="btn soft pbtn" data-gb="paath"><span class="gm">ਪੂਰਾ ਪਾਠ</span> · Read the whole Bani</button>' : '') + '</div>'
      + '<div class="stg">';
    L.parts.forEach(function(p){
      var ok = isDone(L.key, p.n), rd = isReady(L.key, p.n), cur = nx && nx.n === p.n;
      h += '<button class="st3' + (ok ? ' ok' : '') + (rd ? ' rd' : '') + (cur ? ' cur' : '') + '" data-gb="step" data-n="' + p.n + '" title="' + (ok ? 'Learned' : rd ? 'Ready to recite — waiting for Mummy or Papa' : 'Step ' + p.n) + '">'
        + '<span class="n">' + p.n + '</span><span class="t"><em class="gm">' + gk(firstLine(p).g) + '</em><span>' + esc(p.title) + '</span></span>'
        + (ok ? '<b>✓</b>' : rd ? '<b>⏳</b>' : cur ? '<b class="td">Today</b>' : '') + '</button>';
    });
    return h + '</div></div>';
  }
  function pagePaath(){
    var L = lv();
    return '<div class="top"><a data-gb="home">← ' + esc(L.name) + '</a></div>' + paathCol(L).replace('<div class="paath">', '<div class="paath full">');
  }
  function pageHome(){
    var L = lv(), nm = first(), h = '';
    h += hukamTop();
    h += '<div class="lvw">' + levelsRow(L) + (V.stOpen ? stepsPanel(L) : '') + '</div>';
    h += '<div class="mu" style="text-align:center;font-size:11px;opacity:.6;margin:10px 0 8px">Lessons file: ' + esc((window.NIYAM_GURBANI && window.NIYAM_GURBANI.v) || '?') + '</div>';
    return h;
  }
  // word by word: the Gurmukhi words come from the line itself; the data only says how many words each meaning covers
  function wbw(l){
    if(!l.w || !l.w.length) return '';
    var gw = String(l.g).split(/\s+/).filter(function(x){ return x.replace(/॥/g, '') && !/^॥?[੦-੯]+॥?$/.test(x); });
    var sw = String(l.say || '').split(/\s+/), hw = String(l.hi || '').split(/\s+/).filter(function(x){ return x.replace(/॥/g, '') && !/^॥?[०-९]+॥?$/.test(x); });
    if(l.w.reduce(function(a, x){ return a + x[0]; }, 0) !== gw.length) return '';
    var si = 0, gi = 0, out = '';
    l.w.forEach(function(x){
      var g = [], s = [], hh = [];
      for(var k = 0; k < x[0]; k++, gi++){ g.push(gw[gi]); hh.push(hw[gi] || ''); var n = gw[gi] === 'ੴ' ? 2 : 1; s.push(sw.slice(si, si + n).join(' ')); si += n; }
      var sc = V.script === 'hi' ? hh.join(' ') : s.join(' ');
      out += '<div class="wd"><b class="gm">' + esc(g.join(' ').replace(/॥/g, '')) + '</b><i class="' + (V.script === 'hi' ? 'hi' : '') + '">' + esc(sc.replace(/॥/g, '')) + '</i><span>' + esc(x[1]) + '</span></div>';
    });
    return '<div class="wbw">' + out + '</div>';
  }
  // the Gurmukhi of a word named in English letters ("Sat Naam"): found by lining up the line's words with how they are said
  function skel(w){ w = w.replace(/ph/g, 'f'); return w.charAt(0) + '|' + w.replace(/[aeiouyh]/g, '').replace(/(.)\1+/g, '$1'); }
  function same(a, b){ if(!a || !b) return false; if(a === b) return true; var x = skel(a), y = skel(b); if(x.split('|')[0] !== y.split('|')[0]) return false; x = x.split('|')[1]; y = y.split('|')[1]; return x === y || (Math.min(x.length, y.length) >= 3 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); }
  function wordGm(p, name){
    var want = String(name).replace(/\([^)]*\)/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').trim().split(/\s+/); if(!want[0]) return '';
    // exact spellings first, anywhere in the step; only then the loose match
    for(var pass = 0; pass < 2; pass++) for(var li = 0; li < p.lines.length; li++){
      var l = p.lines[li], gw = String(l.g).split(/\s+/).filter(function(x){ return x.replace(/॥/g, '') && !/^॥?[੦-੯]+॥?$/.test(x); });
      var sw = String(l.say || '').split(/\s+/).map(function(s){ return s.toLowerCase().replace(/[^a-z]/g, ''); }), map = [], si = 0;
      gw.forEach(function(g, gi){ var n = g === 'ੴ' ? 2 : 1; for(var k = 0; k < n; k++) map[si + k] = gi; si += n; });
      if(si !== sw.length) continue;   // only when the line and its saying line up word for word
      for(var i = 0; i + want.length <= sw.length; i++){
        var ok = true; for(var j = 0; j < want.length; j++) if(pass ? !same(sw[i + j], want[j]) : sw[i + j] !== want[j]){ ok = false; break; }
        if(ok) return gw.slice(map[i], map[i + want.length - 1] + 1).join(' ');
      }
    }
    return '';
  }
  function pageStep(){
    var L = lv(), p = L.parts.filter(function(x){ return x.n === V.n; })[0] || L.parts[0], i = L.parts.indexOf(p), h = '';
    var prev = L.parts[i - 1], next = L.parts[i + 1], cur = V.open['l' + L.key + p.n];
    h += '<div class="top"><a data-gb="home">← ' + esc(L.name) + '</a><span class="mu">Step ' + p.n + ' of ' + L.parts.length + '</span></div>'
      + '<div class="how sm"><div><i>1</i><b>Tap a line</b><span>Read it and its words</span></div><div><i>2</i><b>Learn it by heart</b><span>Two lines a day</span></div><div><i>3</i><b>Tap “I’m ready”</b><span>Recite to Mummy or Papa</span></div></div>';
    h += '<div class="eb">Step ' + p.n + ' · ' + esc(p.where || '') + '</div>';
    h += '<div class="gb"><div class="tog"><button class="' + (V.script === 'en' ? 'on' : '') + '" data-gb="script" data-s="en">English letters</button><button class="hi ' + (V.script === 'hi' ? 'on' : '') + '" data-gb="script" data-s="hi">हिंदी</button></div>'
      + p.lines.map(function(l, k){ var hd = isHd(l); return '<div class="ln' + (hd ? ' hd' : '') + (cur === k ? ' cur' : '') + '" data-gb="line" data-k="' + k + '"><div class="gm">' + gk(l.g) + '</div><div class="s' + (V.script === 'hi' ? ' hi' : '') + '">' + esc(V.script === 'hi' ? l.hi : l.say) + '</div>' + wbw(l) + '</div>'; }).join('')
      + (p.lines.length > 4 ? '<div class="mu" style="text-align:center;font-size:12px">Tap the line you are learning today. Two lines a day is plenty.</div>' : '')
      + '</div>';
    h += '<div class="card mean"><div class="eb">In simple words</div><h2 class="ser">' + esc(p.title) + '</h2>'
      + (p.value && p.value !== p.title ? '<div class="mu" style="margin-top:2px">' + esc(p.value) + '</div>' : '')
      + '<div class="mu" style="margin-top:6px;font-size:12px">' + esc(p.by || '') + (p.ang ? ' · Ang ' + esc(p.ang) : '') + '</div></div>';
    if(p.words && p.words.length) h += '<div class="eb">Words to know</div><div class="words">' + p.words.map(function(w){ var g = wordGm(p, w[0]); return '<div>' + (g ? '<b class="gm wg">' + esc(g) + '</b><i>' + esc(String(w[0]).replace(/\s*\([^)]*\)/g, '')) + '</i>' : '<b>' + esc(w[0]) + '</b>') + '<span>' + esc(w[1]) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="card" style="margin-top:14px"><div class="eb">What it means for you</div><div class="p">' + esc(p.for_you || '') + '</div>'
      + (p.story ? '<div class="eb" style="margin-top:14px">' + esc(p.story_label || 'Sakhi') + '</div><div class="p">' + esc(p.story) + '</div>' : '')
      + (p.think ? '<div class="eb" style="margin-top:14px">Think about it</div><div class="p">' + esc(p.think) + '</div>' : '')
      + (p.step ? '<div class="eb" style="margin-top:14px">Today’s small step</div><div class="p">' + esc(p.step) + '</div>' : '')
      + '</div>';
    if(p.tip) h += '<div class="tip">💡 <span>' + esc(p.tip) + '</span></div>';
    if(isDone(L.key, p.n)) h += '<div class="ready">✓ Learned. Keep reciting it — Gurbani grows sweeter each time.</div>';
    else if(isReady(L.key, p.n)) h += '<div class="ready w">⏳ Ready to recite. Say it to Mummy or Papa from memory — they give the points in the day’s review, and full marks marks it Mastered.</div>';
    else h += '<button class="btn" data-gb="ready" data-n="' + p.n + '"' + (V.busy ? ' disabled' : '') + '>I can say it by heart — I’m ready to recite</button>';
    h += '<div style="display:flex;gap:10px;margin-top:4px">' + (prev ? '<button class="btn soft" data-gb="step" data-n="' + prev.n + '">← Step ' + prev.n + '</button>' : '') + (next ? '<button class="btn soft" data-gb="step" data-n="' + next.n + '">Step ' + next.n + ' →</button>' : '') + '</div>';
    return h;
  }
  // Prof. Sahib Singh's word meanings (ਪਦ ਅਰਥ) for the whole Shabad, as BaniDB publishes them:
  // "ਤਉ = ਤਦੋਂ। ਨੀਕੀ ਬਿਧਿ = ਚੰਗੀ ਹਾਲਤ।" — grammar notes in { } are left out for children
  function padarth(s){
    var all = s.lines.map(function(l){ return l.pss || ''; }).join('।').replace(/\{[^}]*\}/g, '').replace(/\n/g, ' ');
    var D = [];
    all.split('।').forEach(function(seg){
      var k = seg.indexOf('='); if(k < 0) return;
      var w = fix(seg.slice(0, k)).replace(/[॥੦-੯]/g, '').replace(/\s+/g, ' ').trim(), m = seg.slice(k + 1).replace(/\s+/g, ' ').trim();
      var sk = function(x){ return x.replace(/[\u0A01-\u0A03\u0A3C-\u0A4D\u0A70\u0A71\s]/g, ''); };
      if(w && m && !/^[੦-੯\s]*$/.test(w) && sk(m) !== sk(w)) D.push([w.split(' '), m]);   // skip notes that only give the word's root form
    });
    return D;
  }
  function toks(g){ return String(g).split(/\s+/).filter(function(x){ return x.replace(/॥/g, '') && !/^॥?[੦-੯]+॥?$/.test(x); }).map(function(x){ return x.replace(/॥/g, ''); }); }
  // the words of one line, in order, each with Sahib Singh's meaning where he gives one
  function lineWords(l, D){
    var g = toks(l.g), sw = String(l.say || '').split(/\s+/), hw = toks(l.hi), out = [], used = {};
    for(var i = 0; i < g.length;){
      var hit = null;
      for(var d = 0; d < D.length; d++){
        var k = D[d][0]; if(k.length > g.length - i) continue;
        var ok = true; for(var j = 0; j < k.length; j++) if(k[j] !== g[i + j]){ ok = false; break; }
        if(!ok && k.length > 1) ok = k.slice().sort().join(' ') === g.slice(i, i + k.length).sort().join(' ');   // he sometimes gives two words in the other order
        if(ok && (!hit || k.length > hit[0].length)) hit = D[d];
      }
      var n = hit ? hit[0].length : 1;
      out.push({ g:g.slice(i, i + n).join(' '), say:sw.slice(i, i + n).join(' '), hi:hw.slice(i, i + n).join(' '), m:hit ? hit[1] : '' });
      i += n;
    }
    return out;
  }
  // today's Hukamnama, read with meaning (Pooja, 17 Dec 2026): each line's meaning is the
  // clearest thing under it; the whole Shabad's meaning stays beside the lines.
  var HQCSS = ''
    + '#gb-root .hq{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:22px;align-items:start;margin-top:14px}'
    + '#gb-root .hq-main{min-width:0}'
    + '#gb-root .hq-side{position:sticky;top:84px;max-height:calc(100vh - 100px);overflow:auto;border-radius:22px;background:linear-gradient(170deg,#18214A,#262A5E 55%,#35285E);color:#fff;padding:20px 20px 18px;box-shadow:0 14px 34px rgba(43,27,74,.25)}'
    + '#gb-root .hq-side::-webkit-scrollbar{width:6px}#gb-root .hq-side::-webkit-scrollbar-thumb{background:rgba(255,255,255,.25);border-radius:6px}'
    + '#gb-root .hq-side .k,#gb-root .hq-sd .k{font-size:11px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#F7C65C}'
    + '#gb-root .hq-side h3,#gb-root .hq-sd h3{margin:4px 0 10px;font-size:19px;font-weight:800;line-height:1.3;color:#fff}'
    + '#gb-root .hq-heart{background:rgba(255,255,255,.09);border:1px solid rgba(247,198,92,.45);border-radius:16px;padding:12px 14px;margin-bottom:16px}'
    + '#gb-root .hq-heart .gm{font-size:19px;font-weight:600;line-height:1.6;color:#FFE7A8}'
    + '#gb-root .hq-heart p{margin:6px 0 0;font-size:15px;font-weight:700;line-height:1.5;color:#fff}'
    + '#gb-root .hq-all{font-size:15px;line-height:1.7;color:rgba(255,255,255,.92);font-weight:500}#gb-root .hq-all p{margin:0 0 12px}'
    + '#gb-root .hq-all span{cursor:pointer;border-radius:6px;padding:1px 2px;transition:background .15s}#gb-root .hq-all span:hover{background:rgba(247,198,92,.22)}'
    + '#gb-root .hq-all span.r{color:#FFE7A8;font-weight:800}'
    + '#gb-root .hq-side .by{margin-top:14px;font-size:11.5px;color:rgba(255,255,255,.6);font-weight:600;line-height:1.45}'
    + '#gb-root .hq-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#gb-root .hq-top .meta{margin:0;flex:1}#gb-root .hq-top .tog{margin:0}'
    + '#gb-root .hq-how{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 4px;font-size:12.5px;font-weight:700;color:#7A6440}'
    + '#gb-root .hq-how span{background:#FFF7E6;border:1px solid #F0DDB2;border-radius:99px;padding:4px 11px}#gb-root .hq-how b{color:#C2701A}'
    + '#gb-root .hq-ln{background:#fff;border:1px solid #F1E4C8;border-radius:20px;padding:16px 18px 14px;margin-top:12px;box-shadow:0 2px 10px rgba(120,90,30,.06);scroll-margin-top:90px;transition:box-shadow .3s}'
    + '#gb-root .hq-ln.flash{box-shadow:0 0 0 3px #F7C65C,0 6px 18px rgba(120,90,30,.15)}'
    + '#gb-root .hq-ln .gm.big{font-size:25px;font-weight:700;line-height:1.55;color:#24170A}'
    + '#gb-root .hq-ln .say{font-size:14px;font-weight:700;font-style:italic;color:#A0733A;margin-top:2px}#gb-root .hq-ln .say.hi{font-style:normal;font-size:16px}'
    + '#gb-root .hq-mean{display:flex;gap:12px;align-items:flex-start;margin-top:12px;background:linear-gradient(100deg,#FFF1D2,#FFF8E9);border-left:5px solid #E08A1E;border-radius:14px;padding:12px 14px}'
    + '#gb-root .hq-mean .t{font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#C2701A;padding-top:3px;white-space:nowrap}'
    + '#gb-root .hq-mean .t .gm{display:block;font-size:14px;letter-spacing:0;text-transform:none;color:#C2701A}'
    + '#gb-root .hq-mean p{margin:0;font-size:17.5px;font-weight:700;line-height:1.5;color:#2A1A05}'
    + '#gb-root .hq-wl{margin-top:12px;font-size:10.5px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#9A8A6A}'
    + '#gb-root .hq-words{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}'
    + '#gb-root .hq-w{background:#FBF7EE;border:1px solid #EFE3C9;border-radius:12px;padding:6px 10px;min-width:64px;max-width:260px}'
    + '#gb-root .hq-w b{display:block;font-size:17px;font-weight:700;color:#2A1D07;line-height:1.35}'
    + '#gb-root .hq-w i{display:block;font-style:normal;font-size:11.5px;font-weight:800;color:#B4782A;line-height:1.3}#gb-root .hq-w i.hi{font-size:13px;font-weight:500}'
    + '#gb-root .hq-w.m{background:#F3F0FF;border-color:#D9D0FA}#gb-root .hq-w em{display:block;font-style:normal;font-size:14px;font-weight:600;color:#3B2A78;line-height:1.45;margin-top:3px;padding-top:3px;border-top:1px dashed #D9D0FA}'
    + '#gb-root .hq-ln.rh{background:linear-gradient(160deg,#FFF6DF,#FFEFD0);border:2px solid #F0C46A}'
    + '#gb-root .hq-ln .rb{display:inline-block;font-size:11px;font-weight:900;letter-spacing:.06em;background:#D98525;color:#fff;border-radius:99px;padding:3px 10px;margin-bottom:8px}'
    + '#gb-root .hq-hd{text-align:center;margin:16px 0 2px}#gb-root .hq-hd .gm{font-size:19px;font-weight:700;color:#8A6A35}#gb-root .hq-hd small{display:block;font-size:12.5px;font-weight:700;color:#A0733A;font-style:italic}'
    + '#gb-root details.hq-sd{display:none}'
    + '@media (max-width:980px){#gb-root .hq{grid-template-columns:1fr;gap:0}#gb-root .hq-side{display:none}'
    +   '#gb-root details.hq-sd{display:block;margin-top:14px;border-radius:20px;background:linear-gradient(170deg,#18214A,#262A5E 55%,#35285E);color:#fff;padding:16px 16px 14px}'
    +   '#gb-root details.hq-sd summary{list-style:none;cursor:pointer}#gb-root details.hq-sd summary::-webkit-details-marker{display:none}'
    +   '#gb-root details.hq-sd .hq-more{display:block;height:auto;overflow:visible;line-height:1.4;margin-top:2px;font-size:13.5px;font-weight:800;color:#F7C65C}#gb-root .hq-how{display:none}#gb-root details.hq-sd[open] .hq-more{display:none}'
    +   '#gb-root .hq-ln{padding:14px 14px 12px}#gb-root .hq-ln .gm.big{font-size:22px}#gb-root .hq-mean{flex-direction:column;gap:4px}#gb-root .hq-mean p{font-size:16.5px}}';
  function hqCss(){ if(!document.getElementById('hq-css')){ var s = document.createElement('style'); s.id = 'hq-css'; s.textContent = HQCSS; document.head.appendChild(s); } }
  // tap a sentence in the whole-Shabad meaning: go to its line
  window.niyamHqGo = function(id){
    var el = document.getElementById(id); if(!el) return;
    el.scrollIntoView({ behavior:'smooth', block:'center' });
    el.classList.add('flash'); setTimeout(function(){ el.classList.remove('flash'); }, 1400);
  };
  function hqHead(l, i){ return i === 0 && /ਮਃ|ਮਹਲਾ|ਰਾਗੁ|ਸਲੋਕ|ਭਗਤ|ਬਾਣੀ/.test(l.g) && !/॥[੦-੯]+॥/.test(l.g); }
  function pageHukam(){
    hqCss();
    var h = hero(true, true, V.hk ? fmtDate(V.hk.date) : '', 'ਅੱਜ ਦਾ ਹੁਕਮਨਾਮਾ', 'Today’s Hukamnama · Sri Harmandir Sahib, Amritsar');
    if(!V.hk || !V.hk.shabads || !V.hk.shabads.length) return h + '<div class="card" style="margin-top:14px">' + (V.hkErr ? 'Could not load today’s Hukamnama. <a href="https://hs.sgpc.net/" target="_blank" rel="noopener">Open the SGPC website ↗</a>' : 'Loading…') + '</div>';
    var hi = V.script === 'hi', mean = function(l){ return hi ? (l.him || l.en) : l.en; };
    V.hk.shabads.forEach(function(s, si){
      var R = rahao(s.lines), D = padarth(s), ri = Object.keys(R).map(Number).sort(function(a, b){ return a - b; });
      // the side: the heart (Rahao), then the whole Shabad in simple words, sentence by sentence
      var heart = ri.length ? '<div class="hq-heart"><div class="k">ਰਹਾਉ · The heart of today’s Shabad</div>'
          + ri.map(function(i){ var l = s.lines[i]; return '<div class="gm">' + gk(l.g) + '</div>' + (mean(l) ? '<p>' + esc(mean(l)) + '</p>' : ''); }).join('') + '</div>' : '';
      // the whole meaning, one short paragraph per verse (a verse ends at its number, ॥੧॥)
      var paras = [], cur = [];
      s.lines.forEach(function(l, i){
        if(hqHead(l, i)) return;
        if(mean(l)) cur.push('<span class="' + (R[i] ? 'r' : '') + '" onclick="niyamHqGo(\'hq-' + si + '-' + i + '\')">' + esc(mean(l)) + '</span>');
        if(/॥[੦-੯]+॥/.test(l.g) || /ਰਹਾਉ/.test(l.g)){ if(cur.length) paras.push('<p>' + cur.join(' ') + '</p>'); cur = []; }
      });
      if(cur.length) paras.push('<p>' + cur.join(' ') + '</p>');
      var all = paras.join('');
      var side = '<div class="k">' + (hi ? 'पूरे शबद का अर्थ' : 'The whole Shabad') + '</div><h3>' + (hi ? 'सरल शब्दों में' : 'What Guru Ji is teaching today') + '</h3>'
        + heart + '<div class="hq-all">' + all + '</div>'
        + '<div class="by">Tap a sentence to go to its line. ' + (hi ? 'Hindi meaning: Prof. Sahib Singh.' : 'English meaning: Dr. Sant Singh Khalsa.') + '</div>';
      var top = '<div class="hq-top"><div class="meta">' + (s.raag ? '<span>' + esc(s.raag) + '</span>' : '') + (s.by ? '<span>' + esc(s.by) + '</span>' : '') + '<span>Ang ' + esc(s.ang) + '</span></div>'
        + '<div class="tog"><button class="' + (!hi ? 'on' : '') + '" data-gb="script" data-s="en">English</button><button class="hi ' + (hi ? 'on' : '') + '" data-gb="script" data-s="hi">हिंदी</button></div></div>'
        + '<div class="hq-how"><span><b>1</b> Read the Gurbani</span><span><b>2</b> Say it aloud</span><span><b>3</b> Read what it means</span><span><b>4</b> Learn the harder words</span></div>';
      var lines = '';
      s.lines.forEach(function(l, i){
        if(hqHead(l, i)){ lines += '<div class="hq-hd"><div class="gm">' + gk(l.g) + '</div><small>' + esc(hi ? l.hi : l.say) + '</small></div>'; return; }
        var W = lineWords(l, D), hard = W.filter(function(w){ return w.m; });
        lines += '<div class="hq-ln' + (R[i] ? ' rh' : '') + '" id="hq-' + si + '-' + i + '">'
          + (R[i] && i === ri[0] ? '<span class="rb">ਰਹਾਉ · the heart of this Shabad</span>' : '')
          + '<div class="gm big">' + gk(l.g) + '</div>'
          + '<div class="say' + (hi ? ' hi' : '') + '">' + esc(hi ? l.hi : l.say) + '</div>'
          + (mean(l) ? '<div class="hq-mean"><div class="t"><span class="gm">ਅਰਥ</span>' + (hi ? 'अर्थ' : 'Meaning') + '</div><p>' + esc(mean(l)) + '</p></div>' : '')
          + (W.length ? '<div class="hq-wl">' + (hard.length ? 'Word by word · ਪਦ ਅਰਥ' : 'Word by word') + '</div><div class="hq-words">' + W.map(function(w){
              return '<div class="hq-w' + (w.m ? ' m' : '') + '"><b class="gm">' + esc(w.g) + '</b><i class="' + (hi ? 'hi' : '') + '">' + esc(hi ? w.hi : w.say) + '</i>' + (w.m ? '<em class="gm">' + esc(w.m) + '</em>' : '') + '</div>'; }).join('') + '</div>' : '')
          + '</div>';
      });
      h += '<div class="hq"><div class="hq-main">' + top
        + '<details class="hq-sd"><summary><div class="k">' + (hi ? 'पूरे शबद का अर्थ' : 'The whole Shabad') + '</div><h3 style="font-size:18px">' + (hi ? 'सरल शब्दों में' : 'What Guru Ji is teaching today') + '</h3>' + heart + '<div class="hq-all">' + (paras[0] || '') + '</div>' + (paras.length > 1 ? '<span class="hq-more">' + (hi ? 'पूरा अर्थ पढ़ें ▾' : 'Read the whole meaning ▾') + '</span>' : '') + '</summary><div class="hq-all">' + paras.slice(1).join('') + '</div></details>'
        + lines + '</div><aside class="hq-side">' + side + '</aside></div>';
    });
    h += '<div class="src">The daily Hukamnama of Sri Darbar Sahib, Amritsar. Gurbani, word meanings (ਪਦ ਅਰਥ) and Hindi meaning: Prof. Sahib Singh, <i>Sri Guru Granth Sahib Darpan</i>. English meaning: Dr. Sant Singh Khalsa. All from BaniDB (Khalis Foundation). <a href="https://hs.sgpc.net/" target="_blank" rel="noopener">See it on the SGPC website ↗</a></div>';
    return h;
  }
  function paint(){
    var root = $('gb-root'); if(!root) return;
    if(!LEVELS){ root.innerHTML = '<div class="card" style="margin-top:6px">' + (V.err ? 'The Gurbani lessons are not installed yet. Please ask the app owner to add <b>gurbani.js</b> to the content storage.' : 'Opening Gurbani…') + '</div>'; return; }
    var y = window.scrollY, ol = root.querySelector('.stl'), oy = ol ? ol.scrollTop : null;
    root.innerHTML = V.view === 'step' ? pageStep() : V.view === 'hukam' ? pageHukam() : V.view === 'paath' ? pagePaath() : pageHome();
    var wide = V.view !== 'step' && V.view !== 'hukam'; root.classList.toggle('wide', wide); var sb = $('sw-bar'); if(sb) sb.classList.toggle('wide', wide);
    var sl = root.querySelector('.stl'), sc = sl && sl.querySelector('.si.cur');
    if(sl){ if(V.keep && oy !== null) sl.scrollTop = oy; else if(sc) sl.scrollTop = Math.max(0, sc.offsetTop - 70); }
    if(V.keep) window.scrollTo(0, y); V.keep = false;
    var w = root.querySelector('.lvw');
    if(w){ w.addEventListener('mouseleave', function(){ clearTimeout(V.stT); V.stT = setTimeout(closeSteps, 350); }); w.addEventListener('mouseenter', function(){ clearTimeout(V.stT); }); }
  }
  // the steps hide again when the mouse leaves the levels and steps (on a phone: a tap anywhere else)
  function closeSteps(){
    var p = document.querySelector('#gb-root .stp'); V.stOpen = false;
    Array.prototype.forEach.call(document.querySelectorAll('#gb-root .lv3.on'), function(b){ b.classList.remove('on'); });
    if(!p) return; p.classList.add('bye');
    setTimeout(function(){ if(!V.stOpen && p.parentNode) p.parentNode.removeChild(p); }, 260);
  }

  // ---------- choosing the level (Pooja, 2 Dec 2026) ----------
  // Mastered is given only by a parent in the Parent Zone (js/15-parent-zone.js), the same path as the Geeta.
  // The level is the child's to choose here; progress in every level is kept.
  function levelSheet(){
    var m = $('gb-modal'); if(!m){ m = document.createElement('div'); m.id = 'gb-modal'; document.body.appendChild(m); m.addEventListener('click', function(e){ if(e.target === m){ m.remove(); return; } onClick(e); }); }
    var cur = lv();
    m.innerHTML = '<div class="sh"><button class="x" data-gb="close" aria-label="Close">×</button><div class="mu">Gurbani</div><h1 class="ser">Choose your level</h1>'
      + '<div class="mu">Pick the one that feels right. Your progress in every level is kept, so you can change any time.</div>'
      + LEVELS.map(function(l, i){ var d = countDone(l); return '<div class="opt' + (l.key === cur.key ? ' on' : '') + '" data-gb="lvl" data-k="' + l.key + '" role="button" tabindex="0"><div class="r"></div><div><h4>Level ' + (i + 1) + ' · <span class="gm" style="font-size:15px;color:#7A5313">' + l.gm + '</span> · ' + esc(l.name) + (l.key === suggested() && cls() ? '<span class="tag">Suggested for Class ' + cls() + '</span>' : '') + '</h4><p>' + esc(l.what) + '</p><p style="color:#8A8576;font-size:12px;margin-top:5px">' + esc(l.for) + ' · ' + l.parts.length + ' steps' + (d ? ' · ' + d + ' learned' : '') + '</p></div></div>'; }).join('')
      + '<button class="btn" data-gb="close">Done</button></div>';
  }
  async function changed(){ paint(); var ok = await save(); if(!ok) alert('Could not save — please check the internet and try again.'); }

  // ---------- events ----------
  async function onClick(e){
    var t = e.target.closest && e.target.closest('[data-gb]'); if(!t) return;
    var a = t.getAttribute('data-gb'), n = +t.getAttribute('data-n') || 0;
    if(a === 'home'){ V.view = 'home'; V.stOpen = false; paint(); scrollTop(); return; }
    if(a === 'step'){ V.view = 'step'; V.n = n; paint(); scrollTop(); return; }
    if(a === 'hukam'){ V.view = 'hukam'; paint(); scrollTop(); return; }
    if(a === 'paath'){ V.view = 'paath'; paint(); scrollTop(); return; }
    if(a === 'allsteps'){ V.allOpen = !t.parentNode.open; return; }
    if(a === 'hklang'){ V.hkLang = t.getAttribute('data-s'); V.keep = true; paint(); return; }
    if(a === 'hkall'){ V.hkAll = !V.hkAll; V.keep = !V.hkAll ? false : true; paint(); if(!V.hkAll){ var hs = document.querySelector('#gb-root .hk5'); if(hs) hs.scrollIntoView({ block:'start' }); } return; }
    if(a === 'script'){ V.script = t.getAttribute('data-s'); V.keep = true; paint(); return; }
    if(a === 'line'){ var L = lv(), k = 'l' + L.key + V.n, ix = +t.getAttribute('data-k'); V.open[k] = V.open[k] === ix ? -1 : ix; V.keep = true; paint(); return; }
    if(a === 'ready'){ var L2 = lv(); ST.ready[L2.key] = ST.ready[L2.key] || {}; ST.ready[L2.key][n] = today(); V.keep = true; await changed(); return; }
    if(a === 'levels'){ levelSheet(); return; }
    if(a === 'lvx'){ var kx = t.getAttribute('data-k'); V.lvOpen = V.lvOpen === kx ? '' : kx; V.keep = true; paint(); return; }
    if(a === 'pscript'){ V.pscript = t.getAttribute('data-s'); V.keep = true; var pb = document.querySelector('#gb-root .pbody'), py = pb ? pb.scrollTop : 0; paint(); var pb2 = document.querySelector('#gb-root .pbody'); if(pb2) pb2.scrollTop = py; return; }
    if(a === 'close'){ var m = $('gb-modal'); if(m) m.remove(); return; }
    if(a === 'lvl'){ var k2 = t.getAttribute('data-k'), m2 = $('gb-modal'); if(m2) m2.remove(); if(k2 === lv().key){ if(!V.stOpen || document.querySelector('#gb-root .stp.bye')){ V.stOpen = true; V.keep = true; paint(); } return; } ST.level = k2; V.view = 'home'; V.stOpen = true; V.keep = true; await changed(); return; }
  }
  function scrollTop(){ var r = $('sw-bar'); if(r){ var y = r.getBoundingClientRect().top + window.scrollY - 70; if(window.scrollY > y) window.scrollTo(0, Math.max(0, y)); } }

  // ======================================================================
  // SOUL WORK — THE WAY OF LIFE
  // Every time the child opens Soul Work they land here and choose a path:
  // Bhagavad Gita or Gurbani. (The soft music was taken out on 3 Dec 2026, at Pooja's request.)
  // ======================================================================

  // ---------- the landing page ----------
  function geetaCount(){ var m = String(($('geeta-master-lbl') || {}).textContent || '').match(/(\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : [0, 30]; }
  function sparks(n){ var h = ''; for(var i = 0; i < n; i++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:-' + (Math.random() * 14).toFixed(1) + 's;animation-duration:' + (10 + Math.random() * 10).toFixed(1) + 's;--s:' + (.5 + Math.random()).toFixed(2) + '"></i>'; return h; }
  function lotus(){
    return '<svg viewBox="0 0 120 70" aria-hidden="true"><defs><linearGradient id="swl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3EC"/><stop offset="1" stop-color="#F59AB8"/></linearGradient></defs>'
      + '<path d="M60 64 C40 60 18 50 6 36 C26 34 46 44 60 64Z" fill="url(#swl)" opacity=".75"/><path d="M60 64 C80 60 102 50 114 36 C94 34 74 44 60 64Z" fill="url(#swl)" opacity=".75"/>'
      + '<path d="M60 64 C44 54 34 36 36 16 C50 26 58 44 60 64Z" fill="url(#swl)"/><path d="M60 64 C76 54 86 36 84 16 C70 26 62 44 60 64Z" fill="url(#swl)"/>'
      + '<path d="M60 64 C52 48 52 26 60 6 C68 26 68 48 60 64Z" fill="#FFF1F5"/></svg>';
  }
  function home(){
    var el = $('sw-home'); if(!el) return;
    if(!ST) load(); var g = geetaCount(), nm = first();
    var L = LEVELS ? lv() : null, gd = L ? countDone(L) : 0;
    // one laptop screen, no scrolling (Pooja, 2 Dec): a short sky band, the two paths side by side, one line of values
    el.innerHTML = ''
      + '<div class="sw-sky"><div class="sun"></div><div class="sparks">' + sparks(18) + '</div>'
      + '<div class="sw-head"><div class="ey">Soul Work <span class="hi">जीवन का मार्ग</span><span class="gm">ਜੀਵਨ ਦਾ ਰਾਹ</span></div><h1 class="ser">The Way of Life</h1>'
      + '<p>Some lessons are not for exams — they are for life: how to be truthful, brave, kind and calm. These words are centuries old and still show the way.' + (nm ? ' Choose your path today, ' + esc(nm) + '.' : ' Choose your path today.') + '</p></div>'
      + '</div>'
      + '<div class="sw-paths">'
      +   '<div class="sw-card gita" role="button" tabindex="0" aria-label="Open the Bhagavad Gita" data-sw="gita" style="--d:.1s"><div class="pic" role="img" aria-label="Sri Krishna and Arjuna at Kurukshetra"><div class="ph" style="background-image:url(Krishna_2.PNG)"></div></div><span class="shine"></span>'
      +     '<div class="body"><div class="sc hi">श्रीमद्भगवद्गीता</div><h2 class="ser">Bhagavad Gita</h2>'
      +     '<blockquote><span class="hi">कर्मण्येवाधिकारस्ते</span><small>Do your best — and let go of worrying about the result.</small></blockquote>'
      +     '<div class="ft"><span class="go">Open <b>→</b></span><div class="pr"><div class="bar"><i style="width:' + Math.round(g[0] / (g[1] || 30) * 100) + '%"></i></div><span>' + g[0] + ' of ' + g[1] + ' shlokas mastered</span></div></div></div></div>'
      +   '<div class="sw-card gb" role="button" tabindex="0" aria-label="Open Gurbani" data-sw="gurbani" style="--d:.2s"><div class="pic" role="img" aria-label="Sri Harmandir Sahib, Amritsar"><div class="ph" style="background-image:url(harmandir-sahib.jpg)"></div></div><span class="shine"></span>'
      +     '<div class="body"><div class="sc gm">ਗੁਰਬਾਣੀ</div><h2 class="ser">Gurbani</h2>'
      +     '<blockquote><span class="gm">ਸਰਬੱਤ ਦਾ ਭਲਾ</span><small>May everyone, everywhere, be well.</small></blockquote>'
      +     '<div class="ft"><span class="go">Open <b>→</b></span><div class="pr"><div class="bar"><i style="width:' + (L ? Math.round(gd / L.parts.length * 100) : 0) + '%"></i></div><span>' + (L ? esc(L.name) + ' · ' + gd + ' of ' + L.parts.length + ' learned' : 'Guru Granth Sahib Ji') + '</span></div></div></div></div>'
      + '</div>'
      + '<div class="sw-values"><span class="vl">What these paths teach</span>'
      + [['🕯️','Truth'],['🦁','Courage'],['💛','Kindness'],['🤲','Seva'],['🌊','A calm mind'],['🌍','Good for all']]
        .map(function(v, i){ return '<span class="v" style="--d:' + (.3 + i * .05).toFixed(2) + 's"><i>' + v[0] + '</i>' + v[1] + '</span>'; }).join('')
      + '</div>';
  }
  // the bar at the top of each path: back to Soul Work and the path's name; on Gurbani it greets the child (Pooja, 3 Dec)
  function bar(){
    var b = $('sw-bar'); if(!b) return;
    var gita = MODE === 'gita', nm = first();
    b.className = gita ? 'gita' : 'gb';
    b.innerHTML = '<button class="bk" data-sw="home">← Soul Work</button>'
      + (gita ? '<span class="nm"><span class="hi">गीता</span> Bhagavad Gita<small>The way of life</small></span>'
        : '<span class="nm hey"><span class="gm">ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ' + (nm ? ',</span> ' + esc(nm) : '</span>') + '<small class="ss">Sat Sri Akaal' + (nm ? ', ' + esc(nm) : '') + '<span class="rest"> · Gurbani, the way of life</span></small></span>')
      + '<span class="bk sp" aria-hidden="true">← Soul Work</span>';
  }

  // ---------- which page is showing: home, gita or gurbani ----------
  var MODE = 'home';
  function setMode(m, fromClick){
    var tab = $('tab-geeta'); if(!tab) return;
    MODE = m;
    tab.classList.remove('sw-home', 'sw-gita', 'sw-gb', 'sw-in');
    tab.classList.add(m === 'home' ? 'sw-home' : m === 'gita' ? 'sw-gita' : 'sw-gb');
    if(m === 'home'){ home(); if(!LEVELS) content().then(function(ok){ if(ok && !LEVELS){ LEVELS = window.NIYAM_GURBANI.levels; } if(MODE === 'home') home(); }); }
    else {
      void tab.offsetWidth; tab.classList.add('sw-in');
      if(m === 'gurbani'){ V.view = 'home'; openGurbani(); }
    }
    bar();
    var top = tab.getBoundingClientRect().top + window.scrollY - 80; if(window.scrollY > top) window.scrollTo({ top:Math.max(0, top), behavior:'smooth' });
  }
  function onSw(e){
    var t = e.target.closest && e.target.closest('[data-sw]'); if(!t) return;
    var a = t.getAttribute('data-sw');
    if(a === 'home'){ setMode('home'); return; }
    if(a === 'gita' || a === 'gurbani'){
      // a burst of light from where the child tapped, then the path opens
      var r = t.getBoundingClientRect(), x = (e.clientX || r.left + r.width / 2) - r.left, y = (e.clientY || r.top + r.height / 2) - r.top;
      var s = document.createElement('span'); s.className = 'burst'; s.style.left = x + 'px'; s.style.top = y + 'px'; t.appendChild(s);
      t.classList.add('chosen');
      setTimeout(function(){ t.classList.remove('chosen'); s.remove(); setMode(a, true); }, 520);
    }
  }

  async function openGurbani(){
    if(!ST) load();
    paint();
    if(!LEVELS){
      var ok = await content();
      if(ok){ LEVELS = window.NIYAM_GURBANI.levels; } else V.err = true;
      paint();
    }
    if(!V.hk && !V.hkErr){ await hukam(); if(V.view !== 'step') { V.keep = true; paint(); } }
  }
  function mount(){
    var tab = $('tab-geeta'); if(!tab || $('sw-home')) return !!tab;
    css();
    var h = document.createElement('div'); h.id = 'sw-home';
    var b = document.createElement('div'); b.id = 'sw-bar';
    var r = document.createElement('div'); r.id = 'gb-root';
    tab.insertBefore(r, tab.firstChild); tab.insertBefore(b, r); tab.insertBefore(h, b);
    h.addEventListener('click', onSw); b.addEventListener('click', onSw);
    h.addEventListener('keydown', function(e){ if((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('data-sw')){ e.preventDefault(); e.target.click(); } });
    r.addEventListener('click', onClick);
    // a tap anywhere outside the levels and steps hides the steps (phones have no mouse)
    document.addEventListener('click', function(e){ if(V.stOpen && V.view === 'home' && !(e.target.closest && e.target.closest('.lvw,.lv3,.stp'))) closeSteps(); });
    // the menu button and its label: "Soul Work"
    Array.prototype.forEach.call(document.querySelectorAll('.nb[onclick*="geeta"]'), function(x){ x.setAttribute('data-td', '1'); x.innerHTML = '<i>🪷</i><span class="l">Soul Work</span><span class="s">Soul Work</span>'; });
    setMode('home');
    return true;
  }
  function boot(){ if(!mount()) setTimeout(boot, 400); }
  // every time Soul Work is opened, the child starts at the Way of Life and chooses a path;
  var _show = window.showTab;
  if(typeof _show === 'function') window.showTab = function(id){
    var r = _show.apply(this, arguments);
    if(id === 'geeta'){ load(); setMode('home'); }
    return r;
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  // ---------- for the Parent Zone (js/15-parent-zone.js) ----------
  // Parents mark steps Mastered there, the same path as the Geeta shlokas. Each change reads the
  // latest progress first, then saves it to profile_data.gurbani.
  async function parentDo(fn){
    load(); fn();
    paint(); if(MODE === 'home') home();
    return await save();
  }
  function lvKey(k){ return k || (LEVELS ? lv().key : ''); }
  window.niyamGurbani = {
    open:function(){ setMode('gurbani', true); }, home:function(){ setMode('home'); },
    state:function(){ load(); return ST; },
    ensure:function(){ if(LEVELS) return Promise.resolve(true); return content().then(function(ok){ if(ok && !LEVELS) LEVELS = window.NIYAM_GURBANI.levels; return !!LEVELS; }); },
    levels:function(){ return LEVELS; },
    current:function(){ load(); return LEVELS ? lv() : null; },
    suggested:function(){ return suggested(); },
    isDone:function(k, n){ return isDone(k, n); },
    isReady:function(k, n){ return isReady(k, n); },
    readySince:function(k, n){ return (ST.ready[k] || {})[n] || ''; },
    setLevel:function(k){ return parentDo(function(){ ST.level = k; }); },
    master:function(k, n){ k = lvKey(k); return parentDo(function(){ (ST.done[k] = ST.done[k] || {})[n] = today(); if(ST.ready[k]) delete ST.ready[k][n]; }); },
    again:function(k, n){ k = lvKey(k); return parentDo(function(){ if(ST.ready[k]) delete ST.ready[k][n]; }); },
    unlearn:function(k, n){ k = lvKey(k); return parentDo(function(){ var d = ST.done[k] = ST.done[k] || {}, f = ST.from[k] || 1; if(n < f){ for(var i = n + 1; i < f; i++) d[i] = d[i] || 'known'; ST.from[k] = n; } delete d[n]; }); },
    knowsBefore:function(k, n){ k = lvKey(k); return parentDo(function(){ var d = ST.done[k] = ST.done[k] || {}; for(var i = 1; i < n; i++){ d[i] = d[i] || 'known'; if(ST.ready[k]) delete ST.ready[k][i]; } }); }
  };
})();
