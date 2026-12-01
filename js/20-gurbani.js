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
    + '#tab-geeta.sw-gb>*:not(#sw-doors):not(#gb-root):not(#gb-modal){display:none!important}#tab-geeta:not(.sw-gb)>#gb-root{display:none}'
    + '#sw-doors{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}'
    + '#sw-doors button{display:flex;align-items:center;gap:12px;text-align:left;border:1.5px solid #E7DDC8;background:#FFFDF8;border-radius:18px;padding:12px 14px;cursor:pointer;font:inherit;color:#1D2333;transition:all .2s}'
    + '#sw-doors button i{font-style:normal;font-size:26px;width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:#F6EEDC;flex:none}'
    + '#sw-doors button b{display:block;font-size:15px;font-weight:900}#sw-doors button small{display:block;font-size:12px;font-weight:700;color:#7A7466;margin-top:1px}'
    + '#sw-doors button.on{border-color:#C8922E;background:linear-gradient(135deg,#FFF6E0,#FFFDF6);box-shadow:0 0 0 3px rgba(242,201,100,.25)}'
    + '#tab-geeta #gb-root,#tab-geeta #gb-root *,#gb-modal,#gb-modal *{font-family:Nunito,system-ui,sans-serif;box-sizing:border-box}'
    + '#tab-geeta #gb-root .gm,#gb-modal .gm{font-family:"Noto Serif Gurmukhi",serif}#tab-geeta #gb-root .hi{font-family:"Tiro Devanagari Hindi",serif}'
    + '#tab-geeta #gb-root .ser,#gb-modal .ser{font-family:Fraunces,Georgia,serif;font-weight:600}'
    + '#gb-root{max-width:900px;margin:0 auto;color:#1D2333}'
    + '#gb-root .hero{position:relative;border-radius:26px;overflow:hidden;height:320px;background:#0E1634;box-shadow:0 14px 34px rgba(14,22,52,.25)}'
    + '#gb-root .hero img{width:100%;height:100%;object-fit:cover;object-position:30% 60%;display:block}'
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
    + '@media(max-width:640px){#gb-root .hero{height:300px}#gb-root .hero img{object-position:16% 55%}#gb-root .hero .tx .gm{font-size:26px}#sw-doors{gap:8px}#sw-doors button{padding:9px 10px;gap:9px;border-radius:16px}#sw-doors button i{width:36px;height:36px;font-size:21px;border-radius:12px}#sw-doors button b{font-size:13.5px;line-height:1.2}#sw-doors button small{font-size:11px;line-height:1.25}}@media(max-width:400px){#sw-doors button small{display:none}}';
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
  function lv(key){ return (LEVELS || []).filter(function(x){ return x.key === (key || ST.level || suggested()); })[0] || LEVELS[0]; }
  function isDone(k, n){ return !!((ST.done[k] || {})[n]) || n < (ST.from[k] || 1); }
  function isReady(k, n){ return !!((ST.ready[k] || {})[n]) && !((ST.done[k] || {})[n]); }
  function nextStep(L){ var p = L.parts.filter(function(p){ return !isDone(L.key, p.n); })[0]; return p || null; }
  function countDone(L){ return L.parts.filter(function(p){ return isDone(L.key, p.n); }).length; }

  // ---------- content: gurbani.js from the private bucket, kept on this device ----------
  var loading = null;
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
      if(stamp && old && old.stamp === stamp && old.text){ run(old.text); }
      else if(stamp){
        try{
          var d = await window.sb.storage.from('content').download('gurbani.js');
          if(d && d.data){ var t = await d.data.text(); run(t); try{ if(db) db.transaction('files', 'readwrite').objectStore('files').put({ name:'gurbani.js', stamp:stamp, text:t }); }catch(e){} }
        }catch(e){ console.warn('[gurbani] download:', e); }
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
    var key = 'niyam_hukam_' + today();
    try{ var c = localStorage.getItem(key); if(c){ V.hk = JSON.parse(c); return Promise.resolve(); } }catch(e){}
    return fetch('https://api.banidb.com/v2/hukamnamas/today').then(function(r){ return r.json(); }).then(function(d){
      var S = (d.shabads || []).map(function(s){
        var i = s.shabadInfo || {};
        return { ang:i.pageNo, raag:(i.raag && i.raag.english) || '', by:(i.writer && i.writer.english) || '',
          lines:(s.verses || []).map(function(v){ return { g:fix(v.verse.unicode), say:say(v.transliteration && v.transliteration.english, v.verse.unicode), hi:fix(v.transliteration && v.transliteration.hindi), en:(v.translation && v.translation.en && (v.translation.en.bdb || v.translation.en.ssk)) || '' }; }) };
      });
      var dt = d.date && d.date.gregorian ? d.date.gregorian : null;
      V.hk = { date:dt ? (dt.year + '-' + String(dt.month).padStart(2, '0') + '-' + String(dt.date).padStart(2, '0')) : today(), shabads:S };
      try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf('niyam_hukam_') === 0 && k !== key) localStorage.removeItem(k); }); localStorage.setItem(key, JSON.stringify(V.hk)); }catch(e){}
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
    return '<div class="hero' + (sm ? ' sm' : '') + '"><img src="harmandir-sahib.jpg" alt="Sri Harmandir Sahib, Amritsar" onerror="this.style.display=\'none\'">'
      + (back ? '<span class="back" data-gb="home">← Gurbani</span>' : '') + (tag ? '<span class="tag">' + esc(tag) + '</span>' : '')
      + '<div class="tx"><div class="gm">' + big + '</div><small>' + esc(sub) + '</small></div></div>';
  }
  // BaniDB marks the Mool Mantar as a heading; for a child it is the line to learn, not a heading
  function isHd(l){ return !!l.head && !/^ੴ ਸਤਿ ਨਾਮੁ/.test(l.g); }
  function pageHome(){
    var L = lv(), nx = nextStep(L), dn = countDone(L), pct = Math.round(dn / L.parts.length * 100), h = '';
    h += hero(false, false, '☬ Gurbani', 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ' + (first() ? ', ' + esc(first()) : ''), 'Amrit Vela is the sweetest time to learn.');
    h += '<div class="grid two">';
    h += '<div class="card"><div class="eb">Your path · Level ' + (LEVELS.indexOf(L) + 1) + '</div>'
      + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:4px"><h2 class="ser"><span class="gm" style="font-size:20px">' + L.gm + '</span> ' + esc(L.name) + '</h2><span class="mu">' + dn + ' of ' + L.parts.length + '</span></div>'
      + '<div class="bar"><i style="width:' + pct + '%"></i></div>';
    if(nx){
      var l0 = nx.lines.filter(function(l){ return !isHd(l); })[0] || nx.lines[0];
      h += '<div class="mu">' + (isReady(L.key, nx.n) ? 'Ready to recite: ' : 'Next: ') + esc(nx.title) + (nx.value && nx.value !== nx.title ? ' — ' + esc(nx.value) : '') + '</div>'
        + '<div class="gm l1">' + gk(l0.g) + '</div><button class="btn" data-gb="step" data-n="' + nx.n + '">' + (dn ? 'Continue learning →' : 'Start learning →') + '</button>';
    } else h += '<div class="ready">ਵਾਹਿਗੁਰੂ! You have learned every step of ' + esc(L.name) + '. Keep reciting it every day.</div>';
    h += '</div>';
    // today's Hukamnama
    h += '<div class="card hk"><div class="eb"><span class="gm" style="letter-spacing:0;text-transform:none;font-size:12px">ਅੱਜ ਦਾ ਹੁਕਮਨਾਮਾ</span> · Today’s Hukamnama</div>';
    if(V.hk && V.hk.shabads && V.hk.shabads.length){
      var s = V.hk.shabads[0], R = rahao(s.lines), ri = Object.keys(R).map(Number).sort(function(a, b){ return a - b; })[0], ln = s.lines[ri != null ? ri : 1] || s.lines[0];
      h += '<div class="mu" style="margin-top:3px">Sri Harmandir Sahib, Amritsar · Ang ' + esc(s.ang) + '</div><div class="gm" style="font-size:20px;font-weight:600;line-height:1.6;margin-top:10px">' + gk(ln.g) + '</div>'
        + (ln.en ? '<div style="font-size:13px;font-weight:600;line-height:1.45;margin-top:4px;color:#E6E9F5">' + esc(ln.en) + '</div>' : '')
        + '<button class="btn gold" data-gb="hukam">Read today’s Hukamnama</button>';
    } else if(V.hkErr){
      h += '<div class="mu" style="margin-top:8px">Could not load today’s Hukamnama. You can read it on the SGPC website.</div><a class="btn gold" href="https://hs.sgpc.net/" target="_blank" rel="noopener" style="text-decoration:none">Open the SGPC website ↗</a>';
    } else h += '<div class="mu" style="margin-top:8px">Loading today’s Hukamnama…</div>';
    h += '</div></div>';
    // letter of the day + all steps
    var a = letter();
    h += '<div class="grid two"><div class="card"><div class="ak"><div class="big gm">' + a.l[0] + '</div><div><div class="eb">Gurmukhi letter of the day</div><h3 class="ser">' + esc(a.l[1]) + '</h3><div class="mu">Letter ' + (a.i + 1) + ' of the 35 letters (Painti). Write it in your notebook three times, saying its name.</div></div></div></div>';
    h += '<div class="card"><div class="eb">All steps · ' + esc(L.name) + '</div><div class="mu" style="margin-top:4px">Green = learned · Gold = ready to recite</div><div class="steps">'
      + L.parts.map(function(p){ var c = isDone(L.key, p.n) ? 'ok' : isReady(L.key, p.n) ? 'rd' : (nx && nx.n === p.n ? 'nx' : ''); return '<button class="' + c + '" data-gb="step" data-n="' + p.n + '" title="' + esc(p.title) + '">' + p.n + '</button>'; }).join('')
      + '</div></div></div>';
    h += '<div class="pa"><button data-gb="parent">For parents: choose the level · mark Mastered</button></div>';
    return h;
  }
  function pageStep(){
    var L = lv(), p = L.parts.filter(function(x){ return x.n === V.n; })[0] || L.parts[0], i = L.parts.indexOf(p), h = '';
    var prev = L.parts[i - 1], next = L.parts[i + 1], cur = V.open['l' + L.key + p.n];
    h += '<div class="top"><a data-gb="home">← ' + esc(L.name) + '</a><span class="mu">Step ' + p.n + ' of ' + L.parts.length + '</span></div>';
    h += '<div class="eb">' + esc(p.where || '') + '</div><h2 class="ser">' + esc(p.title) + '</h2>'
      + (p.value && p.value !== p.title ? '<div class="mu" style="margin-top:2px">' + esc(p.value) + '</div>' : '')
      + '<div class="mu" style="margin-top:3px">' + esc(p.by || '') + (p.ang ? ' · Ang ' + esc(p.ang) : '') + '</div>';
    h += '<div class="gb"><div class="tog"><button class="' + (V.script === 'en' ? 'on' : '') + '" data-gb="script" data-s="en">English letters</button><button class="hi ' + (V.script === 'hi' ? 'on' : '') + '" data-gb="script" data-s="hi">हिंदी</button></div>'
      + p.lines.map(function(l, k){ var hd = isHd(l); return '<div class="ln' + (hd ? ' hd' : '') + (cur === k ? ' cur' : '') + '" data-gb="line" data-k="' + k + '"><div class="gm">' + gk(l.g) + '</div><div class="s' + (V.script === 'hi' ? ' hi' : '') + '">' + esc(V.script === 'hi' ? l.hi : l.say) + '</div></div>'; }).join('')
      + (p.lines.length > 4 ? '<div class="mu" style="text-align:center;font-size:12px">Tap the line you are learning today. Two lines a day is plenty.</div>' : '')
      + '</div>';
    if(p.words && p.words.length) h += '<div class="eb">Words to know</div><div class="words">' + p.words.map(function(w){ return '<div><b>' + esc(w[0]) + '</b><span>' + esc(w[1]) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="card" style="margin-top:14px"><div class="eb">What it means for you</div><div class="p">' + esc(p.for_you || '') + '</div>'
      + (p.story ? '<div class="eb" style="margin-top:14px">' + esc(p.story_label || 'Sakhi') + '</div><div class="p">' + esc(p.story) + '</div>' : '')
      + (p.think ? '<div class="eb" style="margin-top:14px">Think about it</div><div class="p">' + esc(p.think) + '</div>' : '')
      + (p.step ? '<div class="eb" style="margin-top:14px">Today’s small step</div><div class="p">' + esc(p.step) + '</div>' : '')
      + '</div>';
    if(p.tip) h += '<div class="tip">💡 <span>' + esc(p.tip) + '</span></div>';
    if(isDone(L.key, p.n)) h += '<div class="ready">✓ Learned. Keep reciting it — Gurbani grows sweeter each time.</div>';
    else if(isReady(L.key, p.n)) h += '<div class="ready w">Ready to recite. Ask Mummy or Papa to listen, then they will mark it Mastered.</div>';
    else h += '<button class="btn" data-gb="ready" data-n="' + p.n + '"' + (V.busy ? ' disabled' : '') + '>I can say it by heart — I’m ready to recite</button>';
    h += '<div style="display:flex;gap:10px;margin-top:4px">' + (prev ? '<button class="btn soft" data-gb="step" data-n="' + prev.n + '">← Step ' + prev.n + '</button>' : '') + (next ? '<button class="btn soft" data-gb="step" data-n="' + next.n + '">Step ' + next.n + ' →</button>' : '') + '</div>';
    return h;
  }
  function pageHukam(){
    var h = hero(true, true, V.hk ? fmtDate(V.hk.date) : '', 'ਅੱਜ ਦਾ ਹੁਕਮਨਾਮਾ', 'Today’s Hukamnama · Sri Harmandir Sahib, Amritsar');
    if(!V.hk || !V.hk.shabads || !V.hk.shabads.length) return h + '<div class="card" style="margin-top:14px">' + (V.hkErr ? 'Could not load today’s Hukamnama. <a href="https://hs.sgpc.net/" target="_blank" rel="noopener">Open the SGPC website ↗</a>' : 'Loading…') + '</div>';
    h += '<div class="card" style="margin-top:14px"><div class="tog"><button class="' + (V.script === 'en' ? 'on' : '') + '" data-gb="script" data-s="en">English letters</button><button class="hi ' + (V.script === 'hi' ? 'on' : '') + '" data-gb="script" data-s="hi">हिंदी</button><button class="' + (V.script === 'tr' ? 'on' : '') + '" data-gb="script" data-s="tr">Meaning</button></div>';
    V.hk.shabads.forEach(function(s, si){
      var R = rahao(s.lines), shown = false;
      h += (si ? '<div style="height:16px"></div>' : '') + '<div class="meta">' + (s.raag ? '<span>' + esc(s.raag) + '</span>' : '') + (s.by ? '<span>' + esc(s.by) + '</span>' : '') + '<span>Ang ' + esc(s.ang) + '</span></div>';
      s.lines.forEach(function(l, i){
        if(isHead(l, i)){ h += '<div class="hl hd" style="border:0"><div class="gm" style="font-size:16px;color:#8A6A35">' + gk(l.g) + '</div></div>'; return; }
        if(R[i] && !shown){ h += '<span class="rhl">ਰਹਾਉ · the heart of this Shabad</span>'; shown = true; }
        var sub = V.script === 'hi' ? '<div class="s hi">' + esc(l.hi) + '</div>' : V.script === 'tr' ? '<div class="en">' + esc(l.en) + '</div>' : '<div class="s">' + esc(l.say) + '</div>';
        h += '<div class="hl' + (R[i] ? ' rh' : '') + '"><div class="gm">' + gk(l.g) + '</div>' + sub + '</div>';
      });
    });
    h += '<div class="src">The daily Hukamnama of Sri Darbar Sahib, Amritsar. Text and translation: BaniDB (Khalis Foundation). <a href="https://hs.sgpc.net/" target="_blank" rel="noopener">See it on the SGPC website ↗</a></div></div>';
    return h;
  }
  function paint(){
    var root = $('gb-root'); if(!root) return;
    if(!LEVELS){ root.innerHTML = '<div class="card" style="margin-top:6px">' + (V.err ? 'The Gurbani lessons are not installed yet. Please ask the app owner to add <b>gurbani.js</b> to the content storage.' : 'Opening Gurbani…') + '</div>'; return; }
    var y = window.scrollY;
    root.innerHTML = V.view === 'step' ? pageStep() : V.view === 'hukam' ? pageHukam() : pageHome();
    if(V.keep) window.scrollTo(0, y); V.keep = false;
  }

  // ---------- the parent sheet (PIN, level, start point, Mastered) ----------
  function sheet(){
    var m = $('gb-modal'); if(!m){ m = document.createElement('div'); m.id = 'gb-modal'; document.body.appendChild(m); m.addEventListener('click', onClick); m.addEventListener('change', onChange); }
    var h = '<div class="sh"><button class="x" data-gb="close" aria-label="Close">×</button><div class="mu">Parent · Soul Work</div>';
    if(!V.parent){
      h += '<h1 class="ser">Enter the parent PIN</h1><div class="mu">Choosing the level and marking Mastered is for parents.</div>'
        + '<input id="gb-pin" type="password" inputmode="numeric" autocomplete="off" placeholder="PIN" value="">'
        + (V.pinErr ? '<div class="err">' + esc(V.pinErr) + '</div>' : '') + '<button class="btn" data-gb="pin">Continue</button></div>';
      m.innerHTML = h; setTimeout(function(){ var i = $('gb-pin'); if(i){ i.focus(); i.onkeydown = function(e){ if(e.key === 'Enter') doPin(); }; } }, 30); return;
    }
    var cur = lv(), nm = first() || 'your child';
    h += '<h1 class="ser">' + esc(nm) + '’s Gurbani level</h1><div class="mu">Start where ' + esc(nm) + ' is today. You can change it any time — progress in each level is kept.</div>';
    h += LEVELS.map(function(l){ return '<div class="opt' + (l.key === cur.key ? ' on' : '') + '" data-gb="lvl" data-k="' + l.key + '"><div class="r"></div><div><h4><span class="gm" style="font-size:15px;color:#7A5313">' + l.gm + '</span> · ' + esc(l.name) + (l.key === suggested() ? '<span class="tag">Suggested for ' + (cls() ? 'Class ' + cls() : 'this age') + '</span>' : '') + '</h4><p>' + esc(l.what) + '</p><p style="color:#8A8576;font-size:12px;margin-top:5px">' + esc(l.for) + ' · ' + l.parts.length + ' steps</p></div></div>'; }).join('');
    var R = cur.parts.filter(function(p){ return isReady(cur.key, p.n); });
    h += '<div class="sec">Ready to recite</div>' + (R.length ? R.map(function(p){ return '<div class="row"><div class="t">Step ' + p.n + ' · ' + esc(p.title) + '<small>Listen to ' + esc(nm) + ' recite it from memory.</small></div><button class="yes" data-gb="master" data-n="' + p.n + '">Mastered ✓</button><button class="no" data-gb="again" data-n="' + p.n + '">Practise more</button></div>'; }).join('') : '<div class="mu" style="margin-top:6px">Nothing waiting. When ' + esc(nm) + ' taps “I’m ready to recite”, the step shows here.</div>');
    h += '<div class="sec">Already knows some of ' + esc(cur.name) + '?</div><select id="gb-from">' + cur.parts.map(function(p){ return '<option value="' + p.n + '"' + ((ST.from[cur.key] || 1) === p.n ? ' selected' : '') + '>Start from step ' + p.n + ' · ' + esc(p.title) + '</option>'; }).join('') + '</select>'
      + '<div class="mu" style="font-size:12.5px;margin-top:6px">Steps before this count as already learned. Tap any step below to mark it learned or not.</div>';
    h += '<div class="chips">' + cur.parts.map(function(p){ return '<button class="' + (isDone(cur.key, p.n) ? 'ok' : '') + '" data-gb="tick" data-n="' + p.n + '" title="' + esc(p.title) + '">' + p.n + '</button>'; }).join('') + '</div>';
    h += '<button class="btn" data-gb="close">Done</button></div>';
    m.innerHTML = h;
  }
  function doPin(){
    var v = ($('gb-pin') || {}).value || '';
    if(typeof window.niyamCheckPin === 'function' && window.niyamCheckPin(v)){ V.parent = true; V.pinErr = ''; }
    else V.pinErr = v === '' ? 'Please type the PIN.' : 'That PIN is not right. (No PIN yet? Set one in the Parent Zone first.)';
    sheet();
  }
  async function changed(msg){ paint(); if($('gb-modal')) sheet(); var ok = await save(); if(!ok) alert('Could not save — please check the internet and try again.'); }

  // ---------- events ----------
  async function onClick(e){
    var t = e.target.closest && e.target.closest('[data-gb]'); if(!t) return;
    var a = t.getAttribute('data-gb'), n = +t.getAttribute('data-n') || 0;
    if(a === 'home'){ V.view = 'home'; paint(); scrollTop(); return; }
    if(a === 'step'){ V.view = 'step'; V.n = n; paint(); scrollTop(); return; }
    if(a === 'hukam'){ V.view = 'hukam'; paint(); scrollTop(); return; }
    if(a === 'script'){ V.script = t.getAttribute('data-s'); V.keep = true; paint(); return; }
    if(a === 'line'){ var L = lv(), k = 'l' + L.key + V.n, ix = +t.getAttribute('data-k'); V.open[k] = V.open[k] === ix ? -1 : ix; V.keep = true; paint(); return; }
    if(a === 'ready'){ var L2 = lv(); ST.ready[L2.key] = ST.ready[L2.key] || {}; ST.ready[L2.key][n] = today(); V.keep = true; await changed(); return; }
    if(a === 'parent'){ V.parent = false; V.pinErr = ''; sheet(); return; }
    if(a === 'close'){ var m = $('gb-modal'); if(m) m.remove(); V.parent = false; paint(); return; }
    if(a === 'pin'){ doPin(); return; }
    if(!V.parent) return;
    if(a === 'lvl'){ ST.level = t.getAttribute('data-k'); await changed(); return; }
    var L3 = lv(), d = ST.done[L3.key] = ST.done[L3.key] || {}, r = ST.ready[L3.key] = ST.ready[L3.key] || {};
    if(a === 'master'){ d[n] = today(); delete r[n]; await changed(); return; }
    if(a === 'again'){ delete r[n]; await changed(); return; }
    if(a === 'tick'){ if(isDone(L3.key, n)){ var f = ST.from[L3.key] || 1; if(n < f){ for(var i = n + 1; i < f; i++) d[i] = d[i] || 'known'; ST.from[L3.key] = n; } delete d[n]; } else { d[n] = today(); delete r[n]; } await changed(); return; }
  }
  async function onChange(e){
    if(e.target && e.target.id === 'gb-from' && V.parent){ var L = lv(); ST.from[L.key] = +e.target.value || 1; await changed(); }
  }
  function scrollTop(){ var r = $('sw-doors'); if(r){ var y = r.getBoundingClientRect().top + window.scrollY - 70; if(window.scrollY > y) window.scrollTo(0, Math.max(0, y)); } }

  // ---------- the two doors on the Soul Work tab ----------
  function door(){ try{ return localStorage.getItem('niyam_sw_door') || 'geeta'; }catch(e){ return 'geeta'; } }
  function setDoor(d){
    try{ localStorage.setItem('niyam_sw_door', d); }catch(e){}
    var tab = $('tab-geeta'); if(!tab) return;
    tab.classList.toggle('sw-gb', d === 'gurbani');
    Array.prototype.forEach.call(document.querySelectorAll('#sw-doors button'), function(b){ b.classList.toggle('on', b.getAttribute('data-door') === d); });
    if(d === 'gurbani') openGurbani();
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
    var tab = $('tab-geeta'); if(!tab || $('sw-doors')) return !!tab;
    css();
    var d = document.createElement('div'); d.id = 'sw-doors';
    d.innerHTML = '<button data-door="geeta"><i>🪷</i><span><b>Bhagavad Gita</b><small>Sri Krishna’s words</small></span></button>'
      + '<button data-door="gurbani"><i class="gm" style="font-family:\'Noto Serif Gurmukhi\',serif;color:#7A5313">ੴ</i><span><b>Gurbani</b><small>Guru Granth Sahib Ji</small></span></button>';
    tab.insertBefore(d, tab.firstChild);
    var r = document.createElement('div'); r.id = 'gb-root'; d.parentNode.insertBefore(r, d.nextSibling);
    d.addEventListener('click', function(e){ var b = e.target.closest('button[data-door]'); if(b) setDoor(b.getAttribute('data-door')); });
    r.addEventListener('click', onClick);
    // the menu button and its label: "Soul Work"
    Array.prototype.forEach.call(document.querySelectorAll('.nb[onclick*="geeta"]'), function(b){ b.setAttribute('data-td', '1'); b.innerHTML = '<i>🪷</i><span class="l">Soul Work</span><span class="s">Soul Work</span>'; });
    setDoor(door());
    return true;
  }
  function boot(){ if(!mount()) setTimeout(boot, 400); }
  // progress may change from another device: reload it each time the tab opens
  var _show = window.showTab;
  if(typeof _show === 'function') window.showTab = function(id){ var r = _show.apply(this, arguments); if(id === 'geeta'){ load(); if(door() === 'gurbani') openGurbani(); } return r; };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.niyamGurbani = { open:function(){ setDoor('gurbani'); }, state:function(){ return ST; } };
})();
