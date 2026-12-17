// ============================================================================
// NIYAM — js/15-parent-zone.js
// The Parent Zone, redesigned (23 Oct 2026): a calm, grown-up space.
// Loads LAST, after js/14-today.js.
//
//   Today      — every day waiting for approval, one card each: the parent's
//                score (tasks only a parent can judge, the Act of Kindness),
//                a grade, and Approve. "See the full day" opens the rest in
//                place: what the child wrote, Brain Lab, the ticks, a note.
//                Days still waiting from earlier are shown first, in red.
//                On the side: this week's points and "Tonight at dinner".
//   Progress   — the month as a calendar (grade and points on each day; tap a
//                day to reopen or delete it), points per day, how often each
//                part of the day was done, and the Geeta shlokas (learning /
//                mastered / relearning, with Mark as mastered and Move to
//                relearning).
//   Timetable  — the school-day and holiday timetable; Edit opens the
//                timetable editor (js/06-timetable-admin.js).
//   Rewards    — the rewards list: edit, add, delete, back to NIYAM's list.
//   Settings   — child, PIN, backup, clear the open day, log out, and which
//                parts of the app the child sees.
//
// Nothing here counts or saves points by itself: approval goes through
// js/09-parent-review.js (window.niyamReview), kindness through
// js/13-kindness.js (window.niyamKindness), Geeta through js/01-core.js
// (_parentApproveShloka / _moveToRelearning), rewards through js/00-shell.js
// (window.niyamSaveRewards). The old Parent Zone stays in the page, hidden,
// because older code still reads its fields.
// ============================================================================
(function(){
  'use strict';
  try{ console.log('%cNIYAM parent zone: 2026-12-01 · Timetable v4.5', 'color:#e8a838;font-weight:bold'); }catch(e){}

  var PZ = { page:'today', open:{}, exp:{}, apOpen:{}, apw:0, kind:{}, carry:{}, busy:false, month:null, sel:null, shl:null, tt:null, rw:null, rwNew:false, pin:null, del:null };
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var WD = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var LEVELS = [['everyday','Everyday treats','once a day'],['weekend','Weekend treats',''],['big','Big rewards',''],['dream','Dream rewards','']];
  var EMOJI = ['🍨','🎮','🍕','🌙','🎲','🧹','🎬','🧁','🍦','📚','🍿','🌟','⚽','🦁','👑','🚲','🎨','🧸','🎭','🚆','🌈','✨','🏊','🎤'];

  // ---- helpers --------------------------------------------------------------------
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function num(v){ var n = parseInt(v, 10); return isNaN(n) ? 0 : n; }
  function fmtN(n){ return (+n || 0).toLocaleString('en-IN'); }
  function today(){ return new Date().toLocaleDateString('en-CA'); }
  function addDays(d, n){ var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); }
  function dObj(d){ return new Date(d + 'T12:00:00'); }
  function days(){ return (typeof savedDays !== 'undefined' && Array.isArray(savedDays)) ? savedDays : []; }
  function rec(date){ return days().find(function(d){ return d && d.date === date; }); }
  function child(){ return window.niyamChildName || 'your child'; }
  function first(){ return String(child()).split(' ')[0]; }
  function R(){ return window.niyamReview; }
  function NK(){ return window.niyamKindness; }
  function kRows(){ try{ var K = NK() && NK().state(); return (K && K.rows) || []; }catch(e){ return []; } }
  function shortDay(d){ var x = dObj(d); return WD[x.getDay()].slice(0, 3) + ' ' + x.getDate() + ' ' + MONTHS[x.getMonth()].slice(0, 3); }
  function longDay(d){ var x = dObj(d); return WD[x.getDay()] + ', ' + x.getDate() + ' ' + MONTHS[x.getMonth()]; }
  function plural(n, a, b){ return n + ' ' + (n === 1 ? a : b); }
  function bank(){ try{ return availablePts(); }catch(e){ return 0; } }
  function streak(){ try{ return getStreak(); }catch(e){ return 0; } }
  function toast(msg){
    var t = $('pz2-toast'); if(!t){ t = document.createElement('div'); t.id = 'pz2-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(function(){ t.style.display = 'none'; }, 3400);
  }
  // About how many points a good day brings (the same rule as the Star Bank).
  function goodDay(){
    var since = addDays(today(), -30);
    var ok = days().filter(function(d){ return d && d.approved === true && d.date >= since && num(d.pts) > 0; });
    if(ok.length >= 3) return Math.max(40, Math.round(ok.reduce(function(a, d){ return a + num(d.pts); }, 0) / ok.length));
    try{ var m = window.niyamDayMax ? window.niyamDayMax(weekdayList()) : 0; if(m > 0) return Math.max(40, Math.round(m * 0.75)); }catch(e){}
    return 125;
  }
  function weekdayList(){ var C = window.TT_CUSTOM || {}; return (C.weekday && C.weekday.length) ? C.weekday : (typeof TT_WEEKDAY !== 'undefined' ? TT_WEEKDAY : []); }
  function weekendList(){ var C = window.TT_CUSTOM || {}; return (C.weekend && C.weekend.length) ? C.weekend : (typeof TT_WEEKEND !== 'undefined' ? TT_WEEKEND : []); }

  var P = {
    today:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M8.5 15l2.5 2.5 4.5-5"/>',
    progress:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    timetable:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    rewards:'<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    left:'<path d="M19 12H5M11 6l-6 6 6 6"/>', right:'<path d="M5 12h14M13 6l6 6-6 6"/>',
    down:'<path d="M6 9l6 6 6-6"/>', up:'<path d="M6 15l6-6 6 6"/>', tick:'<path d="M5 12.5l4.5 4.5L19 7"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
    pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', plus:'<path d="M12 5v14M5 12h14"/>',
    book:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16"/>', heart:'<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 019-3 4.8 4.8 0 019 3c-2 4.6-9 9-9 9z"/>',
    spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>', lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    dl:'<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>', out:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>', alert:'<path d="M12 3l10 18H2zM12 10v5M12 18v.5"/>'
  };
  function I(n, s){ return '<svg class="i" viewBox="0 0 24 24"' + (s ? ' style="' + s + '"' : '') + '>' + P[n] + '</svg>'; }

  // ---- styles ---------------------------------------------------------------------------
  var CSS = ''
  + '#ns-parent-zone.pz2-on{background:#F6F3EC}'
  + '#ns-parent-zone.pz2-on>#ns-pz-bar,#ns-parent-zone.pz2-on>#ns-pz-body{display:none!important}'
  + '#pz2{--paper:#F6F3EC;--paper2:#EFEBE1;--ink:#151A2C;--ink2:#454B5F;--mute:#7E8292;--line:#E5E0D4;--line2:#EFEBE2;--navy:#151A2C;--brass:#A57A35;--brass2:#C79A4E;--brass-soft:#F4EBD9;'
  +   '--sage:#3C7457;--sage-soft:#E3EEE6;--rust:#B0503A;--rust-soft:#F5E4DD;--sky:#3E6A8F;--sky-soft:#E2EAF1;'
  +   'display:grid;grid-template-columns:250px minmax(0,1fr);min-height:100vh;background:var(--paper);color:var(--ink);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:14px;line-height:1.45;-webkit-font-smoothing:antialiased;text-align:left}'
  + '#pz2 *{box-sizing:border-box}'
  + '#pz2 button{font-family:inherit;cursor:pointer;color:inherit}'
  + '#pz2 button:disabled{opacity:.5;cursor:default}'
  + '#pz2 .serif,#pz2 h1,#pz2 h2{font-family:Fraunces,Georgia,serif;font-optical-sizing:auto}'
  + '#pz2 .num{font-family:Fraunces,Georgia,serif;font-variant-numeric:lining-nums tabular-nums}'
  + '#pz2 .eyebrow{font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--mute)}'
  + '#pz2 svg.i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}'
  // side menu
  + '#pz2 .side{background:var(--navy);color:#E9E6DD;padding:24px 16px 18px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh;overflow:hidden}'
  + '#pz2 .side:before{content:"";position:absolute;right:-120px;top:-120px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,rgba(199,154,78,.16),rgba(199,154,78,0) 70%);pointer-events:none}'
  + '#pz2 .brand{display:flex;align-items:center;gap:10px;padding:0 8px 18px;position:relative}'
  + '#pz2 .mark{width:34px;height:34px;border-radius:10px;border:1.5px solid var(--brass2);display:flex;align-items:center;justify-content:center;font-family:Fraunces,serif;font-size:18px;color:var(--brass2)}'
  + '#pz2 .brand b{display:block;font-family:Fraunces,serif;font-weight:600;font-size:18px;letter-spacing:.06em;color:#fff}'
  + '#pz2 .brand span{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#9B9AA3}'
  + '#pz2 .kid{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:11px;margin-bottom:12px}'
  + '#pz2 .kid .av{width:40px;height:40px;border-radius:50%;background:#2B3352;display:flex;align-items:center;justify-content:center;font-size:19px;box-shadow:0 0 0 2px var(--brass2);overflow:hidden;flex:0 0 auto}'
  + '#pz2 .kid .av img{width:100%;height:100%;object-fit:cover}'
  + '#pz2 .kid b{display:block;font-size:14px;font-weight:600;color:#fff}'
  + '#pz2 .kid span{font-size:12px;color:#A9A8B0}'
  + '#pz2 .navl{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#7E7F8C;padding:12px 10px 6px}'
  + '#pz2 .nv{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;color:#C9C7C0;font-weight:500;font-size:14px;background:none;border:0;width:100%;text-align:left}'
  + '#pz2 .nv:hover{background:rgba(255,255,255,.06)}'
  + '#pz2 .nv.on{background:#F6F3EC;color:var(--ink);font-weight:600}'
  + '#pz2 .nv .ct{margin-left:auto;background:var(--brass2);color:#1A1405;border-radius:99px;font-size:11.5px;font-weight:700;padding:1px 8px}'
  + '#pz2 .nv.on .ct{background:var(--ink);color:#fff}'
  + '#pz2 .grow{flex:1}'
  + '#pz2 .back{display:flex;align-items:center;gap:10px;border:1px solid rgba(255,255,255,.16);border-radius:12px;padding:11px 12px;color:#fff;font-weight:600;font-size:13.5px;background:none;width:100%;margin-top:6px}'
  + '#pz2 .back:hover{background:rgba(255,255,255,.06)}'
  // main
  + '#pz2 .main{padding:28px 36px 60px;min-width:0;max-width:1320px}'
  + '#pz2 .head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:22px;flex-wrap:wrap}'
  + '#pz2 h1{margin:6px 0 0;font-weight:500;font-size:38px;line-height:1.08;letter-spacing:-.01em}'
  + '#pz2 h1 em,#pz2 h2 em{font-style:italic;color:var(--brass)}'
  + '#pz2 .head p{margin:8px 0 0;color:var(--ink2);font-size:15px}'
  + '#pz2 .cols{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:20px;align-items:start}'
  + '#pz2 .stack>*+*{margin-top:16px}'
  + '#pz2 .card{background:#fff;border:1px solid var(--line);border-radius:22px;padding:20px 22px;box-shadow:0 18px 40px -30px rgba(21,26,44,.25)}'
  + '#pz2 h2{margin:0;font-weight:500;font-size:21px}'
  + '#pz2 h2 small{font-family:Inter,sans-serif;font-size:13px;font-weight:500;color:var(--mute);margin-left:8px}'
  + '#pz2 .ch{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap}'
  + '#pz2 .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;padding:10px 16px;font-weight:600;font-size:13.5px;border:1px solid var(--line);background:#fff;color:var(--ink);white-space:nowrap}'
  + '#pz2 .btn:hover{border-color:#CFC9BB}'
  + '#pz2 .btn.dark{background:var(--ink);color:#fff;border-color:var(--ink)}'
  + '#pz2 .btn.dark:hover{background:#262C44}'
  + '#pz2 .btn.red{color:var(--rust)}'
  + '#pz2 .btn.solidred{background:var(--rust);color:#fff;border-color:var(--rust)}'
  + '#pz2 .btn.solidred:hover{background:#963F2C}'
  + '#pz2 .btn.solidred:disabled{opacity:.6;cursor:default}'
  // "approve all with your usual scores" (16 Nov 2026)
  + '#pz2 .usual{display:flex;align-items:center;gap:16px;background:linear-gradient(135deg,#FBF4E6,#F6ECD8);border:1px solid #E9D6B0;border-radius:18px;padding:14px 18px;margin:0 0 14px}'
  + '#pz2 .usual .k{width:40px;height:40px;border-radius:12px;background:#fff;border:1px solid #E9D6B0;display:flex;align-items:center;justify-content:center;color:var(--brass);flex:0 0 auto}'
  + '#pz2 .usual .tx{flex:1;min-width:0}#pz2 .usual .tx b{display:block;font-size:14.5px;color:var(--ink)}#pz2 .usual .tx span{display:block;color:var(--ink2);font-size:12.5px;margin-top:2px;line-height:1.4}'
  + '#pz2 .usual .btn{flex:0 0 auto}#pz2 .usual .btn:disabled{opacity:.6}'
  + '@media(max-width:640px){#pz2 .usual{flex-wrap:wrap}#pz2 .usual .btn{width:100%}}'
  + '#pz2 .okl.auto{color:#8A6326!important}'
  + '#pz2 .autonote{display:flex;gap:8px;align-items:flex-start;background:var(--brass-soft);color:#6E4F1E;border-radius:12px;padding:9px 12px;font-size:12.5px;margin-top:12px;line-height:1.45}'
  + '#pz2 .delbox{margin-top:4px;border:1px solid #E7C3B6;background:var(--rust-soft);border-radius:14px;padding:16px}'
  + '#pz2 .delbox h3{margin:0 0 6px;font-size:16px;color:#7A2E1C}'
  + '#pz2 .delbox p{margin:0 0 8px;color:#5A3A30;font-size:13.5px;line-height:1.55}'
  + '#pz2 .delbox ul{margin:0 0 10px;padding-left:18px;color:#5A3A30;font-size:13.5px;line-height:1.6}'
  + '#pz2 .delbox .row2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}'
  + '@media (max-width:560px){#pz2 .delbox .row2{grid-template-columns:minmax(0,1fr)}}'
  + '#pz2 .btn.sm{padding:7px 12px;font-size:13px;border-radius:10px}'
  + '#pz2 .lnk{color:var(--ink2);font-weight:600;font-size:13px;display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:4px 0}'
  + '#pz2 .lnk.b{color:var(--brass)}'
  + '#pz2 .tag{display:inline-flex;align-items:center;gap:6px;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:600;white-space:nowrap}'
  + '#pz2 .t-sage{background:var(--sage-soft);color:var(--sage)}#pz2 .t-rust{background:var(--rust-soft);color:var(--rust)}#pz2 .t-brass{background:var(--brass-soft);color:#8A6326}#pz2 .t-sky{background:var(--sky-soft);color:var(--sky)}#pz2 .t-mute{background:var(--paper2);color:var(--ink2)}'
  + '#pz2 .seg{display:inline-flex;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff;flex:0 0 auto}'
  + '#pz2 .seg button{border:0;border-left:1px solid var(--line);background:#fff;padding:8px 12px;font-weight:600;font-size:13px;color:var(--ink2);min-width:42px}'
  + '#pz2 .seg button:first-child{border-left:0}'
  + '#pz2 .seg button:hover{background:var(--paper)}'
  + '#pz2 .seg button.on{background:var(--ink);color:#fff}'
  + '#pz2 .seg button.no{color:var(--rust)}#pz2 .seg button.no.on{background:var(--rust);color:#fff}'
  // day cards
  + '#pz2 .day{background:#fff;border:1px solid var(--line);border-radius:22px;box-shadow:0 18px 40px -30px rgba(21,26,44,.25);overflow:hidden}'
  + '#pz2 .day+.day{margin-top:14px}'
  + '#pz2 .day.late{border-color:#E6C2B6;box-shadow:inset 4px 0 0 var(--rust),0 18px 40px -30px rgba(21,26,44,.25)}'
  + '#pz2 .dtop{display:flex;align-items:center;gap:16px;padding:18px 22px;width:100%;background:none;border:0;text-align:left;font:inherit}'
  + '#pz2 .chev{color:var(--mute);flex:0 0 auto;display:flex}'
  + '#pz2 .tile{display:flex;align-items:center;gap:16px;width:100%;text-align:left;font:inherit;background:#fff;border:1px solid var(--line);border-radius:18px;padding:12px 18px;box-shadow:0 12px 30px -26px rgba(21,26,44,.3)}'
  + '#pz2 .tile+.tile,#pz2 .tile+.day,#pz2 .day+.tile{margin-top:10px}'
  + '#pz2 .tile:hover{border-color:#CFC9BB}'
  + '#pz2 .tile .dbadge{width:48px;height:50px;border-radius:13px}#pz2 .tile .dbadge b{font-size:20px}'
  + '#pz2 .tile .tx{flex:1;min-width:0}'
  + '#pz2 .tile .tx b{display:block;font-family:Fraunces,serif;font-weight:500;font-size:18px}'
  + '#pz2 .tile .tx span{color:var(--mute);font-size:13px}'
  + '#pz2 .tile.late{border-color:#E6C2B6;box-shadow:inset 4px 0 0 var(--rust)}'
  + '#pz2 .tile.late .dbadge{background:var(--rust-soft);border-color:#EBCFC5}#pz2 .tile.late .dbadge b{color:var(--rust)}'
  + '#pz2 .tile.ok .dbadge{background:var(--sage-soft);border-color:#CFE0D4}#pz2 .tile.ok .dbadge b{color:var(--sage)}'
  + '#pz2 .apv{background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden}'
  + '#pz2 .apv+.apv{margin-top:10px}'
  + '#pz2 .apv .tile{border:0;border-radius:0;box-shadow:none}'
  + '#pz2 .apbody{padding:4px 22px 18px;border-top:1px solid var(--line2)}'
  + '#pz2 .wk{display:flex;align-items:center;gap:6px}'
  + '#pz2 .wk button{width:34px;height:34px;border-radius:10px;border:1px solid var(--line);background:#fff;display:flex;align-items:center;justify-content:center;padding:0}'
  + '#pz2 .wk span{font-weight:600;font-size:13px;color:var(--ink2);min-width:120px;text-align:center}'
  + '#pz2 .tile.wait{border-color:#E6C2B6;box-shadow:inset 4px 0 0 var(--rust),0 12px 30px -26px rgba(21,26,44,.3)}'
  + '#pz2 .tile.wait .dbadge{background:var(--rust-soft);border-color:#EBCFC5}#pz2 .tile.wait .dbadge b{color:var(--rust)}'
  + '#pz2 .tile.wait .tx>span{color:var(--rust)}'
  + '#pz2 .day.wait{border-color:#E6C2B6;box-shadow:inset 4px 0 0 var(--rust),0 18px 40px -30px rgba(21,26,44,.25)}'
  + '#pz2 .day.wait .dbadge{background:var(--rust-soft);border-color:#EBCFC5}#pz2 .day.wait .dbadge b{color:var(--rust)}'
  + '#pz2 .apv{border-color:#C8DDCF;box-shadow:inset 4px 0 0 var(--sage)}'
  + '#pz2 .apv .tile{background:transparent}'
  + '#pz2 .okl{color:var(--sage)!important;font-weight:600}'
  + '#pz2 .hsec{display:flex;align-items:center;gap:10px;margin:28px 0 12px}'
  + '#pz2 .hsec:first-child{margin-top:0}'
  + '#pz2 .hsec h2{font-size:24px;font-weight:600}'
  + '#pz2 .hsec .cnt{min-width:26px;height:26px;border-radius:99px;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#fff}'
  + '#pz2 .hsec.r h2{color:var(--rust)}#pz2 .hsec.r .cnt{background:var(--rust)}'
  + '#pz2 .hsec.g h2{color:var(--sage)}#pz2 .hsec.g .cnt{background:var(--sage)}'
  + '#pz2 .rcol{align-self:stretch}'
  + '#pz2 .live{position:sticky;top:16px;z-index:2}'
  + '#pz2 .live.on{border:1.5px solid var(--ink);box-shadow:0 22px 44px -28px rgba(21,26,44,.45)}'
  + '#pz2 .live .ln{display:flex;justify-content:space-between;padding:9px 0;border-top:1px dashed var(--line);color:var(--ink2)}'
  + '#pz2 .live .ln:first-of-type{margin-top:10px;border-top:0}'
  + '#pz2 .live .ln b{font-family:Fraunces,serif;font-weight:500;font-size:17px;color:var(--ink)}'
  + '#pz2 .live .ln.neg b{color:var(--rust)}#pz2 .live .ln.pos b{color:var(--sage)}'
  + '#pz2 .live .tot{display:flex;justify-content:space-between;align-items:flex-end;border-top:1.5px solid var(--ink);margin-top:6px;padding-top:12px;font-weight:600}'
  + '#pz2 .live .tot .big{font-size:46px}'
  + '#pz2 .rcpt{margin:14px 0 2px;background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:10px 14px 12px;font-size:14px}'
  + '#pz2 .rcpt .rh{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:4px}'
  + '#pz2 .rcpt .rl{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px dashed var(--line);color:var(--ink2)}'
  + '#pz2 .rcpt .rh + .rl{border-top:0}'
  + '#pz2 .rcpt .rl small{display:block;color:var(--mute);font-size:12px}'
  + '#pz2 .rcpt .rl b{font-weight:600;color:var(--ink);white-space:nowrap}'
  + '#pz2 .rcpt .rl.neg b{color:var(--rust)}#pz2 .rcpt .rl.pos b{color:var(--sage)}'
  + '#pz2 .rcpt .rt{display:flex;justify-content:space-between;gap:12px;border-top:1.5px solid var(--ink);margin-top:4px;padding-top:9px;font-weight:700;color:var(--ink)}'
  + '#pz2 .rcpt .rt b{font-family:Fraunces,serif;font-size:22px;font-weight:600}'
  + '#pz2 .synced{background:#EAF1F8;border-color:#C9DAEC;color:#23405E}'
  + '#pz2 .bankline{margin-top:10px;background:var(--paper);border-radius:12px;padding:4px 12px;font-size:13px;color:var(--ink2)}'
  + '#pz2 .bankline div{display:flex;justify-content:space-between;gap:10px;padding:6px 0}'
  + '#pz2 .bankline div+div{border-top:1px solid var(--line)}'
  + '#pz2 .bankline b{color:var(--ink);white-space:nowrap}'
  + '#pz2 .livebar{display:none}'
  + '#pz2 .adj{margin-top:4px}'
  + '#pz2 .adjbs{display:flex;gap:10px;flex-wrap:wrap;padding:8px 0 4px}'
  + '#pz2 .adjb{display:inline-flex;align-items:center;gap:8px;border-radius:12px;padding:10px 16px;font-weight:600;font-size:13.5px;border:1.5px solid;background:#fff}'
  + '#pz2 .adjb.plus{border-color:#BFD9C8;color:var(--sage)}#pz2 .adjb.plus:hover{background:var(--sage-soft)}'
  + '#pz2 .adjb.minus{border-color:#EBCFC5;color:var(--rust)}#pz2 .adjb.minus:hover{background:var(--rust-soft)}'
  + '#pz2 .adji{display:flex;align-items:center;gap:12px;border-radius:12px;padding:9px 12px;margin:6px 0}'
  + '#pz2 .adji.plus{background:var(--sage-soft)}#pz2 .adji.minus{background:var(--rust-soft)}'
  + '#pz2 .adji b{font-family:Fraunces,serif;font-weight:600;font-size:18px;min-width:44px}'
  + '#pz2 .adji.plus b{color:var(--sage)}#pz2 .adji.minus b{color:var(--rust)}'
  + '#pz2 .adji span{flex:1;font-size:13.5px;color:var(--ink2)}'
  + '#pz2 .adji button{border:0;background:rgba(255,255,255,.7);border-radius:8px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;color:var(--mute);padding:0}'
  + '#pz2 .adjf{border-radius:16px;padding:14px 16px;margin:8px 0 4px;border:1.5px solid}'
  + '#pz2 .adjf.plus{background:#F4FAF6;border-color:#BFD9C8}#pz2 .adjf.minus{background:#FCF4F1;border-color:#EBCFC5}'
  + '#pz2 .adjh{font-family:Fraunces,serif;font-size:19px;font-weight:500}'
  + '#pz2 .adjamt{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
  + '#pz2 .adjamt button{border:1.5px solid var(--line);background:#fff;border-radius:11px;padding:8px 14px;font-weight:700;font-size:14px;min-width:56px}'
  + '#pz2 .adjf.plus .adjamt button.on{background:var(--sage);border-color:var(--sage);color:#fff}'
  + '#pz2 .adjf.minus .adjamt button.on{background:var(--rust);border-color:var(--rust);color:#fff}'
  + '#pz2 .adjamt input{width:96px!important;padding:8px 10px!important}'
  + '#pz2 .adjwhy{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}'
  + '#pz2 .adjwhy button{border:1px solid var(--line);background:#fff;border-radius:99px;padding:5px 11px;font-size:12.5px;color:var(--ink2)}'
  + '#pz2 .adjwhy button:hover{border-color:#CFC9BB}'
  + '#pz2 .adjtell{margin-top:10px;font-size:12.5px;color:var(--ink2);line-height:1.5}'
  + '#pz2 .adjerr{margin-top:8px;color:var(--rust);font-weight:600;font-size:13px}'
  + '#pz2 .notice{display:flex;align-items:center;gap:10px;background:var(--rust-soft);border:1px solid #EBCFC5;color:#7A3524;border-radius:14px;padding:10px 14px;margin-bottom:14px;font-size:13.5px}'
  + '#pz2 .notice b{color:#6B2C1D}'
  + '#pz2 .dbadge{width:58px;height:62px;border-radius:16px;background:var(--paper);border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;flex:0 0 auto}'
  + '#pz2 .dbadge b{font-family:Fraunces,serif;font-weight:500;font-size:25px;line-height:1}'
  + '#pz2 .dbadge span{font-size:10.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin-top:3px}'
  + '#pz2 .late .dbadge{background:var(--rust-soft);border-color:#EBCFC5}#pz2 .late .dbadge b{color:var(--rust)}'
  + '#pz2 .dtop .tx{flex:1;min-width:0}'
  + '#pz2 .dtop .tx b{display:block;font-family:Fraunces,serif;font-weight:500;font-size:21px}'
  + '#pz2 .dtop .tx span{color:var(--mute);font-size:13px}'
  + '#pz2 .dsec{padding:0 22px 14px}'
  + '#pz2 .lab{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--brass);padding:14px 0 4px;border-top:1px solid var(--line2)}'
  + '#pz2 .lab small{letter-spacing:.02em;text-transform:none;font-weight:500;color:var(--mute);font-size:12px}'
  + '#pz2 .srow{display:flex;align-items:center;gap:14px;padding:10px 0;flex-wrap:wrap}'
  + '#pz2 .srow .nm{flex:1 1 220px;min-width:0;font-weight:600}'
  + '#pz2 .srow .nm small{display:block;font-weight:400;color:var(--mute);font-size:12.5px}'
  + '#pz2 .dfoot{display:flex;align-items:center;gap:12px;padding:14px 22px;background:#FBF9F4;border-top:1px solid var(--line2);flex-wrap:wrap}'
  + '#pz2 .dfoot .sum{flex:1;color:var(--mute);font-size:12.5px;text-align:right;min-width:160px}'
  + '#pz2 .gch{display:flex;gap:6px}'
  + '#pz2 .gch button{width:40px;height:38px;border-radius:10px;border:1px solid var(--line);background:#fff;font-family:Fraunces,serif;font-size:17px}'
  + '#pz2 .gch button.on{background:var(--ink);color:#fff;border-color:var(--ink)}'
  + '#pz2 .words{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;padding:6px 0 8px}'
  + '#pz2 .word{border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:linear-gradient(180deg,#fff,#FBF9F4)}'
  + '#pz2 .word b{font-family:Fraunces,serif;font-weight:600;font-size:18px}'
  + '#pz2 .word div{color:var(--ink2);font-size:13px;margin-top:2px}'
  + '#pz2 .word i{display:block;font-family:Fraunces,serif;font-size:14px;margin-top:6px;color:var(--ink)}'
  + '#pz2 .quote{border-left:3px solid var(--brass2);padding:4px 0 4px 12px;margin:6px 0;font-family:Fraunces,serif;font-style:italic;color:var(--ink2);white-space:pre-wrap;overflow-wrap:anywhere}'
  + '#pz2 .blk{font-size:11px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin:12px 0 0;display:flex;justify-content:space-between;gap:10px}'
  + '#pz2 .task{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line2);width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;font-size:14px}'
  + '#pz2 button.task:hover{background:#FCFBF8}'
  + '#pz2 .box{width:22px;height:22px;border-radius:7px;border:1.5px solid #CFC9BB;display:flex;align-items:center;justify-content:center;flex:0 0 auto;color:#fff}'
  + '#pz2 .box.on{background:var(--sage);border-color:var(--sage)}'
  + '#pz2 .box svg.i{width:14px;height:14px;stroke-width:2.6}'
  + '#pz2 .task .nm{flex:1;min-width:0;font-weight:500}'
  + '#pz2 .task .nm small{display:block;color:var(--mute);font-size:12px;font-weight:400}'
  + '#pz2 .task.off .nm{color:var(--mute)}'
  + '#pz2 .task .p{font-family:Fraunces,serif;font-size:16px;color:var(--ink2);min-width:40px;text-align:right}'
  + '#pz2 textarea,#pz2 input[type=text],#pz2 input[type=number],#pz2 input[type=password],#pz2 select{width:100%;border:1px solid var(--line);border-radius:12px;padding:11px 13px;background:#FDFCF9;font:inherit;font-size:14px;color:var(--ink)}'
  + '#pz2 textarea{font-family:Fraunces,serif;font-style:italic;font-size:15px;min-height:76px;resize:vertical}'
  + '#pz2 .banner{display:flex;align-items:center;gap:14px;background:var(--rust-soft);border:1px solid #EBCFC5;color:#7A3524;border-radius:18px;padding:14px 18px;margin-bottom:16px}'
  + '#pz2 .banner b{display:block;font-weight:600;font-size:15px;color:#6B2C1D}'
  + '#pz2 .pzsec{display:flex;align-items:center;gap:10px;margin:22px 0 10px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--mute)}'
  + '#pz2 .pzsec:after{content:"";flex:1;height:1px;background:var(--line)}'
  + '#pz2 .pzsec.r{color:var(--rust)}'
  + '#pz2 .pzsec:first-child{margin-top:0}'
  // week + dinner
  + '#pz2 .big{font-family:Fraunces,serif;font-weight:500;font-size:52px;line-height:1;letter-spacing:-.02em}'
  + '#pz2 .kpis{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--line2);margin-top:14px}'
  + '#pz2 .kpis div{padding:12px 0 0}'
  + '#pz2 .kpis div+div{padding-left:14px;border-left:1px solid var(--line2)}'
  + '#pz2 .kpis b{display:block;font-family:Fraunces,serif;font-weight:500;font-size:22px}'
  + '#pz2 .kpis span{font-size:12px;color:var(--mute)}'
  + '#pz2 .talk{background:var(--navy);color:#EDEAE2;border-radius:22px;padding:22px;position:relative;overflow:hidden}'
  + '#pz2 .talk:before{content:"";position:absolute;right:-90px;top:-90px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(199,154,78,.22),rgba(199,154,78,0) 70%);pointer-events:none}'
  + '#pz2 .talk .q{border-top:1px solid rgba(255,255,255,.12);padding:14px 0 2px;margin-top:14px;display:flex;gap:14px;position:relative}'
  + '#pz2 .talk .k{width:34px;height:34px;border-radius:10px;background:rgba(199,154,78,.16);color:var(--brass2);display:flex;align-items:center;justify-content:center;flex:0 0 auto}'
  + '#pz2 .talk .q b{display:block;font-family:Fraunces,serif;font-weight:400;font-size:17.5px;line-height:1.32;color:#fff}'
  + '#pz2 .talk .q b em{color:var(--brass2)}'
  + '#pz2 .talk .q span{display:block;font-size:11.5px;color:#9C9BA5;margin-top:5px;letter-spacing:.06em;text-transform:uppercase}'
  // progress
  + '#pz2 .cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}'
  + '#pz2 .cal .h{font-size:11px;font-weight:600;letter-spacing:.12em;color:var(--mute);text-align:center;text-transform:uppercase}'
  + '#pz2 .cal .c{aspect-ratio:1/1;border-radius:13px;border:1px dashed var(--line);padding:7px;display:flex;flex-direction:column;justify-content:space-between;background:transparent;font-size:11.5px;color:var(--mute);text-align:left;min-width:0}'
  + '#pz2 .cal .c b{font-family:Fraunces,serif;font-weight:500;font-size:19px;color:var(--mute);align-self:flex-end;line-height:1}'
  + '#pz2 .cal .c.has b{color:var(--ink)}'
  + '#pz2 .cal .c.A{background:#DDEBE1;border:1px solid #C8DDCF}#pz2 .cal .c.B{background:#ECF2EA;border:1px solid #DCE7DA}#pz2 .cal .c.C{background:#F6EEDC;border:1px solid #ECDFC0}#pz2 .cal .c.D{background:#F5E4DD;border:1px solid #EBCFC5}#pz2 .cal .c.N{background:#fff;border:1px solid var(--line)}'
  + '#pz2 .cal .c.W{background:#fff;border:1.5px dashed var(--brass2);color:#8A6326}'
  + '#pz2 .cal .c.T{box-shadow:inset 0 0 0 2px var(--ink)}'
  + '#pz2 .cal .c.S{outline:2px solid var(--brass);outline-offset:2px}'
  + '#pz2 .cal .c.E{border:0}'
  + '#pz2 .cal .c span b{font-family:Inter;font-size:12px;color:var(--ink);font-weight:700}'
  + '#pz2 .shg{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px}'
  + '#pz2 .shg button{aspect-ratio:1/1;border-radius:10px;border:1px solid var(--line);background:#fff;font-family:Fraunces,serif;font-size:14px;color:var(--mute);padding:0}'
  + '#pz2 .shg button.m{background:var(--sage);border-color:var(--sage);color:#fff}'
  + '#pz2 .shg button.l{background:var(--brass-soft);border-color:var(--brass2);color:#8A6326}'
  + '#pz2 .shg button.r{background:var(--sky-soft);border-color:#B9CCDD;color:var(--sky)}'
  + '#pz2 .shg button.sel{outline:2px solid var(--ink);outline-offset:2px}'
  + '#pz2 .gbl{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}#pz2 .gbl>span{font-size:12px;font-weight:600;color:var(--mute);margin-right:2px}#pz2 .gbl button{border:1px solid var(--line);background:#fff;border-radius:99px;padding:5px 12px;font-size:12.5px;font-weight:600;color:var(--ink2);cursor:pointer}#pz2 .gbl button.on{background:var(--ink);border-color:var(--ink);color:#fff}'
  + '#pz2 .gbr{margin-top:12px;background:var(--brass-soft);border:1px solid #E9D6B0;border-radius:14px;padding:10px 12px}#pz2 .gbrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px}#pz2 .gbrow .t{flex:1;min-width:180px}#pz2 .gbrow .t b{display:block;font-size:13.5px}#pz2 .gbrow .t span{display:block;font-size:12px;color:var(--mute)}'
  + '#pz2 .key{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin-top:10px}'
  + '#pz2 .key i{display:inline-block;width:11px;height:11px;border-radius:4px;vertical-align:-1px;margin-right:5px}'
  // timetable + rewards + settings
  + '#pz2 .tt .r{display:grid;grid-template-columns:70px 16px minmax(0,1fr) auto;gap:14px;align-items:center;padding:12px 10px;border:0;border-top:1px solid var(--line2);width:100%;background:none;text-align:left;font:inherit;border-radius:0}'
  + '#pz2 .tt .r:hover{background:#FCFBF8}#pz2 .tt .r.sel{background:var(--brass-soft);border-radius:14px;border-top-color:transparent}'
  + '#pz2 .tt .r:first-child{border-top:0}'
  + '#pz2 .tt .tm{font-family:Fraunces,serif;font-size:16px;text-align:right}'
  + '#pz2 .tt .tm small{display:block;font-family:Inter;font-size:11.5px;color:var(--mute)}'
  + '#pz2 .tt .dt{width:12px;height:12px;border-radius:50%;border:2px solid var(--ink);background:#fff;justify-self:center}'
  + '#pz2 .tt .brk .dt{border-style:dashed;border-color:var(--mute)}'
  + '#pz2 .tt .nm b{font-weight:600;font-size:15px}'
  + '#pz2 .tt .brk .nm b{color:var(--mute);font-weight:500}'
  + '#pz2 .chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}'
  + '#pz2 .chips i{font-style:normal;font-size:12px;border:1px solid var(--line);border-radius:99px;padding:2px 9px;color:var(--ink2);background:#FBF9F4}'
  + '#pz2 .rw{display:grid;grid-template-columns:34px minmax(0,1fr) auto 84px 70px;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line2)}'
  + '#pz2 .rw .e{font-size:22px;text-align:center}'
  + '#pz2 .rw .n{font-weight:600}'
  + '#pz2 .rw .d{color:var(--mute);font-size:12.5px;white-space:nowrap}'
  + '#pz2 .rw .s{font-family:Fraunces,serif;font-size:18px;text-align:right}'
  + '#pz2 .rw .a{display:flex;gap:6px;justify-content:flex-end}'
  + '#pz2 .rw .a button{width:32px;height:32px;border-radius:9px;border:1px solid var(--line);background:#fff;display:flex;align-items:center;justify-content:center;color:var(--mute);padding:0}'
  + '#pz2 .rw .a button:hover{color:var(--ink);border-color:#CFC9BB}'
  + '#pz2 .rw .a svg.i{width:15px;height:15px}'
  + '#pz2 .rw.sel{background:var(--brass-soft);border-radius:14px;margin:0 -12px;padding:10px 12px;border-top-color:transparent}'
  + '#pz2 .rw.off{opacity:.5}'
  + '#pz2 .emo{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}'
  + '#pz2 .emo button{height:38px;border-radius:10px;border:1px solid var(--line);background:#fff;font-size:19px;padding:0}'
  + '#pz2 .emo button.on{border:2px solid var(--ink)}'
  + '#pz2 .fl{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);font-weight:600;margin:14px 0 6px}'
  + '#pz2 .set{display:flex;align-items:center;gap:14px;padding:14px 0;border-top:1px solid var(--line2);flex-wrap:wrap}'
  + '#pz2 .set:first-of-type{border-top:0}'
  + '#pz2 .set .tx{flex:1 1 220px;min-width:0}'
  + '#pz2 .set .tx b{display:block;font-weight:600}'
  + '#pz2 .set .tx span{color:var(--mute);font-size:13px}'
  + '#pz2 .tog{width:42px;height:24px;border-radius:99px;background:#D8D3C7;position:relative;border:0;flex:0 0 auto;padding:0}'
  + '#pz2 .tog:after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}'
  + '#pz2 .tog.on{background:var(--sage)}#pz2 .tog.on:after{left:21px}'
  + '#pz2 .empty{text-align:center;padding:34px 20px}'
  + '#pz2 .empty .ok{width:56px;height:56px;border-radius:50%;background:var(--sage-soft);color:var(--sage);display:flex;align-items:center;justify-content:center;margin:0 auto 12px}'
  + '#pz2 .ptabs{display:none}'
  + '#pz2 .mtop{display:none}'
  + '#pz2-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:28px;z-index:100003;background:#151A2C;color:#fff;padding:12px 20px;border-radius:12px;font:600 14px Inter,system-ui,sans-serif;display:none;box-shadow:0 12px 30px rgba(0,0,0,.3);max-width:90vw;text-align:center}'
  // timetable v3: day timeline, free time, overlaps, templates
  + '#pz2 .ttgrid{display:grid;grid-template-columns:200px minmax(0,1fr);gap:20px;align-items:start}'
  + '#pz2 .ttgrid.edon{grid-template-columns:200px minmax(0,1fr) 390px}'
  + '#pz2 .tl{position:sticky;top:20px;padding:14px 10px 16px 12px;max-height:calc(100vh - 40px);overflow:auto}'
  + '#pz2 .tlh b{display:block;font-family:Fraunces,serif;font-weight:500;font-size:17px}#pz2 .tlh span{display:block;color:var(--mute);font-size:11.5px;margin-top:1px}'
  + '#pz2 .tlc{position:relative;margin-top:14px;cursor:copy}'
  + '#pz2 .tlc .hr{position:absolute;left:0;right:0;border-top:1px solid var(--line2);pointer-events:none}'
  + '#pz2 .tlc .hr span{position:absolute;left:0;top:-8px;font-size:10.5px;color:var(--mute);background:#fff;padding-right:4px;line-height:15px}'
  + '#pz2 .tlc .cutm{position:absolute;left:0;width:40px;pointer-events:none;color:var(--mute);font-size:14px;text-align:center;line-height:26px}'
  + '#pz2 .tlc .bk{position:absolute;border-radius:8px;padding:3px 7px;text-align:left;overflow:hidden;font:inherit;font-size:11.5px;line-height:1.25;border:1px solid #C9CEE0;background:#EEF0F7;color:var(--ink);box-sizing:border-box;z-index:2}'
  + '#pz2 .tlc .bk:hover{filter:brightness(.97);z-index:4}'
  + '#pz2 .tlc .bk b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + '#pz2 .tlc .bk small{display:block;color:var(--mute);font-size:10.5px;white-space:nowrap}'
  + '#pz2 .tlc .bk.k{background:#F7F5EF;border:1px dashed #CFC9BB;color:var(--ink2)}'
  + '#pz2 .tlc .bk.sc{background:repeating-linear-gradient(135deg,#F1EEE6 0 6px,#E9E5DA 6px 12px);border-color:#D9D3C5;color:var(--ink2)}'
  + '#pz2 .tlc .bk.ovl{background:var(--rust-soft);border:1.5px solid var(--rust);color:#7A2E1E}#pz2 .tlc .bk.ovl small{color:#9A4A37}'
  + '#pz2 .tlc .bk.sel{box-shadow:0 0 0 2.5px var(--brass2);z-index:3}'
  + '#pz2 .tlc .gp{position:absolute;left:46px;right:4px;border:1.5px dashed #D8B878;border-radius:8px;background:repeating-linear-gradient(135deg,#FFFAEE 0 6px,#FDF3DC 6px 12px);color:#8A6326;font:inherit;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 4px;z-index:1;white-space:nowrap;overflow:hidden}'
  + '#pz2 .tlc .gp:hover{background:#FBEBC6;border-color:var(--brass)}'
  + '#pz2 .tlc .gp.sm{border-width:0;background:#E8B84F;border-radius:4px;z-index:6}#pz2 .tlc .gpt{position:absolute;right:6px;z-index:7;font-size:9.5px;font-weight:800;color:#7A5720;background:#FFF3D6;border:1px solid #E8B84F;border-radius:99px;padding:0 5px;line-height:13px;pointer-events:none}'
  + '#pz2 .tlc .gp.end{background:#fff;border-color:var(--line);color:var(--ink2)}#pz2 .tlc .gp.end:hover{border-color:var(--brass2);color:var(--ink)}'
  + '#pz2 .tlc .gh{position:absolute;left:46px;right:4px;border:2px dashed var(--brass);border-radius:8px;background:rgba(199,154,78,.16);pointer-events:none;z-index:5;font-size:11px;font-weight:700;color:#7A5720;padding:3px 7px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'
  + '#pz2 .tlc .tlempty{position:absolute;left:46px;right:4px;top:40%;text-align:center;color:var(--mute);font-size:12px;pointer-events:none}'
  + '#pz2 .tth{display:flex;gap:8px;flex-wrap:wrap;margin:-6px 0 16px}#pz2 .tth span{border-radius:99px;padding:6px 12px;font-size:12.5px;font-weight:600}'
  + '#pz2 .tt .gaprow{display:flex;align-items:center;gap:10px;width:100%;border:1.5px dashed #E2C891;background:#FFFAEE;border-radius:12px;padding:9px 14px;margin:6px 0;font:inherit;color:#7A5720;font-size:13px;text-align:left}'
  + '#pz2 .tt .gaprow:hover{background:#FDF1D6;border-color:var(--brass2)}#pz2 .tt .gaprow b{font-weight:700}#pz2 .tt .gaprow .go{margin-left:auto;font-weight:700;white-space:nowrap}'
  + '#pz2 .tt .gaprow + .r{border-top:0}'
  + '#pz2 .tt .r.ovl{background:#FDF3EF;border-radius:14px;box-shadow:inset 3px 0 0 var(--rust)}#pz2 .tt .r.ovl .tm{color:var(--rust)}#pz2 .tt .r.ovl .dt{border-color:var(--rust);background:var(--rust)}'
  + '#pz2 .tt .ow{color:var(--rust);font-size:12.5px;font-weight:600;margin-top:6px}'
  + '#pz2 .chips i.wbc{background:var(--sky-soft);border-color:#C9D9E7;color:var(--sky)}'
  + '#pz2 .tt .addend{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:8px;border:1.5px dashed var(--line);border-radius:12px;background:#FDFCF9;padding:11px;font:inherit;font-weight:600;color:var(--ink2)}'
  + '#pz2 .tt .addend:hover{border-color:var(--brass2);color:var(--ink)}'
  + '#pz2 .ttempty h2{margin:4px 0 6px}#pz2 .ttempty p{color:var(--ink2);margin:0 0 16px;max-width:560px}'
  + '#pz2 .ted .card{position:sticky;top:20px;max-height:calc(100vh - 40px);overflow:auto}'
  + '#pz2 .stp{display:inline-flex;width:18px;height:18px;border-radius:50%;background:var(--ink);color:#fff;font-style:normal;font-size:10.5px;letter-spacing:0;align-items:center;justify-content:center;margin-right:7px;vertical-align:1px}'
  + '#pz2 .fln{text-transform:none;letter-spacing:0;font-weight:500}'
  + '#pz2 .tpl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}'
  + '#pz2 .tpl button{font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:3px;border:1px solid var(--line);border-radius:12px;background:#FDFCF9;padding:9px 4px;font-size:11.5px;font-weight:600;color:var(--ink2);line-height:1.2;text-align:center}'
  + '#pz2 .tpl button span{font-size:20px}#pz2 .tpl button:hover{border-color:var(--brass2)}#pz2 .tpl button.on{border-color:var(--brass2);background:var(--brass-soft);color:var(--ink);box-shadow:inset 0 0 0 1px var(--brass2)}'
  + '#pz2 .tpl.big{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}#pz2 .tpl.big button{padding:16px 8px;font-size:13px;background:#fff}#pz2 .tpl.big button span{font-size:28px}'
  + '#pz2 .when{display:grid;grid-template-columns:48px minmax(0,1fr);gap:8px 10px;align-items:center}#pz2 .when>span{font-size:12.5px;color:var(--ink2);font-weight:600}'
  + '#pz2 .when select{padding:9px 8px}'
  + '#pz2 .durs{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px}#pz2 .durs>span{font-size:12.5px;color:var(--ink2);font-weight:600;width:48px}'
  + '#pz2 .durs button{border:1px solid var(--line);border-radius:99px;background:#fff;padding:5px 10px;font-size:12px;font-weight:600;color:var(--ink2)}#pz2 .durs button:hover{border-color:#CFC9BB}#pz2 .durs button.on{background:var(--ink);color:#fff;border-color:var(--ink)}'
  + '#pz2 .fit{border-radius:12px;padding:10px 12px;font-size:13px;margin-top:12px;line-height:1.45}#pz2 .fit b{font-weight:700}'
  + '#pz2 .fit.ok{background:var(--sage-soft);color:var(--sage)}#pz2 .fit.gap{background:var(--brass-soft);color:#6E4F1E}#pz2 .fit.bad{background:var(--rust-soft);color:#8A3523}'
  + '#pz2 .fit .fx{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#pz2 .fit .fx button{border:1px solid currentColor;background:#fff;border-radius:99px;padding:5px 11px;font-size:12px;font-weight:600;color:inherit;text-align:left}'
  + '#pz2 .fit small{display:block;margin-top:7px;opacity:.85;font-size:12px}'
  + '#pz2 .icos{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}#pz2 .icos button{width:32px;height:32px;border-radius:9px;border:1px solid var(--line);background:#fff;font-size:16px;padding:0}#pz2 .icos button.on{border-color:var(--brass2);background:var(--brass-soft);box-shadow:inset 0 0 0 1px var(--brass2)}'
  + '#pz2 .kseg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:10px}#pz2 .kseg button{border:1px solid var(--line);border-radius:11px;background:#fff;padding:9px 4px;font-size:12.5px;font-weight:600;color:var(--ink2)}#pz2 .kseg button.on{background:var(--ink);color:#fff;border-color:var(--ink)}'
  + '#pz2 .tk{border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:8px;background:#FDFCF9}#pz2 .tk.wb{border-color:#C9D9E7;background:#F3F8FC}'
  + '#pz2 .tkr{display:flex;gap:8px;align-items:center}#pz2 .tk select{margin-top:6px;padding:9px 10px}'
  + '#pz2 .pp{display:flex;align-items:center;gap:5px;flex:0 0 auto}#pz2 .pp input{width:60px!important;padding:10px 6px!important;text-align:center}#pz2 .pp span{font-size:11px;color:var(--mute);line-height:1.15;max-width:54px}'
  + '#pz2 .tkh{color:var(--mute);font-size:12px;margin-top:6px;line-height:1.4}'
  + '#pz2 .tadd{display:grid;grid-template-columns:1fr 1fr;gap:8px}#pz2 .tadd .btn{border-style:dashed;padding:10px 8px}#pz2 .tadd .btn:only-child{grid-column:1 / -1}#pz2 .tadd .wbb{color:var(--sky);border-color:#BBD3E6;background:#F6FAFD}'
  + '#pz2 .terr{color:var(--rust);font-weight:600;margin-top:12px}'
  + '#pz2 .tlc{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'
  + '#pz2 .tlc .bk{cursor:grab;touch-action:pan-y}#pz2 .tlc .bk .rz{position:absolute;left:30%;right:30%;bottom:1px;height:7px;cursor:ns-resize;border-radius:4px}#pz2 .tlc .bk .rz:after{content:"";position:absolute;left:50%;top:2px;width:22px;margin-left:-11px;height:3px;border-radius:2px;background:rgba(27,31,46,.22);opacity:0;transition:opacity .15s}#pz2 .tlc .bk:hover .rz:after{opacity:1}'
  + '#pz2 .tlc .bk.lift{transform:scale(1.03);box-shadow:0 8px 22px rgba(27,31,46,.18)}'
  + '#pz2 .tlc.dragging{cursor:grabbing}#pz2 .tlc.dragging .gp,#pz2 .tlc.dragging .gpt{opacity:0;pointer-events:none}#pz2 .tlc.dragging .bk{transition:top .12s ease,height .12s ease;cursor:grabbing}'
  + '#pz2 .tlc .bk.moved{border-color:var(--brass2);background:#FBF3E2}#pz2 .tlc .bk.drag{transition:none!important;z-index:9;box-shadow:0 10px 26px rgba(27,31,46,.22),0 0 0 2px var(--brass2);background:#fff}'
  + '#pz2 .tl .tlh{position:relative}#pz2 .tl .dtip{position:absolute;left:-4px;right:-2px;top:-4px;z-index:10;pointer-events:none;background:var(--ink);color:#fff;border-radius:10px;padding:7px 9px;font-size:11.5px;line-height:1.35;box-shadow:0 6px 18px rgba(0,0,0,.18)}#pz2 .tl .dtip b{font-weight:700}#pz2 .tl .dtip small{display:block;color:#E8D3A6;font-size:11px;margin-top:2px}'
  + '#pz2 .tlc .room{position:absolute;left:46px;right:4px;z-index:1;border:1.5px dashed #D8B878;border-radius:8px;background:repeating-linear-gradient(135deg,#FFFAEE 0 6px,#FDF3DC 6px 12px);color:#8A6326;font-size:11px;font-weight:700;align-items:center;justify-content:center;pointer-events:none}'
  + '#pz2 .tlc .gh[data-drag]{pointer-events:auto;cursor:grab;touch-action:pan-y;z-index:8}'
  + '#pz2 .tth .undo{border:1px solid var(--line);background:#fff;border-radius:99px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:600;color:var(--ink)}#pz2 .tth .undo:hover{border-color:var(--ink)}'
  + '#pz2 .how{display:flex;align-items:flex-start;gap:10px;width:100%;margin-top:8px;border:1px solid var(--line2);border-radius:12px;background:#fff;padding:9px 11px;text-align:left;font:inherit;color:var(--ink2);cursor:pointer}#pz2 .how:hover{border-color:#CFC9BB}#pz2 .how.on{border-color:var(--ink)}'
  + '#pz2 .how .hi,#pz2 .hows .hi{flex:0 0 26px;height:26px;border-radius:8px;background:var(--brass-soft);display:flex;align-items:center;justify-content:center;font-size:14px}'
  + '#pz2 .how .ht{flex:1;min-width:0;font-size:12.5px;line-height:1.45}#pz2 .how .ht>b{display:block;color:var(--ink);font-size:13px}#pz2 .how .ht b b,#pz2 .how .ht span b{display:inline;font-size:inherit}'
  + '#pz2 .how .hc{flex:0 0 auto;font-size:12px;font-weight:700;color:var(--brass);align-self:center}'
  + '#pz2 .hows{margin-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:6px}#pz2 .hows .hq{grid-column:1 / -1;font-size:12px;font-weight:700;color:var(--ink2);margin:2px 2px 0}'
  + '#pz2 .hows button{display:flex;gap:8px;align-items:flex-start;text-align:left;border:1px solid var(--line);border-radius:11px;background:#fff;padding:8px 9px;font:inherit;cursor:pointer}#pz2 .hows button:hover{border-color:var(--brass2)}#pz2 .hows button.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}#pz2 .hows button[disabled]{opacity:.45;cursor:not-allowed}'
  + '#pz2 .hows .ht{display:flex;flex-direction:column;min-width:0}#pz2 .hows .ht b{font-size:12.5px;color:var(--ink);font-weight:700}#pz2 .hows .ht span{font-size:11px;color:var(--mute);line-height:1.3;margin-top:1px}'
  + '#pz2 .tk.bl{border-color:#D9D1EC;background:#F8F6FD}#pz2 .tkn{flex:1;font-weight:700;font-size:14px;color:var(--ink);padding:4px 2px}'
  + '#pz2 .gms{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}#pz2 .gms button{display:flex;flex-direction:column;align-items:center;gap:1px;border:1px solid var(--line);border-radius:11px;background:#fff;padding:8px 3px;font:inherit;cursor:pointer;text-align:center}#pz2 .gms button span{font-size:17px}#pz2 .gms button b{font-size:11.5px;line-height:1.2;color:var(--ink)}#pz2 .gms button small{font-size:10px;color:var(--mute)}#pz2 .gms button.on{border-color:#7C6BB8;background:#EFEBFA;box-shadow:inset 0 0 0 1px #7C6BB8}#pz2 .gms button[disabled]{opacity:.45;cursor:not-allowed}'
  + '#pz2 .sn{margin-top:7px;border-radius:10px;background:#FFF3D6;border:1px solid #F0D49A;color:#6E4F1E;font-size:12.5px;font-weight:600;line-height:1.45;padding:8px 10px;animation:pzsn .25s ease}@keyframes pzsn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}#pz2 .sn.br{background:#F1EEFB;color:#4B3F7A}#pz2 .sn button{display:inline-block;margin:5px 0 0;border:1px solid currentColor;background:#fff;color:inherit;border-radius:99px;padding:4px 10px;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}#pz2 .sn.br button{margin-left:0;display:block}'
  + '#pz2 .schmiss{display:flex;align-items:center;gap:12px;border:1.5px dashed #D9D3C5;background:repeating-linear-gradient(135deg,#FAF8F2 0 8px,#F4F1E8 8px 16px);border-radius:14px;padding:12px 14px;margin:0 0 10px}#pz2 .schmiss .si{font-size:22px}#pz2 .schmiss>span:nth-child(2){flex:1;min-width:0}#pz2 .schmiss b{display:block;font-size:14px}#pz2 .schmiss small{display:block;color:var(--mute);font-size:12.5px;line-height:1.4;margin-top:2px}#pz2 .ttempty .schmiss{margin-bottom:16px}#pz2 .schmiss.early{border-color:#E7B8A8;background:#FDF3EF}'
  + '@media (max-width:599px){#pz2 .schmiss{flex-wrap:wrap}#pz2 .schmiss .btn{width:100%}}'
  + '#pz2 .tplh{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin:12px 2px 6px}#pz2 .tplh:first-child{margin-top:2px}#pz2 .tpl button small{display:block;font-size:10px;font-weight:600;color:var(--brass);margin-top:1px}'
  + '#pz2 .chips i.blc{background:#F1EEFB;border-color:#D9D1EC;color:#4B3F7A}'
  + '#pz2 .tadd{display:flex!important;flex-wrap:wrap}#pz2 .tadd .btn{flex:1 1 140px}#pz2 .tadd .blb{color:#4B3F7A;border-color:#D9D1EC;background:#F8F6FD}'
  + '@media (max-width:1199px){#pz2 .ttgrid.edon{grid-template-columns:minmax(0,1fr) 380px}#pz2 .ttgrid.edon .tl{display:none}}'
  + '@media (max-width:899px){#pz2 .ttgrid,#pz2 .ttgrid.edon{grid-template-columns:minmax(0,1fr)}#pz2 .ttgrid .tl{display:none}#pz2 .ttgrid .ted{order:-1}#pz2 .ted .card{position:static;max-height:none}#pz2 .tt .gaprow{flex-wrap:wrap}#pz2 .tt .gaprow .go{margin-left:26px}}'
  // phones and small tablets
  + '@media (max-width:899px){'
  +   '#pz2{grid-template-columns:minmax(0,1fr)}'
  +   '#pz2 .side{display:none}'
  +   '#pz2 .main{padding:0 14px 96px}'
  +   '#pz2 .mtop{display:flex;align-items:center;gap:10px;margin:0 -14px 18px;padding:14px 16px;background:var(--navy);color:#fff;position:sticky;top:0;z-index:5}'
  +   '#pz2 .mtop .mark{width:30px;height:30px;font-size:16px}'
  +   '#pz2 .mtop b{font-family:Fraunces,serif;font-weight:500;font-size:17px;flex:1}'
  +   '#pz2 .mtop button{border:1px solid rgba(255,255,255,.2);background:none;color:#fff;border-radius:10px;padding:7px 11px;font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:6px}'
  +   '#pz2 h1{font-size:28px}'
  +   '#pz2 .cols{grid-template-columns:minmax(0,1fr)}'
  +   '#pz2 .ptabs{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:6;background:#fff;border-top:1px solid var(--line);justify-content:space-around;padding:8px 4px calc(10px + env(safe-area-inset-bottom))}'
  +   '#pz2 .ptabs button{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;font-weight:600;color:var(--mute);background:none;border:0;position:relative;flex:1;padding:2px 0}'
  +   '#pz2 .ptabs button.on{color:var(--ink)}'
  +   '#pz2 .ptabs .ct{position:absolute;top:-6px;left:50%;margin-left:6px;background:var(--brass);color:#fff;border-radius:99px;font-size:10px;padding:0 5px}'
  +   '#pz2 .dtop{padding:14px 16px;gap:12px}#pz2 .dsec{padding:0 16px 12px}#pz2 .dfoot{padding:12px 16px}'
  +   '#pz2 .dbadge{width:48px;height:52px}#pz2 .dbadge b{font-size:21px}'
  +   '#pz2 .srow .seg{width:100%;display:grid;grid-auto-flow:column;grid-auto-columns:1fr}'
  +   '#pz2 .dfoot .btn.dark{width:100%}#pz2 .dfoot .sum{text-align:left}'
  +   '#pz2 .rw{grid-template-columns:30px minmax(0,1fr) 70px 70px}#pz2 .rw .d{display:none}'
  +   '#pz2 .shg{grid-template-columns:repeat(6,minmax(0,1fr))}'
  +   '#pz2 .tt .r{grid-template-columns:56px 12px minmax(0,1fr)}#pz2 .tt .r>div:last-child{grid-column:3}'
  +   '#pz2-toast{bottom:150px}'
  +   '#pz2 .live{position:static}'
  +   '#pz2 .livebar{display:flex;align-items:center;gap:10px;position:fixed;left:10px;right:10px;bottom:76px;z-index:6;background:var(--navy);color:#fff;border-radius:16px;padding:10px 16px;box-shadow:0 14px 30px rgba(0,0,0,.25);font-size:13px}'
  +   '#pz2 .livebar b{font-family:Fraunces,serif;font-weight:500;font-size:24px;color:var(--brass2)}'
  +   '#pz2 .livebar small{margin-left:auto;color:#A9A8B0;font-size:12px}'
  +   '#pz2 .main{padding-bottom:160px}'
  +   '#pz2 .day .dtop .tag{display:none}'
  +   '#pz2 .tile{padding:12px 14px;gap:12px}#pz2 .tile .tag{display:none}#pz2 .tile .tx b{font-size:17px}'
  +   '#pz2 .edcols{grid-template-columns:minmax(0,1fr)!important}#pz2 .edcols>div:last-child{order:-1}#pz2 .edcols .card[style*=sticky]{position:static!important}'
  + '}'
  // the PIN screen
  + '#ns-pinprompt.pz2-pin{background:#151A2C!important}'
  + '#ns-pinprompt.pz2-pin .ns-card{background:transparent!important;box-shadow:none!important;border:0!important;color:#EDEAE2;text-align:center;max-width:360px;margin:0 auto}'
  + '#ns-pinprompt.pz2-pin h2{font-family:Fraunces,Georgia,serif!important;font-weight:500!important;font-size:30px!important;color:#fff!important;margin:14px 0 4px!important}'
  + '#ns-pinprompt.pz2-pin .ns-sub{color:#A9A8B0!important}'
  + '#ns-pinprompt.pz2-pin .pzmark{width:54px;height:54px;border-radius:16px;border:1.5px solid #C79A4E;display:flex;align-items:center;justify-content:center;font-family:Fraunces,Georgia,serif;font-size:26px;color:#C79A4E;margin:0 auto}'
  + '#ns-pinprompt.pz2-pin #ns-pinprompt-input{background:transparent!important;border:0!important;color:#C79A4E!important;font-size:30px!important;letter-spacing:.6em!important;text-align:center;-webkit-text-security:disc;box-shadow:none!important;outline:none}'
  + '#ns-pinprompt.pz2-pin .pzpad{display:grid;grid-template-columns:repeat(3,72px);gap:14px 24px;justify-content:center;margin:18px 0 6px}'
  + '#ns-pinprompt.pz2-pin .pzpad button{width:72px;height:72px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:transparent;color:#fff;font-family:Fraunces,Georgia,serif;font-size:28px;cursor:pointer}'
  + '#ns-pinprompt.pz2-pin .pzpad button:active{background:rgba(199,154,78,.25)}'
  + '#ns-pinprompt.pz2-pin .pzpad button.n{border:0;font-family:Inter,system-ui,sans-serif;font-size:14px;color:#A9A8B0}'
  + '#ns-pinprompt.pz2-pin #ns-pinprompt-ok{display:none!important}'
  + '#ns-pinprompt.pz2-pin.fg .ns-card>*:not(#pz2-fg):not(.pzmark){display:none!important}'
  + '#ns-pinprompt.pz2-pin #pz2-fg{text-align:left;font-family:Inter,system-ui,sans-serif}'
  + '#ns-pinprompt.pz2-pin #pz2-fg h2{margin:16px 0 6px!important;font-size:26px!important;text-align:center}'
  + '#ns-pinprompt.pz2-pin #pz2-fg .ns-sub{text-align:center;color:#A9A8B0!important;line-height:1.5}'
  + '#ns-pinprompt.pz2-pin #pz2-fg .fgl{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9B9AA3;font-weight:600;margin:16px 0 6px}'
  + '#ns-pinprompt.pz2-pin #pz2-fg .fgv{color:#fff;font-weight:600}'
  + '#ns-pinprompt.pz2-pin #pz2-fg input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.06)!important;border:1px solid rgba(255,255,255,.2)!important;color:#fff!important;border-radius:12px!important;padding:12px!important;font-size:16px!important;box-shadow:none!important}'
  + '#ns-pinprompt.pz2-pin #pz2-fg .fgb{display:block;width:100%;margin-top:18px;background:#C79A4E!important;color:#151A2C!important;border:0;border-radius:12px;padding:13px;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}'
  + '#ns-pinprompt.pz2-pin #pz2-fg .fgl2{display:block;width:100%;margin-top:12px;background:none!important;border:0!important;color:#C7C5CF!important;font:500 13.5px Inter,system-ui,sans-serif;cursor:pointer;padding:6px;box-shadow:none!important}'
  + '#ns-pinprompt.pz2-pin #pz2-fg .fgm{margin-top:12px;background:rgba(176,80,58,.25);color:#FFD9CF;border-radius:10px;padding:10px 12px;font-size:13.5px}'
  + '#ns-pinprompt.pz2-pin #pz2-fg .fgm.ok{background:rgba(60,116,87,.3);color:#D6F0DF}'
  + '#ns-pinprompt.pz2-pin #ns-pinprompt-cancel{background:transparent!important;color:#A9A8B0!important;border:1px solid rgba(255,255,255,.16)!important}';

  function addStyles(){
    if($('pz2-style')) return;
    var st = document.createElement('style'); st.id = 'pz2-style'; st.textContent = CSS; document.head.appendChild(st);
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&family=Inter:wght@400;500;600;700&display=swap';
    document.head.appendChild(l);
  }

  // ---- the shell: side menu, phone bar, page ----------------------------------------------------
  var PAGES = [['today','Today'],['progress','Progress'],['timetable','Timetable'],['rewards','Rewards']];
  function counts(){
    // days before today (today is still going), kindness on days not waiting, tasks left for later
    var n = 0, on = {}, t = today();
    try{ R().pending().forEach(function(d){ on[d.date] = 1; if(d.date < t) n++; }); }catch(e){}
    n += kRows().filter(function(r){ return r.status === 'done' && !on[r.week] && !/^little:/.test(r.mission || ''); }).length;
    try{ n += R().carried().length; }catch(e){}
    return n;
  }
  function avatar(){
    var src = $('hdr-avatar'); if(!src) return '⭐';
    var img = src.querySelector('img'); return img ? '<img src="' + esc(img.getAttribute('src')) + '" alt="">' : esc((src.textContent || '⭐').trim() || '⭐');
  }
  function shell(){
    var n = counts();
    var nav = function(k, lab){ return '<button class="nv' + (PZ.page === k ? ' on' : '') + '" data-pz="go" data-p="' + k + '">' + I(k) + lab + (k === 'today' && n ? '<span class="ct">' + n + '</span>' : '') + '</button>'; };
    var h = '<aside class="side"><div class="brand"><div class="mark">★</div><div><b>' + esc((window.APP_NAME || 'Alchemy')) + '</b><span>Parent Zone</span></div></div>'
      + '<div class="kid"><div class="av">' + avatar() + '</div><div><b>' + esc(child()) + '</b><span>' + esc(window.niyamChildClass || '') + '</span></div></div>'
      + '<div class="navl">Every day</div>' + nav('today', 'Today') + '<div class="navl">Now and then</div>'
      + PAGES.slice(1).map(function(p){ return nav(p[0], p[1]); }).join('')
      + '<div class="grow"></div>' + nav('settings', 'Settings')
      + '<button class="back" data-pz="leave">' + I('lock') + 'Lock &amp; back to ' + esc(first()) + '</button></aside>';
    h += '<main class="main"><div class="mtop"><div class="mark">★</div><b>Parent Zone</b><button data-pz="leave">' + I('lock', 'width:14px;height:14px') + 'Back to ' + esc(first()) + '</button></div><div id="pz2-page"></div></main>';
    h += '<nav class="ptabs">' + PAGES.concat([['settings','Settings']]).map(function(p){
      return '<button class="' + (PZ.page === p[0] ? 'on' : '') + '" data-pz="go" data-p="' + p[0] + '">' + I(p[0]) + p[1] + (p[0] === 'today' && n ? '<span class="ct">' + n + '</span>' : '') + '</button>'; }).join('') + '</nav>';
    return h;
  }
  function render(){
    var root = $('pz2'); if(!root) return;
    var y = $('ns-parent-zone') ? $('ns-parent-zone').scrollTop : 0;
    // keep the block form where it was (it scrolls by itself), unless a different block was opened
    var fc = root.querySelector('.ted .card'), fy = fc ? fc.scrollTop : 0, fid = PZ._formId, wy = window.scrollY;
    PZ._formId = PZ.tdraft ? PZ.tdraft.id : null;
    root.innerHTML = shell();
    var page = { today:pageToday, progress:pageProgress, timetable:pageTimetable, rewards:pageRewards, settings:pageSettings }[PZ.page] || pageToday;
    try{ $('pz2-page').innerHTML = page(); }
    catch(e){ console.error('[parent zone] ' + PZ.page + ':', e); $('pz2-page').innerHTML = '<div class="card">Something went wrong drawing this page. Please go back and open the Parent Zone again.</div>'; }
    if($('ns-parent-zone')) $('ns-parent-zone').scrollTop = y;
    if(PZ._formId && PZ._formId === fid){ var fc2 = root.querySelector('.ted .card'); if(fc2) fc2.scrollTop = fy; if(window.scrollY !== wy) window.scrollTo(0, wy); }
  }
  function go(p){ PZ.page = p; try{ sessionStorage.setItem('pz2-page', p); }catch(e){} render(); if($('ns-parent-zone')) $('ns-parent-zone').scrollTop = 0; }

  // ======================================================================================
  // TODAY
  // ======================================================================================
  function kindFor(date){ return kRows().filter(function(r){ return r.week === date && r.status === 'done' && !/^little:/.test(r.mission || ''); })[0] || null; }
  function kindAct(r){ try{ return (NK().findAct && NK().findAct(r.mission)) || null; }catch(e){ return null; } }
  function kindScale(r){ try{ return NK().scaleFor(r.mission); }catch(e){ return [5, 10, 15, 20]; } }
  function brainLine(d){
    var parts = [['Maths', 'savedMathsPts'], ['Logic', 'savedLogicPts'], ['Sudoku', 'savedSudokuPts'], ['Riddles', 'savedRiddlePts'], ['All-four bonus', 'savedWorksheetPts']]
      .filter(function(x){ return num(d[x[1]]) > 0; }).map(function(x){ return x[0] + ' +' + num(d[x[1]]); });
    return parts.join(' · ');
  }
  function brainCount(d){ return ['savedMathsPts', 'savedLogicPts', 'savedSudokuPts', 'savedRiddlePts'].filter(function(k){ return num(d[k]) > 0; }).length; }
  function tickRows(m){ var out = []; m.blocks.forEach(function(B){ B.rows.forEach(function(r){ if(!r.parent && !r.info) out.push(r); }); }); return out; }
  function wordsOfDay(m){ var w = m.wrote.find(function(x){ return x.title === 'New words'; }); return w ? w.text.split(' · ').filter(Boolean) : []; }
  function meaningOf(word){
    try{ var W = (typeof wbWords !== 'undefined' && Array.isArray(wbWords)) ? wbWords : [];
      var f = W.find(function(x){ return String(x.word || x.w || '').toLowerCase() === String(word).toLowerCase(); });
      return f ? { m:f.meaning || f.m || '', e:f.example || f.sentence || f.e || '' } : null; }catch(e){ return null; }
  }
  // the kindness score this parent usually gives (last 2 weeks), snapped to the day's scale
  function kindUsual(kr){
    if(!kr) return undefined;
    var from = addDays(today(), -14), got = kRows().filter(function(r){ return r.status === 'confirmed' && r.week >= from && num(r.pts) > 0 && !/^little:/.test(r.mission || ''); }).map(function(r){ return num(r.pts); });
    if(!got.length) return undefined;
    var avg = got.reduce(function(a, v){ return a + v; }, 0) / got.length, best;
    kindScale(kr).forEach(function(v){ if(best === undefined || Math.abs(v - avg) < Math.abs(best - avg) || (Math.abs(v - avg) === Math.abs(best - avg) && v > best)) best = v; });
    return best;
  }
  // what "Approve all with your usual scores" would do for each day waiting (not today)
  function usualAll(){
    var t = today(), out = { days:[], pts:0, left:0, filled:0 };
    try{ R().pending().forEach(function(d){
      if(d.date >= t) return;
      var C = dayCalc(d), U = R().usual ? R().usual(d) : { awards:{}, extra:0, left:C.toScore }, kv;
      if(C.kr && C.kv === undefined){ kv = kindUsual(C.kr); if(kv === undefined) U.left++; }
      var nFill = Object.keys(U.awards).length + (kv !== undefined ? 1 : 0);
      out.days.push({ d:d, awards:U.awards, kr:C.kr, kv:kv });
      out.pts += C.total + U.extra + (kv || 0); out.left += U.left; out.filled += nFill;
    }); }catch(e){ console.warn('[parent zone] usual:', e); }
    return out;
  }
  function usualBar(UA){
    var n = UA.days.length;
    return '<div class="usual"><div class="k">' + I('tick') + '</div><div class="tx"><b>' + (n === 1 ? 'Approve this day' : 'Busy week? Approve all ' + n + ' days') + ' with your usual scores</b>'
      + '<span>' + (UA.filled ? 'Each task you score gets what you usually give it (your average over the last 2 weeks). ' : 'Every tick is banked as it is. ')
      + (UA.left ? 'Anything without a usual score waits under “Still to score”. ' : '') + 'You can open any day first to change it.</span></div>'
      + '<button class="btn dark" data-pz="usual"' + (PZ.busy ? ' disabled' : '') + '>Approve · about ' + fmtN(UA.pts) + ' points</button></div>';
  }
  function dayCalc(d){
    var m = R().model(d), E = m.E, kr = kindFor(d.date), kv = kr ? PZ.kind[kr.id] : undefined;
    var kpts = (typeof kv === 'number') ? kv : 0, bonus = R().gradeBonus(d.date, E.grade);
    var toScore = m.parents.filter(function(r){ return r.award === undefined; }).length + (kr && kv === undefined ? 1 : 0);
    var adj = R().adjustSum ? R().adjustSum(E.adjust) : 0;
    return { m:m, E:E, kr:kr, kv:kv, kpts:kpts, bonus:bonus, adj:adj, total:m.pts + bonus + kpts + adj, toScore:toScore };
  }
  function segHtml(vals, on, act, date, id, labels){
    return '<div class="seg">' + vals.map(function(v, i){
      return '<button class="' + (v === on ? 'on' : '') + (v === 'redo' ? ' no' : '') + '" data-pz="' + act + '" data-date="' + esc(date) + '" data-id="' + esc(id) + '" data-v="' + v + '"'
        + (labels && labels[i] ? ' title="' + esc(labels[i]) + '"' : '') + '>' + (v === 'redo' ? 'Not done' : v) + '</button>'; }).join('') + '</div>';
  }
  function dayCard(d, late){
    var C = dayCalc(d), m = C.m, E = C.E, x = dObj(d.date), open = !!PZ.open[d.date], isToday = d.date === today();
    var ticks = tickRows(m), done = ticks.filter(function(r){ return r.done; }).length, words = wordsOfDay(m), bc = brainCount(d);
    var facts = [done + ' of ' + ticks.length + ' tasks ticked'];
    if(bc) facts.push('Brain Lab ' + bc + ' of 4'); if(words.length) facts.push(plural(words.length, 'new word', 'new words'));
    var waitDays = Math.round((dObj(today()) - x) / 86400000);
    var autoIn = (R().autoAfter || 3) - waitDays, autoTxt = d.parentReopened ? '' : autoIn <= 0 ? ' · approves itself shortly' : autoIn === 1 ? ' · approves itself tomorrow' : '';
    var tag = late ? '<span class="tag t-rust">Waiting ' + plural(waitDays, 'day', 'days') + '</span>'
            : C.toScore ? '<span class="tag t-brass">' + C.toScore + ' to score</span>' : '<span class="tag t-mute">Ready to approve</span>';
    var badge = '<div class="dbadge"><b>' + x.getDate() + '</b><span>' + MONTHS[x.getMonth()].slice(0, 3) + '</span></div>';
    var title = WD[x.getDay()] + ', ' + x.getDate() + ' ' + MONTHS[x.getMonth()];
    if(!PZ.exp[d.date]){
      return '<button class="tile wait' + (late ? ' late' : '') + '" data-pz="exp" data-date="' + d.date + '">' + badge
        + '<span class="tx"><b>' + title + '</b><span' + (late ? ' style="color:var(--rust)"' : '') + '>' + (isToday ? 'Today · still going · ' : '') + (late ? 'Awaiting approval for ' + plural(waitDays, 'day', 'days') : 'Awaiting approval') + autoTxt + ' · ' + fmtN(C.total) + ' points accrued</span></span>'
        + (late ? '' : tag) + '<span class="chev">' + I('down') + '</span></button>';
    }
    var h = '<div class="day wait' + (late ? ' late' : '') + '"><button class="dtop" data-pz="exp" data-date="' + d.date + '">' + badge
      + '<span class="tx"><b>' + title + (isToday ? ' <span style="font-family:Inter;font-size:13px;color:var(--mute);font-weight:500">· today, still going</span>' : '') + '</b><span>' + facts.join(' · ') + '</span></span>' + tag + '<span class="chev">' + I('up') + '</span></button>';

    // the parent's score
    var rows = '';
    m.parents.forEach(function(r){
      var sub = r.child ? first() + ' ticked it' : 'Not ticked by ' + first();
      if(r.kind === 'shloka'){ var sh = R().shloka(d); sub = (sh.name ? 'Learning ' + sh.name + '. ' : '') + (r.a && r.a.levels ? 'Choosing Mastered also marks it as mastered in the Geeta tab.' : 'Full marks also marks the shloka as mastered.'); }
      if(r.kind === 'gurbani'){ var gi = R().gurbani ? R().gurbani() : { name:'' }; sub = (gi.name ? 'Learning ' + gi.name + '. ' : '') + (gi.ready ? first() + ' is ready to recite. ' : '') + (r.a && r.a.levels ? 'Choosing Mastered also marks the step mastered on the Gurbani page.' : 'Full marks also marks the step mastered.'); }
      if(r.kind === 'creative' && d.creativeChosen) sub = 'Chose: ' + d.creativeChosen;
      if(r.a && r.a.note && r.kind === 'award') sub += ' · ' + r.a.note;
      var ch = R().chips(r.kind, r.max, r.a && r.a.levels);
      rows += '<div class="srow"><div class="nm">' + esc(r.name) + '<small>' + esc(sub) + '</small></div>'
        + segHtml(ch.map(function(c){ return c.v; }), r.award, 'award', d.date, r.id, ch.map(function(c){ return c.label; })) + '</div>';
    });
    if(C.kr){
      var a = kindAct(C.kr) || { title:'Act of Kindness' };
      rows += '<div class="srow"><div class="nm">Act of Kindness<small>“' + esc(a.title) + '”</small></div>' + segHtml(kindScale(C.kr).concat(['redo']), C.kv, 'kind', d.date, C.kr.id) + '</div>';
    }
    var run = R().aRunBefore(d.date);
    var gradeRow = '<div class="srow"><div class="nm">Grade for the day<small>Optional · ' + (C.bonus ? 'this A completes 5 in a row: +100 bonus' : (run % 5) + ' A’s in a row · 5 in a row earn +100') + '</small></div>'
      + '<div class="gch">' + ['A', 'B', 'C', 'D'].map(function(g){ return '<button class="' + (E.grade === g ? 'on' : '') + '" data-pz="grade" data-date="' + d.date + '" data-g="' + g + '">' + g + '</button>'; }).join('') + '</div></div>';
    h += '<div class="dsec">' + (rows ? '<div class="lab"><span>Parent’s score</span><small>only you can judge these</small></div>' + rows : '') + adjBlock(d.date, E.adjust || [], false)
      + (open ? '' : gradeRow) + '</div>';

    if(open){
      // what the child wrote
      var wrote = '';
      if(words.length) wrote += '<div class="words">' + words.map(function(w){ var mm = meaningOf(w) || {};
        return '<div class="word"><b>' + esc(w) + '</b>' + (mm.m ? '<div>' + esc(mm.m) + '</div>' : '') + (mm.e ? '<i>“' + esc(mm.e) + '”</i>' : '') + '</div>'; }).join('') + '</div>';
      m.wrote.filter(function(w){ return w.title !== 'New words'; }).forEach(function(w){ wrote += '<div style="font-weight:600;margin-top:6px">' + esc(w.title) + '</div><div class="quote">' + esc(w.text) + '</div>'; });
      var sh2 = R().shloka(d); if(sh2.reflect.length > 2) wrote += '<div style="font-weight:600;margin-top:6px">Geeta — how ' + esc(first()) + ' will use it</div><div class="quote">' + esc(sh2.reflect) + '</div>';
      var bl = brainLine(d); if(bl) wrote += '<div style="color:var(--ink2);font-size:13px;padding:6px 0 4px"><b style="color:var(--ink)">Brain Lab:</b> ' + esc(bl) + '</div>';
      if(wrote) h += '<div class="dsec"><div class="lab"><span>What ' + esc(first()) + ' wrote</span></div>' + wrote + '</div>';
      // the ticks
      var tk = '';
      m.blocks.forEach(function(B){
        var rs = B.rows.filter(function(r){ return !r.parent && !r.info; }); if(!rs.length) return;
        var dn = rs.filter(function(r){ return r.done; }).length;
        tk += '<div class="blk"><span>' + esc(B.b.name || '') + '</span><span>' + (dn === rs.length ? '✓ ' : '') + dn + ' of ' + rs.length + '</span></div>';
        rs.forEach(function(r){
          var sub = r.detail || '', can = r.child || r.can === 'toggle', mark = r.done ? I('tick') : '';
          if(r.by) sub = (sub ? sub + ' · ' : '') + r.by;
          if(r.fixed) sub = (sub ? sub + ' · ' : '') + 'scored by Brain Lab';
          var inner = '<span class="box' + (r.done ? ' on' : '') + '">' + mark + '</span><span class="nm">' + esc(r.name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="p">' + (r.done ? '+' + r.pts : (r.max ? r.max : '')) + '</span>';
          tk += can && !r.fixed ? '<button class="task' + (r.done ? '' : ' off') + '" data-pz="tick" data-date="' + d.date + '" data-id="' + esc(r.id) + '">' + inner + '</button>'
                                : '<div class="task' + (r.done ? '' : ' off') + '">' + inner + '</div>';
        });
      });
      m.extra.forEach(function(x2){ tk += '<div class="task"><span class="box on">' + I('tick') + '</span><span class="nm">' + esc(x2.name) + '</span><span class="p">+' + x2.pts + '</span></div>'; });
      if(tk) h += '<div class="dsec"><div class="lab"><span>' + esc(first()) + '’s ticks</span><small>tap a task to change it</small></div>' + tk + '</div>';
      var note = E.note === null ? (d.parentComment || '') : E.note;
      h += '<div class="dsec"><div class="lab"><span>Grade &amp; a note</span><small>both optional</small></div>' + gradeRow
        + '<textarea data-pz-note="' + d.date + '" placeholder="A note for ' + esc(first()) + ' — it appears on their Today page">' + esc(note) + '</textarea></div>';
    }
    h += receiptWaiting(d);
    var sum = m.need ? 'Anything you don’t score waits for later' : '';
    h += '<div class="dfoot"><button class="lnk" data-pz="open" data-date="' + d.date + '">' + I(open ? 'up' : 'down') + (open ? 'Show less' : 'See the full day') + '</button>'
      + '<span class="sum">' + esc(sum) + '</span>'
      + '<button class="btn dark" data-pz="approve" data-date="' + d.date + '"' + (PZ.busy ? ' disabled' : '') + '>' + I('tick') + 'Approve · ' + fmtN(C.total) + ' points</button></div></div>';
    return h;
  }
  // ---- Bonus or deduction: for anything outside the timetable ----
  var ADJ_WHY = { '1':['Helped without being asked','Extra reading','Kind to a sibling or friend','Great effort at school','Tidied up on their own'],
                  '-1':['Rude or unkind words','Too much screen time','Did not keep a promise','Fought with a sibling','Did not tell the truth'] };
  function adjBlock(date, list, approved){
    var F = PZ.adj && PZ.adj.date === date ? PZ.adj : null, nm = esc(first());
    var h = '<div class="adj"><div class="lab"><span>Bonus or deduction</span><small>for anything outside the timetable</small></div>';
    list.forEach(function(x, i){
      var v = num(x.pts);
      h += '<div class="adji ' + (v >= 0 ? 'plus' : 'minus') + '"><b>' + (v >= 0 ? '+' : '−') + Math.abs(v) + '</b><span>' + (v >= 0 ? 'Bonus' : 'Deducted') + ' · ' + esc(x.reason || '') + '</span>'
        + '<button data-pz="adjdel" data-date="' + date + '" data-i="' + i + '" data-ap="' + (approved ? 1 : 0) + '" title="Remove" aria-label="Remove">' + I('x', 'width:14px;height:14px') + '</button></div>';
    });
    if(!F){
      return h + '<div class="adjbs"><button class="adjb plus" data-pz="adjopen" data-date="' + date + '" data-s="1">' + I('plus', 'width:16px;height:16px') + 'Give a bonus</button>'
        + '<button class="adjb minus" data-pz="adjopen" data-date="' + date + '" data-s="-1"><span style="font-size:18px;line-height:1">−</span>Deduct points</button></div></div>';
    }
    var plus = F.s === 1, amts = [5, 10, 20, 50];
    var tell = plus
      ? (approved ? 'These points go to ' + nm + '’s Star Bank straight away.' : 'These points are added to this day and reach ' + nm + '’s Star Bank when you approve.') + ' ' + nm + ' sees your reason, so they know exactly what they did well.'
      : (approved ? 'These points are taken from ' + nm + '’s Star Bank straight away.' : 'These points come off this day’s total when you approve. If the day has fewer points, the rest comes from the Star Bank.') + ' ' + nm + ' sees your reason, so keep it calm and clear, and say how to make it right.';
    h += '<div class="adjf ' + (plus ? 'plus' : 'minus') + '"><div class="adjh">' + (plus ? '🌟 Give ' + nm + ' a bonus' : '⚖️ Deduct points') + '</div>'
      + '<div class="fl" style="margin-top:8px">How many points</div><div class="adjamt">' + amts.map(function(a){ return '<button class="' + (F.amt === a ? 'on' : '') + '" data-pz="adjamt" data-v="' + a + '">' + (plus ? '+' : '−') + a + '</button>'; }).join('')
      + '<input type="number" id="pz2-adj-amt" min="1" max="100" placeholder="other" value="' + (F.amt && amts.indexOf(F.amt) < 0 ? F.amt : '') + '"></div>'
      + '<div class="fl">Reason <span style="text-transform:none;letter-spacing:0;font-weight:500">· ' + nm + ' will see this</span></div>'
      + '<input type="text" id="pz2-adj-why" maxlength="120" placeholder="' + (plus ? 'e.g. Helped Dadi carry the shopping' : 'e.g. Was rude to a younger cousin') + '" value="' + esc(F.why || '') + '">'
      + '<div class="adjwhy">' + ADJ_WHY[String(F.s)].map(function(w){ return '<button data-pz="adjwhy" data-v="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') + '</div>'
      + '<div class="adjtell">' + tell + '</div>'
      + (F.err ? '<div class="adjerr">' + esc(F.err) + '</div>' : '')
      + '<div style="display:flex;gap:10px;margin-top:12px"><button class="btn ' + (plus ? 'dark' : 'red') + '" data-pz="adjadd" data-date="' + date + '" data-ap="' + (approved ? 1 : 0) + '"' + (PZ.busy ? ' disabled' : '') + '>'
      + (plus ? 'Add bonus' : 'Deduct') + (F.amt ? ' · ' + (plus ? '+' : '−') + F.amt : '') + '</button><button class="btn" data-pz="adjclose">Cancel</button></div></div>';
    return h + '</div>';
  }
  function adjRead(){ var F = PZ.adj; if(!F) return; var a = $('pz2-adj-amt'), w = $('pz2-adj-why'); if(a && a.value !== '') F.amt = num(a.value); if(w) F.why = w.value; }

  function carriedCard(c){
    var key = c.date + '|' + c.it.id, sel = PZ.carry[key], ch = R().chips(c.it.kind, num(c.it.max), c.it.levels);
    return '<div class="srow"><div class="nm">' + esc(c.it.name) + '<small>Left for later · ' + shortDay(c.date) + (c.it.info ? ' · ' + esc(c.it.info) : '') + '</small></div>'
      + '<div class="seg">' + ch.map(function(x){ return '<button class="' + (sel === x.v ? 'on' : '') + '" data-pz="carry" data-k="' + esc(key) + '" data-v="' + x.v + '" title="' + esc(x.label) + '">' + x.v + '</button>'; }).join('') + '</div>'
      + '<button class="btn sm dark" data-pz="csave" data-k="' + esc(key) + '"' + (sel === undefined || PZ.busy ? ' disabled' : '') + '>Save</button></div>';
  }
  function kindCard(r){
    var a = kindAct(r) || { title:'Act of Kindness' }, kv = PZ.kind[r.id];
    return '<div class="srow"><div class="nm">“' + esc(a.title) + '”<small>Act of Kindness · ' + shortDay(r.week) + '</small></div>' + segHtml(kindScale(r).concat(['redo']), kv, 'kind', r.week, r.id)
      + '<button class="btn sm dark" data-pz="ksave" data-id="' + esc(r.id) + '"' + (kv === undefined || PZ.busy ? ' disabled' : '') + '>Give</button></div>';
  }

  // ---- the live counter: what the child ticked, what the parent changed, what goes to the bank ----
  function focusDay(){
    var pend = []; try{ pend = R().pending(); }catch(e){}
    var f = PZ.focus && PZ.exp[PZ.focus] ? pend.find(function(d){ return d.date === PZ.focus; }) : null;
    if(!f) f = pend.slice().reverse().find(function(d){ return PZ.exp[d.date]; }) || null;
    return f;
  }
  function liveNums(d){
    var C = dayCalc(d), E = C.E, u = E.undone, dn = E.done;
    E.undone = {}; E.done = {};
    var base; try{ base = R().model(d); } finally { E.undone = u; E.done = dn; }
    var plus = 0, minus = 0; (C.E.adjust || []).forEach(function(x){ var v = num(x.pts); if(v > 0) plus += v; else minus += v; });
    return { C:C, child:base.tt, changed:C.m.tt - base.tt, brain:C.m.brain, parent:C.m.awards, kind:C.kpts, bonus:C.bonus, plus:plus, minus:minus, total:C.total };
  }
  // (17 Nov 2026) The points as a simple sum, the same everywhere: on a waiting day before
  // approving, and on an approved day afterwards. Kindness is banked on its own, so it is
  // shown as its own line and counted in the total.
  function rLine(lab, v, sub, cls){
    return '<div class="rl' + (cls ? ' ' + cls : '') + '"><span>' + lab + (sub ? '<small>' + sub + '</small>' : '') + '</span><b>' + (v < 0 ? '−' : '+') + fmtN(Math.abs(v)) + '</b></div>';
  }
  function receiptWaiting(d){
    var L = liveNums(d), nm = esc(first()), h = '<div class="rcpt"><div class="rh">How the ' + fmtN(L.total) + ' points add up</div>';
    h += rLine('Tasks ' + nm + ' ticked', L.child);
    if(L.changed) h += rLine(L.changed < 0 ? 'Ticks you removed' : 'Ticks you added', L.changed, '', L.changed < 0 ? 'neg' : 'pos');
    if(L.brain) h += rLine('Brain Lab', L.brain);
    if(L.C.m.parents.length) h += rLine('Your scores', L.parent, L.C.m.parents.some(function(r){ return r.award === undefined; }) ? 'anything you leave unscored can be scored later' : '', L.parent ? 'pos' : '');
    if(L.C.kr) h += rLine('Act of Kindness', L.kind, L.C.kv === undefined ? 'choose a score above' : L.C.kv === 'redo' ? 'sent back to try again' : '', L.kind ? 'pos' : '');
    if(L.bonus) h += rLine('5 A’s in a row bonus', L.bonus, '', 'pos');
    if(L.plus) h += rLine('Your bonus', L.plus, '', 'pos');
    if(L.minus) h += rLine('Your deduction', L.minus, '', 'neg');
    return h + '<div class="rt"><span>Goes to the Star Bank</span><b>' + fmtN(L.total) + '</b></div></div>';
  }
  function kindDone(date){ return kRows().find(function(r){ return r.week === date && r.status === 'confirmed' && !/^little:/.test(r.mission || ''); }) || null; }
  function receiptApproved(d){
    var rv = {}; try{ rv = JSON.parse(d.reviewJSON || '{}') || {}; }catch(e){}
    var kr = kindDone(d.date), kp = kr ? num(kr.pts) : 0, dp = num(d.pts), nm = esc(first());
    var h = '<div class="rcpt"><div class="rh">How the ' + fmtN(dp + kp) + ' points add up</div>';
    if(rv.tt !== undefined){
      var aw = 0; Object.keys(rv.awards || {}).forEach(function(k){ aw += num(rv.awards[k]); });
      var adj = (Array.isArray(rv.adjust) ? rv.adjust : []), sum = num(rv.tt) + num(rv.brain) + aw + num(rv.bonus);
      h += rLine('Tasks ' + nm + ' ticked', num(rv.tt), (rv.undone || []).length || (rv.done || []).length ? 'after your changes' : '');
      if(num(rv.brain)) h += rLine('Brain Lab', num(rv.brain));
      if(aw || Object.keys(rv.awards || {}).length) h += rLine('Your scores', aw, '', aw ? 'pos' : '');
      if(num(rv.bonus)) h += rLine('5 A’s in a row bonus', num(rv.bonus), '', 'pos');
      adj.forEach(function(x){ var v = num(x.pts); sum += v; h += rLine(v < 0 ? 'Your deduction' : 'Your bonus', v, esc(x.reason || ''), v < 0 ? 'neg' : 'pos'); });
      if(dp !== sum) h += rLine('Other changes', dp - sum, 'made before this summary was kept');
    } else {
      h += rLine('The day’s points', dp);
    }
    if(kr){ var a = kindAct(kr) || { title:'Act of Kindness' }; h += rLine('Act of Kindness', kp, '“' + esc(a.title) + '”', kp ? 'pos' : ''); }
    return h + '<div class="rt"><span>In the Star Bank</span><b>' + fmtN(dp + kp) + '</b></div></div>';
  }
  function liveCard(){
    var d = focusDay(), b = bank(), pend = []; try{ pend = R().pending(); }catch(e){}
    if(!d){
      if(!pend.length) return '';
      var all = pend.reduce(function(a, x){ return a + dayCalc(x).total; }, 0);
      return '<div class="card live"><div class="eyebrow">Points summary</div><div style="display:flex;align-items:flex-end;gap:12px;margin-top:8px"><div class="big">' + fmtN(all) + '</div><div style="padding-bottom:6px;font-weight:600">points awaiting approval<div style="font-weight:400;color:var(--mute);font-size:13px">across ' + plural(pend.length, 'day', 'days') + '</div></div></div>'
        + '<div class="bankline"><div><span>Current Star Bank balance</span><b>' + fmtN(b) + ' ★</b></div><div><span>Balance once all are approved</span><b>' + fmtN(b + all) + ' ★</b></div></div>'
        + '<div style="color:var(--mute);font-size:12.5px;margin-top:10px">Open a day to review it. This summary updates as you assess each item.</div></div>';
    }
    var L = liveNums(d), x = dObj(d.date);
    var ln = function(lab, v, cls){ return '<div class="ln' + (cls ? ' ' + cls : '') + '"><span>' + lab + '</span><b>' + (v > 0 ? '+' : v < 0 ? '−' : '') + fmtN(Math.abs(v)) + '</b></div>'; };
    var h = '<div class="card live on"><div class="eyebrow">Points summary · ' + WD[x.getDay()] + ' ' + x.getDate() + ' ' + MONTHS[x.getMonth()].slice(0, 3) + '</div>'
      + ln('Tasks completed by ' + esc(first()), L.child)
      + (L.changed ? ln(L.changed < 0 ? 'Deducted on your review' : 'Added on your review', L.changed, L.changed < 0 ? 'neg' : 'pos') : '')
      + (L.brain ? ln('Brain Lab challenges', L.brain) : '')
      + ln('Parent’s score', L.parent, L.parent ? 'pos' : '')
      + (L.C.kr ? ln('Act of Kindness', L.kind, L.kind ? 'pos' : '') : '')
      + (L.bonus ? ln('A-grade streak bonus', L.bonus, 'pos') : '')
      + (L.plus ? ln('Bonus from you', L.plus, 'pos') : '')
      + (L.minus ? ln('Deducted by you', L.minus, 'neg') : '')
      + '<div class="tot"><span>Total to be credited</span><span class="big">' + fmtN(L.total) + '</span></div>'
      + '<div class="bankline"><div><span>Current Star Bank balance</span><b>' + fmtN(b) + ' ★</b></div><div><span>Balance after approval</span><b>' + fmtN(b + L.total) + ' ★</b></div></div>';
    var left = L.C.toScore; if(left) h += '<div style="color:#8A6326;font-size:12.5px;margin-top:8px;font-weight:600">' + plural(left, 'item awaits', 'items await') + ' your assessment</div>';
    return h + '</div>';
  }
  function liveBar(){   // phones: the same total, always in sight
    var d = focusDay(); if(!d) return '';
    var L = liveNums(d), b = bank();
    return '<div class="livebar"><span>To be credited</span><b>' + fmtN(L.total) + '</b><small>Balance ' + fmtN(b) + ' → ' + fmtN(b + L.total) + ' ★</small></div>';
  }
  function weekCard(){
    var t = today(), x = dObj(t), mon = addDays(t, -((x.getDay() + 6) % 7)), gd = goodDay(), W = [], sum = 0, lastSum = 0, appr = 0, have = 0, waiting = 0;
    for(var i = 0; i < 7; i++){ var dt = addDays(mon, i), r = rec(dt); W.push({ dt:dt, r:r }); if(r){ have++; if(r.approved === true){ appr++; sum += num(r.pts); } else waiting++; } }
    for(var j = 0; j < 7; j++){ var dj = addDays(mon, j - 7); if(addDays(dj, 7) > t) break; var r2 = rec(dj); if(r2 && r2.approved === true) lastSum += num(r2.pts); }   // the same days of last week
    var max = Math.max(gd * 1.4, W.reduce(function(a, w){ return Math.max(a, w.r ? num(w.r.pts) : 0); }, 0)), H = 120, bw = 26, gap = (300 - 7 * bw) / 6, svg = '';
    W.forEach(function(w, i){
      var px = i * (bw + gap), v = w.r ? num(w.r.pts) : 0, h = v / max * H, col = !w.r ? null : w.r.approved === true ? '#151A2C' : '#C9C3B4';
      svg += col && v ? '<rect x="' + px.toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + bw + '" height="' + h.toFixed(1) + '" rx="7" fill="' + col + '"/>'
                      : '<rect x="' + px.toFixed(1) + '" y="' + (H - 8) + '" width="' + bw + '" height="8" rx="4" fill="#EFEBE2"/>';
      svg += '<text x="' + (px + bw / 2).toFixed(1) + '" y="' + (H + 18) + '" text-anchor="middle" font-size="11" fill="' + (w.dt === t ? '#151A2C' : '#868A98') + '" font-weight="' + (w.dt === t ? '700' : '400') + '" font-family="Inter,sans-serif">' + 'MTWTFSS'[i] + '</text>';
    });
    var gy = H - gd / max * H;
    svg += '<line x1="0" x2="300" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="#A57A35" stroke-dasharray="4 4" stroke-width="1.2"/>'
      + '<text x="300" y="' + (gy - 6).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="#A57A35" font-family="Inter,sans-serif" font-weight="600">a good day · ' + gd + '</text>';
    var delta = lastSum > 0 ? Math.round((sum - lastSum) / lastSum * 100) : null;
    return '<div class="card"><div class="eyebrow">This week · ' + dObj(mon).getDate() + ' ' + MONTHS[dObj(mon).getMonth()].slice(0, 3) + ' – ' + dObj(addDays(mon, 6)).getDate() + ' ' + MONTHS[dObj(addDays(mon, 6)).getMonth()].slice(0, 3) + '</div>'
      + '<div style="display:flex;align-items:flex-end;gap:12px;margin-top:8px"><div class="big">' + fmtN(sum) + '</div><div style="padding-bottom:6px"><div style="font-weight:600">points approved</div>'
      + (delta !== null ? '<div style="color:' + (delta >= 0 ? 'var(--sage)' : 'var(--rust)') + ';font-weight:600;font-size:13px">' + (delta >= 0 ? '▲ ' : '▼ ') + Math.abs(delta) + '% on the same days last week</div>' : '') + '</div></div>'
      + '<svg viewBox="0 -14 300 ' + (H + 36) + '" width="100%" style="display:block;margin-top:12px">' + svg + '</svg>'
      + '<div class="key"><span><i style="background:#151A2C"></i>approved</span><span><i style="background:#C9C3B4"></i>waiting for you</span></div>'
      + '<div class="kpis"><div><b>' + appr + ' of ' + have + '</b><span>days approved</span></div><div><b>' + plural(streak(), 'day', 'days') + '</b><span>streak</span></div><div><b>' + fmtN(bank()) + ' ★</b><span>in Star Bank</span></div></div></div>';
  }

  // Three things to talk about tonight, from the child's own day.
  function talkCard(){
    var t = today(), q = [], k = 0;
    for(var i = 0; i < t.length; i++) k = (k * 31 + t.charCodeAt(i)) % 997;
    // a new word from the most recent day
    var recent = days().filter(function(d){ return d && d.date <= t; }).sort(function(a, b){ return a.date < b.date ? 1 : -1; }).slice(0, 2), word = '';
    recent.forEach(function(d){ if(word) return; try{ var w = wordsOfDay(R().model(d)); if(w.length) word = w[k % w.length]; if(d.approved === true) R().forget(d.date); }catch(e){} });
    if(word){
      var WQ = ['When did you last feel <em>' + esc(word) + '</em>, or see someone who was?', 'Can you use <em>' + esc(word) + '</em> in a sentence about your day?', 'Who in our family is the most <em>' + esc(word) + '</em>? Why?'];
      var mm = meaningOf(word); if(mm && mm.m && /^to /i.test(mm.m)) WQ[0] = 'When did you last <em>' + esc(word) + '</em>? Tell me about it.';
      q.push(['book', '“' + WQ[k % 3] + '”', esc(first()) + '’s new word · ' + esc(word)]);
    }
    // the shloka the child is learning
    geetaReady();
    try{
      var id = (typeof geetaProgress !== 'undefined') ? Object.keys(geetaProgress).find(function(s){ var st = geetaProgress[s] && geetaProgress[s].status; return st === 'inprogress' || st === 'relearning'; }) : null;
      var S = id && typeof SHLOKAS !== 'undefined' ? SHLOKAS.find(function(s){ return s.id === id; }) : null;
      if(S){ var mean = (String(S.meaning || '').match(/^[^.!?]*[.!?]?/) || [''])[0].trim(); if(mean.length > 120) mean = mean.slice(0, 117) + '…';
        q.push(['spark', '“' + esc(mean) + ' What does that mean to you?”', 'The shloka ' + esc(first()) + ' is learning · ' + esc(S.chapter || '')]); }
    }catch(e){}
    // today's act of kindness
    try{ var act = NK() && NK().actFor(t), kr = kindFor(t) || kRows().find(function(r){ return r.week === t; });
      if(act) q.push(['heart', kr ? '“How did it feel to ' + esc(String(act.title).replace(/^./, function(c){ return c.toLowerCase(); })) + '? How did they feel?”' : '“Today’s kind act was: ' + esc(act.title) + '. Did you manage it?”', esc(first()) + '’s Act of Kindness']); }catch(e){}
    if(!q.length) q.push(['spark', '“What was the best part of your day, and what was the hardest?”', 'For any evening']);
    return '<div class="talk"><div class="eyebrow" style="color:var(--brass2)">Tonight at dinner</div><div class="serif" style="font-size:24px;line-height:1.2;margin-top:6px;color:#fff">'
      + (q.length > 1 ? (q.length === 2 ? 'Two' : 'Three') + ' things to talk about with ' + esc(first()) : 'Something to talk about with ' + esc(first())) + '</div>'
      + q.map(function(x){ return '<div class="q"><div class="k">' + I(x[0]) + '</div><div><b>' + x[1] + '</b><span>' + x[2] + '</span></div></div>'; }).join('') + '</div>';
  }

  function pageToday(){
    var pend = [], carried = [], yest = addDays(today(), -1);
    try{ pend = R().pending(); carried = R().carried(); }catch(e){}
    var on = {}; pend.forEach(function(d){ on[d.date] = 1; });
    var loose = kRows().filter(function(r){ return r.status === 'done' && !on[r.week] && !/^little:/.test(r.mission || ''); });
    var late = pend.filter(function(d){ return d.date < yest; });
    var n = pend.length, hr = new Date().getHours();
    var hello = hr < 12 ? 'Good morning.' : hr < 17 ? 'Good afternoon.' : 'Good evening.';
    var title = n ? hello + ' <em>' + plural(n, 'day is', 'days are') + '</em> waiting for you.' : hello + ' <em>All caught up.</em>';
    var h = '<div class="head"><div><div class="eyebrow">' + longDay(today()) + ' ' + new Date().getFullYear() + '</div><h1>' + title + '</h1>'
      + '<p>' + (n ? 'Tap a day to open it. Score what only you can judge, then approve — the points reach ' + esc(first()) + '’s Star Bank straight away.' : 'Every saved day is approved. ' + esc(first()) + '’s next day appears here as soon as it is saved.') + '</p></div></div>';
    h += '<div class="cols"><div>';
    if(PZ.synced) h += '<div class="notice synced">' + I('alert', 'color:#2F5E8C') + '<span>' + PZ.synced + '</span></div>';
    var gbn = gbReadyCount();
    if(gbn) h += '<div class="notice" style="background:var(--brass-soft);border-color:#E9D6B0;color:#6E4F1E">' + I('tick', 'color:var(--brass)') + '<span style="flex:1"><b style="color:#5A3F14">Gurbani: ' + esc(first()) + ' is ready to recite ' + plural(gbn, 'step', 'steps') + '.</b> Listen, then mark it mastered.</span><button class="btn sm" data-pz="gbgo">Open</button></div>';
    if(late.length) h += '<div class="notice">' + I('alert', 'color:var(--rust)') + '<span><b>' + plural(late.length, 'older day', 'older days') + ' still waiting</b> — since ' + longDay(late[0].date) + '. Those points are not in the Star Bank yet.</span></div>';
    var autoNew = days().filter(function(d){ return d && d.approved === true && d.autoApproved && d.savedAt && (Date.now() - new Date(d.savedAt).getTime()) < 3 * 86400000; });
    if(autoNew.length) h += '<div class="notice" style="background:var(--brass-soft);border-color:#E9D6B0;color:#6E4F1E">' + I('tick', 'color:var(--brass)') + '<span><b style="color:#5A3F14">' + plural(autoNew.length, 'day was', 'days were') + ' approved automatically</b> after waiting ' + (R().autoAfter || 3) + ' days, so ' + esc(first()) + '’s ticks reached the Star Bank. Anything only you can score is under “Still to score”. To change one, open it again from Approved reports below.</span></div>';
    if(n) h += '<div class="hsec r"><h2>Waiting for approval</h2><span class="cnt">' + n + '</span></div>';
    var UA = usualAll(), showUsual = UA.days.length > 1 || (UA.days.length === 1 && dayCalc(UA.days[0].d).toScore > 0);
    if(showUsual) h += usualBar(UA);
    h += pend.slice().reverse().map(function(d){ return dayCard(d, d.date < yest); }).join('');   // the most recent day first
    var ready = pend.filter(function(d){ return !dayCalc(d).toScore; });
    if(ready.length > 1 && !showUsual){
      var tot = ready.reduce(function(a, d){ return a + dayCalc(d).total; }, 0);
      h += '<div style="text-align:center;margin-top:12px"><button class="btn" data-pz="all"' + (PZ.busy ? ' disabled' : '') + '>' + I('tick') + 'Approve the ' + ready.length + ' ready days · ' + fmtN(tot) + ' points</button></div>';
    }
    if(carried.length || loose.length){
      h += '<div class="card" style="margin-top:16px"><div class="ch"><h2>Still to score <small>from days already approved</small></h2></div>'
        + carried.map(carriedCard).join('') + loose.map(kindCard).join('') + '</div>';
    }
    if(!n && !carried.length && !loose.length) h += '<div class="card empty"><div class="ok">' + I('tick', 'width:26px;height:26px') + '</div><h2>Nothing needs you right now</h2></div>';
    h += approvedSection();
    h += '</div><div class="stack rcol">' + liveCard() + talkCard() + weekCard() + '</div></div>' + liveBar();
    return h;
  }

  // ---- approved reports: one line each, a week at a time --------------------------------------------
  function weekStart(off){ var t = today(), x = dObj(t); return addDays(addDays(t, -((x.getDay() + 6) % 7)), (off || 0) * 7); }
  function approvedSection(){
    var off = PZ.apw || 0, mon = weekStart(off), sun = addDays(mon, 6);
    var list = days().filter(function(d){ return d && d.approved === true && d.date >= mon && d.date <= sun; }).sort(function(a, b){ return a.date < b.date ? 1 : -1; });
    var lab = off === 0 ? 'This week' : off === -1 ? 'Last week' : dObj(mon).getDate() + ' ' + MONTHS[dObj(mon).getMonth()].slice(0, 3) + ' – ' + dObj(sun).getDate() + ' ' + MONTHS[dObj(sun).getMonth()].slice(0, 3);
    var h = '<div class="hsec g"><h2>Approved reports</h2><span class="cnt">' + list.length + '</span><span style="flex:1"></span><div class="wk"><button data-pz="apw" data-v="-1" title="Earlier week">' + I('left', 'width:15px;height:15px') + '</button><span>' + lab + '</span>'
      + '<button data-pz="apw" data-v="1"' + (off >= 0 ? ' disabled' : '') + ' title="Later week">' + I('right', 'width:15px;height:15px') + '</button></div></div>';
    if(!list.length) return h + '<div class="card" style="color:var(--mute);text-align:center;padding:18px">No days approved this week yet.</div>';
    return h + list.map(function(d){
      var x = dObj(d.date), open = !!(PZ.apOpen || {})[d.date], kd = kindDone(d.date), kp = kd ? num(kd.pts) : 0;
      return '<div class="apv"><button class="tile ok" data-pz="apopen" data-date="' + d.date + '"><div class="dbadge"><b>' + x.getDate() + '</b><span>' + MONTHS[x.getMonth()].slice(0, 3) + '</span></div>'
        + '<span class="tx"><b>' + WD[x.getDay()] + ', ' + x.getDate() + ' ' + MONTHS[x.getMonth()] + '</b><span class="okl' + (d.autoApproved ? ' auto' : '') + '">✓ ' + (d.autoApproved ? 'Approved automatically' : 'Approved') + ' · ' + fmtN(num(d.pts) + kp) + ' points' + (kp ? ' (incl. ' + fmtN(kp) + ' for kindness)' : '') + (d.parentGrade ? ' · grade ' + esc(d.parentGrade) : '') + '</span></span>'
        + '<span class="chev">' + I(open ? 'up' : 'down') + '</span></button>' + (open ? '<div class="apbody">' + reportBody(d) + '</div>' : '') + '</div>';
    }).join('');
  }
  // What an approved day looked like: points, note, words, Brain Lab, kindness and the ticks.
  function reportBody(d){
    var rv = {}; try{ rv = JSON.parse(d.reviewJSON || '{}') || {}; }catch(e){}
    var h0 = d.autoApproved ? '<div class="autonote">' + I('tick', 'width:15px;height:15px;flex:0 0 auto;margin-top:1px') + '<span>Approved automatically after waiting ' + (R().autoAfter || 3) + ' days, so ' + esc(first()) + '’s ticks were not held up. To change anything, open it again for review.</span></div>' : '';
    var aw = 0; Object.keys(rv.awards || {}).forEach(function(k){ aw += num(rv.awards[k]); });
    var m = null; try{ m = R().model(d); R().forget(d.date); }catch(e){}
    var h = h0;
    h += receiptApproved(d);
    if(d.parentComment) h += '<div class="quote" style="margin-top:10px">' + esc(d.parentComment) + '</div>';
    if(m){
      var words = wordsOfDay(m); if(words.length) h += '<div style="margin-top:10px;font-size:13px"><b>New words:</b> ' + words.map(esc).join(', ') + '</div>';
      var bl = brainLine(d); if(bl) h += '<div style="margin-top:4px;font-size:13px"><b>Brain Lab:</b> ' + esc(bl) + '</div>';
      var rows = '';
      m.blocks.forEach(function(B){
        var rs = B.rows.filter(function(r){ return !r.info; }); if(!rs.length) return;
        var dn = rs.filter(function(r){ return r.parent ? (r.award || 0) > 0 : r.done; });
        var miss = rs.filter(function(r){ return !(r.parent ? (r.award || 0) > 0 : r.done); });
        rows += '<div class="task"><span class="box' + (miss.length ? '' : ' on') + '">' + (miss.length ? '' : I('tick')) + '</span><span class="nm">' + esc(B.b.name || '') + (miss.length ? '<small>Not done: ' + miss.map(function(r){ return esc(r.name); }).join(', ') + '</small>' : '') + '</span><span class="p" style="font-size:14px">' + dn.length + ' of ' + rs.length + '</span></div>';
      });
      if(rows) h += '<div class="lab" style="margin-top:12px"><span>The day</span></div>' + rows;
    }
    var rvA = Array.isArray(rv.adjust) ? rv.adjust : [];
    h += adjBlock(d.date, rvA, true);
    h += '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm" data-pz="reopen" data-date="' + d.date + '">' + I('pen', 'width:15px;height:15px') + 'Open again for review</button>'
      + '<button class="btn sm red" data-pz="del" data-date="' + d.date + '">' + I('trash', 'width:15px;height:15px') + 'Delete this day</button></div>';
    return h;
  }

  // ---- Today: actions ------------------------------------------------------------------------
  async function approveDates(dates){
    if(PZ.busy) return;
    PZ.busy = true; PZ.synced = ''; render();
    var got = 0, n = 0, synced = true, bonus = 0;
    // (17 Nov 2026) Before approving, take the latest copy of these days from the cloud —
    // the child may still be ticking on another device. If anything changed, nothing is
    // approved: the new total is shown and the parent approves again.
    try{
      var was = {}; dates.forEach(function(dt){ try{ var dd = R().find(dt); if(dd) was[dt] = dayCalc(dd).total; }catch(e){} });
      var moved = (typeof window.niyamSyncDays === 'function') ? await window.niyamSyncDays(dates) : [];
      var stop = moved.filter(function(dt){ var dd = R().find(dt); return dd && (dd.approved === true || dayCalc(dd).total !== was[dt]); });
      if(stop.length){
        var msg = stop.map(function(dt){
          var dd = R().find(dt);
          if(dd.approved === true) return '<b>' + longDay(dt) + ' was already approved</b> on another device · ' + fmtN(num(dd.pts)) + ' points are in the Star Bank.';
          return '<b>' + esc(first()) + '’s latest ticks for ' + longDay(dt) + ' just arrived</b> from another device — the total is now ' + fmtN(dayCalc(dd).total) + ' points (it was ' + fmtN(was[dt] || 0) + '). Please check it and approve again.';
        }).join('<br>');
        PZ.synced = msg; PZ.busy = false; render();
        if($('ns-parent-zone')) $('ns-parent-zone').scrollTop = 0;
        return;
      }
    }catch(e){ console.warn('[parent zone] sync before approve:', e); }
    try{
      for(var i = 0; i < dates.length; i++){
        var date = dates[i], kr = kindFor(date), kv = kr ? PZ.kind[kr.id] : undefined;
        var res = await R().approve(date);
        if(res){ got += res.pts; bonus += res.bonus; n++; if(!res.ok) synced = false; }
        if(kr && kv !== undefined){
          try{ if(kv === 'redo') await NK().redo(kr.id); else { await NK().give(kr.id, kv); got += kv; } delete PZ.kind[kr.id]; }
          catch(err){ synced = false; console.warn('[parent zone] kindness:', err); }
        }
        delete PZ.open[date]; delete PZ.exp[date];
      }
    }catch(err){
      console.error('[parent zone] approve failed:', err);
      alert('Could not approve: ' + (err && err.message ? err.message : err) + '\n\nNothing was lost — please try again.');
    }finally{
      PZ.busy = false;
      try{ R().after(); }catch(e){}
      render();
    }
    if(n) toast(!synced ? 'Approved on this device — it will sync when the connection is back.' : (n > 1 ? n + ' days approved' : 'Approved') + ' · ' + fmtN(got) + ' points added' + (bonus ? ' (includes ' + bonus + ' bonus)' : ''));
  }
  function toggleTick(date, id){
    var d = R().find(date); if(!d) return;
    var m = R().model(d), E = m.E, r = null;
    m.blocks.forEach(function(B){ B.rows.forEach(function(x){ if(x.id === id) r = x; }); });
    if(!r) return;
    if(r.child){ if(E.undone[id]) delete E.undone[id]; else E.undone[id] = 1; }
    else if(r.can === 'toggle'){ if(E.done[id]) delete E.done[id]; else E.done[id] = 1; }
  }

  // ======================================================================================
  // PROGRESS
  // ======================================================================================
  function monthKey(){ if(!PZ.month) PZ.month = today().slice(0, 7); return PZ.month; }
  function shiftMonth(n){ var p = monthKey().split('-'), x = new Date(+p[0], +p[1] - 1 + n, 1); PZ.month = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); PZ.sel = null; }
  function pageProgress(){
    var mk = monthKey(), p = mk.split('-'), y = +p[0], mo = +p[1] - 1, nDays = new Date(y, mo + 1, 0).getDate(), lead = (new Date(y, mo, 1).getDay() + 6) % 7, t = today();
    var inMonth = days().filter(function(d){ return d && d.date && d.date.slice(0, 7) === mk; });
    var appr = inMonth.filter(function(d){ return d.approved === true; });
    var avg = appr.length ? Math.round(appr.reduce(function(a, d){ return a + num(d.pts); }, 0) / appr.length) : 0;
    var aN = appr.filter(function(d){ return d.parentGrade === 'A'; }).length;
    var h = '<div class="head"><div><div class="eyebrow">Progress</div><h1>' + MONTHS[mo] + ' <em>' + y + '</em></h1><p>'
      + (appr.length ? plural(appr.length, 'day', 'days') + ' approved · average ' + fmtN(avg) + ' points a day' + (aN ? ' · ' + plural(aN, 'A grade', 'A grades') : '') : 'No days approved this month yet.') + '</p></div>'
      + '<div style="display:flex;gap:8px"><button class="btn" data-pz="month" data-v="-1">' + I('left', 'width:15px;height:15px') + '</button><button class="btn" data-pz="month" data-v="1"' + (mk >= t.slice(0, 7) ? ' disabled' : '') + '>' + I('right', 'width:15px;height:15px') + '</button>'
      + '<button class="btn" data-pz="backup">' + I('dl') + 'Download backup</button></div></div>';
    // calendar
    var c = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(x){ return '<div class="h">' + x + '</div>'; }).join('');
    for(var i = 0; i < lead; i++) c += '<div class="c E"></div>';
    for(var dn = 1; dn <= nDays; dn++){
      var ds = mk + '-' + String(dn).padStart(2, '0'), r = rec(ds), cls = 'c', lab = '';
      if(r && r.approved === true){ cls += ' has ' + (r.parentGrade || 'N'); lab = (r.parentGrade ? '<b>' + r.parentGrade + '</b> ' : '') + fmtN(r.pts) + ' pts'; }
      else if(r){ cls += ' has W'; lab = 'to review'; }
      if(ds === t) cls += ' T'; if(ds === PZ.sel) cls += ' S';
      c += r ? '<button class="' + cls + '" data-pz="pick" data-date="' + ds + '"><span>' + lab + '</span><b>' + dn + '</b></button>' : '<div class="' + cls + '"><span>' + (ds === t ? 'Today' : '') + '</span><b>' + dn + '</b></div>';
    }
    var left = '<div class="card"><div class="ch"><h2>Every day</h2><div class="key" style="margin:0"><span><i style="background:#DDEBE1"></i>A</span><span><i style="background:#ECF2EA"></i>B</span><span><i style="background:#F6EEDC"></i>C</span><span><i style="background:#F5E4DD"></i>D</span><span><i style="border:1.5px dashed var(--brass2)"></i>to review</span></div></div>'
      + '<div class="cal">' + c + '</div><div style="color:var(--mute);font-size:12.5px;margin-top:10px">Tap a day to see it, open it again for review, or delete it.</div></div>';
    left += geetaCard();
    left += gurbaniCard();
    try{ if(window.niyamMyYear) left += window.niyamMyYear.parentCard(); }catch(e){ console.error('[parent zone] my year:', e); }
    // right column
    var right = PZ.sel ? dayDetail(PZ.sel) : '';
    right += trendCard(inMonth, nDays, mk);
    return h + '<div class="cols" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)"><div class="stack">' + left + '</div><div class="stack">' + right + '</div></div>';
  }
  function trendCard(inMonth, nDays, mk){
    var pts = inMonth.filter(function(d){ return d.approved === true; }).sort(function(a, b){ return a.date < b.date ? -1 : 1; });
    if(pts.length < 2) return '<div class="card"><h2>Points per day</h2><p style="color:var(--mute);margin:8px 0 0">The line appears once two days of this month are approved.</p></div>';
    var W = 560, H = 140, mx = Math.max(goodDay() * 1.5, pts.reduce(function(a, d){ return Math.max(a, num(d.pts)); }, 0));
    var xy = pts.map(function(d){ var dn = +d.date.slice(8); return [((dn - 1) / (nDays - 1)) * W, H - num(d.pts) / mx * H]; });
    var line = xy.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '), gy = H - goodDay() / mx * H;
    var area = 'M' + xy[0][0].toFixed(1) + ',' + H + ' L' + line.replace(/ /g, ' L') + ' L' + xy[xy.length - 1][0].toFixed(1) + ',' + H + ' Z';
    return '<div class="card"><div class="ch"><h2>Points per day</h2></div><svg viewBox="0 -6 ' + W + ' ' + (H + 12) + '" width="100%" style="display:block;overflow:visible">'
      + '<defs><linearGradient id="pz2g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151A2C" stop-opacity=".14"/><stop offset="1" stop-color="#151A2C" stop-opacity="0"/></linearGradient></defs>'
      + '<line x1="0" x2="' + W + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="#A57A35" stroke-dasharray="4 4"/><path d="' + area + '" fill="url(#pz2g)"/>'
      + '<polyline points="' + line + '" fill="none" stroke="#151A2C" stroke-width="2.2" stroke-linejoin="round"/>'
      + xy.map(function(p){ return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#151A2C"/>'; }).join('') + '</svg>'
      + '<div style="display:flex;justify-content:space-between;color:var(--mute);font-size:11.5px;margin-top:6px"><span>1 ' + MONTHS[+mk.slice(5) - 1].slice(0, 3) + '</span><span style="color:var(--brass)">— a good day · ' + goodDay() + '</span><span>' + nDays + ' ' + MONTHS[+mk.slice(5) - 1].slice(0, 3) + '</span></div></div>';
  }
  function dayDetail(date){
    var d = rec(date); if(!d) return '';
    var x = dObj(date);
    var h = '<div class="card" style="border-color:var(--brass2)"><div class="ch"><div><div class="eyebrow">' + (d.approved === true ? 'Approved · ' + fmtN(d.pts) + ' points' + (d.parentGrade ? ' · grade ' + esc(d.parentGrade) : '') : 'Waiting for you') + '</div><h2 style="margin-top:2px">' + longDay(date) + '</h2></div>'
      + '<button class="btn sm" data-pz="pick" data-date="' + date + '">' + I('x', 'width:14px;height:14px') + '</button></div>';
    if(d.approved === true) h += reportBody(d);
    else h += '<p style="color:var(--ink2);margin:0 0 12px">This day has not been approved yet.</p><button class="btn dark" data-pz="goday" data-date="' + date + '">Open it in Today ' + I('right', 'width:15px;height:15px') + '</button>';
    return h + '</div>';
  }
  async function reopenDay(date){
    var i = savedDays.findIndex(function(x){ return x.date === date; }); if(i < 0) return;
    var d = savedDays[i];
    if(!confirm('Open ' + longDay(date) + ' again for review?\n\nIts ' + fmtN(d.pts) + ' points leave the Star Bank until you approve it again.')) return;
    savedDays[i] = Object.assign({}, d, { approved:false, autoApproved:false, parentReopened:true });   // never approved by itself again
    try{ localStorage.setItem('vaanya_days', JSON.stringify(savedDays)); }catch(e){}
    var res; try{ res = await _supabase.from('daily_reports').update({ approved:false }).eq('date', date); }catch(e){ res = { error:e }; }
    if(res && res.error){ savedDays[i] = d; alert('Could not open it again: ' + (res.error.message || res.error)); render(); return; }
    try{ saveToSupabase(savedDays[i]); }catch(e){}   // keeps the "opened again" mark with the day
    try{ R().forget(date); R().after(); }catch(e){}
    PZ.sel = null; toast(longDay(date) + ' is back in Today for review.'); render();
  }
  async function deleteDay(date){
    var d = rec(date); if(!d) return;
    if(!confirm('Delete ' + longDay(date) + ' completely?\n\n' + (d.approved === true ? fmtN(d.pts) + ' points leave the Star Bank. ' : '') + 'This cannot be undone.')) return;
    var res; try{ res = await _supabase.from('daily_reports').delete().eq('date', date); }catch(e){ res = { error:e }; }
    if(res && res.error){ alert('Could not delete: ' + (res.error.message || res.error)); return; }
    savedDays = savedDays.filter(function(x){ return x.date !== date; });
    try{ localStorage.setItem('vaanya_days', JSON.stringify(savedDays)); }catch(e){}
    try{ R().forget(date); R().after(); }catch(e){}
    try{ if(typeof renderHistory === 'function') renderHistory(); }catch(e){}
    PZ.sel = null; toast(longDay(date) + ' deleted.'); render();
  }

  // ---- Geeta shlokas: learning / mastered / relearning ----------------------------------------
  function geetaReady(){ try{ if(typeof _geetaLoadProgress === 'function' && typeof geetaProgress !== 'undefined' && !Object.keys(geetaProgress).length) _geetaLoadProgress(); }catch(e){} }
  function shStatus(id){
    var p = (typeof geetaProgress !== 'undefined' && geetaProgress[id]) || null; if(!p) return '';
    if(p.status === 'inprogress'){ var dr = rec(p.date); if(dr && dr.approved === true) return ''; return 'l'; }
    return p.status === 'mastered' ? 'm' : p.status === 'relearning' ? 'r' : '';
  }
  function geetaCard(){
    if(typeof SHLOKAS === 'undefined' || !SHLOKAS.length) return '';
    geetaReady();
    var st = SHLOKAS.map(function(s){ return shStatus(s.id); });
    var cm = st.filter(function(x){ return x === 'm'; }).length, cl = st.filter(function(x){ return x === 'l'; }).length, cr = st.filter(function(x){ return x === 'r'; }).length;
    var h = '<div class="card"><div class="ch"><h2>Geeta shlokas <small>' + cm + ' of ' + SHLOKAS.length + ' mastered</small></h2></div>'
      + '<div class="shg">' + SHLOKAS.map(function(s, i){ return '<button class="' + st[i] + (PZ.shl === s.id ? ' sel' : '') + '" data-pz="shl" data-id="' + esc(s.id) + '" title="' + esc(s.chapter || '') + '">' + (i + 1) + '</button>'; }).join('') + '</div>'
      + '<div class="key"><span><i style="background:var(--sage)"></i>mastered · ' + cm + '</span><span><i style="background:var(--brass-soft);border:1px solid var(--brass2)"></i>learning · ' + cl + '</span><span><i style="background:var(--sky-soft);border:1px solid #B9CCDD"></i>relearning · ' + cr + '</span><span><i style="background:#fff;border:1px solid var(--line)"></i>not started · ' + (SHLOKAS.length - cm - cl - cr) + '</span></div>';
    var S = PZ.shl ? SHLOKAS.find(function(s){ return s.id === PZ.shl; }) : null;
    if(S){
      var s2 = shStatus(S.id), p = (geetaProgress[S.id] || {}), when = p.date ? ' since ' + shortDay(p.date) : '';
      var label = { m:'Mastered' + (p.date ? ' on ' + shortDay(p.date) : ''), l:'Learning' + when, r:'Relearning' + when, '':'Not started' }[s2];
      h += '<div style="border-top:1px solid var(--line2);margin-top:14px;padding-top:14px"><div class="eyebrow">' + esc(S.chapter || '') + (S.chapterName ? ' · ' + esc(S.chapterName) : '') + '</div>'
        + (S.meaning ? '<div class="quote" style="margin-top:8px">' + esc(String(S.meaning).length > 220 ? String(S.meaning).slice(0, 217) + '…' : S.meaning) + '</div>' : '')
        + '<div style="display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap"><span class="tag ' + { m:'t-sage', l:'t-brass', r:'t-sky', '':'t-mute' }[s2] + '">' + label + '</span><span style="flex:1"></span>'
        + (s2 === 'l' || s2 === 'r' ? '<button class="btn dark sm" data-pz="master" data-id="' + esc(S.id) + '">' + I('tick', 'width:15px;height:15px') + (s2 === 'r' ? 'Mastered again' : 'Mark as mastered') + '</button>' : '')
        + (s2 === 'm' ? '<button class="btn sm" data-pz="relearn" data-id="' + esc(S.id) + '">Move to relearning</button>' : '')
        + '</div>' + (s2 === 'l' || s2 === 'r' ? '<div style="color:var(--mute);font-size:12px;margin-top:6px">Ask ' + esc(first()) + ' to recite it first. Mastering unlocks the next shloka.</div>' : '')
        + (s2 === 'm' ? '<div style="color:var(--mute);font-size:12px;margin-top:6px">If ' + esc(first()) + ' has forgotten it, move it to relearning. ' + esc(first()) + ' practises it again, and you can mark it mastered later.</div>' : '')
        + (s2 === '' ? '<div style="color:var(--mute);font-size:12px;margin-top:6px">' + esc(first()) + ' starts a shloka from the Geeta page.</div>' : '') + '</div>';
    } else h += '<div style="color:var(--mute);font-size:12.5px;margin-top:8px">Tap a shloka to see it, mark it mastered, or move it back to relearning.</div>';
    return h + '</div>';
  }
  async function masterShloka(id){
    var S = SHLOKAS.find(function(s){ return s.id === id; });
    if(!confirm('Mark ' + (S ? S.chapter : 'this shloka') + ' as mastered?\n\nDo this after ' + first() + ' recites it correctly. The next shloka unlocks.')) return;
    try{
      if(typeof _parentApproveShloka === 'function') await _parentApproveShloka(id);
      var old = $('shloka-pts-award'); if(old){ old.selectedIndex = 0; if(typeof calcDayPts === 'function') calcDayPts(); }   // the old award box is not used any more
    }catch(e){ alert('Could not save: ' + (e && e.message ? e.message : e)); }
    render();
  }
  async function relearnShloka(id){
    try{ if(typeof _moveToRelearning === 'function') await _moveToRelearning(id); }catch(e){ alert('Could not save: ' + (e && e.message ? e.message : e)); }
    render();
  }

  // ---- Gurbani steps: ready to recite / mastered (2 Dec 2026) ---------------------------------
  // The same path as the Geeta: on the Gurbani page the child taps "I'm ready to recite", recites
  // it to a parent, and the parent marks the step Mastered here. Progress is profile_data.gurbani,
  // changed only through window.niyamGurbani (js/20-gurbani.js).
  function GB(){ return window.niyamGurbani && typeof window.niyamGurbani.ensure === 'function' ? window.niyamGurbani : null; }
  function gbReadyCount(){
    try{
      var g = ((window.niyamProfileData && window.niyamProfileData()) || {}).gurbani || {}, n = 0;
      Object.keys(g.ready || {}).forEach(function(k){ Object.keys(g.ready[k] || {}).forEach(function(s){ if(!((g.done || {})[k] || {})[s]) n++; }); });
      return n;
    }catch(e){ return 0; }
  }
  function gurbaniCard(){
    var G = GB(); if(!G) return '';
    if(!G.levels()){
      if(!PZ.gbWait && !PZ.gbFail){ PZ.gbWait = true; G.ensure().then(function(ok){ PZ.gbWait = false; PZ.gbFail = !ok; if(PZ.page === 'progress') render(); }); }
      return '<div class="card" id="pz-gb"><div class="ch"><h2>Gurbani</h2></div><div style="color:var(--mute);font-size:12.5px;margin-top:4px">' + (PZ.gbFail ? 'The Gurbani lessons could not be loaded. Please check the internet and open this page again.' : 'Loading the Gurbani lessons…') + '</div></div>';
    }
    var Ls = G.levels(), L = G.current(), nm = first();
    var st = L.parts.map(function(p){ return G.isDone(L.key, p.n) ? 'm' : G.isReady(L.key, p.n) ? 'l' : ''; });
    var cm = st.filter(function(x){ return x === 'm'; }).length, cl = st.filter(function(x){ return x === 'l'; }).length;
    var h = '<div class="card" id="pz-gb"' + (cl ? ' style="border-color:var(--brass2)"' : '') + '><div class="ch"><h2>Gurbani · ' + esc(L.name) + ' <small>' + cm + ' of ' + L.parts.length + ' steps mastered</small></h2></div>';
    h += '<div class="gbl"><span>Level</span>' + Ls.map(function(l, i){ return '<button class="' + (l.key === L.key ? 'on' : '') + '" data-pz="gblvl" data-id="' + esc(l.key) + '">' + (i + 1) + ' · ' + esc(l.name) + '</button>'; }).join('') + '</div>';
    var R = L.parts.filter(function(p, i){ return st[i] === 'l'; });
    if(R.length) h += '<div class="gbr"><div class="eyebrow" style="color:#8A6326">Ready to recite · ' + R.length + '</div>'
      + R.map(function(p){ var since = G.readySince(L.key, p.n); return '<div class="gbrow"><div class="t">' + gbGm(p) + '<b>Step ' + p.n + ' · ' + esc(p.title) + '</b><span>' + esc(nm) + ' is ready' + (since ? ' since ' + shortDay(since) : '') + '. Listen to it recited from memory.</span></div>'
        + '<button class="btn dark sm" data-pz="gbmaster" data-id="' + p.n + '">' + I('tick', 'width:15px;height:15px') + 'Mastered</button><button class="btn sm" data-pz="gbagain" data-id="' + p.n + '">Practise more</button></div>'; }).join('') + '</div>';
    h += '<div class="shg" style="margin-top:12px">' + L.parts.map(function(p, i){ return '<button class="' + st[i] + (PZ.gbs === p.n ? ' sel' : '') + '" data-pz="gbs" data-id="' + p.n + '" title="' + esc(p.title) + '">' + p.n + '</button>'; }).join('') + '</div>'
      + '<div class="key"><span><i style="background:var(--sage)"></i>mastered · ' + cm + '</span><span><i style="background:var(--brass-soft);border:1px solid var(--brass2)"></i>ready to recite · ' + cl + '</span><span><i style="background:#fff;border:1px solid var(--line)"></i>not yet · ' + (L.parts.length - cm - cl) + '</span></div>';
    var S = PZ.gbs ? L.parts.filter(function(p){ return p.n === PZ.gbs; })[0] : null;
    if(S){
      var s2 = st[L.parts.indexOf(S)], label = { m:'Mastered', l:'Ready to recite', '':'Not yet' }[s2];
      var before = L.parts.filter(function(p, i){ return p.n < S.n && st[i] !== 'm'; }).length;
      h += '<div style="border-top:1px solid var(--line2);margin-top:14px;padding-top:14px"><div class="eyebrow">Step ' + S.n + (S.where ? ' · ' + esc(S.where) : '') + '</div>'
        + '<div style="margin-top:6px">' + gbGm(S, true) + '</div><div style="font-weight:700;margin-top:2px">' + esc(S.title) + '</div>' + (S.value && S.value !== S.title ? '<div class="quote" style="margin-top:6px">' + esc(S.value) + '</div>' : '')
        + '<div style="display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap"><span class="tag ' + { m:'t-sage', l:'t-brass', '':'t-mute' }[s2] + '">' + label + '</span><span style="flex:1"></span>'
        + (s2 !== 'm' ? '<button class="btn dark sm" data-pz="gbmaster" data-id="' + S.n + '">' + I('tick', 'width:15px;height:15px') + 'Mark as mastered</button>' : '')
        + (s2 === 'l' ? '<button class="btn sm" data-pz="gbagain" data-id="' + S.n + '">Practise more</button>' : '')
        + (s2 === 'm' ? '<button class="btn sm" data-pz="gbun" data-id="' + S.n + '">Move back to practising</button>' : '')
        + '</div>'
        + (s2 === 'l' ? '<div style="color:var(--mute);font-size:12px;margin-top:6px">Ask ' + esc(nm) + ' to recite it from memory first. Mastering opens the next step.</div>' : '')
        + (s2 === '' ? '<div style="color:var(--mute);font-size:12px;margin-top:6px">' + esc(nm) + ' has not said they are ready yet. Mark it mastered only if ' + esc(nm) + ' can already recite it.</div>' : '')
        + (s2 === 'm' ? '<div style="color:var(--mute);font-size:12px;margin-top:6px">If ' + esc(nm) + ' has forgotten it, move it back. ' + esc(nm) + ' practises it again and can tap “I’m ready” later.</div>' : '')
        + (before && s2 !== 'm' ? '<div style="margin-top:10px"><button class="btn sm" data-pz="gbknow" data-id="' + S.n + '">' + esc(nm) + ' already knows steps 1–' + (S.n - 1) + '</button></div>' : '')
        + '</div>';
    } else h += '<div style="color:var(--mute);font-size:12.5px;margin-top:8px">Tap a step to see it, mark it mastered, or move it back to practising. ' + esc(nm) + ' can also choose the level on the Gurbani page.</div>';
    return h + '</div>';
  }
  async function gbDo(fn, a, b, msg){
    var G = GB(); if(!G) return;
    var ok = false;
    try{ ok = await G[fn](a, b); }catch(e){ console.warn('[parent zone] gurbani:', e); }
    if(ok === false) alert('Could not save — please check the internet and try again.');
    else if(msg) toast(msg);
    render();
  }
  // Mastered on this card gives the same points as Mastered in the day's review (17 Dec 2026)
  async function gbMasterPts(n, S){
    var G = GB(); if(!G) return;
    var ok = false; try{ ok = await G.master('', n); }catch(e){ console.warn('[parent zone] gurbani:', e); }
    if(ok === false){ alert('Could not save — please check the internet and try again.'); render(); return; }
    var L = G.current(), res = null;
    try{ if(R() && R().gurbaniCardAward) res = await R().gurbaniCardAward(L ? L.key : '', n, (L ? L.name + ' · ' : '') + 'step ' + n + (S && S.title ? ' — ' + S.title : '')); }catch(e){ console.warn('[parent zone] gurbani points:', e); }
    if(res && res.pts > 0 && res.ok === false) alert('Step ' + n + ' is mastered, but the ' + res.pts + ' points could not be saved — please check the internet and try again.');
    else if(res && res.pts > 0) toast('Step ' + n + ' mastered · +' + res.pts + ' points ' + (res.banked ? 'added to ' + shortDay(res.date) : 'in ' + shortDay(res.date) + '’s review — approve the day to bank them'));
    else if(res && res.why === 'already') toast('Step ' + n + ' mastered · Gurbani points were already given on ' + shortDay(res.date));
    else toast('Step ' + n + ' mastered');
    render();
  }
  function gbGm(p, big){ var l = (p.lines || []).filter(function(x){ return !x.head || /^ੴ ਸਤਿ ਨਾਮੁ/.test(x.g); })[0] || (p.lines || [])[0]; return l ? '<div lang="pa" style="font-family:\'Noto Serif Gurmukhi\',serif;font-size:' + (big ? 19 : 16) + 'px;font-weight:600;line-height:1.55;color:#2A1D07">' + esc(l.g) + '</div>' : ''; }
  function gbStep(n){ var G = GB(), L = G && G.current(); return L ? L.parts.filter(function(p){ return p.n === n; })[0] : null; }

  // ======================================================================================
  // TIMETABLE
  // ======================================================================================
  // Timetable editing happens on this page (Pooja, 23 Oct 2026). The rules are
  // the same as the older editor (js/06-timetable-admin.js): every block has a
  // name and a start time, an end comes after its start, blocks never overlap,
  // and tasks of a switched-off feature are kept aside and put back on save.
  var KINDS = [['normal', '★ Earns points'], ['break', '☕ Break'], ['locked-until-3pm', '🏫 School time']];
  var ACT_TYPES = [['self', '✔ Child ticks it'], ['parent', '👤 You score it'], ['pct-calc', '% Marks → points'], ['text-entry', '✎ Child writes an answer'], ['wordbook', '📖 3 new words → My Dictionary']];
  var BUILT_IN = { wordbook:'Points for every 3 words in My Dictionary', link:'Points come from Brain Lab', 'parent-select':'Parent scores it, up to the maximum', dropdown:'Child picks points for quality' };
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function uid(p){ return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function hm(h){ var H = Math.floor(h), M = Math.round((h - H) * 60); if(M === 60){ H++; M = 0; } return (H % 12 || 12) + ':' + (M < 10 ? '0' : '') + M; }
  function ap(h){ return Math.floor(h) % 24 >= 12 ? 'pm' : 'am'; }
  function parseT(txt){
    var m = /(\d{1,2})\s*:\s*(\d{2})\s*([ap]\.?m\.?)?/i.exec(txt || ''); if(!m) return null;
    var h = +m[1], mi = +m[2], a = (m[3] || '').toLowerCase();
    if(a.indexOf('p') === 0 && h < 12) h += 12; if(a.indexOf('a') === 0 && h === 12) h = 0;
    return h + mi / 60;
  }
  function times(b){
    var parts = String(b.time || '').split(/–|—|--|\bto\b|-/i);
    var s = parseT(parts[0]), e = parts.length > 1 ? parseT(parts.slice(1).join(' ')) : null;
    if(s === null && typeof b.unlockHour === 'number') s = b.unlockHour;
    return { s:s, e:e };
  }
  function fmt12(d){ var H = Math.floor(d), M = Math.round((d - H) * 60); if(M === 60){ H++; M = 0; } return (H % 12 || 12) + ':' + (M < 10 ? '0' : '') + M + ' ' + (H % 24 >= 12 ? 'PM' : 'AM'); }
  function setTimes(b, s, e){ b.time = fmt12(s) + (e !== null ? ' – ' + fmt12(e) : ''); b.unlockHour = s; }
  function byTime(arr){ return arr.slice().sort(function(a, b){ var x = times(a).s, y = times(b).s; return (x === null ? 99 : x) - (y === null ? 99 : y); }); }
  function blockPts(b){ return (b.activities || []).reduce(function(a, x){ var t = x.type || 'self'; return a + (t === 'wordbook' ? num(x.pts) * 3 : (t === 'pct-calc' || t === 'parent-select') ? num(x.maxCalcPts) : t === 'dropdown' ? Math.max.apply(null, (x.options && x.options.length ? x.options : [10])) : t === 'link' ? 0 : num(x.pts)); }, 0); }
  function ttLoad(){
    if(PZ.T) return;
    var T = { weekday:[], weekend:[], hidden:{} };
    ['weekday', 'weekend'].forEach(function(w){
      var src = clone(w === 'weekday' ? weekdayList() : weekendList()), H = { blocks:[], acts:{} };
      src.forEach(function(b){ b.id = b.id || uid('cblk'); });
      var shown = src;
      if(typeof window.niyamFilterSchedule === 'function'){
        shown = window.niyamFilterSchedule(src, window.niyamFeatures || {});
        var byId = {}; shown.forEach(function(b){ byId[b.id] = b; });
        src.forEach(function(b){
          var s2 = byId[b.id]; if(!s2){ H.blocks.push(b); return; }
          var gone = []; (b.activities || []).forEach(function(a, i){ if((s2.activities || []).indexOf(a) === -1) gone.push({ at:i, act:a }); });
          if(gone.length) H.acts[b.id] = gone;
        });
      }
      T[w] = byTime(shown.map(clone)); T.hidden[w] = H;
    });
    PZ.T = T;
  }
  function withHidden(w){
    var H = PZ.T.hidden[w] || { blocks:[], acts:{} };
    return PZ.T[w].map(function(b){
      var extra = H.acts[b.id]; if(!extra || b.type === 'break' || b.type === 'locked-until-3pm') return clone(b);
      var c = clone(b); c.activities = c.activities || [];
      extra.forEach(function(g){ c.activities.splice(Math.min(g.at, c.activities.length), 0, clone(g.act)); });
      return c;
    }).concat(clone(H.blocks));
  }
  function tidy(arr){
    return byTime(arr).map(function(b){
      var c = clone(b); c.id = c.id || uid('cblk'); c.name = String(c.name || '').trim();
      c.activities = (c.activities || []).map(function(a){ var x = clone(a); x.id = x.id || uid('cact'); x.pts = num(x.pts); x.name = String(x.name || '').trim() || c.name; return x; });
      c.maxPts = blockPts(c); return c;
    });
  }
  function which(){ return PZ.tt === 'holiday' ? 'weekend' : 'weekday'; }
  function pickT(id, d, empty){
    var h12 = '', mi = 0, a = 'PM';
    if(d !== null && d !== undefined){ var H = Math.floor(d); mi = Math.round((d - H) * 60); if(mi === 60){ H++; mi = 0; } a = H % 24 >= 12 ? 'PM' : 'AM'; h12 = String(H % 12 || 12); }
    var hrs = (empty ? ['<option value="">—</option>'] : []).concat([12,1,2,3,4,5,6,7,8,9,10,11].map(function(x){ return '<option' + (String(x) === h12 ? ' selected' : '') + '>' + x + '</option>'; }));
    var ms = []; for(var m = 0; m < 60; m += 5) ms.push(m); if(ms.indexOf(mi) < 0){ ms.push(mi); ms.sort(function(p, q){ return p - q; }); }
    return '<div style="display:flex;gap:6px;align-items:center"><select id="' + id + '-h" data-pz-ch="ttime" style="flex:1">' + hrs.join('') + '</select><b style="color:var(--mute)">:</b>'
      + '<select id="' + id + '-m" data-pz-ch="ttime" style="flex:1">' + ms.map(function(x){ return '<option value="' + x + '"' + (x === mi ? ' selected' : '') + '>' + (x < 10 ? '0' : '') + x + '</option>'; }).join('') + '</select>'
      + '<select id="' + id + '-a" data-pz-ch="ttime" style="flex:1"><option' + (a === 'AM' ? ' selected' : '') + '>AM</option><option' + (a === 'PM' ? ' selected' : '') + '>PM</option></select></div>';
  }
  function readT(id){
    var h = $(id + '-h'); if(!h || h.value === '') return null;
    var H = num(h.value) % 12; if($(id + '-a').value === 'PM') H += 12;
    return H + num($(id + '-m').value) / 60;
  }
  // copy what is typed in the form into the block being edited
  function tRead(){
    var b = PZ.tdraft; if(!b) return;
    if($('pz2-tb-name')) b.name = $('pz2-tb-name').value;
    if($('pz2-tb-s-h')){ b._s = readT('pz2-tb-s'); b._e = readT('pz2-tb-e'); }
    (b.activities || []).forEach(function(a, i){
      var n = $('pz2-ta-n-' + i), pts = $('pz2-ta-p-' + i);
      if(n) a.name = n.value;
      if(pts){ if(a.type === 'pct-calc' || a.type === 'parent-select') a.maxCalcPts = num(pts.value); else a.pts = num(pts.value); }
    });
  }

  // ---- timetable v3 (1 Dec 2026): a day timeline, free time and overlaps found automatically ----
  // Pooja: building a day from scratch was hard. Now every new block starts where the day has
  // room, free time shows up by itself, and an overlap no longer blocks saving: it is marked in
  // red so it can be fixed later. "3 new words" (My Dictionary) can be added to any block.
  var EPS = 1 / 120, PPH = 72, LAST = 23 + 55 / 60;
  var WB_NOTE = 'Write 3 new words and what they mean — they go into My Dictionary';
  var ICONS = ['📖','✏️','📚','🧠','🧩','⚽','🏸','🎨','🎹','💃','🏠','🍽️','🍎','🧘','🕉️','☬','🌙','🏫','⭐','💡'];
  // How a task works — one plain sentence each, so a new parent never has to guess.
  // [type, icon, short title, what it means in a few words]
  var TYPES = [
    ['self', '✔', 'Ticks it off', 'Taps ✓ when it’s done'],
    ['parent', '👤', 'You give the points', 'You decide, when you check the day'],
    ['pct-calc', '💯', 'Marks → points', 'Types marks, like 18 out of 20'],
    ['text-entry', '✍️', 'Writes an answer', 'Types a short answer for you'],
    ['wordbook', '📖', '3 new words', 'Words go into My Dictionary'],
    ['link', '🧠', 'Brain Lab game', 'Points come from the game']
  ];
  // Brain Lab games a task can open. The child's app finds the game from the task NAME
  // (js/05 TT_BRAIN_GAMES), so the name is always written exactly like this.
  // [key, icon, name, most points, pattern]
  var GAMES = [
    ['riddles', '🧩', 'Riddle of the day', 10, /riddle/i],
    ['logic', '🧠', 'Logic puzzles', 15, /logic/i],
    ['maths', '➗', 'Maths Sprint', 30, /maths?\s*sprint/i],
    ['sudoku', '🔢', 'Sudoku', 40, /sudoku/i]
  ];
  // spelt a little wrong is still a game ("Suduko", "math sprint")
  var LOOSE = [['riddles', /riddle/i], ['logic', /logic/i], ['maths', /math/i], ['sudoku', /s[aou]+d[aou]+k[aou]*/i]];
  function gameOf(name){ return GAMES.filter(function(g){ return g[4].test(name || ''); })[0] || null; }
  function looseGame(name){ var k = (LOOSE.filter(function(x){ return x[1].test(name || ''); })[0] || [])[0]; return k ? GAMES.filter(function(g){ return g[0] === k; })[0] : null; }
  function soundsBrain(name){ return /brain\s*-?\s*lab/i.test(name || '') || !!looseGame(name); }
  // games already used today → { key: 'block name' } (a game counts only once a day)
  function gamesUsed(skipAct){
    var out = {}, d = PZ.tdraft;
    function see(a, where){ if(a === skipAct || (a.type || 'self') !== 'link') return; var g = gameOf(a.name); if(g && !out[g[0]]) out[g[0]] = where; }
    (PZ.T[which()] || []).forEach(function(b){ if(d && b.id === d.id) return; (b.activities || []).forEach(function(a){ see(a, b.name || 'another block'); }); });
    if(d) (d.activities || []).forEach(function(a){ see(a, 'this block'); });
    return out;
  }
  function brainOff(){ var f = window.niyamFeatures || {}; return f.brainlab === false; }
  // Same task twice? Compare the words that matter: "Read your book for 20 minutes" ≈ "Book reading".
  var STOP = ' a an the your you my of for to and or in on at with by from is it its this that do did be get today todays s min mins minute minutes hour hours every each day daily ';
  var SYN = { practise:'practice', practicing:'practice', practising:'practice', maths:'math', mathematics:'math', reading:'read', reads:'read', books:'book', papers:'paper', sums:'sum', questions:'question', revision:'revise', revising:'revise', writing:'write', homeworks:'homework' };
  function words(t){
    var out = [];
    String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-zऀ-ॿ]+/g, ' ').split(' ').forEach(function(w){
      if(!w || w.length < 3 || STOP.indexOf(' ' + w + ' ') >= 0) return;
      w = SYN[w] || w; if(w.length > 5) w = w.replace(/(ing|ed|es|s)$/, ''); if(out.indexOf(w) < 0) out.push(w);
    });
    return out;
  }
  function alike(x, y){
    var A = words(x), B = words(y); if(!A.length || !B.length) return false;
    var both = A.filter(function(w){ return B.indexOf(w) >= 0; }); if(!both.length) return false;
    var small = Math.min(A.length, B.length), all = A.length + B.length - both.length, len = both.join('').length;
    if((both.length === small && len >= 5) || both.length / all >= .5) return true;
    // sharing one real "thing" is enough for a soft note: "practice papers" ≈ "solve question paper"
    return both.some(function(w){ return w.length >= 4 && LOOSEW.indexOf(' ' + w + ' ') < 0; });
  }
  // words too general to call two tasks the same on their own
  var LOOSEW = ' finish make done time class start complete show mommy mummy mumma mama papa daddy help learn study practice revise solve write read play sit attend take keep with after before minute today school ';
  // the first other task today that looks like this one, or null
  function twinOf(i, name){
    var d = PZ.tdraft, hit = null; if(!String(name || '').trim()) return null;
    (d.activities || []).forEach(function(a, j){ if(hit || j === i || (a.type || 'self') === 'link') return; var n = $('pz2-ta-n-' + j); if(alike(name, n ? n.value : a.name)) hit = { name:(n ? n.value : a.name), where:'this block' }; });
    (PZ.T[which()] || []).forEach(function(b){ if(hit || b.id === d.id) return; (b.activities || []).forEach(function(a){ if(!hit && (a.type || 'self') !== 'link' && alike(name, a.name)) hit = { name:a.name, where:b.name || 'another block' }; }); });
    return hit;
  }
  // the soft notes under a task name: a twin, or "this sounds like a Brain Lab game"
  function taskNote(i, name){
    var a = (PZ.tdraft.activities || [])[i]; if(!a || (a.type || 'self') === 'link') return '';
    var h = '', tw = twinOf(i, name);
    if(soundsBrain(name)){
      var g = looseGame(name);
      h += '<div class="sn br">🧠 This sounds like a Brain Lab game. Link it, and the points come from the game by themselves.<button data-pz="tlink" data-i="' + i + '">Link to ' + esc(g ? g[2] : 'Brain Lab') + '</button></div>';
    }
    if(tw) h += '<div class="sn">💡 Looks like “' + esc(tw.name) + '”' + (tw.where === 'this block' ? ' in this block' : ' in ' + esc(tw.where)) + '. That’s fine if ' + esc(first()) + ' should do it twice.</div>';
    return h;
  }
  function tNotes(){ if(!PZ.tdraft) return; (PZ.tdraft.activities || []).forEach(function(a, i){ var n = $('pz2-ta-n-' + i), x = $('pz2-ta-x-' + i); if(n && x) x.innerHTML = taskNote(i, n.value); }); }

  // [key, icon, label, block name, minutes, kind, tasks: [name, type, points]]
  var TPL = [
    ['reading', '📖', 'Reading & new words', 'Reading & New Words', 30, 'normal', [['Read your book for 20 minutes', 'self', 10], ['Add 3 new words to My Dictionary', 'wordbook', 5]]],
    ['homework', '✏️', 'Homework', 'Homework', 60, 'normal', [['Finish today’s school homework', 'self', 15], ['Pack the school bag for tomorrow', 'self', 5]]],
    ['revise', '📚', 'Revise & practise', 'Revise & Practise', 30, 'normal', [['Read over today’s lessons', 'self', 10]]],
    ['play', '⚽', 'Outdoor play', 'Outdoor Play', 45, 'normal', [['Play outside or a sport for 30 minutes', 'self', 10]]],
    ['hobby', '🎨', 'Hobby or skill', 'Hobby & Skills', 30, 'normal', [['Practise your hobby', 'self', 10]]],
    ['help', '🏠', 'Help at home', 'Help at Home', 15, 'normal', [['Help at home without being asked', 'self', 5]]],
    ['meal', '🍽️', 'Meal or break', 'Meal & Rest', 30, 'break', []],
    ['bed', '🌙', 'Bedtime', 'Bedtime', 20, 'normal', [['Screens away and get ready for bed', 'self', 5], ['Lay out clothes for tomorrow', 'self', 5]]],
    ['school', '🏫', 'School time', 'School Time', 390, 'locked-until-3pm', []],
    ['blank', '✨', 'Something else', '', 30, 'normal', [['', 'self', 5]]]
  ];
  function mins(h){ return Math.round(h * 60); }
  function dur(m){ m = Math.round(m); var H = Math.floor(m / 60), M = m % 60; return (H ? H + ' hr' + (M ? ' ' : '') : '') + (M ? M + ' min' : (H ? '' : '0 min')); }
  function at(h){ return hm(h) + ' ' + ap(h); }
  function span(b){
    var t = (b._s !== undefined) ? { s:b._s, e:b._e } : times(b);
    if(t.s === null || t.s === undefined) return null;
    return { s:t.s, e:(t.e !== null && t.e !== undefined && t.e > t.s) ? t.e : null };
  }
  function range(sp){ return hm(sp.s) + (sp.e !== null ? '–' + hm(sp.e) + ' ' + ap(sp.e) : ' ' + ap(sp.s)); }
  // minutes two blocks share (0 = none). A block with no end time only clashes if it starts inside another.
  function ov(A, B){
    if(B.s < A.s){ var x = A; A = B; B = x; }
    if(A.e === null) return (B.s - A.s < EPS && B.e !== null) ? 1 : 0;
    if(B.s >= A.e - EPS) return 0;
    return Math.max(1, mins((B.e === null ? A.e : Math.min(A.e, B.e)) - B.s));
  }
  function check(list){
    var items = [], R = { items:items, ovl:{}, gapAt:{}, gaps:[], free:0, nOvl:0, first:null, last:null };
    list.forEach(function(b){ var sp = span(b); if(sp) items.push({ b:b, s:sp.s, e:sp.e }); });
    items.sort(function(x, y){ return x.s - y.s; });
    function add(id, it, m){ (R.ovl[id] = R.ovl[id] || []).push({ b:it.b, s:it.s, e:it.e, m:m }); }
    for(var i = 0; i < items.length; i++) for(var j = i + 1; j < items.length; j++){
      var m = ov(items[i], items[j]); if(m > 0){ add(items[i].b.id, items[j], m); add(items[j].b.id, items[i], m); R.nOvl++; }
    }
    var cur = null, open = false;
    items.forEach(function(it){
      if(cur !== null && !open && it.s > cur + 4 / 60){ var g = { s:cur, e:it.s }; R.gaps.push(g); R.gapAt[it.b.id] = g; R.free += mins(it.s - cur); }
      var end = it.e === null ? it.s : it.e;
      if(cur === null || end >= cur){ cur = end; open = it.e === null; }
    });
    if(items.length){ R.first = items[0].s; R.last = cur; }
    return R;
  }
  // where a new block should go: the first free time, else straight after the last block
  function defaultSlot(){
    var R = check(PZ.T[which()]), d = which() === 'weekend' ? 8 : 15;
    if(R.gaps.length) return [R.gaps[0].s, R.gaps[0].e, true];
    if(R.items.length) return [Math.min(R.last, LAST - .25), Math.min(R.last + .5, LAST), false];
    return [d, d + .5, false];
  }
  function wbOwner(exceptId){
    var hit = null;
    (PZ.T[which()] || []).forEach(function(b){ if(!hit && b.id !== exceptId && (b.activities || []).some(function(a){ return a.type === 'wordbook'; })) hit = b.name || 'another block'; });
    return hit;
  }
  function wbTask(){ return { id:uid('cact'), name:'Add 3 new words to My Dictionary', type:'wordbook', pts:5, note:WB_NOTE }; }
  function setActType(a, t){
    var was = a.type || 'self';
    a.type = t;
    if(t === 'link'){
      var used = gamesUsed(a), g = gameOf(a.name) || looseGame(a.name);
      if(!g || used[g[0]]) g = GAMES.filter(function(x){ return !used[x[0]]; })[0] || g || GAMES[0];
      a.name = 'Brain Lab — ' + g[2]; a.tab = 'brain'; a.pts = 0; return;
    }
    if(was === 'link'){ delete a.tab; if(!num(a.pts)) a.pts = 5; }
    if(t === 'pct-calc' && !num(a.maxCalcPts)) a.maxCalcPts = num(a.pts) || 10;
    if(t === 'wordbook'){ if(!num(a.pts) || num(a.pts) > 10) a.pts = 5; if(!a.note) a.note = WB_NOTE; if(!String(a.name || '').trim()) a.name = 'Add 3 new words to My Dictionary'; }
  }
  function newBlock(s, e, gap, tpl){
    PZ.tdraft = { id:uid('cblk'), name:'', icon:'', activities:[{ id:uid('cact'), name:'', pts:5, type:'self', note:'' }], _s:s, _e:e, _gap:!!gap };
    PZ.tnew = true; PZ.terr = ''; PZ.topen = -1;
    if(tpl) applyTpl(PZ.tdraft, tpl);
    render();
    setTimeout(function(){ var c = document.querySelector('#pz2 .ted'); if(c && window.innerWidth < 900) c.scrollIntoView({ behavior:'smooth', block:'start' }); }, 30);
  }
  // Blocks the app itself offers (Brain Lab, Geeta, values, reading…): read from the timetable
  // NIYAM suggests for this child's class, so anything new added there shows up here by itself.
  // Switched-off parts of the app are left out.
  function appKey(n){ return 'app:' + String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
  function appBlocks(){
    var src = [], seen = {}, out = [];
    try{ if(typeof TT_WEEKDAY !== 'undefined') src = src.concat(TT_WEEKDAY || []); }catch(e){}
    try{ if(typeof TT_WEEKEND !== 'undefined') src = src.concat(TT_WEEKEND || []); }catch(e){}
    try{ if(typeof window.niyamFilterSchedule === 'function') src = window.niyamFilterSchedule(src, window.niyamFeatures || {}); }catch(e){}
    src.forEach(function(b){
      if(!b || b.type === 'break' || b.type === 'locked-until-3pm' || !(b.activities || []).length) return;
      var k = appKey(b.name); if(!String(b.name || '').trim() || seen[k]) return; seen[k] = 1;
      var t = times(b); out.push({ key:k, icon:b.icon || '⭐', name:b.name, min:(t.s !== null && t.e !== null && t.e > t.s) ? mins(t.e - t.s) : 30, b:b });
    });
    return out;
  }
  // the "What is it?" grid: the app's own blocks first, then everyday ones not already covered
  function tplGrid(big, act, sel){
    var A = appBlocks(), inDay = {};
    (PZ.T[which()] || []).forEach(function(b){ inDay[appKey(b.name)] = 1; });
    var E = TPL.filter(function(T){ return T[0] === 'blank' || T[0] === 'school' || !A.some(function(x){ return alike(x.name, T[3]); }); });
    var btn = function(k, ic, lb, sub){ return '<button class="' + (sel === k ? 'on' : '') + '" data-pz="' + act + '" data-v="' + esc(k) + '"><span>' + ic + '</span>' + esc(lb) + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; };
    var h = '';
    if(A.length) h += '<div class="tplh">From ' + esc(first()) + '’s app</div><div class="tpl' + (big ? ' big' : '') + '">' + A.map(function(x){ return btn(x.key, x.icon, x.name, inDay[x.key] ? 'already in the day' : ''); }).join('') + '</div><div class="tplh">Everyday blocks</div>';
    return h + '<div class="tpl' + (big ? ' big' : '') + '">' + E.map(function(T){ return btn(T[0], T[1], T[2]); }).join('') + '</div>';
  }
  function applyTpl(d, key){
    if(String(key).indexOf('app:') === 0){
      var X = appBlocks().filter(function(x){ return x.key === key; })[0]; if(!X) return;
      var own = wbOwner(d.id), used = gamesUsed(null), keep = { id:d.id, _s:d._s, _e:d._e, _gap:d._gap };
      Object.keys(d).forEach(function(k){ delete d[k]; });
      var c = clone(X.b); delete c.time; delete c.unlockHour; delete c.maxPts;
      Object.keys(c).forEach(function(k){ d[k] = c[k]; }); Object.keys(keep).forEach(function(k){ d[k] = keep[k]; });
      d._tpl = key;
      d.activities = (c.activities || []).filter(function(a){
        if(a.type === 'wordbook' && own) return false;
        if(a.type === 'link'){ var g = gameOf(a.name); if(g && used[g[0]]) return false; }
        return true;
      }).map(function(a){ var x = clone(a); x.id = uid('cact'); return x; });
      if(d._s !== null && d._s !== undefined) d._e = Math.min(d._s + X.min / 60, LAST);
      return;
    }
    var T = TPL.filter(function(x){ return x[0] === key; })[0]; if(!T) return;
    var owner = wbOwner(d.id);
    d._tpl = key; d.name = T[3]; d.icon = T[1];
    if(T[5] === 'normal') delete d.type; else d.type = T[5];
    d.activities = T[6].filter(function(a){ return !(a[1] === 'wordbook' && owner); }).map(function(a){
      var x = { id:uid('cact'), name:a[0], type:a[1], pts:a[2], note:'' }; if(a[1] === 'wordbook') x.note = WB_NOTE; return x;
    });
    if(d._s !== null && d._s !== undefined) d._e = Math.min(d._s + T[4] / 60, LAST);
  }

  // ---- the day timeline on the left ----
  function timeline(R){
    var d = PZ.tdraft, ds = d ? span(d) : null, dflt = which() === 'weekend' ? 8 : 15;
    var s0 = R.items.length ? R.first : dflt, s1 = R.items.length ? R.last : dflt + 5;
    if(ds){ s0 = Math.min(s0, ds.s); s1 = Math.max(s1, ds.e === null ? ds.s + .5 : ds.e); }
    var top = Math.max(0, Math.floor(s0)), bot = Math.min(24, Math.ceil(s1 + .5));
    // long blocks (school) are drawn short, so the evening gets the room
    var marks = []; R.items.forEach(function(it){ marks.push(it.s); if(it.e !== null) marks.push(it.e); });
    if(ds){ marks.push(ds.s); if(ds.e !== null) marks.push(ds.e); }
    var cuts = [];
    R.items.forEach(function(it){
      if(it.e === null || it.e - it.s <= 2.5) return;
      var a = it.s + .75, z = it.e - .75;
      if(marks.some(function(m){ return m > a - EPS && m < z + EPS; })) return;
      cuts.push([a, z]);
    });
    cuts.sort(function(p, q){ return p[0] - q[0]; });
    var seg = [], y = 0, t = top;
    cuts.forEach(function(c){
      if(c[0] < t) return;
      if(c[0] > t){ seg.push({ t0:t, t1:c[0], y0:y, y1:y + (c[0] - t) * PPH }); y += (c[0] - t) * PPH; }
      seg.push({ t0:c[0], t1:c[1], y0:y, y1:y + 26, cut:true }); y += 26; t = c[1];
    });
    if(bot > t){ seg.push({ t0:t, t1:bot, y0:y, y1:y + (bot - t) * PPH }); y += (bot - t) * PPH; }
    PZ._seg = seg;
    var Y = Yt;
    var h = '';
    for(var H = Math.ceil(top); H <= bot; H++){
      if(seg.some(function(S){ return S.cut && H > S.t0 && H < S.t1; })) continue;
      h += '<div class="hr" style="top:' + Y(H).toFixed(1) + 'px"><span>' + (H % 12 || 12) + ' ' + (H % 24 >= 12 ? 'pm' : 'am') + '</span></div>';
    }
    seg.forEach(function(S){ if(S.cut) h += '<div class="cutm" style="top:' + S.y0 + 'px;height:26px"><span>⋮</span></div>'; });
    // lanes: blocks that overlap sit side by side
    var lanes = {}, grp = [], cEnd = 0;
    function flush(){
      var ends = [];
      grp.forEach(function(it){ var l = 0; while(ends[l] !== undefined && ends[l] > it.s + EPS) l++; ends[l] = it.e === null ? it.s + .25 : it.e; lanes[it.b.id] = l; });
      grp.forEach(function(it){ lanes[it.b.id] = [lanes[it.b.id], ends.length]; });
      grp = [];
    }
    R.items.forEach(function(it){
      var e = it.e === null ? it.s + .25 : it.e;
      if(grp.length && it.s >= cEnd - EPS) flush();
      cEnd = grp.length ? Math.max(cEnd, e) : e; grp.push(it);
    });
    flush();
    R.gaps.forEach(function(g){
      var y0 = Y(g.s), hh = Y(g.e) - y0 - 2, m = mins(g.e - g.s), small = hh < 15;
      h += '<button class="gp' + (small ? ' sm' : '') + '" data-pz="tgap" data-s="' + g.s + '" data-e="' + g.e + '" style="top:' + (y0 + 1) + 'px;height:' + Math.max(small ? 6 : 15, hh) + 'px" title="' + dur(m) + ' not planned · ' + at(g.s) + ' to ' + at(g.e) + ' · tap to fill">' + (small ? '' : '+ ' + dur(m) + (hh >= 24 ? ' free' : '')) + '</button>' + (small ? '<span class="gpt" style="top:' + (y0 + hh / 2 - 7) + 'px">' + dur(m) + '</span>' : '');
    });
    R.items.forEach(function(it){
      var b = it.b, e = it.e === null ? it.s + .25 : it.e, y0 = Y(it.s), hh = Math.max(15, Y(e) - y0 - 2), L = lanes[b.id] || [0, 1];
      var k = b.type === 'break' ? 'k' : b.type === 'locked-until-3pm' ? 'sc' : 'n';
      var cls = 'bk ' + k + (R.ovl[b.id] ? ' ovl' : '') + (d && !PZ.tnew && d.id === b.id ? ' sel' : '');
      var pos = 'top:' + (y0 + 1) + 'px;height:' + hh + 'px;left:calc(46px + (100% - 50px) * ' + L[0] + ' / ' + L[1] + ');width:calc((100% - 50px) / ' + L[1] + ' - 2px)';
      var nm = (b.icon ? b.icon + ' ' : '') + (b.name || 'New block');
      var sch = isSchool(b);
      h += '<button class="' + cls + '" data-pz="tsel" data-id="' + esc(b.id) + '"' + (sch ? '' : ' data-drag="move"') + ' style="' + pos + '" title="' + esc(nm + ' · ' + range(it)) + (R.ovl[b.id] ? ' · overlaps' : '') + (sch ? ' · tap to change school times' : ' · drag to move') + '"><b>' + esc(nm) + '</b>' + (hh >= 30 ? '<small>' + range(it) + '</small>' : '') + (!sch && it.e !== null && hh >= 18 ? '<span class="rz" data-drag="size" title="Drag to make it longer or shorter"></span>' : '') + '</button>';
    });
    var lastV = R.items.reduce(function(m, it){ return Math.max(m, it.e === null ? it.s + .25 : it.e); }, 0);
    if(R.items.length && R.last < 24 - .25){
      var ya = Y(lastV);
      h += '<button class="gp end" data-pz="tgap" data-s="' + R.last + '" data-e="' + Math.min(R.last + .5, LAST) + '" style="top:' + (ya + 4) + 'px;height:24px">+ Add after</button>';
    }
    if(ds){
      var saved = (!PZ.tnew && PZ.T[which()].filter(function(x){ return x.id === d.id; })[0]) || null, sp = saved ? span(saved) : null;
      if(PZ.tnew || !sp || Math.abs(sp.s - ds.s) > EPS || (sp.e || 0) !== (ds.e || 0)){
        var ge = ds.e === null ? ds.s + .5 : ds.e, gy = Y(ds.s);
        h += '<div class="gh" data-drag="ghost" title="Drag to move it" style="top:' + (gy + 1) + 'px;height:' + Math.max(16, Y(ge) - gy - 2) + 'px">' + esc((d.icon ? d.icon + ' ' : '') + (d.name || (PZ.tnew ? 'New block' : ''))) + '</div>';
      }
    }
    if(!R.items.length && !ds) h += '<div class="tlempty">Tap a time<br>to add the<br>first block</div>';
    y = Math.max(y, Y(lastV) + 34);
    return '<div class="card tl"><div class="tlh"><b>The day</b><span>' + (R.items.length ? 'Drag a block to move it.<br>Tap free time to add one.' : 'Tap free time to add a block') + '</span></div><div class="tlc" data-pz="tline" style="height:' + Math.ceil(y) + 'px">' + h + '</div></div>';
  }

  // time → pixels on the timeline (and back), from the scale drawn last
  function Yt(tm){
    var seg = PZ._seg || []; if(!seg.length) return 0;
    var A = seg[0], Z = seg[seg.length - 1];
    if(tm < A.t0) return A.y0 - (A.t0 - tm) * PPH;
    if(tm > Z.t1) return Z.y1 + (tm - Z.t1) * PPH;
    for(var k = 0; k < seg.length; k++){ var S = seg[k]; if(tm <= S.t1 + EPS || k === seg.length - 1) return S.y0 + (Math.min(Math.max(tm, S.t0), S.t1) - S.t0) / (S.t1 - S.t0) * (S.y1 - S.y0); }
    return 0;
  }
  function Ty(y){
    var seg = PZ._seg || []; if(!seg.length) return 0;
    var A = seg[0], Z = seg[seg.length - 1];
    if(y < A.y0) return A.t0 - (A.y0 - y) / PPH;
    if(y > Z.y1) return Z.t1 + (y - Z.y1) / PPH;
    for(var k = 0; k < seg.length; k++){ var S = seg[k]; if(y <= S.y1 || k === seg.length - 1) return S.t0 + Math.max(0, y - S.y0) / (S.y1 - S.y0) * (S.t1 - S.t0); }
    return 0;
  }

  // School time to add back: the one from the suggested timetable for this class, else 8 am to 2:30 pm
  function schoolBlock(){
    var D = []; try{ D = (typeof TT_WEEKDAY !== 'undefined' && TT_WEEKDAY) || []; }catch(e){}
    var S = D.filter(function(b){ return b.type === 'locked-until-3pm'; })[0];
    var b = S ? clone(S) : { name:'School Time', icon:'🏫', type:'locked-until-3pm', time:'8:00 AM – 2:30 PM' };
    b.id = uid('cblk'); b.activities = []; return b;
  }

  // ---- drag a block on the timeline ----
  // Move: the block and every block after it move together, so dragging down opens free
  // room before it, and dragging up closes it. Drag it above an earlier block to swap them.
  // The handle at the bottom makes it longer or shorter; the blocks after it follow.
  var DR = null;
  // Dragging stays inside a normal day (5 am to 11 pm). Anything earlier or later — late-night
  // study, say — is set by hand in the form. School time never moves by dragging: it is a wall.
  var DAY0 = 5, DAY1 = 23;
  function isSchool(b){ return b && b.type === 'locked-until-3pm'; }
  function dragPlan(dh){
    var B = DR.base, i = DR.i, me = B[i], out = {}, note = '', endOf = function(x){ return x.e === null ? x.s : x.e; };
    B.forEach(function(x){ out[x.id] = { s:x.s, e:x.e }; });
    var after = B.filter(function(x, j){ return j > i; }), before = B.filter(function(x, j){ return j < i; });
    var maxEnd = after.concat([me]).reduce(function(m, x){ return Math.max(m, x.e === null ? x.s + 5 / 60 : x.e); }, 0);
    var hi = Math.max(DAY1, maxEnd), lo = Math.min(DAY0, me.s);
    function shift(list, d){ list.forEach(function(x){ out[x.id] = { s:x.s + d, e:x.e === null ? null : x.e + d }; }); }
    if(DR.mode === 'size'){
      // longer: only pushes the next blocks as far as needed. shorter: leaves free time after it.
      var fol = after.filter(function(x){ return x.s >= me.e - EPS; });
      var folEnd = fol.reduce(function(m, x){ return Math.max(m, x.e === null ? x.s + 5 / 60 : x.e); }, 0);
      var nextS = fol.reduce(function(m, x){ return Math.min(m, x.s); }, 99);
      var ne = Math.min(Math.max(me.e + dh, me.s + 5 / 60), hi);
      var push = fol.length ? Math.max(0, ne - nextS) : 0;
      if(fol.length && folEnd + push > hi){ push = Math.max(0, hi - folEnd); ne = Math.min(ne, nextS + push); }
      out[me.id] = { s:me.s, e:ne }; if(push > EPS) shift(fol, push);
      if(push > EPS) note = plural(fol.length, 'block', 'blocks') + ' after it move ' + dur(mins(push)) + ' later';
      else if(fol.length && nextS - ne > 4 / 60) note = dur(mins(nextS - ne)) + ' free after it';
      return { p:out, d:ne - me.e, note:note };
    }
    // blocks after it, up to the next school time (school never moves; it is a wall below too)
    var wallB = after.filter(function(x){ return isSchool(x.b) && x.s >= me.s; }).reduce(function(m, x){ return Math.min(m, x.s); }, 99);
    var chain = after.filter(function(x){ return !isSchool(x.b) && x.s < wallB - EPS; });
    if(dh >= 0){
      // Down: the block moves; a later block moves only if it is in the way (free time is used up first).
      var lenOf = function(x){ return x.e === null ? 5 / 60 : x.e - x.s; };
      var fol = chain.filter(function(x){ return x.s >= (me.e === null ? me.s : me.e) - EPS; });
      var limit = wallB < 99 ? wallB : Math.max(DAY1, maxEnd);
      function push(d, apply){
        var cur = (me.e === null ? me.s + 5 / 60 : me.e) + d, n = 0;
        if(apply) out[me.id] = { s:me.s + d, e:me.e === null ? null : me.e + d };
        fol.forEach(function(x){ var sh = Math.max(0, cur - x.s); if(sh > EPS){ n++; if(apply) out[x.id] = { s:x.s + sh, e:x.e === null ? null : x.e + sh }; } cur = Math.max(cur, x.s + sh + lenOf(x)); });
        return { end:cur, n:n };
      }
      var can = dh; while(can > EPS && push(can).end > limit + EPS) can = Math.round((can - 1 / 12) * 12) / 12;
      can = Math.max(0, can);
      // dragged past the middle of the next block but there is no room to push: swap with it
      var wantEnd = (me.e === null ? me.s + 5 / 60 : me.e) + dh;
      var jumpD = []; if(dh > can + EPS) fol.some(function(x){ if((x.s + x.s + lenOf(x)) / 2 < wantEnd){ jumpD.push(x); return false; } return true; });
      if(jumpD.length){
        var len0 = lenOf(me), back = jumpD[0].s - me.s;
        jumpD.forEach(function(x){ out[x.id] = { s:x.s - back, e:x.e === null ? null : x.e - back }; });
        var lastEnd = jumpD.reduce(function(m, x){ return Math.max(m, x.s + lenOf(x)); }, 0);
        out[me.id] = { s:lastEnd - len0, e:me.e === null ? null : lastEnd };
        return { p:out, d:lastEnd - len0 - me.s, note:'Goes after ' + (jumpD[jumpD.length - 1].b.name || 'the block below'), swap:true };
      }
      var r = push(can, true);
      if(can > EPS) note = dur(mins(can)) + ' free before it' + (r.n ? ' · ' + plural(r.n, 'block', 'blocks') + ' after it move too' : '');
      if(dh > can + EPS) note = (note ? note + ' · ' : '') + (wallB < 99 ? 'it must end before school starts' : 'the day ends at ' + at(limit)) + (fol.length ? ' — drag further to swap' : '');
      return { p:out, d:can, note:note };
    }
    var prevEnd = before.reduce(function(m, x){ return Math.max(m, endOf(x)); }, lo), room = Math.max(0, me.s - prevEnd);
    var wall = before.reduce(function(m, x){ return isSchool(x.b) ? Math.max(m, endOf(x)) : m; }, -1);
    var want = me.s + dh, jump = before.filter(function(x){ return !isSchool(x.b) && x.s >= wall - EPS && (x.s + endOf(x)) / 2 > want && x.s < me.s - EPS; });
    if(!jump.length){
      dh = Math.max(dh, -room);
      shift([me].concat(chain), dh);
      if(dh < -EPS) note = chain.length ? plural(chain.length, 'block', 'blocks') + ' after it move too' : '';
      if(want < me.s + dh - 2 / 60) note = (note ? note + ' · ' : '') + 'it can’t start before ' + (wall > 0 && wall >= prevEnd - EPS ? 'school ends' : prevEnd <= DAY0 + EPS ? '5 am' : at(prevEnd));
      return { p:out, d:dh, note:note };
    }
    // swap: it goes where the first jumped block started; those blocks follow straight after it
    var at0 = jump.reduce(function(m, x){ return Math.min(m, x.s); }, 99), len = me.e === null ? .25 : me.e - me.s;
    out[me.id] = { s:at0, e:me.e === null ? null : at0 + len };
    shift(jump, len);
    note = 'Goes before ' + (jump[0].b.name || 'the block above');
    return { p:out, d:at0 - me.s, note:note, swap:true };
  }
  function dragDown(e){
    var h = e.target.closest && e.target.closest('#pz2 [data-drag]'); if(!h || e.button > 0 || PZ.busy) return;
    var mode = h.getAttribute('data-drag'), el = mode === 'size' ? h.parentNode : h, box = el.closest('.tlc'); if(!box) return;
    var base = [], i = -1;
    if(mode === 'ghost'){
      var ds = PZ.tdraft && span(PZ.tdraft); if(!ds) return;
      base = [{ id:'_ghost', b:PZ.tdraft, s:ds.s, e:ds.e }]; i = 0;
    } else {
      var id = el.getAttribute('data-id');
      check(PZ.T[which()]).items.forEach(function(it){ if(it.b.id === id) i = base.length; base.push({ id:it.b.id, b:it.b, s:it.s, e:it.e }); });
      if(i < 0) return;
    }
    DR = { mode:mode, el:el, box:box, base:base, i:i, y0:e.clientY, x0:e.clientX, t0:Ty(e.clientY - box.getBoundingClientRect().top), on:false, touch:e.pointerType === 'touch', plan:null };
    if(DR.touch) DR.timer = setTimeout(function(){ if(DR){ DR.armed = true; el.classList.add('lift'); try{ navigator.vibrate && navigator.vibrate(12); }catch(x){} } }, 280);
    if(mode === 'size') e.preventDefault();
    window.addEventListener('pointermove', dragMove); window.addEventListener('pointerup', dragUp); window.addEventListener('pointercancel', dragUp);
  }
  function dragMove(e){
    if(!DR) return;
    var dy = e.clientY - DR.y0;
    if(!DR.on){
      if(DR.touch && !DR.armed){ if(Math.abs(dy) > 8 || Math.abs(e.clientX - DR.x0) > 8) dragEnd(); return; }
      if(Math.abs(dy) < 4) return;
      DR.on = true; DR.box.classList.add('dragging'); DR.el.classList.add('drag');
      var hd = DR.box.parentNode.querySelector('.tlh'); DR.tip = document.createElement('div'); DR.tip.className = 'dtip'; if(hd) hd.appendChild(DR.tip); else DR.box.appendChild(DR.tip);
      DR.room = document.createElement('div'); DR.room.className = 'room'; DR.box.appendChild(DR.room);
    }
    e.preventDefault();
    var dh = Math.round(dy / PPH * 12) / 12;
    if(DR.mode === 'ghost'){
      var g = DR.base[0], len = g.e === null ? 0 : g.e - g.s, ns = Math.max(0, Math.min(g.s + dh, (g.e === null ? LAST : 24 - len)));
      DR.plan = { p:{ _ghost:{ s:ns, e:g.e === null ? null : ns + len } }, note:'' };
    } else DR.plan = dragPlan(dh);
    var P = DR.plan.p, deep = 0;
    DR.base.forEach(function(x){
      var q = P[x.id], el = x.id === '_ghost' ? DR.el : DR.box.querySelector('.bk[data-id="' + (window.CSS && CSS.escape ? CSS.escape(x.id) : x.id) + '"]'); if(!el) return;
      var e2 = q.e === null ? q.s + .25 : q.e, y0 = Yt(q.s);
      el.style.top = (y0 + 1) + 'px'; el.style.height = Math.max(16, Yt(e2) - y0 - 2) + 'px'; deep = Math.max(deep, Yt(e2));
      el.classList.toggle('moved', Math.abs(q.s - x.s) > EPS || (q.e || 0) !== (x.e || 0));
      var sm = el.querySelector('small'); if(sm) sm.textContent = range(q);
    });
    if(deep + 40 > DR.box.offsetHeight) DR.box.style.height = Math.ceil(deep + 40) + 'px';
    var me = P[DR.base[DR.i].id], nm = DR.base[DR.i].b.name || (DR.mode === 'ghost' ? 'New block' : 'This block');
    DR.tip.innerHTML = '<b>' + esc(nm) + '</b> ' + range(me) + '<small>' + esc(DR.plan.note || 'Let go to place it here') + '</small>';
    // the free room a drag down opens up, shown while dragging
    var o = DR.base[DR.i], gapOn = DR.mode === 'move' && !DR.plan.swap && me.s - o.s > EPS;
    DR.room.style.display = gapOn ? 'flex' : 'none';
    if(gapOn){ var ry = Yt(o.s); DR.room.style.top = (ry + 1) + 'px'; DR.room.style.height = Math.max(4, Yt(me.s) - ry - 2) + 'px'; DR.room.textContent = Yt(me.s) - ry > 16 ? dur(mins(me.s - o.s)) + ' free' : ''; }
  }
  function dragEnd(){
    if(!DR) return; clearTimeout(DR.timer);
    window.removeEventListener('pointermove', dragMove); window.removeEventListener('pointerup', dragUp); window.removeEventListener('pointercancel', dragUp);
    if(DR.el) DR.el.classList.remove('lift');
    var d = DR; DR = null; return d;
  }
  function dragUp(e){
    var d = dragEnd(); if(!d || !d.on) return;
    PZ._dragAt = Date.now();
    var P = d.plan && d.plan.p, changed = d.base.filter(function(x){ var q = P && P[x.id]; return q && (Math.abs(q.s - x.s) > EPS || (q.e || 0) !== (x.e || 0)); });
    if(!changed.length || (e && e.type === 'pointercancel')){ render(); return; }
    if(d.mode === 'ghost'){ tRead(); var q = P._ghost; PZ.tdraft._s = q.s; PZ.tdraft._e = q.e; PZ.tdraft._gap = false; render(); return; }
    var L = PZ.T[which()], before = clone(L);
    changed.forEach(function(x){ var q = P[x.id], o = L.filter(function(b){ return b.id === x.id; })[0]; if(o) setTimes(o, q.s, q.e); });
    PZ.T[which()] = byTime(L);
    var dr = PZ.tdraft; if(dr && !PZ.tnew && P[dr.id]){ dr._s = P[dr.id].s; dr._e = P[dr.id].e; }
    var me = d.base[d.i], q2 = P[me.id], others = changed.length - 1;
    PZ._undo = { w:which(), list:before, name:me.b.name || 'the block' };
    if(d.plan.swap){ ttSaveKeep((me.b.name || 'Block') + ' moved to ' + range(q2) + ' · ' + d.plan.note.replace(/^Goes/, 'it now comes')); return; }
    ttSaveKeep((d.mode === 'size' ? (me.b.name || 'Block') + ' is now ' + dur(mins(q2.e - q2.s)) : (me.b.name || 'Block') + ' moved to ' + range(q2)) + (others ? ' · ' + plural(others, 'block', 'blocks') + ' after it moved too' : ''));
  }
  // save a drag without closing the form that is open
  async function ttSaveKeep(msg){
    var keep = PZ.tdraft, kn = PZ.tnew, ke = PZ.terr, ko = PZ.topen, undo = PZ._undo;
    PZ.busy = true; render();
    try{
      await window.niyamSaveTimetable(tidy(withHidden('weekday')), tidy(withHidden('weekend')));
      try{ if(typeof window.niyamRefreshPlan === 'function') window.niyamRefreshPlan(); }catch(e){}
      try{ if(typeof ttRender === 'function') ttRender(); }catch(e){}
      PZ.T = null; await ttReviewed(); toast(msg);
    }catch(err){ toast('Could not save the move — please try again.'); }
    finally{ PZ.busy = false; PZ.tdraft = keep; PZ.tnew = kn; PZ.topen = ko; PZ.terr = ke; PZ._undo = undo; render(); }
  }

  // ---- the side form ----
  function durChips(tt){
    if(tt.s === null || tt.s === undefined) return '';
    var cur = (tt.e !== null && tt.e !== undefined) ? mins(tt.e - tt.s) : -1;
    return '<div class="durs"><span>Lasts</span>' + [15, 20, 30, 45, 60, 90, 120].map(function(m){ return '<button class="' + (m === cur ? 'on' : '') + '" data-pz="tdur" data-v="' + m + '">' + dur(m) + '</button>'; }).join('') + '</div>';
  }
  function fitBox(){
    var d = PZ.tdraft, ds = span(d); if(!ds) return '';
    var es = ds.e === null ? ds.s : ds.e, prev = null, next = null, hits = [];
    PZ.T[which()].forEach(function(o){
      if(o.id === d.id) return; var sp = span(o); if(!sp) return;
      var m = ov(ds, sp), oe = sp.e === null ? sp.s : sp.e;
      if(m > 0){ hits.push({ b:o, s:sp.s, e:sp.e, oe:oe, m:m }); return; }
      if(oe <= ds.s + EPS && (!prev || oe > prev.oe)) prev = { b:o, oe:oe };
      if(sp.s >= es - EPS && (!next || sp.s < next.s)) next = { b:o, s:sp.s };
    });
    function nm(b){ return '<b>' + esc(b.name || 'another block') + '</b>'; }
    if(hits.length){
      var h = '<div class="fit bad">', fx = [], pushed = false;
      hits.sort(function(p, q){ return p.s - q.s; }).forEach(function(x){
        h += '<div>⚠ Overlaps ' + nm(x.b) + ' (' + range(x) + ') by ' + dur(x.m) + '.</div>';
        if(x.s <= ds.s + EPS){ if(x.e !== null) fx.push('<button data-pz="tfix" data-s="' + x.e + '">Start at ' + at(x.e) + '</button>'); }
        else {
          fx.push('<button data-pz="tfix" data-e="' + x.s + '">End at ' + at(x.s) + '</button>');
          if(!pushed && ds.e !== null){ pushed = true; fx.push('<button data-pz="tpush" data-s="' + x.s + '" data-m="' + mins(es - x.s) + '">Save &amp; move the blocks after it ' + dur(mins(es - x.s)) + ' later</button>'); }
        }
      });
      return h + (fx.length ? '<div class="fx">' + fx.join('') + '</div>' : '') + '<small>Or just save — the overlap is marked in red, so you can fix it later.</small></div>';
    }
    if(ds.e === null) return '<div class="fit gap">Pick how long it lasts, so the day has no gaps.' + (next ? '<div class="fx"><button data-pz="tfix" data-e="' + next.s + '">End at ' + at(next.s) + ' (when ' + esc(next.b.name || 'the next block') + ' starts)</button></div>' : '') + '</div>';
    var gb = prev ? mins(ds.s - prev.oe) : 0, ga = next ? mins(next.s - es) : 0, out = '', fx2 = [];
    if(gb > 4){ out += '<div>⏱ Leaves ' + dur(gb) + ' free after ' + nm(prev.b) + '.</div>'; fx2.push('<button data-pz="tfix" data-s="' + prev.oe + '">Start at ' + at(prev.oe) + '</button>'); }
    if(ga > 4){ out += '<div>⏱ Leaves ' + dur(ga) + ' free before ' + nm(next.b) + '.</div>'; fx2.push('<button data-pz="tfix" data-e="' + next.s + '">End at ' + at(next.s) + '</button>'); }
    if(out) return '<div class="fit gap">' + out + '<div class="fx">' + fx2.join('') + '</div><small>Free time is fine too — it just shows up on the timeline.</small></div>';
    return '<div class="fit ok">✓ Fits perfectly' + (prev ? ' — right after ' + nm(prev.b) : '') + (next ? (prev ? ' and before ' : ' — right before ') + nm(next.b) : '') + '.</div>';
  }
  // one plain sentence: what the child does and how the points come
  function typeHelp(a){
    var t = a.type || 'self', nm = esc(first()), p = num(a.pts), P = function(n){ return '<b>' + n + ' ' + (n === 1 ? 'point' : 'points') + '</b>'; };
    if(t === 'self') return nm + ' taps ✓ when it’s done and gets ' + P(p) + '.';
    if(t === 'parent') return nm + ' taps ✓ when it’s done. You check it and give up to ' + P(p) + '.';
    if(t === 'pct-calc'){ var m = num(a.maxCalcPts); return nm + ' types the marks, like 18 out of 20. Full marks gives ' + P(m) + ' — 90% gives ' + Math.round(m * .9) + '.'; }
    if(t === 'text-entry') return nm + ' types a short answer you can read later, and gets ' + P(p) + '.';
    if(t === 'wordbook') return nm + ' writes new words and what they mean, right here — they’re saved in My Dictionary. ' + P(p) + ' for every 3 words, up to 9 words a day.';
    if(t === 'link'){ var g = gameOf(a.name); return nm + ' plays ' + (g ? '<b>' + esc(g[2]) + '</b>' : 'the game') + ' in Brain Lab. The points come from the game by themselves' + (g ? ' — up to ' + g[3] : '') + '.'; }
    return esc(BUILT_IN[t] || 'Built-in task');
  }
  // one task in the form
  function taskCard(a, i, owner, wbAt){
    var t = a.type || 'self', T = TYPES.filter(function(x){ return x[0] === t; })[0], open = PZ.topen === i;
    var pl = t === 'wordbook' ? 'pts for 3 words' : t === 'pct-calc' ? 'pts for full marks' : t === 'parent' ? 'pts at most' : 'pts';
    var ptsField = (!T || t === 'link') ? '' : '<label class="pp"><input type="number" id="pz2-ta-p-' + i + '" min="0" step="1" value="' + ((t === 'pct-calc' || t === 'parent-select') ? num(a.maxCalcPts) : num(a.pts)) + '"><span>' + pl + '</span></label>';
    var del = '<button class="btn sm red" data-pz="tadel" data-i="' + i + '" title="Remove this task" style="padding:7px 9px">' + I('trash', 'width:15px;height:15px') + '</button>';
    var h = '<div class="tk' + (t === 'wordbook' ? ' wb' : t === 'link' ? ' bl' : '') + (open ? ' op' : '') + '">';
    if(t === 'link') h += '<div class="tkr"><div class="tkn">🧠 ' + esc(String(a.name || 'Brain Lab').replace(/^brain\s*lab\s*[—–-]\s*/i, 'Brain Lab · ')) + '</div>' + del + '</div>';
    else h += '<div class="tkr"><input type="text" id="pz2-ta-n-' + i + '" value="' + esc(a.name || '') + '" placeholder="What should ' + esc(first()) + ' do?">' + ptsField + del + '</div>';
    if(!T) return h + '<div class="tkh">' + typeHelp(a) + '</div></div>';
    // how it works: one line that says it all; tap to change
    h += '<button class="how' + (open ? ' on' : '') + '" data-pz="thow" data-i="' + i + '"><span class="hi">' + T[1] + '</span><span class="ht"><b>' + esc(T[2]) + '</b><span>' + typeHelp(a) + '</span></span><span class="hc">' + (open ? 'Close' : 'Change') + '</span></button>';
    if(open){
      var used = gamesUsed(a), allGames = GAMES.every(function(g){ return used[g[0]]; });
      h += '<div class="hows"><div class="hq">How does ' + esc(first()) + ' do this task?</div>' + TYPES.map(function(x){
        var why = '';
        if(x[0] === 'wordbook' && t !== 'wordbook' && (owner || wbAt >= 0)) why = 'Already in ' + (owner || 'this block');
        if(x[0] === 'link' && t !== 'link' && allGames) why = 'All 4 games are already in the day';
        return '<button class="' + (x[0] === t ? 'on' : '') + '" data-pz="ttyp" data-i="' + i + '" data-v="' + x[0] + '"' + (why ? ' disabled' : '') + '><span class="hi">' + x[1] + '</span><span class="ht"><b>' + esc(x[2]) + '</b><span>' + esc(why || x[3]) + '</span></span></button>';
      }).join('') + '</div>';
    }
    if(t === 'link'){
      var us = gamesUsed(a), cur = gameOf(a.name);
      h += '<div class="gms">' + GAMES.map(function(g){
        var on = cur && cur[0] === g[0], off = !on && us[g[0]];
        return '<button class="' + (on ? 'on' : '') + '" data-pz="tgame" data-i="' + i + '" data-v="' + g[0] + '"' + (off ? ' disabled title="Already in ' + esc(us[g[0]]) + ' — a game counts once a day"' : '') + '><span>' + g[1] + '</span><b>' + esc(g[2]) + '</b><small>' + (off ? 'in ' + esc(us[g[0]]) : 'up to ' + g[3] + ' pts') + '</small></button>';
      }).join('') + '</div>';
      if(!cur) h += '<div class="sn br">Pick a game, so the points can come from Brain Lab.</div>';
      if(brainOff()) h += '<div class="sn">Brain Lab is switched off in Settings, so ' + esc(first()) + ' won’t see this task until you switch it on.</div>';
    }
    return h + '<div id="pz2-ta-x-' + i + '">' + taskNote(i, a.name) + '</div></div>';
  }
  function ttEditor(){
    var b = PZ.tdraft, kind = b.type === 'break' || b.type === 'locked-until-3pm' ? b.type : 'normal', tt = { s:b._s, e:b._e };
    var step = function(n, t){ return PZ.tnew ? '<i class="stp">' + n + '</i>' + t : t; };
    var h = '<div class="card"><div class="ch"><div><div class="eyebrow">' + (PZ.tnew ? 'New block' : 'Editing') + ' · ' + (which() === 'weekend' ? 'holiday' : 'school day') + '</div><h2 style="margin-top:2px">' + esc((b.icon ? b.icon + ' ' : '') + (b.name || 'A new block')) + '</h2></div><button class="btn sm" data-pz="tclose" title="Close">' + I('x', 'width:14px;height:14px') + '</button></div>';
    if(PZ.tnew) h += '<label class="fl" style="margin-top:0">' + step(1, 'What is it?') + '</label>' + tplGrid(false, 'ttpl', b._tpl);
    h += '<label class="fl"' + (PZ.tnew ? '' : ' style="margin-top:0"') + '>' + step(2, 'When') + '</label>'
      + '<div class="when"><span>Starts</span>' + pickT('pz2-tb-s', tt.s, tt.s === null) + '<span>Ends</span>' + pickT('pz2-tb-e', tt.e, true) + '</div>'
      + durChips(tt) + fitBox();
    h += '<label class="fl">' + step(3, 'Name & picture') + '</label><input type="text" id="pz2-tb-name" maxlength="60" value="' + esc(b.name || '') + '" placeholder="e.g. Homework">'
      + '<div class="icos">' + ICONS.map(function(x){ return '<button class="' + (x === b.icon ? 'on' : '') + '" data-pz="ticon" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div>'
      + '<div class="kseg">' + KINDS.map(function(k){ return '<button class="' + (k[0] === kind ? 'on' : '') + '" data-pz="tkind" data-v="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>';
    if(kind === 'normal'){
      var owner = wbOwner(b.id), acts = b.activities || [], wbAt = -1;
      acts.forEach(function(a, i){ if(wbAt < 0 && a.type === 'wordbook') wbAt = i; });
      var tot = blockPts(b);
      h += '<label class="fl">' + step(4, 'Tasks') + (tot ? ' <span class="fln">· up to ' + tot + ' points</span>' : '') + '</label>';
      acts.forEach(function(a, i){ h += taskCard(a, i, owner, wbAt); });
      h += '<div class="tadd"><button class="btn" data-pz="taadd">' + I('plus') + 'Add a task</button>'
        + (!owner && wbAt < 0 ? '<button class="btn wbb" data-pz="tawb">📖 Add “3 new words”</button>' : '')
        + (!GAMES.every(function(g){ return gamesUsed(null)[g[0]]; }) ? '<button class="btn blb" data-pz="tabl">🧠 Add a Brain Lab game</button>' : '') + '</div>';
      if(owner && wbAt < 0) h += '<div class="tkh">“3 new words” is in ' + esc(owner) + '. A day can have it only once.</div>';
    } else {
      h += '<div class="tkh" style="margin-top:10px">' + (kind === 'break' ? 'A break has no tasks and no points — ' + esc(first()) + ' just rests.' : 'School time has no tasks. The tasks after it open when it ends.') + '</div>';
    }
    if(PZ.terr) h += '<div class="terr">' + esc(PZ.terr) + '</div>';
    h += '<div style="display:flex;gap:10px;margin-top:16px"><button class="btn dark" style="flex:1" data-pz="tsave"' + (PZ.busy ? ' disabled' : '') + '>' + (PZ.tnew ? 'Add this block' : 'Save changes') + '</button>'
      + (PZ.tnew ? '<button class="btn" data-pz="tclose">Cancel</button>' : '<button class="btn red" data-pz="tbdel">' + I('trash') + 'Delete</button>') + '</div>'
      + '<div style="color:var(--mute);font-size:12px;margin-top:8px">Changes start from the next day ' + esc(first()) + ' opens. Approved days never change.</div></div>';
    return h;
  }
  function pageTimetable(){
    if(PZ.tt === null){ var w = false; try{ w = ttIsWeekendSchedule(); }catch(e){} PZ.tt = w ? 'holiday' : 'school'; }
    ttLoad();
    var list = PZ.T[which()], R = check(list), mx = list.reduce(function(a, b){ return a + (b.type === 'break' || b.type === 'locked-until-3pm' ? 0 : blockPts(b)); }, 0);
    var row = function(b){
      var t = times(b), brk = b.type === 'break' || b.type === 'locked-until-3pm', pts = brk ? 0 : blockPts(b), sel = PZ.tdraft && !PZ.tnew && PZ.tdraft.id === b.id, O = R.ovl[b.id];
      var tasks = (b.activities || []).map(function(a){ return '<i' + (a.type === 'wordbook' ? ' class="wbc"' : a.type === 'link' ? ' class="blc"' : '') + '>' + (a.type === 'wordbook' ? '📖 ' : a.type === 'link' ? '🧠 ' : '') + esc(a.type === 'link' ? String(a.name || '').replace(/^brain\s*lab\s*[—–-]\s*/i, '') : (a.name || '')) + ((a.type === 'parent' || a.type === 'parent-select') ? ' · you score' : '') + '</i>'; }).join('');
      var warn = O ? '<div class="ow">⚠ Overlaps ' + O.map(function(x){ return esc(x.b.name || 'another block') + ' by ' + dur(x.m); }).join(', ') + ' — tap to fix</div>' : '';
      return '<button class="r' + (brk ? ' brk' : '') + (sel ? ' sel' : '') + (O ? ' ovl' : '') + '" data-pz="tsel" data-id="' + esc(b.id) + '"><div class="tm">' + (t.s !== null ? hm(t.s) + '<small>' + (t.e !== null ? 'to ' + hm(t.e) + ' ' + ap(t.e) : ap(t.s) + ' · no end') + '</small>' : '<small>no time</small>') + '</div><div class="dt"></div>'
        + '<div class="nm"><b>' + esc((b.icon ? b.icon + ' ' : '') + (b.name || 'New block')) + '</b>' + (tasks ? '<div class="chips">' + tasks + '</div>' : (brk ? '<div style="color:var(--mute);font-size:12.5px">' + (b.type === 'break' ? 'Break' : 'School time') + '</div>' : '')) + warn + '</div>'
        + '<div>' + (pts ? '<span class="num" style="font-size:17px">' + pts + '</span> <span style="color:var(--mute);font-size:12px">pts</span>' : '') + '</div></button>';
    };
    var noSchool = which() === 'weekday' && !list.some(isSchool), named = noSchool ? list.filter(function(b){ return /school/i.test(b.name || '') && b.type !== 'break'; })[0] : null;
    var schoolRow = !noSchool ? '' : named
      ? '<div class="schmiss"><span class="si">🏫</span><span><b>“' + esc(named.name) + '” is a normal block</b><small>Make it school time, so the tasks after it open only when school ends and ' + esc(first()) + ' can’t tick them during school.</small></span><button class="btn dark sm" data-pz="tmkschool" data-id="' + esc(named.id) + '">Make it school time</button></div>'
      : '<div class="schmiss"><span class="si">🏫</span><span><b>School time is missing</b><small>Every school day has it. Tasks after it open when school ends, so ' + esc(first()) + ' can’t tick them during school.</small></span><button class="btn dark sm" data-pz="tschool">Add school time</button></div>';
    // a day that starts in the middle of the night is almost always a slip — offer to move it all back
    if(R.items.length && R.first < DAY0 - EPS){
      var to = which() === 'weekend' ? 7 : 6;
      schoolRow = '<div class="schmiss early"><span class="si">⏰</span><span><b>The day starts at ' + at(R.first) + '</b><small>That’s probably a slip. Move every block later together, keeping the same order and lengths, so the day starts at ' + at(to) + '.</small></span><button class="btn dark sm" data-pz="tshiftday" data-v="' + to + '">Start the day at ' + at(to) + '</button></div>' + schoolRow;
    }
    var rows = schoolRow;
    list.forEach(function(b){
      var g = R.gapAt[b.id];
      if(g) rows += '<button class="gaprow" data-pz="tgap" data-s="' + g.s + '" data-e="' + g.e + '"><span>⏱</span><span><b>' + dur(mins(g.e - g.s)) + ' not planned</b> · ' + at(g.s) + ' to ' + at(g.e) + '</span><span class="go">+ Add a block here</span></button>';
      rows += row(b);
    });
    if(list.length) rows += '<button class="addend" data-pz="tbadd">' + I('plus') + 'Add a block' + (R.last !== null ? ' after ' + at(R.last) : '') + '</button>';
    var custom = !!(window.TT_CUSTOM && ((window.TT_CUSTOM.weekday || []).length || (window.TT_CUSTOM.weekend || []).length));
    var hid = PZ.T.hidden[which()] || { blocks:[], acts:{} }, nHid = hid.blocks.length + Object.keys(hid.acts).length;
    var h = '<div class="head"><div><div class="eyebrow">Timetable</div><h1>' + esc(first()) + '’s <em>day</em>, block by block</h1><p>'
      + plural(list.filter(function(b){ return b.type !== 'break' && b.type !== 'locked-until-3pm'; }).length, 'block', 'blocks') + ' · up to ' + fmtN(mx) + ' points · ' + (custom && !ttPending() ? 'your own timetable' : 'the recommended timetable for ' + esc(window.niyamChildClass || 'this class')) + '</p></div>'
      + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div class="seg"><button class="' + (PZ.tt === 'school' ? 'on' : '') + '" data-pz="tt" data-v="school" style="padding:10px 16px">School day timetable</button><button class="' + (PZ.tt === 'holiday' ? 'on' : '') + '" data-pz="tt" data-v="holiday" style="padding:10px 16px">Holiday timetable</button></div>'
      + '<button class="btn dark" data-pz="tbadd">' + I('plus') + 'Add a block</button></div></div>';
    if(R.items.length) h += '<div class="tth"><span class="t-mute">🕒 ' + at(R.first) + ' to ' + at(R.last) + '</span>'
      + (R.gaps.length ? '<span class="t-brass">⏱ ' + plural(R.gaps.length, 'gap', 'gaps') + ' · ' + dur(R.free) + ' not planned</span>' : '<span class="t-sage">✓ No gaps</span>')
      + (R.nOvl ? '<span class="t-rust">⚠ ' + plural(R.nOvl, 'overlap', 'overlaps') + ' — marked in red</span>' : '<span class="t-sage">✓ No overlaps</span>')
      + (PZ._undo && PZ._undo.w === which() ? '<button class="undo" data-pz="tundo"' + (PZ.busy ? ' disabled' : '') + '>↶ Undo the move</button>' : '') + '</div>';
    var pd = {}; try{ pd = (window.niyamProfileData && window.niyamProfileData()) || {}; }catch(e){}
    if(pd.tt_review_pending === true)
      h += '<div class="card" style="margin-bottom:16px;background:#FFF8EC;border-color:#F1DDB5;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap">'
        + '<div style="flex:1;min-width:240px"><b style="font-size:15px">This is the recommended timetable' + (window.niyamChildClass ? ' for ' + esc(window.niyamChildClass) : '') + '.</b>'
        + '<div style="color:var(--mute);font-size:13.5px;margin-top:3px">Tap any block to change it, add or remove tasks, and check both the school day and holiday timetables. When it suits ' + esc(first()) + '’s routine, save your changes — or keep it as it is.</div></div>'
        + '<button class="btn dark" data-pz="ttkeep"' + (PZ.busy ? ' disabled' : '') + '>Keep the suggested timetable</button></div>';
    var main = list.length ? '<div class="card tt">' + rows + '</div>'
      : '<div class="card ttempty">' + schoolRow + '<div class="eyebrow">Start here</div><h2>Let’s build ' + esc(first()) + '’s ' + (which() === 'weekend' ? 'holiday' : 'school day') + '</h2>'
        + '<p>Pick the first block. Each new block starts where the last one ends, so you never have to work out the times. You can also tap a time on the left.</p>'
        + tplGrid(true, 'tnewtpl', '')
        + '<button class="lnk b" data-pz="tdefault" style="margin-top:14px">Or start from the suggested timetable for ' + esc(window.niyamChildClass || 'this class') + '</button></div>';
    h += '<div class="ttgrid' + (PZ.tdraft ? ' edon' : '') + '">' + timeline(R) + '<div>' + main
      + '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:12px 4px 0;color:var(--mute);font-size:12.5px"><span>Tap a block to change it.' + (nHid ? ' Blocks of switched-off parts of the app are kept aside and come back if you switch them on.' : '') + '</span>'
      + (list.length ? '<button class="lnk" data-pz="tdefault">Use the suggested timetable</button>' : '') + '</div></div>'
      + (PZ.tdraft ? '<div class="ted">' + ttEditor() + '</div>' : '') + '</div>';
    return h;
  }
  // Overlaps are allowed now (they are marked in red); only real mistakes stop a save.
  function ttProblem(list, b){
    if(!String(b.name || '').trim()) return 'Please give the block a name.';
    if(b._s === null || b._s === undefined) return 'Please set a start time.';
    if(b._e !== null && b._e !== undefined && b._e <= b._s) return 'The block ends before it starts. Please check the end time.';
    if(b.type !== 'break' && b.type !== 'locked-until-3pm'){
      var n = (b.activities || []).filter(function(a){ return a.type === 'wordbook'; }).length, owner = wbOwner(b.id);
      if(n > 1) return 'Only one “3 new words” task is allowed in a day.';
      if(n && owner) return '“3 new words” is already in ' + owner + '. A day can have it only once — remove it there first.';
    }
    return '';
  }
  function ttPending(){ try{ return ((window.niyamProfileData && window.niyamProfileData()) || {}).tt_review_pending === true; }catch(e){ return false; } }
  // The parent has looked at the timetable: the note on the child's Today page goes away for good.
  async function ttReviewed(){
    var pd = {}; try{ pd = (window.niyamProfileData && window.niyamProfileData()) || {}; }catch(e){}
    if(pd.tt_review_pending !== true || !window.niyamSaveProfileData) return;
    try{ await window.niyamSaveProfileData({ tt_review_pending:false }); }catch(e){ console.warn('[parent zone] timetable note:', e); }
    try{ if(window.niyamToday) window.niyamToday.light(); }catch(e){}
  }
  async function ttSaveAll(msg){
    PZ._undo = null; PZ.busy = true; render();
    try{
      await window.niyamSaveTimetable(tidy(withHidden('weekday')), tidy(withHidden('weekend')));
      try{ if(typeof window.niyamRefreshPlan === 'function') window.niyamRefreshPlan(); }catch(e){}
      try{ if(typeof ttRender === 'function') ttRender(); }catch(e){}
      PZ.T = null; PZ.tdraft = null; PZ.tnew = false; PZ.terr = '';
      await ttReviewed();
      toast(msg); return true;
    }catch(err){ PZ.terr = 'Could not save: ' + (err && err.message ? err.message : err) + ' — your changes are still here, try again.'; return false; }
    finally{ PZ.busy = false; render(); }
  }

  // ======================================================================================
  // REWARDS
  // ======================================================================================
  function rwList(){
    var list = null; try{ list = JSON.parse(localStorage.getItem('vaanya_admin_rewards') || 'null'); }catch(e){}
    if(!Array.isArray(list) || !list.length) list = window.niyamRewardDefaults ? window.niyamRewardDefaults() : [];
    return list;
  }
  function lvOf(r){ if(r.level) return r.level; var p = num(r.pts); return p <= 150 ? 'everyday' : p <= 600 ? 'weekend' : p <= 3500 ? 'big' : 'dream'; }
  function daysFor(p){ var n = Math.max(1, Math.round(p / goodDay())); return p < 250 ? '' : 'about ' + n + ' good days'; }
  function pageRewards(){
    var list = rwList(), edit = PZ.rw ? (PZ.rwNew ? PZ.rw : list.find(function(r){ return String(r.id) === String(PZ.rw.id); }) && PZ.rw) : null;
    var h = '<div class="head"><div><div class="eyebrow">Rewards</div><h1>' + esc(first()) + '’s <em>rewards</em> list</h1><p>' + plural(list.length, 'reward', 'rewards') + '. ' + esc(first()) + ' claims them on the Rewards page with your PIN.</p></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-pz="rwreset">Back to the suggested list</button><button class="btn dark" data-pz="rwadd">' + I('plus') + 'Add a reward</button></div></div>';
    var cat = '';
    LEVELS.forEach(function(L){
      var items = list.filter(function(r){ return lvOf(r) === L[0]; }).sort(function(a, b){ return num(a.pts) - num(b.pts); }); if(!items.length) return;
      cat += '<div class="blk" style="margin-top:16px"><span>' + L[1] + (L[2] ? ' · ' + L[2] : '') + '</span><span>' + items.length + '</span></div>';
      items.forEach(function(r){
        cat += '<div class="rw' + (edit && !PZ.rwNew && String(edit.id) === String(r.id) ? ' sel' : '') + (r.active === false ? ' off' : '') + '"><span class="e">' + esc(r.icon || '🎁') + '</span><span class="n">' + esc(r.title || '') + '</span><span class="d">' + daysFor(num(r.pts)) + '</span>'
          + '<span class="s">' + fmtN(r.pts) + ' <span style="font-family:Inter;color:var(--mute);font-size:12px">★</span></span>'
          + '<span class="a"><button data-pz="rwedit" data-id="' + esc(r.id) + '" title="Edit">' + I('pen') + '</button><button data-pz="rwdel" data-id="' + esc(r.id) + '" title="Delete">' + I('trash') + '</button></span></div>';
      });
    });
    var side = '';
    if(edit){
      var e = edit;
      side = '<div class="card" style="position:sticky;top:20px"><div class="ch"><div><div class="eyebrow">' + (PZ.rwNew ? 'New reward' : 'Editing') + '</div><h2 style="margin-top:2px">' + esc(e.title || 'A new reward') + '</h2></div><button class="btn sm" data-pz="rwclose">' + I('x', 'width:14px;height:14px') + '</button></div>'
        + '<label class="fl">Reward</label><input type="text" id="pz2-rw-title" maxlength="80" value="' + esc(e.title || '') + '" placeholder="e.g. A trip to the park">'
        + '<label class="fl">Picture</label><div class="emo">' + EMOJI.map(function(x){ return '<button class="' + (x === e.icon ? 'on' : '') + '" data-pz="rwicon" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="fl">Stars</label><input type="number" id="pz2-rw-pts" min="10" step="10" value="' + num(e.pts) + '"></div>'
        + '<div><label class="fl">Kind</label><select id="pz2-rw-level">' + LEVELS.map(function(L){ return '<option value="' + L[0] + '"' + (lvOf(e) === L[0] ? ' selected' : '') + '>' + L[1] + '</option>'; }).join('') + '</select></div></div>'
        + '<div class="set" style="padding:14px 0 4px;border-top:0"><div class="tx"><b>Once a day</b><span>It can be claimed only once a day</span></div><button class="tog' + ((e.daily === true || (e.daily === undefined && lvOf(e) === 'everyday')) ? ' on' : '') + '" data-pz="rwdaily"></button></div>'
        + '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn dark" style="flex:1" data-pz="rwsave"' + (PZ.busy ? ' disabled' : '') + '>Save</button>' + (PZ.rwNew ? '' : '<button class="btn red" data-pz="rwdel" data-id="' + esc(e.id) + '">' + I('trash') + 'Delete</button>') + '</div></div>';
    }
    return h + '<div class="cols edcols" style="grid-template-columns:minmax(0,1fr) ' + (edit ? '360px' : '0') + '"><div class="card" style="padding-top:6px">' + cat + '</div><div>' + side + '</div></div>';
  }
  function rwRead(){
    var e = PZ.rw; if(!e) return;
    if($('pz2-rw-title')) e.title = $('pz2-rw-title').value.trim();
    if($('pz2-rw-pts')) e.pts = num($('pz2-rw-pts').value);
    if($('pz2-rw-level')) e.level = $('pz2-rw-level').value;
  }
  async function rwSave(list, msg){
    PZ.busy = true; render();
    try{ await window.niyamSaveRewards(list); toast(msg); try{ if(window.niyamStarBank) window.niyamStarBank.render(); }catch(e){} return true; }
    catch(err){ alert(err && err.message ? err.message : String(err)); return false; }
    finally{ PZ.busy = false; render(); }
  }

  // ======================================================================================
  // SETTINGS
  // ======================================================================================
  function pageSettings(){
    var F = window.niyamFeatures || {}, pin = PZ.pin;
    var optional = [['brainlab', 'Brain Lab', 'Maths, logic, sudoku and riddles every day'], ['progress', 'Progress', 'Points and streaks over time']];
    var always = [['Daily timetable', 'The day, block by block'], ['Review & approval', 'Points are banked only when you approve'], ['Star Bank & rewards', 'Saving up, and claiming rewards with your PIN'], ['Geeta', 'One shloka at a time, mastered with you'], ['My Dictionary', 'Three new words a day'], ['Act of Kindness', 'One surprise act a day']];
    var h = '<div class="head"><div><div class="eyebrow">Settings</div><h1>Family <em>settings</em></h1></div></div><div class="cols" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><div class="stack">';
    h += '<div class="card"><div class="ch"><h2>Child</h2></div><div style="display:flex;gap:16px;align-items:center"><div style="width:60px;height:60px;border-radius:50%;background:var(--paper2);display:flex;align-items:center;justify-content:center;font-size:28px;box-shadow:0 0 0 2px var(--brass2);overflow:hidden;flex:0 0 auto">' + avatar() + '</div>'
      + '<div><div class="serif" style="font-size:22px">' + esc(child()) + '</div><div style="color:var(--mute)">' + esc(window.niyamChildClass || '') + '</div></div></div></div>';
    h += '<div class="card"><div class="ch"><h2>Parent PIN</h2></div>';
    if(pin){
      h += '<div style="display:grid;gap:10px"><div><label class="fl" style="margin-top:0">Current PIN</label><input type="password" inputmode="numeric" maxlength="4" id="pz2-pin0"></div>'
        + '<div><label class="fl" style="margin-top:0">New PIN (4 numbers)</label><input type="password" inputmode="numeric" maxlength="4" id="pz2-pin1"></div>'
        + '<div><label class="fl" style="margin-top:0">New PIN again</label><input type="password" inputmode="numeric" maxlength="4" id="pz2-pin2"></div></div>'
        + (pin.err ? '<div style="color:var(--rust);font-weight:600;margin-top:10px">' + esc(pin.err) + '</div>' : '')
        + '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn dark" data-pz="pinsave"' + (PZ.busy ? ' disabled' : '') + '>Save new PIN</button><button class="btn" data-pz="pinx">Cancel</button></div>';
    } else h += '<div class="set" style="padding-top:0"><div class="tx"><b>4-number PIN</b><span>Opens the Parent Zone and confirms rewards</span></div><button class="btn" data-pz="pin">Change PIN</button></div>';
    h += '</div>';
    h += '<div class="card"><div class="ch"><h2>Your data</h2></div>'
      + '<div class="set"><div class="tx"><b>Download a backup</b><span>All days, words and rewards in one file</span></div><button class="btn" data-pz="backup">' + I('dl') + 'Download</button></div>'
      + '<div class="set"><div class="tx"><b>Clear the open day</b><span>Clears the ticks on the day that is open on ' + esc(first()) + '’s page. Approved days are kept.</span></div><button class="btn red" data-pz="clear">Clear day</button></div>'
      + '<div class="set"><div class="tx"><b>Log out</b><span>You will need your email and password to come back</span></div><button class="btn" data-pz="logout">' + I('out') + 'Log out</button></div>'
      + delBlock() + '</div>' + aboutLine();
    h += '</div><div class="stack"><div class="card"><div class="ch"><h2>What ' + esc(first()) + ' sees</h2></div>'
      + optional.map(function(o){ var on = F[o[0]] !== false; return '<div class="set"><div class="tx"><b>' + o[1] + '</b><span>' + o[2] + '</span></div><button class="tog' + (on ? ' on' : '') + '" data-pz="feat" data-k="' + o[0] + '"' + (PZ.busy ? ' disabled' : '') + '></button></div>'; }).join('')
      + always.map(function(o){ return '<div class="set"><div class="tx"><b>' + esc(o[0]) + '</b><span>' + esc(o[1]) + '</span></div><span class="tag t-mute">always on</span></div>'; }).join('')
      + '</div></div></div>';
    return h;
  }
  // ---- Delete the account (Google Play requires this inside the app) ---------------------------
  // Everything is removed at once by the database function delete_my_account()
  // (database/delete-account.sql): every row of this family in every table, then
  // the login itself. It runs as one step, so it either all goes or nothing goes.
  // which build is running, and whether the lessons come from private storage (17 Nov 2026)
  function aboutLine(){
    var C = {}; try{ C = (window.niyamContent && window.niyamContent()) || {}; }catch(e){}
    var safe = (C.secure || 0) + (C.saved || 0), t = C.total || 0;
    var txt = !C.done ? '' : C.open ? 'Content: ' + safe + ' of ' + t + ' files protected · ' + C.open + ' still public' : 'Content: protected (' + safe + ' of ' + t + ' files load only after login)';
    return '<div style="color:var(--mute);font-size:12px;text-align:center;margin:14px 0 4px">Version ' + esc(String(window.NIYAM_BUILD || '')) + (txt ? '<br>' + txt : '') + '</div>';
  }
  function delBlock(){
    var D = PZ.del;
    if(!D) return '<div class="set"><div class="tx"><b>Delete account</b><span>Removes ' + esc(first()) + '’s account and all its data for good</span></div><button class="btn red" data-pz="delask">Delete account</button></div>';
    return '<div class="set" style="display:block"><div class="delbox">'
      + '<h3>Delete this account for good?</h3>'
      + '<p>This removes, straight away and for ever:</p>'
      + '<ul><li>' + esc(first()) + '’s profile, timetable and settings</li><li>every day, point, Star Bank balance and reward</li><li>all dictionary words, Brain Lab progress and acts of kindness</li><li>your login (' + esc(window.niyamUserEmail || 'this email') + ')</li></ul>'
      + '<p>It cannot be undone. If you may want the data later, <b>download a backup first</b>.</p>'
      + '<div class="row2"><div><label class="fl">Parent PIN</label><input type="password" inputmode="numeric" maxlength="4" id="pz2-del-pin" autocomplete="off"></div>'
      + '<div><label class="fl">Type DELETE to confirm</label><input type="text" id="pz2-del-word" autocomplete="off" autocapitalize="characters" spellcheck="false"></div></div>'
      + (D.err ? '<div style="color:var(--rust);font-weight:600;margin-top:10px">' + esc(D.err) + '</div>' : '')
      + '<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"><button class="btn solidred" data-pz="delgo"' + (PZ.busy ? ' disabled' : '') + '>' + (PZ.busy ? 'Deleting…' : 'Delete everything') + '</button>'
      + '<button class="btn" data-pz="delbackup">' + I('dl') + 'Download a backup first</button><button class="btn" data-pz="delx"' + (PZ.busy ? ' disabled' : '') + '>Cancel</button></div>'
      + '</div></div>';
  }
  async function deleteAccount(){
    var pin = ($('pz2-del-pin') || {}).value || '', word = String(($('pz2-del-word') || {}).value || '').trim().toUpperCase();
    if(!window.niyamCheckPin(pin)){ PZ.del = { err:'The PIN is not right.' }; render(); return; }
    if(word !== 'DELETE'){ PZ.del = { err:'Type the word DELETE in the box to confirm.' }; render(); return; }
    if(!confirm('Last check: delete ' + first() + '’s account and all its data for ever?\n\nThis cannot be undone.')) return;
    PZ.busy = true; render();
    try{
      var r = await window.sb.rpc('delete_my_account');
      if(r.error) throw new Error(r.error.message);
    }catch(err){
      PZ.busy = false;
      PZ.del = { err:'Could not delete the account: ' + (err && err.message ? err.message : err) + '. Nothing was removed. Check the internet connection and try again.' };
      render(); return;
    }
    // The login no longer exists: forget it on this device, with every cached copy of the family's data.
    try{ await window.sb.auth.signOut({ scope:'local' }); }catch(e){}
    try{ localStorage.clear(); sessionStorage.clear(); localStorage.setItem('niyam_account_deleted', '1'); }catch(e){}
    location.reload();
  }
  async function savePin(){
    var a = ($('pz2-pin0') || {}).value || '', b = ($('pz2-pin1') || {}).value || '', c = ($('pz2-pin2') || {}).value || '';
    if(!window.niyamCheckPin(a)){ PZ.pin = { err:'The current PIN is not right.' }; render(); return; }
    if(!/^\d{4}$/.test(b)){ PZ.pin = { err:'The new PIN must be 4 numbers.' }; render(); return; }
    if(b !== c){ PZ.pin = { err:'The two new PINs are not the same.' }; render(); return; }
    PZ.busy = true; render();
    try{ await window.niyamSavePin(b); PZ.pin = null; toast('New PIN saved.'); }
    catch(err){ PZ.pin = { err:'Could not save: ' + (err && err.message ? err.message : err) }; }
    finally{ PZ.busy = false; render(); }
  }
  async function toggleFeature(k){
    var F = Object.assign({}, window.niyamFeatures || {}), on = F[k] !== false;
    if(!confirm((on ? 'Hide ' : 'Show ') + (k === 'brainlab' ? 'Brain Lab' : 'Progress') + ' on ' + first() + '’s app?\n\nThe app reloads to apply it.')) return;
    PZ.busy = true; render();
    try{
      var pd = window.niyamProfileData() || {}, feats = Object.assign({}, pd.features || {}); feats[k] = !on;
      await window.niyamSaveProfileData({ features:feats });
      try{ sessionStorage.setItem('pz2-msg', (k === 'brainlab' ? 'Brain Lab' : 'Progress') + (on ? ' is now switched off.' : ' is now switched on.')); }catch(e){}
      location.reload();
    }catch(err){ PZ.busy = false; alert('Could not save: ' + (err && err.message ? err.message : err)); render(); }
  }

  // ======================================================================================
  // clicks
  // ======================================================================================
  async function onClick(e){
    if(PZ._dragAt && Date.now() - PZ._dragAt < 350) return;
    var b = e.target.closest('[data-pz]'); if(!b || b.disabled) return;
    var act = b.getAttribute('data-pz'), date = b.getAttribute('data-date'), id = b.getAttribute('data-id'), v = b.getAttribute('data-v'), E;
    if(act === 'go'){ PZ.rw = null; go(b.getAttribute('data-p')); return; }
    if(act === 'leave'){ var bk = $('ns-pz-back'); if(bk) bk.click(); return; }
    // Today
    if(act === 'award'){ PZ.focus = date; E = R().edits(date); var n = num(v); if(E.awards[id] === n) delete E.awards[id]; else { E.awards[id] = n; delete E.later[id]; } render(); return; }
    if(act === 'kind'){ if(date) PZ.focus = date; var kv = v === 'redo' ? 'redo' : num(v); PZ.kind[id] = PZ.kind[id] === kv ? undefined : kv; if(PZ.kind[id] === undefined) delete PZ.kind[id]; render(); return; }
    if(act === 'grade'){ PZ.focus = date; E = R().edits(date); var g = b.getAttribute('data-g'); E.grade = E.grade === g ? '' : g; render(); return; }
    if(act === 'open'){ PZ.open[date] = !PZ.open[date]; render(); return; }
    if(act === 'adjopen'){ PZ.adj = { date:date, s:num(b.getAttribute('data-s')), amt:0, why:'' }; PZ.focus = date; render(); var f = $('pz2-adj-why'); if(f) f.focus(); return; }
    if(act === 'adjclose'){ PZ.adj = null; render(); return; }
    if(act === 'adjamt'){ adjRead(); PZ.adj.amt = num(v); var ai = $('pz2-adj-amt'); if(ai) ai.value = ''; render(); return; }
    if(act === 'adjwhy'){ adjRead(); PZ.adj.why = v; render(); return; }
    if(act === 'adjadd'){
      adjRead(); var F = PZ.adj; if(!F) return;
      if(!(F.amt >= 1 && F.amt <= 100)){ F.err = 'Choose how many points (1 to 100).'; render(); return; }
      if(String(F.why || '').trim().length < 3){ F.err = 'Please write a short reason. ' + first() + ' will see it.'; render(); return; }
      var pts = F.s * F.amt, why = String(F.why).trim();
      if(b.getAttribute('data-ap') === '1'){
        if(!confirm((pts > 0 ? 'Add a bonus of ' + pts : 'Deduct ' + (-pts)) + ' points?\n\n“' + why + '”\n\nThis changes ' + first() + '’s Star Bank now.')) return;
        PZ.busy = true; render();
        try{ await R().adjustApproved(date, pts, why); toast(pts > 0 ? '+' + pts + ' bonus points added' : (-pts) + ' points deducted'); PZ.adj = null; }
        catch(err){ alert('Could not save: ' + (err && err.message ? err.message : err)); }
        finally{ PZ.busy = false; render(); }
        return;
      }
      R().edits(date).adjust.push({ pts:pts, reason:why, at:new Date().toISOString() }); PZ.adj = null; PZ.focus = date; render();
      toast(pts > 0 ? 'Bonus of +' + pts + ' added to this day — it counts when you approve' : (-pts) + ' points will be deducted when you approve');
      return;
    }
    if(act === 'adjdel'){
      var ix = num(b.getAttribute('data-i'));
      if(b.getAttribute('data-ap') === '1'){
        if(!confirm('Remove this bonus or deduction? ' + first() + '’s Star Bank changes back now.')) return;
        PZ.busy = true; render();
        try{ await R().adjustApproved(date, null, null, ix); toast('Removed'); }catch(err){ alert('Could not save: ' + (err && err.message ? err.message : err)); }
        finally{ PZ.busy = false; render(); }
        return;
      }
      R().edits(date).adjust.splice(ix, 1); render(); return;
    }
    if(act === 'exp'){ PZ.exp[date] = !PZ.exp[date]; if(PZ.exp[date]) PZ.focus = date; if(!PZ.exp[date]) delete PZ.open[date]; render(); return; }
    if(act === 'apopen'){ PZ.apOpen = PZ.apOpen || {}; PZ.apOpen[date] = !PZ.apOpen[date]; render(); return; }
    if(act === 'apw'){ PZ.apw = Math.min(0, (PZ.apw || 0) + num(v)); PZ.apOpen = {}; render(); return; }
    if(act === 'goday'){ PZ.exp[date] = true; go('today'); return; }
    if(act === 'tick'){ PZ.focus = date; toggleTick(date, id); render(); return; }
    if(act === 'approve'){ approveDates([date]); return; }
    if(act === 'usual'){
      var UA = usualAll(); if(!UA.days.length) return;
      if(!confirm('Approve ' + plural(UA.days.length, 'day', 'days') + ' with your usual scores?\n\nAbout ' + fmtN(UA.pts) + ' points go to ' + first() + '’s Star Bank.' + (UA.left ? '\n' + plural(UA.left, 'task has', 'tasks have') + ' no usual score yet — ' + (UA.left === 1 ? 'it waits' : 'they wait') + ' under “Still to score”.' : ''))) return;
      UA.days.forEach(function(x){
        var E2 = R().edits(x.d.date);
        Object.keys(x.awards).forEach(function(k){ if(E2.awards[k] === undefined){ E2.awards[k] = x.awards[k]; delete E2.later[k]; } });
        if(x.kr && x.kv !== undefined && PZ.kind[x.kr.id] === undefined) PZ.kind[x.kr.id] = x.kv;
      });
      approveDates(UA.days.map(function(x){ return x.d.date; })); return;
    }
    if(act === 'all'){
      var ready = R().pending().filter(function(d){ return !dayCalc(d).toScore; });
      if(!confirm('Approve ' + ready.length + ' days?\n\nTheir points go to ' + first() + '’s Star Bank.')) return;
      approveDates(ready.map(function(d){ return d.date; })); return;
    }
    if(act === 'carry'){ var key = b.getAttribute('data-k'), cv = num(v); if(PZ.carry[key] === cv) delete PZ.carry[key]; else PZ.carry[key] = cv; render(); return; }
    if(act === 'csave'){ var k2 = b.getAttribute('data-k'); if(PZ.carry[k2] === undefined) return; PZ.busy = true; render();
      try{ await R().saveCarried(k2, PZ.carry[k2]); toast('Saved · +' + PZ.carry[k2] + ' points'); delete PZ.carry[k2]; }catch(err){ alert('Could not save: ' + (err && err.message ? err.message : err)); }
      finally{ PZ.busy = false; render(); } return; }
    if(act === 'ksave'){ var kv2 = PZ.kind[id]; if(kv2 === undefined) return; PZ.busy = true; render();
      try{ if(kv2 === 'redo') await NK().redo(id); else await NK().give(id, kv2); delete PZ.kind[id]; toast(kv2 === 'redo' ? first() + ' will be asked to try again.' : '+' + kv2 + ' kindness points given'); }
      catch(err){ alert('Could not save: ' + (err && err.message ? err.message : err)); }
      finally{ PZ.busy = false; render(); } return; }
    // Progress
    if(act === 'month'){ shiftMonth(num(v)); render(); return; }
    if(act === 'pick'){ PZ.sel = PZ.sel === date ? null : date; render(); return; }
    if(act === 'reopen'){ reopenDay(date); return; }
    if(act === 'del'){ deleteDay(date); return; }
    if(act === 'shl'){ PZ.shl = PZ.shl === id ? null : id; render(); return; }
    if(act === 'master'){ masterShloka(id); return; }
    if(act === 'relearn'){ relearnShloka(id); return; }
    if(act === 'gbs'){ PZ.gbs = PZ.gbs === num(id) ? null : num(id); render(); return; }
    if(act === 'gblvl'){ PZ.gbs = null; gbDo('setLevel', id, null, 'Gurbani level changed'); return; }
    if(act === 'gbmaster'){ var gS = gbStep(num(id)); if(!confirm('Mark step ' + num(id) + (gS ? ' · ' + gS.title : '') + ' as mastered?\n\nDo this after ' + first() + ' recites it correctly from memory. The next step opens.')) return; gbMasterPts(num(id), gS); return; }
    if(act === 'gbagain'){ gbDo('again', '', num(id), first() + ' will practise step ' + num(id) + ' more'); return; }
    if(act === 'gbun'){ if(!confirm('Move step ' + num(id) + ' back to practising?')) return; gbDo('unlearn', '', num(id), 'Step ' + num(id) + ' moved back to practising'); return; }
    if(act === 'gbknow'){ if(!confirm('Mark steps 1–' + (num(id) - 1) + ' as already learned?')) return; gbDo('knowsBefore', '', num(id), 'Steps 1–' + (num(id) - 1) + ' marked as learned'); return; }
    if(act === 'gbgo'){ go('progress'); setTimeout(function(){ var c = $('pz-gb'); if(c) c.scrollIntoView({ behavior:'smooth', block:'start' }); }, 120); return; }
    // Timetable
    if(act === 'tt'){ PZ.tt = v; PZ.tdraft = null; PZ.terr = ''; render(); return; }
    if(act === 'ttkeep'){
      if(PZ.busy) return;
      PZ.busy = true; render();
      (async function(){
        var ok = true;
        try{ await window.niyamSaveProfileData({ tt_review_pending:false }); }catch(e){ ok = false; }
        try{ if(window.niyamToday) window.niyamToday.light(); }catch(e){}
        PZ.busy = false; render();
        toast(ok ? 'Done — ' + first() + ' will follow the suggested timetable. You can change it here at any time.' : 'Could not save. Please check the internet and try again.');
      })();
      return;
    }
    if(act === 'tsel'){ var tb = PZ.T[which()].find(function(x){ return x.id === id; }); if(tb){ PZ.tdraft = clone(tb); var t0 = times(tb); PZ.tdraft._s = t0.s; PZ.tdraft._e = t0.e; PZ.tnew = false; PZ.terr = ''; PZ.topen = -1; render(); setTimeout(function(){ var c = document.querySelector('#pz2 .ted'); if(c && window.innerWidth < 900) c.scrollIntoView({ behavior:'smooth', block:'start' }); }, 30); } return; }
    if(act === 'tbadd'){ var sl = defaultSlot(); newBlock(sl[0], sl[1], sl[2]); return; }
    if(act === 'tnewtpl'){ var sl2 = defaultSlot(); newBlock(sl2[0], sl2[1], sl2[2], v); return; }
    if(act === 'tgap'){ newBlock(parseFloat(b.getAttribute('data-s')), parseFloat(b.getAttribute('data-e')), true); return; }
    if(act === 'tschool'){ var sb = schoolBlock(), st = times(sb); PZ.tdraft = sb; sb._s = st.s; sb._e = st.e; PZ.tnew = true; PZ.terr = ''; PZ.topen = -1; render(); return; }
    if(act === 'tmkschool'){ var mk = PZ.T.weekday.filter(function(x){ return x.id === id; })[0]; if(mk){ PZ._undo = null; mk.type = 'locked-until-3pm'; mk.activities = []; if(!mk.icon) mk.icon = '🏫'; ttSaveAll('“' + (mk.name || 'School Time') + '” is now school time'); } return; }
    if(act === 'tshiftday'){
      var SL = PZ.T[which()], R0 = check(SL), sh2 = num(v) - R0.first, endMax = 0;
      SL.forEach(function(o){ var to2 = times(o); if(to2.s !== null) endMax = Math.max(endMax, (to2.e === null ? to2.s : to2.e) + sh2); });
      if(endMax > 24){ toast('That would push the day past midnight — please fix the times by hand.'); return; }
      var before2 = clone(SL);
      SL.forEach(function(o){ var to2 = times(o); if(to2.s === null) return; setTimes(o, to2.s + sh2, to2.e === null ? null : to2.e + sh2); });
      PZ.T[which()] = byTime(SL); PZ.tdraft = null;
      PZ._undo = { w:which(), list:before2, name:'the day' };
      ttSaveKeep('The whole day moved ' + dur(mins(sh2)) + ' later — it now starts at ' + at(num(v))); return;
    }
    if(act === 'thow'){ tRead(); var hi = num(b.getAttribute('data-i')); PZ.topen = PZ.topen === hi ? -1 : hi; render(); return; }
    if(act === 'ttyp'){ tRead(); var ta = PZ.tdraft.activities[num(b.getAttribute('data-i'))]; if(ta){ setActType(ta, v); PZ.topen = -1; } render(); return; }
    if(act === 'tlink'){ tRead(); var tl2 = PZ.tdraft.activities[num(b.getAttribute('data-i'))]; if(tl2) setActType(tl2, 'link'); render(); return; }
    if(act === 'tgame'){ tRead(); var tg = PZ.tdraft.activities[num(b.getAttribute('data-i'))], gm = GAMES.filter(function(x){ return x[0] === v; })[0]; if(tg && gm){ tg.type = 'link'; tg.tab = 'brain'; tg.pts = 0; tg.name = 'Brain Lab — ' + gm[2]; } render(); return; }
    if(act === 'tabl'){ tRead(); PZ.tdraft.activities = PZ.tdraft.activities || []; var nb = { id:uid('cact'), name:'', pts:0, type:'self', note:'' }; setActType(nb, 'link'); PZ.tdraft.activities.push(nb); render(); return; }
    if(act === 'tundo'){
      var U = PZ._undo; if(!U) return; PZ._undo = null; PZ.T[U.w] = U.list;
      var du = PZ.tdraft; if(du && !PZ.tnew){ var ub = U.list.filter(function(x){ return x.id === du.id; })[0]; if(ub){ var ut = times(ub); du._s = ut.s; du._e = ut.e; } }
      ttSaveKeep('Undone — ' + U.name + ' is back where it was'); PZ._undo = null; return;
    }
    if(act === 'tline'){
      var rc = b.getBoundingClientRect(), yy = e.clientY - rc.top, tm = null, sg = PZ._seg || [];
      for(var k = 0; k < sg.length; k++){ if(yy <= sg[k].y1 || k === sg.length - 1){ tm = sg[k].t0 + Math.min(1, Math.max(0, yy - sg[k].y0) / (sg[k].y1 - sg[k].y0)) * (sg[k].t1 - sg[k].t0); break; } }
      if(tm === null) return;
      tm = Math.min(Math.floor(tm * 4) / 4, LAST - .25);
      var RR = check(PZ.T[which()]);
      if(RR.items.length && tm >= RR.last - EPS && tm - RR.last < .25) tm = RR.last;
      var nx = RR.items.filter(function(it){ return it.s > tm + EPS; })[0];
      newBlock(tm, nx && nx.s - tm <= 1.5 ? nx.s : Math.min(tm + .5, LAST), !!(nx && nx.s - tm <= 1.5));
      return;
    }
    if(act === 'ttpl'){ tRead(); applyTpl(PZ.tdraft, v); PZ.terr = ''; render(); return; }
    if(act === 'ticon'){ tRead(); PZ.tdraft.icon = PZ.tdraft.icon === v ? '' : v; render(); return; }
    if(act === 'tkind'){ tRead(); if(v === 'normal'){ delete PZ.tdraft.type; if(!(PZ.tdraft.activities || []).length) PZ.tdraft.activities = [{ id:uid('cact'), name:'', pts:5, type:'self', note:'' }]; } else PZ.tdraft.type = v; render(); return; }
    if(act === 'tdur'){ tRead(); if(PZ.tdraft._s !== null && PZ.tdraft._s !== undefined){ PZ.tdraft._e = Math.min(PZ.tdraft._s + num(v) / 60, LAST); PZ.tdraft._gap = false; } render(); return; }
    if(act === 'tfix'){
      tRead(); var dr0 = PZ.tdraft, fs = b.getAttribute('data-s'), fe = b.getAttribute('data-e');
      if(fs !== null){ var dd = (dr0._e !== null && dr0._e !== undefined && dr0._s !== null && dr0._s !== undefined) ? dr0._e - dr0._s : .5; dr0._s = parseFloat(fs); dr0._e = Math.min(dr0._s + dd, LAST); }
      if(fe !== null) dr0._e = parseFloat(fe);
      render(); return;
    }
    if(act === 'tclose'){ PZ.tdraft = null; PZ.terr = ''; render(); return; }
    if(act === 'taadd'){ tRead(); PZ.tdraft.activities = PZ.tdraft.activities || []; PZ.tdraft.activities.push({ id:uid('cact'), name:'', pts:5, type:'self', note:'' }); render(); return; }
    if(act === 'tawb'){ tRead(); PZ.tdraft.activities = PZ.tdraft.activities || []; PZ.tdraft.activities.push(wbTask()); render(); return; }
    if(act === 'tpush'){
      tRead(); var Lp = PZ.T[which()], dp = PZ.tdraft, ep = ttProblem(Lp, dp);
      if(ep){ PZ.terr = ep; render(); return; }
      var from = parseFloat(b.getAttribute('data-s')), sh = num(b.getAttribute('data-m')) / 60, moved = 0, late = false;
      Lp.forEach(function(o){ if(o.id === dp.id) return; var to = times(o); if(to.s === null || to.s < from - EPS) return; if((to.e === null ? to.s : to.e) + sh > 24 - EPS) late = true; });
      if(late){ PZ.terr = 'That would push the day past midnight. Please shorten a block instead.'; render(); return; }
      Lp.forEach(function(o){ if(o.id === dp.id) return; var to = times(o); if(to.s === null || to.s < from - EPS) return; setTimes(o, to.s + sh, to.e === null ? null : to.e + sh); moved++; });
      var bp = clone(dp); delete bp._s; delete bp._e; delete bp._tpl; delete bp._gap; setTimes(bp, dp._s, dp._e === undefined ? null : dp._e);
      if(bp.type === 'break' || bp.type === 'locked-until-3pm') bp.activities = [];
      var ip = Lp.findIndex(function(x){ return x.id === bp.id; }); if(ip >= 0) Lp[ip] = bp; else Lp.push(bp);
      PZ.T[which()] = byTime(Lp);
      ttSaveAll('Saved — ' + plural(moved, 'block', 'blocks') + ' after it moved ' + dur(mins(sh)) + ' later'); return;
    }
    if(act === 'tadel'){ tRead(); PZ.tdraft.activities.splice(num(b.getAttribute('data-i')), 1); render(); return; }
    if(act === 'tsave'){
      tRead(); var L = PZ.T[which()], dr = PZ.tdraft, err = ttProblem(L, dr);
      if(err){ PZ.terr = err; render(); return; }
      var blk = clone(dr); delete blk._s; delete blk._e; delete blk._tpl; delete blk._gap; setTimes(blk, dr._s, dr._e === undefined ? null : dr._e);
      if(blk.type === 'break' || blk.type === 'locked-until-3pm') blk.activities = [];
      var ix = L.findIndex(function(x){ return x.id === blk.id; }); if(ix >= 0) L[ix] = blk; else L.push(blk);
      PZ.T[which()] = byTime(L);
      var Ov = check(PZ.T[which()]).ovl[blk.id];
      ttSaveAll((PZ.tnew ? 'Block added' : 'Block saved') + (Ov ? ' — it overlaps ' + (Ov[0].b.name || 'another block') + ', marked in red so you can fix it later' : '')); return;
    }
    if(act === 'tbdel'){
      if(!confirm(PZ.tdraft.type === 'locked-until-3pm' && which() === 'weekday' ? 'Delete school time?\n\nWithout it, the app doesn’t know when school ends, so the afternoon tasks are open during school. You can add it back any time.' : 'Delete “' + (PZ.tdraft.name || 'this block') + '” from the ' + (which() === 'weekend' ? 'holiday' : 'school day') + ' timetable?')) return;
      var did = PZ.tdraft.id; PZ.T[which()] = PZ.T[which()].filter(function(x){ return x.id !== did; });
      ttSaveAll('Block deleted'); return;
    }
    if(act === 'tdefault'){
      if(!confirm('Use the suggested timetable for ' + (window.niyamChildClass || 'this class') + '?\n\nBoth the school day and holiday timetables are replaced. Approved days never change.')) return;
      PZ.T = null; var keep = window.TT_CUSTOM; window.TT_CUSTOM = null; ttLoad(); window.TT_CUSTOM = keep;
      PZ.tdraft = null; ttSaveAll('The suggested timetable is back'); return;
    }
    // Rewards
    if(act === 'rwadd'){ PZ.rw = { id:'c-' + Date.now(), icon:'🎁', title:'', pts:300, level:'weekend', daily:false }; PZ.rwNew = true; render(); return; }
    if(act === 'rwedit'){ var it = rwList().find(function(r){ return String(r.id) === id; }); if(it){ PZ.rw = Object.assign({}, it); PZ.rwNew = false; render(); } return; }
    if(act === 'rwclose'){ PZ.rw = null; render(); return; }
    if(act === 'rwicon'){ rwRead(); PZ.rw.icon = v; render(); return; }
    if(act === 'rwdaily'){ rwRead(); var cur = PZ.rw.daily === true || (PZ.rw.daily === undefined && lvOf(PZ.rw) === 'everyday'); PZ.rw.daily = !cur; render(); return; }
    if(act === 'rwsave'){
      rwRead(); var e2 = PZ.rw;
      if(!e2.title){ alert('Please give the reward a name.'); return; }
      if(num(e2.pts) < 10){ alert('Please set at least 10 stars.'); return; }
      var list = rwList(), i = list.findIndex(function(r){ return String(r.id) === String(e2.id); });
      var item = { id:e2.id, icon:e2.icon || '🎁', title:e2.title, pts:num(e2.pts), level:e2.level || lvOf(e2), daily:e2.daily === true || (e2.daily === undefined && (e2.level || lvOf(e2)) === 'everyday'), active:e2.active !== false };
      if(i >= 0) list[i] = Object.assign({}, list[i], item); else list.push(item);
      if(await rwSave(list, PZ.rwNew ? 'Reward added' : 'Reward saved')){ PZ.rw = null; PZ.rwNew = false; render(); }
      return;
    }
    if(act === 'rwdel'){
      var l2 = rwList(), it2 = l2.find(function(r){ return String(r.id) === id; }); if(!it2) return;
      if(!confirm('Delete “' + it2.title + '” from the rewards list?')) return;
      if(await rwSave(l2.filter(function(r){ return String(r.id) !== id; }), 'Reward deleted')){ PZ.rw = null; render(); }
      return;
    }
    if(act === 'rwreset'){
      if(!confirm('Go back to the suggested list of 16 rewards?\n\nYour own changes to the list will be replaced.')) return;
      if(window.niyamRewardDefaults && await rwSave(window.niyamRewardDefaults(), 'The suggested rewards list is back')){ PZ.rw = null; render(); }
      return;
    }
    // Settings
    if(act === 'pin'){ PZ.pin = {}; render(); return; }
    if(act === 'pinx'){ PZ.pin = null; render(); return; }
    if(act === 'pinsave'){ savePin(); return; }
    if(act === 'delask'){ PZ.del = {}; render(); var dp = $('pz2-del-pin'); if(dp){ dp.scrollIntoView({ block:'center', behavior:'smooth' }); dp.focus(); } return; }
    if(act === 'delx'){ PZ.del = null; render(); return; }
    if(act === 'delbackup'){ if(typeof exportBackup === 'function') exportBackup(); return; }
    if(act === 'delgo'){ if(!PZ.busy) deleteAccount(); return; }
    if(act === 'backup'){ if(typeof exportBackup === 'function') exportBackup(); return; }
    if(act === 'clear'){ if(typeof clearDay === 'function') clearDay(); return; }
    if(act === 'logout'){ if(confirm('Log out of ' + (window.APP_NAME || 'Alchemy') + ' on this device?')){ var lo = $('ns-pz-logout'); if(lo) lo.click(); } return; }
    if(act === 'feat'){ toggleFeature(b.getAttribute('data-k')); return; }
  }
  function onChange(e){
    var t = e.target; if(!t || !t.getAttribute) return;
    var ch = t.getAttribute('data-pz-ch');
    if((ch === 'ttime' || ch === 'ttype') && PZ.tdraft){ tRead(); if(ch === 'ttime') PZ.tdraft._gap = false; render(); }
  }
  function onInput(e){
    var t = e.target; if(!t || !t.getAttribute) return;
    if(t.id && t.id.indexOf('pz2-ta-n-') === 0) tNotes();
    var nd = t.getAttribute('data-pz-note'); if(nd){ try{ R().edits(nd).note = t.value; }catch(err){} }
    if(t.id === 'pz2-adj-amt' || t.id === 'pz2-adj-why'){ adjRead(); if(t.id === 'pz2-adj-amt'){ Array.prototype.forEach.call(document.querySelectorAll('#pz2 .adjamt button'), function(x){ x.classList.remove('on'); }); var bb = document.querySelector('#pz2 [data-pz="adjadd"]'); if(bb && PZ.adj) bb.textContent = (PZ.adj.s > 0 ? 'Add bonus' : 'Deduct') + (PZ.adj.amt ? ' · ' + (PZ.adj.s > 0 ? '+' : '−') + PZ.adj.amt : ''); } }
  }

  // ---- open ---------------------------------------------------------------------------------------
  function build(){
    var zone = $('ns-parent-zone'); if(!zone) return false;
    addStyles();
    var root = $('pz2');
    if(!root){ root = document.createElement('div'); root.id = 'pz2'; zone.appendChild(root); root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange); root.addEventListener('pointerdown', dragDown); document.addEventListener('touchmove', function(e){ if(DR && DR.armed) e.preventDefault(); }, { passive:false }); }
    zone.classList.add('pz2-on');
    return true;
  }
  // the latest of every waiting day (and today) from the cloud, so the totals here are
  // what the child really did — even if they ticked on another device a minute ago
  async function pzSync(){
    if(typeof window.niyamSyncDays !== 'function' || PZ.busy) return;
    var dates = []; try{ dates = R().pending().map(function(d){ return d.date; }); }catch(e){}
    dates.push(today());
    var ch = await window.niyamSyncDays(dates);
    if(!ch.length || PZ.busy) return;
    var a = document.activeElement;
    if(a && a.closest && a.closest('#pz2') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;   // never redraw under the parent's typing
    if(PZ.page === 'today') render();
  }
  function openZone(){
    if(!window.niyamReview || !build()) return;
    PZ.T = null; PZ.tdraft = null; PZ.terr = ''; PZ.adj = null;
    PZ.page = 'today'; try{ var lp = sessionStorage.getItem('pz2-page'); if(/^(today|progress|timetable|rewards|settings)$/.test(lp || '')) PZ.page = lp; }catch(e){}
    PZ.exp = {}; PZ.open = {}; PZ.apOpen = {}; PZ.apw = 0; PZ.sel = null; PZ.rw = null; PZ.pin = null; PZ.month = null; PZ.tt = null;
    PZ.synced = '';
    render();
    pzSync();
    if(!PZ.timer) PZ.timer = setInterval(function(){
      var z = $('ns-parent-zone');
      if(z && z.style.display !== 'none' && z.classList.contains('pz2-on') && !document.hidden) pzSync();
    }, 60000);
    // kindness and the dictionary arrive a moment later
    try{ if(NK() && NK().reload){ var p = NK().reload(); if(p && p.then) p.then(render); } }catch(e){}
    try{ if(typeof wbLoad === 'function' && (typeof wbWords === 'undefined' || !wbWords.length)){ var w = wbLoad(); if(w && w.then) w.then(function(){ if($('ns-parent-zone') && $('ns-parent-zone').style.display !== 'none' && PZ.page === 'today') render(); }); } }catch(e){}
  }
  if(typeof window.niyamOpenReview === 'function'){
    var orig = window.niyamOpenReview;
    window.niyamOpenReview = function(){ var r = orig.apply(this, arguments); try{ openZone(); }catch(e){ console.error('[parent zone] open:', e); } return r; };
  }
  // The timetable editor may change the day: redraw when it closes.
  if(typeof window.niyamRefreshPlan === 'function'){
    var rp = window.niyamRefreshPlan;
    window.niyamRefreshPlan = function(){ var r = rp.apply(this, arguments); try{ if($('pz2')) render(); }catch(e){} return r; };
  }

  // ---- the PIN screen: a number pad -----------------------------------------------------------------
  function pinPad(){
    var box = $('ns-pinprompt'), inp = $('ns-pinprompt-input'), ok = $('ns-pinprompt-ok'); if(!box || !inp || !ok || $('pz2-pad')) return;
    addStyles();
    box.classList.add('pz2-pin');
    var card = box.querySelector('.ns-card'); if(!card) return;
    var mk = document.createElement('div'); mk.className = 'pzmark'; mk.textContent = 'N'; card.insertBefore(mk, card.firstChild);
    var h2 = card.querySelector('h2'); if(h2) h2.textContent = 'Welcome back.';
    var sub = card.querySelector('.ns-sub'); if(sub) sub.textContent = 'Enter your Parent PIN.';
    var pad = document.createElement('div'); pad.id = 'pz2-pad'; pad.className = 'pzpad';
    pad.innerHTML = ['1','2','3','4','5','6','7','8','9','','0','⌫'].map(function(k){ return k ? '<button type="button" data-k="' + k + '"' + (k === '⌫' ? ' class="n"' : '') + '>' + k + '</button>' : '<span></span>'; }).join('');
    inp.parentNode.insertBefore(pad, inp.nextSibling);
    function shown(){ return box.style.display !== 'none' && getComputedStyle(box).display !== 'none'; }
    function check(){ inp.value = inp.value.replace(/\D/g, '').slice(0, 4); if(inp.value.length === 4){ ok.click(); setTimeout(function(){ if(shown()) inp.value = ''; }, 300); } }
    // phones and tablets use the pad (no keyboard pops up); computers can also type
    var touch = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
    if(touch) inp.setAttribute('readonly', 'readonly'); else inp.removeAttribute('readonly');
    inp.addEventListener('input', check);
    inp.addEventListener('keydown', function(e){ if(e.key === 'Enter') ok.click(); });
    pad.addEventListener('click', function(e){
      var b = e.target.closest('[data-k]'); if(!b) return;
      var k = b.getAttribute('data-k');
      if(k === '⌫') inp.value = inp.value.slice(0, -1); else if(inp.value.length < 4) inp.value += k;
      check();
    });
    // ---- Forgot PIN ----
    var fl = document.createElement('div'); fl.style.cssText = 'text-align:center;margin-top:10px';
    fl.innerHTML = '<button type="button" id="pz2-forgot" style="background:none!important;border:0!important;color:#C79A4E!important;font:600 14px Inter,system-ui,sans-serif;padding:6px;cursor:pointer;box-shadow:none!important">Forgot PIN?</button>';
    card.appendChild(fl);
    var fg = document.createElement('div'); fg.id = 'pz2-fg'; card.appendChild(fg);
    function fgShow(step, msg, ok){
      box.classList.add('fg');
      var em = window.niyamAccountEmail ? window.niyamAccountEmail() : '';
      var h = '';
      if(step === 1){
        h = '<h2>Reset your Parent PIN</h2><p class="ns-sub">To keep the Parent Zone safe, first confirm it is you with the password of your ' + esc((window.APP_NAME || 'Alchemy')) + ' account.</p>'
          + '<div class="fgl">Account</div><div class="fgv">' + esc(em) + '</div>'
          + '<div class="fgl">Account password</div><input id="pz2-fg-pw" type="password" autocomplete="current-password">'
          + '<button type="button" class="fgb" data-fg="check">Confirm</button>'
          + '<button type="button" class="fgl2" data-fg="mail">Forgot the account password too? Email me a reset link</button>';
      } else if(step === 2){
        h = '<h2>Choose a new PIN</h2><p class="ns-sub">4 numbers. Keep it private from your child.</p>'
          + '<div class="fgl">New PIN</div><input id="pz2-fg-p1" type="password" inputmode="numeric" maxlength="4">'
          + '<div class="fgl">New PIN again</div><input id="pz2-fg-p2" type="password" inputmode="numeric" maxlength="4">'
          + '<button type="button" class="fgb" data-fg="save">Save PIN and open the Parent Zone</button>';
      } else {
        h = '<h2>Check your email</h2><p class="ns-sub">We have sent a link to <b>' + esc(em) + '</b>. Open it on this device and choose a new account password. Then come back here, tap “Forgot PIN?” and use the new password.</p>';
      }
      h += (msg ? '<div class="fgm' + (ok ? ' ok' : '') + '">' + esc(msg) + '</div>' : '') + '<button type="button" class="fgl2" data-fg="back">← Back to the PIN</button>';
      fg.innerHTML = h;
      var f = fg.querySelector('input'); if(f) setTimeout(function(){ f.focus(); }, 50);
    }
    function fgHide(){ box.classList.remove('fg'); fg.innerHTML = ''; inp.value = ''; }
    $('pz2-forgot').addEventListener('click', function(){ fgShow(1); });
    var pb = $('ns-parent-btn'); if(pb) pb.addEventListener('click', fgHide);
    var cn = $('ns-pinprompt-cancel'); if(cn) cn.addEventListener('click', fgHide);
    fg.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ var b = fg.querySelector('.fgb'); if(b) b.click(); } });
    fg.addEventListener('click', async function(e){
      var b = e.target.closest('[data-fg]'); if(!b || b.disabled) return;
      var a = b.getAttribute('data-fg');
      if(a === 'back'){ fgHide(); return; }
      if(a === 'check'){
        var pw = ($('pz2-fg-pw') || {}).value || ''; if(!pw){ fgShow(1, 'Please type the account password.'); return; }
        b.disabled = true; b.textContent = 'Checking…';
        try{ await window.niyamReauth(pw); fgShow(2); }catch(err){ fgShow(1, 'That password is not right. Please try again.'); }
        return;
      }
      if(a === 'mail'){
        b.disabled = true;
        try{ await window.niyamSendPasswordReset(window.niyamAccountEmail()); fgShow(3); }catch(err){ fgShow(1, 'Could not send the email: ' + (err && err.message ? err.message : err)); }
        return;
      }
      if(a === 'save'){
        var p1 = ($('pz2-fg-p1') || {}).value || '', p2 = ($('pz2-fg-p2') || {}).value || '';
        if(!/^\d{4}$/.test(p1)){ fgShow(2, 'The PIN must be 4 numbers.'); return; }
        if(p1 !== p2){ fgShow(2, 'The two PINs are not the same.'); return; }
        b.disabled = true; b.textContent = 'Saving…';
        try{ await window.niyamSavePin(p1); fgHide(); if(window.niyamEnterParentZone) window.niyamEnterParentZone(); toast('Your new PIN is saved.'); }
        catch(err){ fgShow(2, 'Could not save: ' + (err && err.message ? err.message : err)); }
      }
    });

    // typing anywhere while the PIN screen is open goes into the PIN
    document.addEventListener('keydown', function(e){
      if(!shown() || box.classList.contains('fg') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return;
      if(/^\d$/.test(e.key)){ e.preventDefault(); if(inp.value.length < 4) inp.value += e.key; check(); }
      else if(e.key === 'Backspace'){ e.preventDefault(); inp.value = inp.value.slice(0, -1); }
      else if(e.key === 'Escape'){ var c = $('ns-pinprompt-cancel'); if(c) c.click(); }
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pinPad); else pinPad();
  // after a switch in Settings reloads the app, say what changed
  try{ var msg = sessionStorage.getItem('pz2-msg'); if(msg){ sessionStorage.removeItem('pz2-msg'); setTimeout(function(){ toast(msg); }, 1500); } }catch(e){}

  window.niyamParentZone = { render: render, go: go, count: counts };
})();
