// ============================================================================
// NIYAM — js/14-today.js
// "Your day, your sky" (23 Oct 2026): the Daily Report becomes "Today", and
// every page gets a new top bar (and a bottom tab bar on phones).
// Loads LAST, after js/13-kindness.js.
//
//   Top bar (all pages): the child's picture, name, class and level; the menu;
//   and a bright "Parent Zone" button with a count of things waiting
//   (days to approve + kindness to check + rewards to give).
//   On phones the menu becomes a tab bar fixed at the bottom.
//
//   Today page:
//   • a sky that follows the time of day (morning / afternoon / evening /
//     night), with the greeting, the date (‹ ›), the kind of day, a ring with
//     today's points and bars for tasks, Brain Lab and points from parents,
//     and chips for the Star Bank, the streak, the goal and the level;
//   • "My day": the timetable as a timeline (the block for now opens by itself) — a green line for the day so far,
//     a red line for now, and each block's result ("✓ 3 of 3 · +25");
//   • on the side: Today's Act of Kindness (js/13-kindness.js), "Also today"
//     and a thought for the day; small notes at the bottom (saved, approved
//     days, backup).
//   Removed from the child's page (Pooja, 23 Oct 2026): the "Draft loaded"
//   banner, the clock and date panels, the Clear button (now in the Parent
//   Zone) and Save Report (ticks save themselves).
//
// The timetable itself is still drawn by js/05-timetable-boot.js (ttRender);
// this file moves it into the new page and adds the times, the lines and the
// results around it.
// ============================================================================
(function(){
  'use strict';

  var LEVELS = [[0, 'Starter'], [300, 'Go-Getter'], [1000, 'Rising Star'], [2500, 'Shining Star'], [5000, 'Super Star'], [10000, 'Legend']];
  var TABS = { report:['☀️','Today','Today'], brain:['🧠','Brain Lab','Brain Lab'], geeta:['🕉️','Geeta','Geeta'], wordbook:['📖','My Dictionary','Words'],
               rewards:['🏆','Rewards','Rewards'], graphs:['📈','Progress','Progress'], creative:['🎨','Creative','Creative'], gallery:['🖼️','Gallery','Gallery'] };
  var built = false, timer = null;

  // ---- helpers ----------------------------------------------------------------
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function today(){ return new Date().toLocaleDateString('en-CA'); }
  function dateOpen(){ return ($('rpt-date') && $('rpt-date').value) || today(); }
  function days(){ return (typeof savedDays !== 'undefined' && Array.isArray(savedDays)) ? savedDays : []; }
  function fmtN(n){ return (+n || 0).toLocaleString('en-IN'); }
  function childName(){ return window.niyamChildName || ''; }
  function nowH(){ var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  function hm(h){ var H = Math.floor(h), M = Math.round((h - H) * 60); if(M === 60){ H++; M = 0; } var ap = H >= 12 ? 'PM' : 'AM', h12 = H % 12 || 12; return h12 + ':' + (M < 10 ? '0' : '') + M + ' ' + ap; }
  function hmShort(h){ return hm(h).replace(/ (AM|PM)$/, ''); }
  function schedule(){ try{ return ttGetSchedule() || []; }catch(e){ return []; } }
  function score(){ try{ return ttDayScore(); }catch(e){ return null; } }
  function levelOf(pts){ var l = LEVELS[0], i = 0; LEVELS.forEach(function(x, k){ if(pts >= x[0]){ l = x; i = k; } }); return { n:i + 1, name:l[1] }; }
  function mood(){ var h = nowH(); return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 19.5 ? 'evening' : 'night'; }
  function rec(date){ return days().find(function(d){ return d.date === date; }); }
  // The day the child joined (js/00-shell.js), or their first saved day for older families.
  function num(v){ var n = parseInt(v, 10); return isNaN(n) ? 0 : n; }
  function joined(){
    var j = window.niyamJoinDate || '', e = days().map(function(d){ return d && d.date; }).filter(Boolean).sort()[0] || '';
    if(!j) return e || today(); return (e && e < j) ? e : j;
  }
  function dayNo(date){ return Math.round((new Date(date + 'T12:00:00') - new Date(joined() + 'T12:00:00')) / 86400000) + 1; }
  function brainOn(){ return !(window.niyamFeatures && window.niyamFeatures.brainlab === false); }   // switched off in the Parent Zone

  // When each block starts and ends (the end is the next block's start).
  function times(){
    var S = schedule(), out = [];
    S.forEach(function(b, i){
      var start = typeof b.unlockHour === 'number' ? b.unlockHour : null, end = null;
      for(var j = i + 1; j < S.length; j++) if(typeof S[j].unlockHour === 'number'){ end = S[j].unlockHour; break; }
      if(start === null){ var m = String(b.time || '').match(/(\d+):(\d+)\s*(AM|PM)/i); if(m){ start = (+m[1] % 12) + (+m[2]) / 60 + (/pm/i.test(m[3]) ? 12 : 0); } }
      if(end === null && start !== null) end = start + 1.5;
      out.push({ b:b, start:start, end:end });
    });
    return out;
  }
  function stateOf(t){ try{ return ttBlockState(t.b, nowH()); }catch(e){ return 'upcoming'; } }

  // ---- styles -------------------------------------------------------------------
  var CSS = ''
  // hide what the new page replaces
  + '#aurora-topbar,#ns-topbtns,#mob-pts-pill,#tab-report .draft-info-bar,#tab-report .page-layout{display:none!important}'
  + '.ab-oldbar{display:none!important}'
  + 'body.td-on{background-color:#EFEAF9;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27120%27 height=%27120%27%3E%3Cg fill=%27%23C9BEEA%27 opacity=%27.55%27%3E%3Cpath d=%27M20 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z%27/%3E%3Ccircle cx=%2786%27 cy=%2732%27 r=%271.6%27/%3E%3Ccircle cx=%2752%27 cy=%2790%27 r=%271.6%27/%3E%3Cpath d=%27M98 82l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z%27/%3E%3C/g%3E%3C/svg%3E"),'
  +   'radial-gradient(55% 45% at 0% 0%,#E4D9FF 0%,rgba(228,217,255,0) 70%),radial-gradient(50% 40% at 100% 0%,#FFE1CF 0%,rgba(255,225,207,0) 70%),'
  +   'radial-gradient(60% 50% at 100% 100%,#D3F1E8 0%,rgba(211,241,232,0) 70%),radial-gradient(50% 45% at 0% 100%,#FDE2F0 0%,rgba(253,226,240,0) 70%);background-attachment:fixed}'
  + 'body.td-on #app-root{padding-top:0!important}'
  + 'body.td-on .page{max-width:1500px;padding:12px 18px}'
  + '#ab-bar,#ab-bar *,#td-root,#td-root *{font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif!important}'
  + '#ab-bar .who b,#td-root .greet,#td-root .ring .c b,#td-root .st b,#td-root .tt-block-name,#td-root #kd-bar h3,#td-root .side .card .cap,#td-root .tl-cap'
  +   '{font-family:"Rozha One",Georgia,serif!important;font-weight:400!important;letter-spacing:.01em}'
  + '#td-root .cap.tl-cap,#td-root .side .card .cap{text-transform:none;letter-spacing:0;font-size:21px;color:#5B2A9B!important}'
  + '#td-root .tt-block-name{font-size:18px!important}'
  + '#td-root .greet{font-size:34px}'
  + '#ab-bar .who b{font-size:21px}'
  + '#td-root #kd-bar h3{font-size:22px}'
  + '#td-root #kd-bar .cap{font-family:"Plus Jakarta Sans",sans-serif!important}'
  + '#td-root .side .card.thought{position:relative;margin-top:22px;padding:22px 20px 18px;border-radius:6px 6px 22px 6px;background:linear-gradient(180deg,#FFF6C9,#FFEFA8);border:0;box-shadow:0 14px 28px rgba(180,130,0,.18),0 2px 0 rgba(0,0,0,.03);transform:rotate(-1.2deg)}'
  + '#td-root .thought .pin{position:absolute;top:-14px;left:50%;margin-left:-14px;font-size:26px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.2))}'
  + '#td-root .side .card.thought .cap{color:#B45309!important;font-family:"Rozha One",Georgia,serif!important;text-transform:none;letter-spacing:0;font-size:19px;font-weight:400!important}'
  + '#td-root .thought .q{font-family:Kalam,"Comic Sans MS",cursive!important;font-weight:700!important;font-size:22px;line-height:1.35;color:#3B2A12;margin-top:6px}'
  + '#td-root .thought .by{font-family:Kalam,cursive!important;font-weight:400!important;font-size:17px;color:#8A5A12;margin-top:8px;text-align:right}'
  // 3. a finished frame around the app
  + '#app-frame{max-width:1460px;margin:0 auto 18px;background:radial-gradient(circle,rgba(124,92,196,.13) 1.1px,transparent 1.5px) 0 0/22px 22px,linear-gradient(180deg,#FFFFFF 0%,#FAF7FF 35%,#F6F1FF 70%,#FFF5EC 100%);border:1px solid #E3DEF2;border-radius:32px;padding:18px 22px 22px;box-shadow:0 24px 60px rgba(30,27,58,.10),0 2px 0 rgba(255,255,255,.8) inset;box-sizing:border-box}'
  // top bar
  + '#ab-bar{font-family:Nunito,system-ui,sans-serif;color:#1E1B3A;display:flex;align-items:center;gap:12px;margin:4px 0 12px;box-sizing:border-box}'
  + '#ab-bar *{box-sizing:border-box}'
  + '#ab-bar .ab-av{width:48px;height:48px;border-radius:50%;padding:3px;flex:0 0 auto;background:conic-gradient(#F472B6,#FBBF24,#34D399,#60A5FA,#A78BFA,#F472B6)}'
  + '#ab-bar .ab-av>div{width:100%;height:100%;border-radius:50%;background:#FFF7E0;display:flex;align-items:center;justify-content:center;font-size:22px;overflow:hidden}'
  + '#ab-bar .ab-av img{width:100%;height:100%;object-fit:cover}'
  + '#ab-bar .who{min-width:0}'
  + '#ab-bar .who b{display:block;font-family:Fredoka,Nunito,sans-serif;font-weight:700;font-size:18px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + '#ab-bar .who span{font-size:12.5px;font-weight:800;color:#6B6788;white-space:nowrap}'
  + '#ab-bar .nav{display:flex;flex-wrap:nowrap;gap:4px;margin:0 0 0 14px;background:#fff;border:1.5px solid #ECE9F6;border-radius:99px;padding:4px;box-shadow:none;overflow-x:auto}'
  + '#ab-bar .nav .nb{display:inline-flex;align-items:center;gap:6px;border:0!important;background:transparent!important;color:#6B6788!important;border-radius:99px!important;padding:8px 13px!important;margin:0!important;font-family:Nunito,sans-serif;font-weight:900!important;font-size:13.5px!important;white-space:nowrap;box-shadow:none!important;transform:none!important;min-height:0}'
  + '#ab-bar .nav .nb.active{background:#5B2A9B!important;color:#fff!important}'
  + '#ab-bar .nav .nb i{font-style:normal}'
  + '#ab-bar .nav .nb .s{display:none}'
  + '#ab-bar .pz{margin-left:14px;position:relative;flex:1 1 auto;min-width:230px;display:flex;align-items:center;gap:12px;border:0;cursor:pointer;border-radius:99px;padding:5px 22px 5px 5px;text-align:left;'
  +   'background:linear-gradient(135deg,#FFB300,#FF7A45 55%,#F43F5E);color:#fff;box-shadow:0 8px 22px rgba(244,63,94,.35),inset 0 -3px 0 rgba(0,0,0,.12);font-family:Fredoka,Nunito,sans-serif}'
  + '#ab-bar .pz:hover{filter:brightness(1.05)}'
  + '#ab-bar .pz .fam{width:42px;height:42px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:21px;box-shadow:0 0 0 3px rgba(255,255,255,.45)}'
  + '#ab-bar .pz b{display:block;font-weight:800;font-size:17px;line-height:1.1;letter-spacing:.01em}'
  + '#ab-bar .pz .arr{margin-left:auto;font-size:22px;font-weight:800;opacity:.9}'
  + '#ab-bar .nav{flex:0 0 auto}'
  + '#ab-bar .pz small{display:block;font-family:Nunito,sans-serif;font-size:11.5px;font-weight:900;opacity:.95}'
  + '#ab-bar .pz .badge{position:absolute;top:-7px;right:-5px;min-width:24px;height:24px;border-radius:99px;background:#1E1B3A;color:#FCD34D;font-family:Nunito,sans-serif;font-weight:900;font-size:12.5px;'
  +   'display:flex;align-items:center;justify-content:center;padding:0 6px;border:2px solid #fff;animation:tdPulse 1.8s infinite}'
  // Today page
  + '#td-root{font-family:Nunito,system-ui,sans-serif;color:#1E1B3A;box-sizing:border-box}'
  + '#td-root *{box-sizing:border-box}'
  + '#td-root button{font-family:inherit;cursor:pointer}'
  + '#td-root .f{font-family:Fredoka,Nunito,sans-serif}'
  + '#td-root .cap{font-size:11.5px;font-weight:900;letter-spacing:.14em;text-transform:uppercase}'
  + '#td-root .hero{position:relative;overflow:hidden;border-radius:28px;padding:20px;color:#fff;min-height:240px}'
  + '#td-root .hero.morning{background:linear-gradient(160deg,#4C2C82 0%,#8E3F7E 45%,#C9655A 80%,#E59A5F 110%)}'
  + '#td-root .hero.afternoon{background:linear-gradient(160deg,#075985 0%,#0369A1 40%,#0284C7 75%,#0EA5E9 110%)}'
  + '#td-root .hero.evening{background:linear-gradient(160deg,#3B1A6B 0%,#8A2A5C 45%,#C2563A 85%,#E08A3C 110%)}'
  + '#td-root .hero.night{background:linear-gradient(165deg,#1E1B4B 0%,#312E81 45%,#5B21B6 100%)}'
  + '#td-root .hero .deco{position:absolute;inset:0;pointer-events:none;z-index:0}'
  + '#td-root .hero .in{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1fr);gap:16px}'
  + '#td-root .greet{font-family:Fredoka,Nunito,sans-serif;font-weight:700;font-size:30px;line-height:1.08;text-shadow:0 2px 10px rgba(0,0,0,.14)}'
  + '#td-root .datenav{display:inline-flex;align-items:center;gap:6px;margin-top:10px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:4px 5px}'
  + '#td-root .datenav button{width:30px;height:30px;border-radius:50%;border:0;background:rgba(255,255,255,.25);color:#fff;font-size:16px;font-weight:900}'
  + '#td-root .datenav input{border:0;background:transparent;color:#fff;font-family:Nunito,sans-serif;font-weight:900;font-size:15px;padding:4px 2px;width:auto;max-width:150px;color-scheme:dark;cursor:pointer}'
  + '#td-root .daytype{margin-top:8px;font-weight:800;font-size:13.5px;opacity:.97}'
  + '#td-root .sched{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}'
  + '#td-root .sched button{display:flex;align-items:center;gap:8px;border:1.5px solid rgba(255,255,255,.45);background:rgba(0,0,0,.18);color:#fff;border-radius:14px;padding:8px 12px;font-weight:700;font-size:13px;text-align:left;line-height:1.2}'
  + '#td-root .sched button small{display:block;font-size:11px;font-weight:600;opacity:.85}'
  + '#td-root .sched button.on{background:#fff;color:#1E1B3A;border-color:#fff;box-shadow:0 6px 16px rgba(0,0,0,.18)}'
  + '#td-root .sched button.on small{opacity:.7}'
  + '#td-root .sched button span.i{font-size:18px}'
  + '#td-root .ringbox{display:flex;align-items:center;gap:16px}'
  + '#td-root .ring{position:relative;width:132px;height:132px;flex:0 0 auto;border-radius:50%}'
  + '#td-root .ring .c{position:absolute;inset:13px;border-radius:50%;background:rgba(255,255,255,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#1E1B3A}'
  + '#td-root .ring .c b{font-family:Fredoka,sans-serif;font-size:36px;line-height:1}'
  + '#td-root .ring .c span{font-size:12px;font-weight:800;color:#6B6788;text-align:center;padding:0 6px}'
  + '#td-root .split{display:flex;flex-direction:column;gap:7px;flex:1;min-width:0}'
  + '#td-root .split .sp{background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.3);border-radius:14px;padding:7px 10px;font-weight:800;font-size:13px}'
  + '#td-root .split .sp .bar{height:6px;border-radius:99px;background:rgba(255,255,255,.3);margin-top:5px;overflow:hidden}'
  + '#td-root .split .sp .bar i{display:block;height:100%;background:#fff}'
  + '#td-root .stats{display:flex;gap:8px;flex-wrap:wrap}'
  + '#td-root .st{background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.3);border-radius:16px;padding:8px 12px;border-width:1px;color:#fff;text-align:left}'
  + '#td-root .st b{display:block;font-family:Fredoka,sans-serif;font-size:21px;line-height:1}'
  + '#td-root .st span{font-size:11.5px;font-weight:800;opacity:.94}'
  + '#td-root .cols{display:grid;grid-template-columns:minmax(0,1fr);gap:0}'
  // timeline
  + '#td-root .tl-cap{color:#6B6788;margin:18px 0 10px}'
  + '#td-root .ttnote{display:flex;gap:14px;align-items:center;justify-content:space-between;background:#FFF8EC;border:1px solid #F1DDB5;border-radius:16px;padding:12px 14px;margin:18px 0 -4px;animation:tdNote .5s ease}'
  + '#td-root .ttnote .tx b{display:block;color:#7C2D12;font-size:15px;font-weight:800}'
  + '#td-root .ttnote .tx span{display:block;color:#5B4A3A;font-size:13.5px;font-weight:600;line-height:1.5;margin-top:2px}'
  + '#td-root .ttnote .tx span b{display:inline;font-size:13.5px;color:#7C2D12}'
  + '#td-root .ttnote .bt{display:flex;gap:6px;align-items:center;flex:none}'
  + '#td-root .ttnote .bt button{border:0;border-radius:99px;background:#7C2D12;color:#fff;font-weight:800;font-size:13px;padding:8px 14px;cursor:pointer;white-space:nowrap}'
  + '#td-root .ttnote .bt button.x{background:transparent;color:#9A6B3C;font-size:22px;line-height:1;padding:4px 8px}'
  + '@keyframes tdNote{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}'
  + '@media (max-width:640px){#td-root .ttnote{flex-direction:column;align-items:stretch}#td-root .ttnote .bt{justify-content:space-between}}'
  + '#td-root .tt-block.state-current{box-shadow:0 12px 30px rgba(14,165,233,.15)!important}'
  + '#td-root #tt-blocks-container{position:relative;padding-left:66px;margin:0}'
  + '#td-root #tt-blocks-container:before{content:"";position:absolute;left:52px;top:10px;bottom:10px;width:3px;border-radius:3px;background:#E4E0F2}'
  + '#td-root #tt-blocks-container .td-rail{position:absolute;left:52px;top:10px;width:3px;border-radius:3px;background:linear-gradient(#34D399,#16A34A);height:var(--done,0px);pointer-events:none}'
  + '#td-root .tt-block{position:relative;border-radius:18px!important;border:1.5px solid #ECE9F6!important;box-shadow:none!important;margin-bottom:10px!important;background:#fff!important;overflow:visible!important}'
  + '#td-root .tt-block:before{content:attr(data-t);position:absolute;left:-66px;top:18px;width:44px;text-align:right;font-size:11.5px;font-weight:900;color:#6B6788;line-height:1.1}'
  + '#td-root .tt-block:after{content:"";position:absolute;left:-20px;top:18px;width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid #CFC9E6;box-sizing:border-box}'
  + '#td-root .tt-block.td-past:after,#td-root .tt-block.state-done:after{background:#16A34A;border-color:#16A34A}'
  + '#td-root .tt-block.state-current{border:2px solid #0EA5E9!important}'
  + '#td-root .tt-block.state-current:after{background:#0EA5E9;border-color:#fff;box-shadow:0 0 0 3px #0EA5E9}'
  + '#td-root .tt-block.state-break{background:transparent!important;border-style:dashed!important}'
  + '#td-root .tt-block-hdr{border-radius:18px}'
  + '#td-root .tt-status-badge{border-radius:99px!important;font-size:12px!important;font-weight:900!important;padding:4px 10px!important;letter-spacing:0!important;white-space:nowrap}'
  + '#td-root .td-nowline{position:relative;height:0;margin:2px 0 12px}'
  + '#td-root .td-nowline:before{content:"";position:absolute;left:-14px;right:0;top:0;border-top:2.5px dashed #F43F5E}'
  + '#td-root .td-nowline span{position:absolute;left:-66px;top:-10px;background:#F43F5E;color:#fff;border-radius:99px;padding:2px 7px;font-size:11px;font-weight:900}'
  // side
  + '#td-root .side .card{background:#fff;border:1.5px solid #ECE9F6;border-radius:22px;padding:14px 16px;margin-top:14px}'
  + '#td-root .pnote .pn{display:flex;gap:12px;align-items:flex-start;border-radius:14px;padding:10px 12px;margin-top:8px}'
  + '#td-root .pnote .pn.up{background:#ECFDF3}#td-root .pnote .pn.dn{background:#FFF1EE}'
  + '#td-root .pnote .pn b{font-family:"Rozha One",Georgia,serif!important;font-weight:400!important;font-size:22px;line-height:1.1;min-width:46px}'
  + '#td-root .pnote .pn.up b{color:#15803D}#td-root .pnote .pn.dn b{color:#C2410C}'
  + '#td-root .pnote .pn span{font-weight:700;font-size:14px;color:#1E1B3A}'
  + '#td-root .pnote .pn small{display:block;font-weight:600;font-size:12px;color:#6B6788;margin-top:2px}'
  + '#td-root .side .card.guide{background:linear-gradient(160deg,#FFF8E1,#FFFDF7 60%,#F3EEFF);border:2px solid #F5D48A;box-shadow:0 14px 30px -18px rgba(180,120,0,.45)}'
  + '#td-root .guide .gh{display:flex;gap:12px;align-items:center}'
  + '#td-root .guide .gh>span{font-size:30px}'
  + '#td-root .guide .gt{font-family:"Rozha One",Georgia,serif!important;font-size:21px;line-height:1.2;color:#1E1B3A}'
  + '#td-root .guide .gbar{height:8px;border-radius:99px;background:#F1E7C8;margin-top:12px;overflow:hidden}'
  + '#td-root .guide .gbar i{display:block;height:100%;background:linear-gradient(90deg,#FFC83D,#16A34A);border-radius:99px;transition:width .4s}'
  + '#td-root .guide .gn{font-size:12px;font-weight:800;color:#8A6326;margin-top:5px}'
  + '#td-root .guide .gs{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;background:#fff;border:1.5px solid #F1E7C8;border-radius:14px;padding:10px 12px;margin-top:8px;color:#1E1B3A}'
  + '#td-root .guide .gs:hover{border-color:#F5C04A}'
  + '#td-root .guide .gs .gi{width:32px;height:32px;border-radius:10px;background:#FFF3C4;display:flex;align-items:center;justify-content:center;font-size:17px;flex:0 0 auto}'
  + '#td-root .guide .gs b{display:block;font-size:14px}'
  + '#td-root .guide .gs small{display:block;font-size:12px;color:#6B6788;font-weight:600}'
  + '#td-root .guide .gs.ok{background:#F0FBF4;border-color:#BFE9CC}'
  + '#td-root .guide .gs.ok .gi{background:#16A34A;color:#fff;font-weight:900}'
  + '#td-root .guide .gs.ok b{text-decoration:line-through;color:#15803D}'
  + '#td-root .guide .gf{margin-top:10px;font-size:12.5px;font-weight:600;color:#6B6788;line-height:1.45}'
  + '#td-root .guide .gx{margin-top:10px;width:100%;border:0;background:transparent;color:#8A6326;font-weight:800;font-size:13px;padding:6px}'
  + '#td-root #td-kind-slot #kd-bar{margin:14px 0 0}'
  + '#td-root #td-kind-slot #kd-bar .closed{flex-wrap:wrap}'
  + '#td-root #td-kind-slot #kd-bar .closed>div:nth-child(2){flex:1 1 150px!important;min-width:150px!important}'
  + '#td-root #td-kind-slot #kd-bar .tap{margin-left:0!important;flex:1 1 100%;text-align:center}'
  + '#td-root #td-kind-slot #kd-bar .open>div:nth-child(2){flex:1 1 150px!important;min-width:150px!important}'
  + '#td-root #td-kind-slot #kd-bar .open{flex-wrap:wrap}'
  + '#td-root .mini{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px dashed #ECE9F6;font-weight:800;font-size:14px;width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;color:#1E1B3A}'
  + '#td-root .mini:first-of-type{border-top:0}'
  + '#td-root .mini .e{width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;flex:0 0 auto}'
  + '#td-root .mini .s{margin-left:auto;font-size:12px;font-weight:900;border-radius:99px;padding:3px 10px;white-space:nowrap}'
  + '#td-root .quote{font-family:Fredoka,sans-serif;font-weight:600;font-size:17px;line-height:1.35}'
  + '#td-root .foot{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:18px 0 6px;font-size:12.5px;font-weight:800;color:#6B6788}'
  + '#td-root .foot>*{background:#fff;border:1px solid #ECE9F6;border-radius:99px;padding:5px 12px}'
  + '#td-root .foot button{color:#6B6788;font-weight:800;font-size:12.5px}'
  + '#td-root .foot #sync-status span{font-size:12.5px!important}'
  + '@keyframes tdPulse{0%,100%{opacity:1}50%{opacity:.35}}'
  + '@keyframes tdTw{0%,100%{opacity:.25}50%{opacity:1}}'
  + '@keyframes tdDrift{0%{transform:translateX(-20px)}100%{transform:translateX(20px)}}'
  + '@media (prefers-reduced-motion:reduce){#td-root *,#ab-bar *{animation:none!important}}'
  // computers
  + '@media (min-width:820px){'
  +   '#td-root .hero{padding:26px 30px}'
  +   '#td-root .hero .in{grid-template-columns:1.2fr 1fr .9fr;align-items:center;gap:24px}'
  +   '#td-root .greet{font-size:40px}'
  +   '#td-root .ring{width:150px;height:150px}'
  +   '#td-root .cols{grid-template-columns:minmax(0,1fr) 360px;gap:26px;align-items:start}'
  + '}'
  // phones: the menu becomes a tab bar at the bottom
  + '@media (max-width:819px){'
  +   '#ab-bar .who span{display:none}'
  +   '#ab-bar .pz{padding:4px 12px 4px 4px;gap:8px}'
  +   '#ab-bar .pz .fam{width:36px;height:36px;font-size:18px}'
  +   '#ab-bar .pz b{font-size:15px}'
  +   '#ab-bar .pz small{display:none}'
  +   '#ab-bar .nav{position:fixed;left:0;right:0;bottom:0;margin:0;z-index:9990;border-radius:0;border:0;border-top:1px solid #ECE9F6;background:rgba(255,255,255,.97);'
  +     'backdrop-filter:blur(10px);justify-content:space-around;padding:6px 4px calc(8px + env(safe-area-inset-bottom));gap:0;overflow:visible}'
  +   '#ab-bar .nav .nb{flex-direction:column;gap:1px;padding:4px 2px!important;font-size:10.5px!important;flex:1;min-width:0;background:transparent!important;color:#6B6788!important}'
  +   '#ab-bar .nav .nb i{font-size:21px;line-height:1.2;padding:1px 10px;border-radius:12px}'
  +   '#ab-bar .nav .nb.active{background:transparent!important;color:#5B2A9B!important}'
  +   '#ab-bar .nav .nb.active i{background:#EFE9FF}'
  +   '#ab-bar .nav .nb .l{display:none}'
  +   '#ab-bar .nav .nb .s{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}'
  +   'body.td-on{padding-bottom:78px}'
  +   '#app-frame{margin:0;border-radius:0;border:0;box-shadow:none;padding:10px 10px 16px;background:transparent}'
  +   'body.td-on .page{padding:0}'
  +   '#td-root .greet{font-size:28px}'
  +   '#ab-bar .pz{flex:0 0 auto;min-width:0;margin-left:auto}'
  +   '#ab-bar .pz .arr{display:none}'
  +   '#td-root .sched button{flex:1}'
  + '}'
  // ---- header, redesigned (Pooja, 13 Nov 2026): every row on one grid, equal heights, aligned edges
  + '#td-root .hero{padding:22px 20px;min-height:0}'
  + '#td-root .hero .in{display:grid;gap:16px 20px;grid-template-columns:minmax(0,1fr);grid-template-areas:"greet" "ctrl" "ring" "tiles" "prog";align-items:start}'
  + '#td-root .h-left,#td-root .h-right{display:contents}'
  + '#td-root .h-greet{grid-area:greet;min-width:0}'
  + '#td-root .h-ctrl{grid-area:ctrl;display:flex;flex-wrap:wrap;gap:10px;align-items:center}'
  + '#td-root .h-ring{grid-area:ring;display:flex;justify-content:center;align-items:center}'
  + '#td-root .h-prog{grid-area:prog;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.22);border-radius:18px;padding:6px 14px}'
  + '#td-root .h-tiles{grid-area:tiles;display:grid;gap:10px}'
  + '#td-root .eyebrow{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:5px 12px;margin-bottom:12px}'
  + '#td-root .eyebrow i{font-style:normal;opacity:.55}'
  + '#td-root .greet{font-size:30px;line-height:1.12;margin:0;letter-spacing:.005em}'
  + '#td-root .greet .nm{white-space:nowrap;font-family:inherit!important;font-weight:inherit}'
  + '#td-root .datenav{margin:0;height:44px;padding:0 6px;gap:4px}'
  + '#td-root .datenav button{width:32px;height:32px}'
  + '#td-root .datenav input{font-size:15px;max-width:140px;text-align:center}'
  + '#td-root .seg{display:inline-flex;height:44px;padding:4px;gap:4px;border-radius:99px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.3)}'
  + '#td-root .seg button{display:flex;align-items:center;gap:7px;height:100%;padding:0 14px;border:0;border-radius:99px;background:transparent;color:#fff;font-weight:800;font-size:13.5px;white-space:nowrap}'
  + '#td-root .seg button.on{background:#fff;color:#1E1B3A;box-shadow:0 4px 12px rgba(0,0,0,.18)}'
  + '#td-root .seg button:disabled{cursor:default}'
  + '#td-root .ring{width:140px;height:140px}'
  + '#td-root .ring .c b{font-size:38px}'
  + '#td-root .ring .c span{font-size:12px;margin-top:2px}'
  + '#td-root .hpr{padding:9px 0;background:none;border:0;margin:0;border-radius:0;color:#fff}'
  + '#td-root .hpr + .hpr{border-top:1px solid rgba(255,255,255,.16)}'
  + '#td-root .hpr .hpt{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-weight:800;font-size:13.5px}'
  + '#td-root .hpr .hpt span{display:inline-flex;align-items:center;gap:7px}'
  + '#td-root .hpr .hpt em{font-style:normal;font-variant-numeric:tabular-nums;opacity:.95;white-space:nowrap}'
  + '#td-root .hpr .bar{height:6px;border-radius:99px;background:rgba(255,255,255,.25);margin-top:7px;overflow:hidden}'
  + '#td-root .hpr .bar i{display:block;height:100%;border-radius:99px;background:#fff}'
  + '#td-root .h-tiles .st{display:flex;flex-direction:column;justify-content:center;gap:4px;min-height:66px;padding:10px 12px;border-radius:16px;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.22);text-align:left;margin:0}'
  + '#td-root .h-tiles .st b{font-size:22px;line-height:1;white-space:nowrap;display:flex;align-items:center;gap:7px}'
  + '#td-root .h-tiles .st span{font-size:11.5px;font-weight:800;line-height:1.2;opacity:.9}'
  + '#td-root .h-tiles .st b span{font-size:19px;font-weight:400;opacity:1;line-height:1}'
  + '#td-root .h-tiles button.st{cursor:pointer;color:#fff}'
  + '#td-root .h-tiles button.st:hover{background:rgba(0,0,0,.26)}'
  + '#td-root .h-tiles .st.bank{position:relative;overflow:hidden;background:linear-gradient(135deg,#FFE9A3 0%,#FFC93C 55%,#F5A70A 100%);border-color:rgba(255,236,170,.95);color:#4A2C00;animation:tdBankGlow 2.6s ease-in-out infinite}'
  + '#td-root .h-tiles .st.bank:hover{background:linear-gradient(135deg,#FFF0B8 0%,#FFD25A 55%,#F7B21E 100%)}'
  + '#td-root .h-tiles .st.bank b{font-size:25px;color:#3B2200;text-shadow:0 1px 0 rgba(255,255,255,.45)}'
  + '#td-root .h-tiles .st.bank span{color:#5A3A00;opacity:1}'
  + '#td-root .h-tiles .st.bank b span{animation:tdStarTw 2.6s ease-in-out infinite;display:inline-block}'
  + '#td-root .h-tiles .st.bank::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);transform:skewX(-20deg);animation:tdShine 4.5s ease-in-out infinite;pointer-events:none}'
  + '@keyframes tdBankGlow{0%,100%{box-shadow:0 0 0 0 rgba(255,214,90,.0),0 6px 16px rgba(0,0,0,.18)}50%{box-shadow:0 0 0 4px rgba(255,214,90,.35),0 0 22px 6px rgba(255,200,60,.55)}}'
  + '@keyframes tdStarTw{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.18) rotate(-8deg)}}'
  + '@keyframes tdShine{0%,62%{left:-60%}82%,100%{left:130%}}'
  + '@media (prefers-reduced-motion:reduce){#td-root .h-tiles .st.bank::after{display:none}}'
  + '@media (min-width:600px){'
  +   '#td-root .h-prog{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:0;padding:12px 4px}'
  +   '#td-root .hpr{padding:2px 16px}'
  +   '#td-root .hpr + .hpr{border-top:0;border-left:1px solid rgba(255,255,255,.18)}'
  +   '#td-root .hpr .hpt{flex-direction:column;align-items:flex-start;gap:3px;font-size:12.5px}'
  +   '#td-root .hpr .hpt span{white-space:nowrap;opacity:.92}'
  +   '#td-root .hpr .hpt em{font-family:Fredoka,Nunito,sans-serif;font-size:17px;font-weight:700;opacity:1}'
  +   '#td-root .hpr .bar{margin-top:8px}'
  + '}'
  + '@media (min-width:600px) and (max-width:819px){'
  +   '#td-root .hero .in{grid-template-columns:auto minmax(0,1fr);grid-template-areas:"greet greet" "ctrl ctrl" "tiles tiles" "ring prog";align-items:center}'
  + '}'
  + '@media (min-width:820px) and (max-width:1149px){'
  +   '#td-root .hero{padding:26px 28px}'
  +   '#td-root .hero .in{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"greet ring" "ctrl ring" "tiles tiles" "prog prog";gap:18px 26px;align-items:center}'
  +   '#td-root .greet{font-size:36px}'
  +   '#td-root .ring{width:150px;height:150px}'
  + '}'
  + '@media (min-width:1150px){'
  +   '#td-root .hero{padding:24px 32px}'
  +   '#td-root .hero .in{grid-template-columns:minmax(0,1fr) auto minmax(0,1.08fr);grid-template-rows:auto;grid-template-areas:"left ring right";gap:0 34px;align-items:center}'
  +   '#td-root .h-left{display:flex;flex-direction:column;gap:16px;grid-area:left;min-width:0}'
  +   '#td-root .h-right{display:flex;flex-direction:column;gap:12px;grid-area:right;min-width:0}'
  +   '#td-root .greet{font-size:36px}'
  +   '#td-root .ring{width:150px;height:150px}'
  +   '#td-root .ring .c{inset:13px}'
  +   '#td-root .hpr{padding:2px 14px}'
  + '}'
  + '@media (max-width:599px){'
  +   '#td-root .eyebrow .opt,#td-root .eyebrow .opt + i{display:none}'
  +   '#td-root .h-ctrl > *{flex:1 1 100%}'
  +   '#td-root .datenav{justify-content:space-between}'
  +   '#td-root .seg button{flex:1;justify-content:center}'
  +   '#td-root .ring{width:124px;height:124px}'
  +   '#td-root .ring .c b{font-size:32px}'
  +   '#td-root .greet{font-size:27px}'
  +   '#td-root .h-tiles{gap:8px}'
  +   '#td-root .h-tiles .st{padding:10px 9px;min-width:0}'
  +   '#td-root .h-tiles .st b{font-size:19px;gap:5px}'
  +   '#td-root .h-tiles .st.bank b{font-size:20px}'
  +   '#td-root .h-tiles .st b span{font-size:16px}'
  + '}'
  // ---- the menu bar, refreshed (Pooja, 15 Nov 2026): a soft frosted pill, a coloured bubble per tab, purple glow on the open tab
  + '#ab-bar .nav .nb[data-k=report]{--t:#FFF1CC;--h:#FFF8E6}'
  + '#ab-bar .nav .nb[data-k=brain]{--t:#FFE1EA;--h:#FFF1F5}'
  + '#ab-bar .nav .nb[data-k=geeta]{--t:#EEE4FF;--h:#F6F1FF}'
  + '#ab-bar .nav .nb[data-k=wordbook]{--t:#DDF0FF;--h:#EEF7FF}'
  + '#ab-bar .nav .nb[data-k=rewards]{--t:#FFEDB8;--h:#FFF7DD}'
  + '#ab-bar .nav .nb[data-k=graphs]{--t:#D9F7E4;--h:#ECFBF2}'
  + '#ab-bar .nav .wb-tab-badge{display:none!important}'
  + '#ab-bar .nav .nb i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;line-height:1}'
  + '@media (min-width:820px){'
  +   '#ab-bar .nav{background:rgba(255,255,255,.86)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(124,58,237,.13)!important;padding:5px!important;gap:3px!important;'
  +     'box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 12px 28px -14px rgba(76,29,149,.32),0 2px 6px rgba(76,29,149,.05)!important}'
  +   '#ab-bar .nav .nb{position:relative;gap:9px!important;padding:5px 16px 5px 5px!important;font-weight:700!important;font-size:14px!important;letter-spacing:.005em;color:#57516F!important;'
  +     'transition:background-color .25s ease,color .25s ease,box-shadow .25s ease!important}'
  +   '#ab-bar .nav .nb i{width:32px;height:32px;border-radius:50%;background:var(--t,#F1ECFB);font-size:17px;transition:transform .35s cubic-bezier(.34,1.56,.64,1),background-color .25s ease,box-shadow .25s ease}'
  +   '#ab-bar .nav .nb:hover{background:var(--h,#F6F2FF)!important;color:#2E1065!important}'
  +   '#ab-bar .nav .nb:hover i{transform:scale(1.12) rotate(-7deg)}'
  +   '#ab-bar .nav .nb:focus-visible{outline:2px solid #A78BFA!important;outline-offset:2px}'
  +   '#ab-bar .nav .nb.active{background:linear-gradient(135deg,#7C3AED 0%,#5B2A9B 58%,#8E3AA8 100%)!important;color:#fff!important;'
  +     'box-shadow:0 8px 18px -6px rgba(91,42,155,.6),inset 0 1px 0 rgba(255,255,255,.28)!important}'
  +   '#ab-bar .nav .nb.active i{background:#fff;box-shadow:0 2px 8px rgba(46,16,101,.25);animation:tdNavPop .45s cubic-bezier(.34,1.56,.64,1)}'
  +   '#ab-bar .nav .nb.active:hover i{transform:none}'
  +   '#ab-bar .who{flex:0 0 auto;max-width:220px}'
  +   '#ab-bar .pz{min-width:0}'
  +   '#ab-bar .pz b,#ab-bar .pz small{white-space:nowrap}'
  +   '#ab-bar .nav .nb.active::after{content:"";position:absolute;right:9px;top:7px;width:5px;height:5px;border-radius:50%;background:#FDE68A;box-shadow:0 0 8px 2px rgba(253,230,138,.8)}'
  + '}'
  // ---- the menu bar in colour (Pooja, 2 Dec 2026): every tab has its own colour — sunny Today, pink Brain Lab,
  //      lotus-purple Soul Work, sky-blue Dictionary, gold Rewards, green Progress — and the open tab glows in its own colour
  + '#ab-bar .nav .nb[data-k=report]{--c:#B45309;--t:linear-gradient(135deg,#FFF1C2,#FFD166);--h:#FFF7E0;--a1:#FBBF24;--a2:#EA580C;--g:rgba(234,88,12,.45)}'
  + '#ab-bar .nav .nb[data-k=brain]{--c:#BE185D;--t:linear-gradient(135deg,#FFE0EA,#FBA5C6);--h:#FFF0F5;--a1:#F472B6;--a2:#DB2777;--g:rgba(219,39,119,.42)}'
  + '#ab-bar .nav .nb[data-k=geeta]{--c:#6D28D9;--t:linear-gradient(135deg,#EFE6FF,#CDB6FF);--h:#F5F0FF;--a1:#A78BFA;--a2:#6D28D9;--g:rgba(109,40,217,.42)}'
  + '#ab-bar .nav .nb[data-k=wordbook]{--c:#1D4ED8;--t:linear-gradient(135deg,#DDEEFF,#A5CCFF);--h:#EFF6FF;--a1:#60A5FA;--a2:#2563EB;--g:rgba(37,99,235,.42)}'
  + '#ab-bar .nav .nb[data-k=rewards]{--c:#A16207;--t:linear-gradient(135deg,#FFF2C4,#FCD34D);--h:#FFFAE8;--a1:#FACC15;--a2:#D97706;--g:rgba(217,119,6,.42)}'
  + '#ab-bar .nav .nb[data-k=graphs]{--c:#047857;--t:linear-gradient(135deg,#D7F8E5,#94E3B6);--h:#ECFBF2;--a1:#34D399;--a2:#059669;--g:rgba(5,150,105,.42)}'
  + '#ab-bar .nav .nb[data-k=creative],#ab-bar .nav .nb[data-k=gallery]{--c:#C2410C;--t:linear-gradient(135deg,#FFE4D6,#FDBA8C);--h:#FFF3EC;--a1:#FB923C;--a2:#EA580C;--g:rgba(234,88,12,.4)}'
  + '@media (min-width:820px){'
  +   '#ab-bar .nav{background:linear-gradient(#fff,#fff) padding-box,linear-gradient(90deg,#FCD34D,#F472B6,#A78BFA,#60A5FA,#34D399) border-box!important;border:2px solid transparent!important;padding:5px!important;gap:5px!important;'
  +     'box-shadow:0 14px 30px -14px rgba(124,58,237,.35),0 2px 8px rgba(124,58,237,.06)!important}'
  +   '#ab-bar .nav .nb{background:var(--h,#F6F2FF)!important;color:var(--c,#57516F)!important;font-weight:800!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.7)!important;transition:transform .25s ease,background-color .25s ease,box-shadow .25s ease!important}'
  +   '#ab-bar .nav .nb i{background:var(--t,#F1ECFB)!important;box-shadow:0 2px 6px var(--g,rgba(0,0,0,.1))}'
  +   '#ab-bar .nav .nb:hover{background:var(--h,#F6F2FF)!important;color:var(--c,#2E1065)!important;transform:translateY(-2px);box-shadow:0 8px 16px -8px var(--g,rgba(0,0,0,.2))!important}'
  +   '#ab-bar .nav .nb.active{background:linear-gradient(135deg,var(--a1,#7C3AED),var(--a2,#5B2A9B))!important;color:#fff!important;box-shadow:0 10px 22px -8px var(--g,rgba(91,42,155,.6)),inset 0 1px 0 rgba(255,255,255,.35)!important;transform:none}'
  +   '#ab-bar .nav .nb.active i{background:#fff!important}'
  + '}'
  + '@media (max-width:819px){'
  +   '#ab-bar .nav .nb{color:var(--c,#6B6788)!important}'
  +   '#ab-bar .nav .nb i{background:var(--h,transparent)}'
  +   '#ab-bar .nav .nb.active{color:var(--a2,#5B2A9B)!important}'
  +   '#ab-bar .nav .nb.active i{background:var(--t,#EFE9FF);box-shadow:0 4px 10px -3px var(--g,rgba(0,0,0,.2))}'
  + '}'
  + '@media (min-width:820px) and (max-width:1199px){'
  +   '#ab-bar .nav .nb{gap:6px!important;padding:4px 11px 4px 4px!important;font-size:13px!important}'
  +   '#ab-bar .nav .nb i{width:27px;height:27px;font-size:15px}'
  +   '#ab-bar .nav .nb.active::after{display:none}'
  +   '#ab-bar{gap:10px}'
  +   '#ab-bar .who{display:none}'
  +   '#ab-bar .nav{margin:0 0 0 4px!important}'
  +   '#ab-bar .pz{flex:0 1 auto;min-width:0;margin-left:auto;padding:4px 18px 4px 4px;gap:10px}'
  +   '#ab-bar .pz .fam{width:38px;height:38px;font-size:19px}'
  +   '#ab-bar .pz b{font-size:15.5px;white-space:nowrap}'
  +   '#ab-bar .pz small{white-space:nowrap}'
  +   '#ab-bar .pz .arr{display:none}'
  + '}'
  + '@keyframes tdNavPop{0%{transform:scale(.6)}100%{transform:scale(1)}}'
  + '@media (max-width:819px){'
  +   '#ab-bar .nav{background:rgba(255,255,255,.94)!important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid rgba(124,58,237,.12)!important;box-shadow:0 -10px 26px -14px rgba(76,29,149,.3)!important}'
  +   '#ab-bar .nav .nb{gap:3px!important;font-weight:700!important;color:#7A7491!important}'
  +   '#ab-bar .nav .nb i{width:46px;height:30px;padding:0!important;border-radius:99px!important;font-size:19px;line-height:1!important;transition:background-color .25s ease,transform .3s cubic-bezier(.34,1.56,.64,1)}'
  +   '#ab-bar .nav .nb.active{color:#5B2A9B!important}'
  +   '#ab-bar .nav .nb.active i{background:var(--t,#EFE9FF)!important;transform:translateY(-1px);box-shadow:0 4px 10px -4px rgba(91,42,155,.35)}'
  + '}';

  function addStyles(){
    if($('td-style')) return;
    var st = document.createElement('style'); st.id = 'td-style'; st.textContent = CSS; document.head.appendChild(st);
    if(!document.querySelector('link[data-sb-font]')){
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-sb-font', '1');
      l.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800;900&display=swap';
      document.head.appendChild(l);
    }
    if(!document.querySelector('link[data-td-font]')){
      var j = document.createElement('link'); j.rel = 'stylesheet'; j.setAttribute('data-td-font', '1');
      j.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Rozha+One&family=Kalam:wght@400;700&display=swap';
      document.head.appendChild(j);
    }
  }
  // The top bar and every page sit inside one framed card.
  function frame(){
    var bar = $('ab-bar'); if(!bar) return;
    var f = $('app-frame');
    if(!f){ f = document.createElement('div'); f.id = 'app-frame'; bar.parentNode.insertBefore(f, bar); }
    if(bar.parentNode !== f) f.appendChild(bar);
    Array.prototype.slice.call(f.parentNode.children).forEach(function(t){ if(t.classList.contains('tab')) f.appendChild(t); });
  }

  // ---- the top bar (every page) ---------------------------------------------------
  function tabId(b){ var m = /showTab\('([a-z]+)'/.exec(b.getAttribute('onclick') || ''); return m ? m[1] : ''; }
  function buildBar(){
    var nav = document.querySelector('.nav'); if(!nav || $('ab-bar')) return !!$('ab-bar');
    addStyles();
    document.body.classList.add('td-on');
    var bar = document.createElement('div'); bar.id = 'ab-bar';
    bar.innerHTML = '<div class="ab-av"><div id="ab-av">⭐</div></div><div class="who"><b id="ab-name">My day</b><span id="ab-sub"></span></div>'
      + '<button class="pz" id="ab-pz" aria-label="Parent Zone"><span class="fam">👪</span><span><b>Parent Zone</b><small id="ab-pz-sub">For grown-ups</small></span><span class="arr">›</span><span class="badge" id="ab-pz-n" style="display:none"></span></button>';
    nav.parentNode.insertBefore(bar, nav);
    bar.insertBefore(nav, $('ab-pz'));
    // the old sync bar (saved / approved / backup) moves to the bottom of Today
    var sync = $('sync-status'); if(sync && sync.parentNode) sync.parentNode.classList.add('ab-oldbar');
    $('ab-pz').addEventListener('click', function(){ var b = $('ns-parent-btn'); if(b) b.click(); });
    relabel();
    frame();
    return true;
  }
  function relabel(){
    Array.prototype.forEach.call(document.querySelectorAll('.nav .nb'), function(b){
      var id = tabId(b), t = TABS[id];
      if(id && b.getAttribute('data-k') !== id) b.setAttribute('data-k', id);
      if(!t || b.getAttribute('data-td')) return;
      b.setAttribute('data-td', '1');
      b.innerHTML = '<i>' + t[0] + '</i><span class="l">' + t[1] + '</span><span class="s">' + t[2] + '</span>';
    });
  }
  function waiting(){
    try{ if(window.niyamParentZone && window.niyamParentZone.count) return window.niyamParentZone.count(); }catch(e){}   // the same count as inside the Parent Zone
    var n = 0, t = today();
    var wait = days().filter(function(d){ return d && d.date < t && d.approved !== true && (parseInt(d.pts, 10) || 0) > 0; }), on = {};
    wait.forEach(function(d){ on[d.date] = 1; }); n += wait.length;
    try{ var K = window.niyamKindness && window.niyamKindness.state(); if(K && K.rows) n += K.rows.filter(function(r){ return r.status === 'done' && !on[r.week]; }).length; }catch(e){}
    return n;
  }
  function updateBar(){
    if(!$('ab-bar')) return;
    var src = $('hdr-avatar'), av = $('ab-av');
    if(src && av){ var img = src.querySelector('img'); av.innerHTML = img ? '<img src="' + esc(img.getAttribute('src')) + '" alt="">' : esc((src.textContent || '⭐').trim() || '⭐'); }
    var lv = levelOf(typeof totalEarned === 'function' ? totalEarned() : 0);
    $('ab-name').textContent = childName() || 'My day';
    $('ab-sub').textContent = (window.niyamChildClass ? window.niyamChildClass + ' · ' : '') + lv.name;
    var n = waiting(), badge = $('ab-pz-n');
    badge.style.display = n ? 'flex' : 'none'; badge.textContent = n > 9 ? '9+' : String(n);
    $('ab-pz-sub').textContent = n ? n + (n === 1 ? ' thing' : ' things') + ' waiting' : 'For grown-ups';
    relabel();
  }

  // ---- the Today page -------------------------------------------------------------------
  function buildToday(){
    var tab = $('tab-report'), tl = $('tt-blocks-container');
    if(!tab || !tl) return false;
    if($('td-root')) return true;
    addStyles();
    var r = document.createElement('div'); r.id = 'td-root';
    r.innerHTML = '<div id="td-hero"></div><div class="cols"><div><div id="td-ttnote"></div><div class="cap tl-cap">My day</div><div id="td-tl"></div></div>'
      + '<div class="side"><div id="td-guide"></div><div id="td-pnote"></div><div id="td-kind-slot"></div><div id="td-also"></div><div id="td-thought"></div></div></div><div class="foot" id="td-foot"></div>';
    var lock = $('locked-banner');
    tab.insertBefore(r, lock ? lock.nextSibling : tab.firstChild);
    $('td-tl').appendChild(tl);
    // the date picker moves into the sky; it keeps its own onchange
    var foot = $('td-foot'), sync = $('sync-status');
    if(sync) foot.appendChild(sync);
    var ap = document.createElement('span'); ap.id = 'td-approved'; foot.appendChild(ap);
    var bk = document.createElement('button'); bk.textContent = '⬇️ Backup'; bk.style.cssText = 'border:1px solid #ECE9F6;background:#fff;border-radius:99px;padding:5px 12px;cursor:pointer';
    bk.onclick = function(){ if(typeof exportBackup === 'function') exportBackup(); };
    foot.appendChild(bk);
    r.addEventListener('click', onClick);
    var kb = $('kd-bar'); if(kb) $('td-kind-slot').appendChild(kb);
    built = true;
    return true;
  }

  function decoHtml(m){
    var h = '';
    if(m === 'night'){
      for(var i = 0; i < 28; i++) h += '<i style="position:absolute;left:' + ((i * 37) % 97) + '%;top:' + ((i * 23) % 72) + '%;width:' + (2 + i % 2) + 'px;height:' + (2 + i % 2) + 'px;border-radius:50%;background:#fff;animation:tdTw ' + (2 + i % 3) + 's infinite ' + (i * 0.3).toFixed(1) + 's"></i>';
      h += '<div style="position:absolute;right:34px;top:24px;width:70px;height:70px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#FEF9C3,#FDE68A 60%,#FCD34D);box-shadow:0 0 50px rgba(253,230,138,.6)"></div>'
        + '<div style="position:absolute;right:20px;top:14px;width:60px;height:60px;border-radius:50%;background:#312E81"></div>';
    } else {
      var sun = m === 'morning' ? 'right:6%;top:-120px' : m === 'evening' ? 'right:12%;bottom:-160px' : 'right:-60px;bottom:-130px';
      h += '<div style="position:absolute;' + sun + ';width:240px;height:240px;border-radius:50%;opacity:.55;background:radial-gradient(circle,#FEF3C7 0%,#FDE68A 35%,rgba(253,230,138,0) 70%)"></div>';
    }
    return '<div class="deco">' + h + '</div>';
  }
  function renderHero(){
    var el = $('td-hero'); if(!el) return;
    var m = mood(), s = score() || { total:0, max:0, tasks:0, tasksMax:0, brain:0, brainMax:0, parent:0, parentMax:0 };
    var date = dateOpen(), isToday = date === today(), r = rec(date), approved = !!(r && r.approved === true);
    var total = approved ? (parseInt(r.pts, 10) || 0) : s.total, max = Math.max(1, s.max), pct = Math.min(100, Math.round(total / max * 100));
    var name = childName(), inp = $('rpt-date');   // the date picker is kept and put back after the sky is redrawn
    var firstName = String(name || '').trim().split(/\s+/)[0] || '';
    var nmHtml = firstName ? ',<br><span class="nm">' + esc(firstName) + ' ' : '';
    var emo = { morning:'🌤️', afternoon:'☀️', evening:'🌇', night:'🌙' }[m];
    var greet = { morning:'Good morning', afternoon:'Good afternoon', evening:'Good evening', night:'Good night soon' }[m] + (firstName ? nmHtml + emo + '</span>' : ' ' + emo);
    if(!isToday) greet = (approved ? 'Approved day' : 'Looking back') + (firstName ? nmHtml + '📖</span>' : ' 📖');
    var dn = dayNo(date);
    if(isToday && dn === 1) greet = 'Your alchemy begins today' + (firstName ? nmHtml + '✨</span>' : ' ✨');
    var T = times(), first = T.find(function(t){ return t.b.type !== 'locked-until-3pm' && typeof t.start === 'number'; });
    var weekend = false; try{ weekend = ttIsWeekendSchedule(); }catch(e){}
    var bits = [];
    if(dn >= 1 && dn <= 7) bits.push('Day ' + dn + ' of your journey' + (dn === 1 ? ' 🌱' : ''));
    else if(!isToday) bits.push(new Date(date + 'T12:00:00').toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long' }));
    if(first) bits.push({ t:'Starts ' + hm(first.start), opt:true });
    if(isToday) bits.push('Now ' + hm(nowH()));
    var eyebrow = bits.length ? '<div class="eyebrow">' + bits.map(function(b){ return typeof b === 'string' ? esc(b) : '<span class="opt">' + esc(b.t) + '</span>'; }).join('<i>·</i>') + '</div>' : '';
    var toggle = '<div class="seg" role="group" aria-label="Which timetable">'
      + '<button class="' + (weekend ? '' : 'on') + '" data-act="sched" data-m="weekday" title="Mon – Fri timetable"' + (isToday ? '' : ' disabled') + '><span aria-hidden="true">🏫</span><span>School day</span></button>'
      + '<button class="' + (weekend ? 'on' : '') + '" data-act="sched" data-m="holiday" title="Sat · Sun · holidays"' + (isToday ? '' : ' disabled') + '><span aria-hidden="true">☀️</span><span>Holiday</span></button></div>';
    var bank = typeof availablePts === 'function' ? availablePts() : 0, streak = typeof getStreak === 'function' ? getStreak() : 0;
    var tiles = ['<button class="st bank" data-act="tab" data-t="rewards" aria-label="Star Bank: ' + fmtN(bank) + ' points"><b><span>⭐</span>' + fmtN(bank) + '</b><span>Star Bank</span></button>',
                 '<div class="st"><b><span>🔥</span>' + streak + '</b><span>day streak</span></div>'];
    try{ var g = window.niyamStarBank && window.niyamStarBank.goal && window.niyamStarBank.goal(); if(g) tiles.push('<button class="st" data-act="tab" data-t="rewards"><b><span>' + esc(g.icon) + '</span>' + (bank >= g.pts ? '✓' : fmtN(g.pts - bank)) + '</b><span>' + (bank >= g.pts ? 'goal ready!' : 'to my goal') + '</span></button>'); }catch(e){}
    var lv = levelOf(typeof totalEarned === 'function' ? totalEarned() : 0);
    tiles.push('<div class="st"><b><span>🏅</span>Lv ' + lv.n + '</b><span>' + lv.name + '</span></div>');
    function bar(label, a, b){ return '<div class="hpr"><div class="hpt"><span>' + label.replace(/^(\S+) /, '<b aria-hidden="true" style="font-weight:400">$1</b>') + '</span><em>' + fmtN(a) + ' / ' + fmtN(b) + '</em></div><div class="bar"><i style="width:' + (b ? Math.min(100, Math.round(a / b * 100)) : 0) + '%"></i></div></div>'; }
    el.innerHTML = '<div class="hero ' + m + '">' + decoHtml(m) + '<div class="in">'
      + '<div class="h-left"><div class="h-greet">' + eyebrow + '<div class="greet">' + greet + '</div></div>'
      + '<div class="h-ctrl"><div class="datenav"><button data-act="prev" aria-label="Previous day">‹</button><span id="td-date-slot"></span><button data-act="next" aria-label="Next day"' + (date >= today() ? ' disabled style="opacity:.35"' : '') + '>›</button></div>' + toggle + '</div></div>'
      + '<div class="h-ring"><div class="ring" style="background:conic-gradient(#fff 0 ' + pct + '%,rgba(255,255,255,.28) ' + pct + '% 100%)"><div class="c"><b>' + fmtN(total) + '</b><span>' + (approved ? '✅ approved' : 'of ' + fmtN(s.max) + ' today') + '</span></div></div></div>'
      + '<div class="h-right"><div class="h-tiles" style="grid-template-columns:repeat(' + tiles.length + ',minmax(0,1fr))">' + tiles.join('') + '</div>'
      + '<div class="h-prog" style="--n:' + (brainOn() ? 3 : 2) + '">' + bar('📋 My tasks', s.tasks, s.tasksMax) + (brainOn() ? bar('🧠 Brain Lab', s.brain, s.brainMax) : '') + bar('👨‍👩‍👧 From parents', s.parent, s.parentMax) + '</div></div>'
      + '</div></div>';
    var slot = $('td-date-slot');
    if(inp && slot){ if(inp.getAttribute('style')) inp.removeAttribute('style'); slot.appendChild(inp); }
  }

  // Times, results, the green "so far" line and the red "now" line around the timetable.
  function decorate(){
    var box = $('tt-blocks-container'); if(!box || !$('td-root')) return;
    var T = times(), s = score(), isToday = dateOpen() === today(), h = nowH();
    var old = box.querySelector('.td-nowline'); if(old) old.remove();
    var rail = box.querySelector('.td-rail'); if(!rail){ rail = document.createElement('div'); rail.className = 'td-rail'; box.insertBefore(rail, box.firstChild); }
    var lineBefore = null;
    T.forEach(function(t){
      var el = $('ttb-' + t.b.id); if(!el) return;
      el.setAttribute('data-t', typeof t.start === 'number' ? hmShort(t.start) : '');
      var st = stateOf(t), past = st === 'passed' || st === 'done';
      el.classList.toggle('td-past', past && isToday);
      var badge = el.querySelector('.tt-status-badge'); if(!badge) return;
      var b = s && s.blocks ? s.blocks[t.b.id] : null, txt = null, style = null;
      if(t.b.type === 'break'){ txt = 'Break'; style = 'background:transparent;color:#94A3B8'; }
      else if(t.b.type === 'locked-until-3pm'){ txt = '✓ Done'; style = 'background:#DCFCE7;color:#15803D'; }
      else if(st === 'current' && isToday){ txt = '● Now'; style = 'background:#0EA5E9;color:#fff'; }
      else if(b && b.n && (past || b.d)){
        var pts = (b.own || 0) + (b.link || 0) + (b.given || 0), full = b.d >= b.n;
        txt = (full ? '✓ ' : '') + b.d + ' of ' + b.n + (pts ? ' · +' + pts : '');
        style = full ? 'background:#DCFCE7;color:#15803D' : b.d ? 'background:#FEF3C7;color:#92400E' : 'background:#FEE2E2;color:#B91C1C';
      }
      else if(st === 'upcoming' && isToday && typeof t.start === 'number'){ txt = 'Opens ' + hmShort(t.start); style = 'background:#F4F2FB;color:#6B6788'; }
      if(txt){ badge.textContent = txt; badge.setAttribute('style', style); badge.setAttribute('data-label', txt); badge.setAttribute('data-style', style); }
      if(isToday && !lineBefore && typeof t.start === 'number' && (st === 'current' || t.start > h)) lineBefore = el;
    });
    if(isToday){
      var line = document.createElement('div'); line.className = 'td-nowline'; line.innerHTML = '<span>' + hmShort(h) + '</span>';
      if(lineBefore) box.insertBefore(line, lineBefore); else box.appendChild(line);
      var top = line.offsetTop; rail.style.setProperty('--done', Math.max(0, top - 10) + 'px');
    } else {
      var allPast = dateOpen() < today();
      rail.style.setProperty('--done', allPast ? (box.scrollHeight - 20) + 'px' : '0px');
    }
  }

  // ---- Day 1: a short guide that ticks itself off ----
  function renderGuide(){
    var g = $('td-guide'); if(!g) return;
    var t = today(), off = false; try{ off = localStorage.getItem('niyam_guide_done') === t; }catch(e){}
    if(dateOpen() !== t || dayNo(t) !== 1 || off){ g.innerHTML = ''; return; }
    var ticked = false; try{ Object.keys(ttBlockStates || {}).forEach(function(k){ var st = ttBlockStates[k] || {}, c = st.checkedActs || {}; if(num(st.pts) > 0) ticked = true; for(var a in c) if(c[a]) ticked = true; }); }catch(e){}
    var kind = false; try{ kind = localStorage.getItem('niyam_kind_open') === t; }catch(e){}
    var brain = false; try{ var BL = window.niyamBrainLab && window.niyamBrainLab.state && window.niyamBrainLab.state();
      if(BL && BL.date === t) brain = !!BL.sudoku.level || ['riddle','logic','maths'].some(function(x){ return BL[x] && Object.keys(BL[x].ans || {}).length; }); }catch(e){}
    var word = false; try{ Object.keys(ttBlockStates || {}).forEach(function(k){ var w = (ttBlockStates[k] || {}).words || {}; Object.keys(w).forEach(function(a){ if((w[a] || []).some(function(x){ return x && x.w; })) word = true; }); }); }catch(e){}
    var steps = [[ticked, '✅', 'Tick a task when you finish it', 'It turns green and earns points.', 'tick'],
                 [kind, '🎁', 'Open today’s surprise', 'One Act of Kindness, just for today.', 'kind']];
    if(brainOn()) steps.push([brain, '🧠', 'Try the Brain Lab', 'Four thinking challenges from great Indian thinkers.', 'brain']);
    steps.push([word, '📖', 'Add a new word', 'Start your very own dictionary.', 'word']);
    var done = steps.filter(function(x){ return x[0]; }).length, all = done === steps.length;
    g.innerHTML = '<div class="card guide"><div class="gh"><span>🎉</span><div><div class="cap" style="color:#B45309">Day 1 · Welcome aboard</div>'
      + '<div class="gt">' + (all ? 'Day 1 complete! You are a natural 🌟' : 'Here is how ' + esc((window.APP_NAME || 'Alchemy')) + ' works, ' + esc(String(childName()).split(' ')[0] || 'superstar') + '!') + '</div></div></div>'
      + '<div class="gbar"><i style="width:' + Math.round(done / steps.length * 100) + '%"></i></div><div class="gn">' + done + ' of ' + steps.length + ' done</div>'
      + steps.map(function(x){ return '<button class="gs' + (x[0] ? ' ok' : '') + '" data-act="guide" data-g="' + x[4] + '"><span class="gi">' + (x[0] ? '✓' : x[1]) + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>'; }).join('')
      + '<div class="gf">⭐ Tonight your parent checks your day, and your points go into your <b>Star Bank</b>.</div>'
      + '<button class="gx" data-act="guidex">' + (all ? 'Yay! Close this' : 'Got it — hide this') + '</button></div>';
  }
  // Bonuses and deductions a parent gave in the last 3 days, with the reason.
  function renderParentNote(){
    var el = $('td-pnote'); if(!el) return;
    var since = new Date(); since.setDate(since.getDate() - 3); since = since.toLocaleDateString('en-CA');
    var items = [];
    days().forEach(function(d){
      if(!d || d.approved !== true || d.date < since || !d.reviewJSON) return;
      var rv = {}; try{ rv = JSON.parse(d.reviewJSON) || {}; }catch(e){}
      (rv.adjust || []).forEach(function(x){ items.push({ date:d.date, pts:num(x.pts), why:x.reason || '' }); });
    });
    if(!items.length){ el.innerHTML = ''; return; }
    items.sort(function(a, b){ return a.date < b.date ? 1 : -1; });
    var nm = esc(String(childName()).split(' ')[0] || '');
    el.innerHTML = '<div class="card pnote"><div class="cap" style="color:#5B2A9B">From your parent</div>'
      + items.slice(0, 4).map(function(x){
          var up = x.pts >= 0, dd = new Date(x.date + 'T12:00:00');
          return '<div class="pn ' + (up ? 'up' : 'dn') + '"><b>' + (up ? '+' : '−') + Math.abs(x.pts) + '</b><span>' + esc(x.why) + '<small>'
            + (up ? 'Bonus · well done' + (nm ? ', ' + nm : '') + '! 🌟' : 'Points taken off · tomorrow is a new chance 💪') + ' · ' + dd.toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short' }) + '</small></span></div>';
        }).join('') + '</div>';
  }
  // For a new family: NIYAM's timetable is a starting point. The note stays until a parent
  // reviews the timetable in the Parent Zone; closing it (child or parent) hides it for today only.
  function renderTTNote(){
    var el = $('td-ttnote'); if(!el) return;
    var pd = {}; try{ pd = (window.niyamProfileData && window.niyamProfileData()) || {}; }catch(e){}
    var t = today(), hid = false; try{ hid = localStorage.getItem('niyam_ttnote_hide') === t; }catch(e){}
    if(pd.tt_review_pending !== true || hid || dateOpen() !== t){ el.innerHTML = ''; el._h = ''; return; }
    var cls = String(window.niyamChildClass || '').trim(), nm = String(childName()).split(' ')[0] || 'your child';
    var html = '<div class="ttnote" role="note"><div class="tx"><b>Recommended timetable' + (cls ? ' for ' + esc(cls) : '') + '</b>'
      + '<span>This timetable is a starting point. In <b>Parent Zone → Timetable</b>, a parent can edit, add or remove any block or task to suit ' + esc(nm) + '’s school and routine.</span></div>'
      + '<div class="bt"><button data-act="ttnote-open">Review timetable</button><button class="x" data-act="ttnote-x" aria-label="Hide this note for today" title="Hide for today">×</button></div></div>';
    if(el._h !== html){ el._h = html; el.innerHTML = html; }   // redraw only when it changes, so it never flickers
  }
  function renderSide(){
    renderTTNote();
    renderGuide();
    renderParentNote();
    var el = $('td-also'); if(!el) return;
    var rows = [];
    if(brainOn()) try{
      var BL = window.niyamBrainLab && window.niyamBrainLab.state && window.niyamBrainLab.state();
      if(!BL && window.niyamBrainLab && window.niyamBrainLab.score){ window.niyamBrainLab.score(); BL = window.niyamBrainLab.state(); }
      if(BL && BL.date === dateOpen()){ var n = ['riddle','logic','maths','sudoku'].filter(function(g){ return BL[g] && BL[g].done; }).length;
        rows.push(['🧠', '#EDE9FE', 'Brain Lab', n + ' of 4' + (n === 4 ? ' ✓' : n ? ' done' : ' · any time'), n === 4 ? 'ok' : '', 'brain']); }
    }catch(e){}
    try{
      var S = schedule(), wb = null, sh = null;
      S.forEach(function(b){ (b.activities || []).forEach(function(a){ if(!wb && a.type === 'wordbook') wb = { b:b, a:a }; if(!sh && /shloka|geeta/i.test((a.name || '') + ' ' + (b.name || ''))) sh = { b:b, a:a }; }); });
      if(wb){ var st = (ttBlockStates[wb.b.id] || {}), w = ((st.words || {})[wb.a.id] || []).filter(function(x){ return x && x.w && x.m && x.e; }).length, wp = (st.wordPts || {})[wb.a.id] || 0;
        rows.push(['📖', '#E0F2FE', 'New words', Math.min(w, 9) + ' of 9' + (wp ? ' · +' + wp : ''), w >= 9 ? 'ok' : w ? 'mid' : '', 'wordbook']); }
      if(sh){ var s2 = (ttBlockStates[sh.b.id] || {}), dn = !!((s2.checkedActs || {})[sh.a.id]) || (s2.parentPts && s2.parentPts[sh.a.id] !== undefined);
        var tt = times().find(function(t){ return t.b.id === sh.b.id; });
        rows.push(['🕉️', '#FFEDD5', 'Geeta shloka', dn ? 'Done ✓' : tt && typeof tt.start === 'number' ? 'At ' + hm(tt.start) : 'Today', dn ? 'ok' : '', 'geeta']); }
    }catch(e){}
    try{ var rd = window.niyamStarBank && window.niyamStarBank.ready ? window.niyamStarBank.ready() : 0;
      rows.push(['🏆', '#FEF3C7', 'Star Bank', rd ? rd + (rd === 1 ? ' reward' : ' rewards') + ' ready ✨' : 'Keep saving ⭐', 'gold', 'rewards']); }catch(e){}
    var styles = { ok:'background:#DCFCE7;color:#15803D', mid:'background:#E0F2FE;color:#0369A1', gold:'background:#FEF3C7;color:#9A6400', '':'background:#F4F2FB;color:#6B6788' };
    el.innerHTML = '<div class="card"><div class="cap" style="color:#5B2A9B">Also today</div>'
      + rows.map(function(r){ return '<button class="mini" data-act="tab" data-t="' + r[5] + '"><span class="e" style="background:' + r[1] + '">' + r[0] + '</span>' + r[2] + '<span class="s" style="' + styles[r[4]] + '">' + esc(r[3]) + '</span></button>'; }).join('') + '</div>';
    var q = $('td-thought');
    if(q && !q.innerHTML){
      try{
        var L = (typeof QUOTES_L !== 'undefined' && QUOTES_L.length) ? QUOTES_L : null;
        if(L){ var k = 0, d = today(); for(var i = 0; i < d.length; i++) k = (k * 31 + d.charCodeAt(i)) % 9973; var Q = L[k % L.length];
          q.innerHTML = '<div class="card thought"><span class="pin">📌</span><div class="cap">Thought for today</div>'
            + '<div class="q">“' + esc(Q.text) + '”</div><div class="by">— ' + esc(Q.author || '') + '</div></div>'; }
      }catch(e){}
    }
    var ap = $('td-approved'); if(ap) ap.textContent = '✅ ' + days().filter(function(d){ return d.approved === true; }).length + ' days approved';
  }

  function refresh(){
    if(!buildBar()) return;
    updateBar();
    if(!buildToday()) return;
    renderHero(); decorate(); renderSide();
    var kb = $('kd-bar'), slot = $('td-kind-slot'); if(kb && slot && kb.parentNode !== slot) slot.appendChild(kb);
  }
  function light(){ try{ if($('td-root')){ renderHero(); decorate(); renderSide(); } updateBar(); }catch(e){ console.warn('[today] refresh:', e); } }

  // ---- taps ----------------------------------------------------------------------------------
  function goTab(id){
    var b = Array.prototype.find.call(document.querySelectorAll('.nav .nb'), function(x){ return tabId(x) === id; });
    if(b) b.click();
  }
  function onClick(e){
    var b = e.target.closest('[data-act]'); if(!b || b.disabled) return;
    var act = b.getAttribute('data-act');
    if(act === 'ttnote-x'){ try{ localStorage.setItem('niyam_ttnote_hide', today()); }catch(e){} renderTTNote(); return; }
    if(act === 'ttnote-open'){
      try{ sessionStorage.setItem('pz2-page', 'timetable'); }catch(e){}
      var pb = $('ns-parent-btn'); if(pb) pb.click();          // asks for the parent PIN, then opens the Timetable page
      return;
    }
    if(act === 'prev' || act === 'next'){
      var inp = $('rpt-date'); if(!inp) return;
      var d = new Date((inp.value || today()) + 'T12:00:00'); d.setDate(d.getDate() + (act === 'prev' ? -1 : 1));
      var v = d.toLocaleDateString('en-CA'); if(v > today()) return;
      inp.value = v; inp.dispatchEvent(new Event('change', { bubbles:true }));
      return;
    }
    if(act === 'sched'){ var mode = b.getAttribute('data-m'), w = false; try{ w = ttIsWeekendSchedule(); }catch(err){}
      if((mode === 'holiday') !== w && typeof lp_setSchedule === 'function') lp_setSchedule(mode);
      light(); return; }
    if(act === 'tab'){ goTab(b.getAttribute('data-t')); return; }
    if(act === 'reveal'){ setTimeout(renderGuide, 80); return; }   // the kindness surprise was opened (js/13-kindness.js)
    if(act === 'guidex'){ try{ localStorage.setItem('niyam_guide_done', today()); }catch(err){} renderGuide(); return; }
    if(act === 'guide'){
      var g = b.getAttribute('data-g'), to = g === 'tick' ? $('td-tl') : g === 'kind' ? $('kd-bar') : null;
      if(g === 'brain'){ goTab('brain'); return; }
      if(g === 'word'){ goTab('wordbook'); return; }
      if(to && to.scrollIntoView) to.scrollIntoView({ behavior:'smooth', block:'start' });
      return;
    }
  }

  // ---- Parent Zone: Clear lives here now ------------------------------------------------------
  function parentTools(){
    var host = typeof window.niyamParentFamilyHost === 'function' ? window.niyamParentFamilyHost() : null;
    if(!host || $('pz-daytools')) return;
    var box = document.createElement('div'); box.id = 'pz-daytools';
    box.innerHTML = '<div class="pz-card"><div class="pz-h"><span>🧹 Day tools</span></div>'
      + '<div class="pz-note">Start the open day again: clears the ticks and entries for the day shown on your child’s page. Saved and approved days are kept.</div>'
      + '<button class="pz-btn" style="margin-top:8px" id="pz-clear">🗑️ Clear this day’s report</button></div>';
    host.appendChild(box);
    $('pz-clear').onclick = function(){ if(typeof clearDay === 'function') clearDay(); };
  }

  // ---- connections -------------------------------------------------------------------------------
  if(typeof ttRender === 'function'){
    var tr = ttRender;
    ttRender = function(){ var r = tr.apply(this, arguments); try{ if($('td-root')) decorate(); }catch(e){} return r; };
  }
  if(typeof calcDayPts === 'function'){
    var cd = calcDayPts;
    calcDayPts = function(){ var r = cd.apply(this, arguments); try{ light(); }catch(e){} return r; };
  }
  if(typeof updateTopBar === 'function'){
    var ut = updateTopBar;
    updateTopBar = function(){ var r = ut.apply(this, arguments); try{ light(); }catch(e){} return r; };
  }
  if(typeof showTab === 'function'){
    var show = showTab;
    showTab = function(id){ var r = show.apply(this, arguments); try{ if(id === 'report') refresh(); else updateBar(); }catch(e){} var rp = $('right-panel'); if(rp) rp.style.display = 'none'; return r; };
  }
  if(typeof window.niyamOpenReview === 'function'){
    var or = window.niyamOpenReview;
    window.niyamOpenReview = function(){ var r = or.apply(this, arguments); try{ parentTools(); }catch(e){} return r; };
  }
  // The clock: the time always comes from this device's own clock (new Date()).
  // The page is redrawn just after each minute turns over (not every 60 s from
  // whenever the page opened, which could leave "Now" up to a minute behind),
  // and again straight away when the tab or laptop wakes up, because browsers
  // slow down or pause timers in hidden tabs and while the laptop sleeps.
  // (Pooja, 15 Nov 2026)
  function tick(){
    clearTimeout(timer);
    var d = new Date(), wait = 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 250;
    timer = setTimeout(function(){ minute(); tick(); }, wait);
  }
  // the timetable too, so a block opens at its minute (not up to a minute late)
  function minute(){
    if(newDay()) return;
    try{ if(typeof ttRender === 'function' && !(typeof _ttTyping === 'function' && _ttTyping())){ ttRender(); } }catch(e){ console.warn('[today] timetable:', e); }
    light();
  }
  // A new day while the app is open (17 Nov 2026). An app left open overnight, or a
  // laptop woken in the morning, kept showing yesterday — with yesterday's ticks — and
  // the morning's ticks went into yesterday. Now, when the date on this device changes
  // and the child was on the current day, yesterday's last ticks are saved and the app
  // moves to the new day, empty and ready. A child looking at an older day on purpose
  // is left there.
  var dayNow = null;
  function newDay(){
    var t = today();
    if(dayNow === null || dayNow > t){ dayNow = t; return false; }
    if(t === dayNow) return false;
    var was = dayNow, inp = $('rpt-date');
    if(!inp || (typeof dbReady !== 'undefined' && !dbReady)) return false;   // try again next minute
    dayNow = t;
    if(inp.value !== was) return false;
    try{ if(typeof ttSaveNow === 'function') ttSaveNow(); }catch(e){}       // yesterday's last ticks (read before the switch)
    try{ if(typeof _ttSaveTimer !== 'undefined') clearTimeout(_ttSaveTimer); }catch(e){}
    inp.value = t;
    inp.dispatchEvent(new Event('change', { bubbles:true }));             // clears the page and opens the new day
    try{ if(typeof setTodayDate === 'function') setTodayDate(); }catch(e){}
    try{ refresh(); }catch(e){}
    try{ if(typeof toast === 'function') toast('🌅 A new day has started — good morning!'); }catch(e){}
    console.log('[today] new day: ' + was + ' → ' + t);
    return true;
  }
  function wake(){ if(document.hidden) return; minute(); tick(); }
  try{ dayNow = today(); }catch(e){}
  function start(){
    try{ refresh(); }catch(e){ console.error('[today] start:', e); }
    if(!timer){
      tick();                                            // the sky, the "now" line and the minutes left
      document.addEventListener('visibilitychange', wake);
      window.addEventListener('focus', wake);
      window.addEventListener('pageshow', wake);
    }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // once the family's data is in: the Star Bank's waiting rewards count in the Parent Zone button
  (function wait(n){
    if(typeof _supabase !== 'undefined' && _supabase && (typeof dbReady === 'undefined' || dbReady)){
      try{ if(window.niyamStarBank && window.niyamStarBank.reload) window.niyamStarBank.reload().then(light); }catch(e){}
      light(); return;
    }
    if(n < 120) setTimeout(function(){ wait(n + 1); }, 500);
  })(0);

  window.niyamToday = { refresh: refresh, light: light, newDay: newDay };
})();
