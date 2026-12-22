javascript:/* AuraFill 2.0 — part 1: boot guard, state, icons, CSS (theme lifted verbatim from AuraScanner 3.0.1) */
(function(){
const HOST_ID='aurafill-host';
const existingHost=document.getElementById(HOST_ID);
if(existingHost){existingHost.style.display=existingHost.style.display==='none'?'':'none';return;}

/* ===== State =====
   Settings persist in localStorage.aurafill_cfg; history in localStorage.aurafill_history;
   panel position in localStorage.aurafill_pos; the last valid SC3 payload seen (clipboard or
   paste box) in localStorage.aurafill_last — the "latest Aura line" fallback when the
   clipboard was overwritten by a later, non-Aura copy. The alive flag lives in
   sessionStorage.aurafill_alive (dies with the tab). All keys are aurafill-*, so
   AuraScanner never collides. */
const S=Object.assign({
  cfgv:2,width:420,panelScale:100,activeTab:'fill',wideAt:620,edgeAt:860,
  light:false,
  /* effects — all quiet by default */
  edgeGlow:false,errShake:false,smoothScroll:true,foldAnim:true,
  /* behaviour */
  autoOpenErr:true,autoTickEmail:true,dupWindow:10,cap:200,autoRestore:true,
  /* 2.1: the speed workflow */
  autoFillOnBoot:true,fillSpeed:'fast',warnDupToday:true
});
try{
  const cf=JSON.parse(localStorage.getItem('aurafill_cfg')||'null');
  if(cf&&(cf.cfgv===1||cf.cfgv===2)){for(const k in cf){if(k!=='cfgv')S[k]=cf[k];}}
}catch(e){}
S.width=Math.max(380,Math.min(960,+S.width||420));
S.panelScale=Math.max(75,Math.min(125,+S.panelScale||100));
S.wideAt=Math.max(440,Math.min(680,+S.wideAt||620));
S.edgeAt=Math.max(700,Math.min(960,+S.edgeAt||860));
S.dupWindow=Math.max(1,Math.min(720,+S.dupWindow||10));
S.cap=Math.max(20,Math.min(1000,+S.cap||200));
if(S.fillSpeed!=='fast')S.fillSpeed='safe';
const PERSIST_KEYS=['cfgv','width','panelScale','activeTab','wideAt','edgeAt','light','edgeGlow','errShake','smoothScroll','foldAnim','autoOpenErr','autoTickEmail','dupWindow','cap','autoRestore','skin','autoFillOnBoot','fillSpeed','warnDupToday'];
function persist(){try{const o={};PERSIST_KEYS.forEach(k=>{o[k]=S[k];});localStorage.setItem('aurafill_cfg',JSON.stringify(o));}catch(e){}}
function loadHistory(){try{const h=JSON.parse(localStorage.getItem('aurafill_history')||'[]');return Array.isArray(h)?h:[];}catch(e){return[];}}
function saveHistory(h){try{localStorage.setItem('aurafill_history',JSON.stringify(h));}catch(e){toast('History storage full — export and clear old entries',true);}}
/* the last valid SC3 payload this panel ever saw — the bypass for junk clipboard copies */
function loadLastAura(){try{const o=JSON.parse(localStorage.getItem('aurafill_last')||'null');if(o&&o.raw&&String(o.raw).indexOf('__sc3tf')!==-1)return o;}catch(e){}return null;}
function saveLastAura(raw){try{localStorage.setItem('aurafill_last',JSON.stringify({raw:String(raw).slice(0,12000),ts:Date.now()}));}catch(e){}}

/* ===== Icons (same dictionary + stroke style as AuraScanner 3.0.1) ===== */
const P={
  aura:'<path d="M12 2 2 7v10l10 5 10-5V7z"/><path d="M2 7l10 5 10-5"/><path d="M12 12v10"/>',
  pen:'<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-3.073.038a.5.5 0 0 1-.62-.62l.838-3.072a2 2 0 0 1 .506-.854z"/>',
  history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 3.04L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  sliders:'<path d="M4 21L4 14"/><path d="M4 10L4 3"/><path d="M12 21L12 12"/><path d="M12 8L12 3"/><path d="M20 21L20 16"/><path d="M20 12L20 3"/><path d="M2 14L6 14"/><path d="M10 8L14 8"/><path d="M18 16L22 16"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  min:'<path d="M4.5 12h15"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8L12 12"/><path d="M12 16L12.01 16"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  reset:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 3.04L3 8"/><path d="M3 3v5h5"/>',
  dl:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  clip:'<path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.38 8.38 0 0 1-8.5-8.5 8.38 8.38 0 0 1 8.5-8.5 8.38 8.38 0 0 1 8.5 8.5z"/><path d="m15 8-6 6"/><path d="m9 8 6 6"/>',
  send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  /* 2.1 additions — settings card heads + row icons */
  zap:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  layout:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
  db:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
  grip:'<path d="M12 3v18"/><path d="M8 6v12"/><path d="M16 6v12"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  arrowR:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  clockFast:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-3.02a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'
};
const ic=(n,s)=>'<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+(P[n]||'')+'</svg>';

/* ===== CSS — tokens and shell copied from the 3.0.1 build ===== */
const CSS=`
:host{all:initial;display:block;pointer-events:none}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.root{--tx:rgba(255,255,255,.89);--tx-strong:rgba(255,255,255,.96);--mut:rgba(235,235,245,.60);--el:rgba(118,118,128,.16);--el2:rgba(118,118,128,.30);--sep:rgba(255,255,255,.09);--bd:rgba(255,255,255,.13);
  --acc:#C9A27E;--acc-light:#E5C3A6;--ok:#30D158;--warn:#FFD60A;--fail:#FF453A;--em4:#64D2FF;
  font:13px/1.5 "Outfit","Geist","Inter",-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;
  font-feature-settings:"tnum" 1;letter-spacing:-.005em;color:var(--tx);-webkit-font-smoothing:antialiased;user-select:none}
:where(.panel button){font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}
.panel :focus-visible{outline:2px solid var(--em4);outline-offset:1px}
svg{flex:none}
.mono{font-family:"Outfit","Geist Mono","JetBrains Mono",ui-monospace,monospace}
:where(.root input,.root textarea){font:inherit;color:inherit;background:none;border:0;outline:none}

/* panel shell — solid, barely translucent, height follows the content */
.panel{pointer-events:auto;position:relative;isolation:isolate;display:flex;flex-direction:column;width:420px;min-width:380px;max-width:calc(100vw - 16px);max-height:calc(100vh - 80px);overflow:hidden;
  border-radius:22px;border:1px solid var(--bd);color:var(--tx);
  background:linear-gradient(158deg,rgba(28,28,32,.97),rgba(16,16,18,.985));
  box-shadow:0 26px 64px -16px rgba(0,0,0,.6),0 8px 22px -6px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.07)}
.panel.entering{animation:pop .5s cubic-bezier(.2,1.25,.3,1)}
@keyframes pop{from{opacity:0;transform:scale(.96) translateY(10px)}}
@keyframes beam{to{transform:translateX(100%)}}

/* header */
.hd{position:relative;display:flex;align-items:center;gap:10px;padding:13px 15px 11px;cursor:grab;touch-action:none;flex-shrink:0}
.hd:active{cursor:grabbing}
.hd::after{content:"";position:absolute;left:0;bottom:-1px;height:2px;width:100%;background:linear-gradient(90deg,transparent,var(--acc-light),transparent);transform:translateX(-100%);opacity:0}
.panel.busy .hd::after{opacity:1;animation:beam 1.1s ease-in-out infinite}
.brand{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:#20201f;background:linear-gradient(135deg,#E8CDB2,#C9A27E);flex:none}
.ttl{flex:1;min-width:0}
.ttl b{display:block;font-size:15px;font-weight:650;color:#fff;line-height:1.25;letter-spacing:-.01em}
.ttl small{display:flex;align-items:center;gap:6px;font-size:10.5px;color:rgba(235,235,245,.66);font-family:"Outfit","Geist Mono",ui-monospace,monospace;letter-spacing:.02em;white-space:nowrap;margin-top:2px}
.ttl small span{overflow:hidden;text-overflow:ellipsis;min-width:0}
.dot{width:6px;height:6px;border-radius:99px;background:#8e8e99;flex:none}
.dot.ok{background:var(--ok)}
.dot.warn{background:var(--warn)}
.dot.fail{background:var(--fail)}
.ib{width:24px;height:24px;display:grid;place-items:center;border-radius:7px;color:rgba(235,235,245,.5);flex:none;transition:background .18s ease,color .18s ease,transform .18s ease}
.ib:hover{background:var(--el2);color:rgba(235,235,245,.9)}
.ib:active{transform:scale(.88)}

/* tab bar */
.ctrl{display:flex;align-items:center;gap:6px;margin:0 13px;padding:4px;border-radius:12px;background:rgba(118,118,128,.20);flex-shrink:0}
.tabs{flex:1;min-width:0;display:flex;gap:4px}
.tab{flex:1;text-align:center;padding:7px 0;border-radius:9px;font-weight:600;font-size:12px;color:rgba(235,235,245,.66);white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:6px;min-height:30px;transition:color .18s ease,background .18s ease}
.tab:hover{color:#fff}
.tab.a{color:#fff;background:rgba(255,255,255,.12);box-shadow:0 1px 3px rgba(0,0,0,.16)}
.tab .bdg{min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:var(--acc);color:#201913;font:700 9.5px/16px "Outfit","Geist Mono",ui-monospace,monospace;display:none;text-align:center}
.tab .bdg.on{display:inline-block}

/* body + cards */
.body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:12px;display:flex;flex-direction:column;gap:12px;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent;max-height:calc(100vh - 190px)}
.body::-webkit-scrollbar{width:6px}
.body::-webkit-scrollbar-track{background:transparent}
.body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:3px}
.body::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.28)}
.tab-pane{display:flex;flex-direction:column;gap:12px;min-height:0}
.card{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.075);border-radius:16px;padding:14px;min-width:0;flex-shrink:0;box-shadow:0 1px 2px rgba(0,0,0,.14)}
.acc-hd{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.07em;color:rgba(235,235,245,.55);text-transform:uppercase;margin-bottom:10px}
.acc-hd svg{color:var(--acc)}
.hint{font-size:11.5px;color:var(--mut);line-height:1.6}

/* Fill tab */
.fillbx{display:flex;gap:8px}
.fillbx textarea{flex:1;min-height:64px;resize:vertical;padding:9px 11px;border-radius:11px;background:rgba(0,0,0,.28);border:1px solid var(--sep);color:var(--tx);font-family:"Outfit","Geist Mono",ui-monospace,monospace;font-size:11px;line-height:1.5;user-select:text}
.fillbx textarea:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(201,162,126,.12)}
.bigbtn{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 0;border-radius:14px;font-weight:700;font-size:13px;color:#201913;background:linear-gradient(135deg,#E8CDB2,#C9A27E);box-shadow:0 6px 18px -6px rgba(201,162,126,.45);min-height:30px;transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}
.bigbtn:hover{filter:brightness(1.06);transform:translateY(-1px);box-shadow:0 10px 24px -6px rgba(201,162,126,.55)}
.bigbtn:active{transform:translateY(0) scale(.985)}
.bigbtn:disabled{opacity:.45;pointer-events:none}
.prefchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.pchip{font:600 10.5px/1 "Outfit","Geist Mono",ui-monospace,monospace;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.13);color:rgba(255,255,255,.85);white-space:nowrap}
.pchip b{color:var(--acc-light);font-weight:700}
.resgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.resgrid .rc{padding:11px 8px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid var(--sep);text-align:center;transition:background .18s ease,border-color .18s ease}
.resgrid .rc b{display:block;font:700 17px/1.2 "Outfit","Geist Mono",ui-monospace,monospace;color:var(--tx-strong)}
.resgrid .rc small{display:block;font-size:9.5px;color:var(--mut);margin-top:3px;text-transform:uppercase;letter-spacing:.07em}
/* 2.3: the signed-in / email meta line — wrap instead of colliding with the stat tiles */
#resMeta{font-size:10.5px;line-height:1.6;overflow-wrap:anywhere;display:block;opacity:.9}
.resgrid .rc.bad b{color:var(--fail)}
.resgrid .rc.warn b{color:var(--warn)}
.qchip{display:flex;align-items:center;gap:8px;width:100%;padding:9px 11px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid var(--sep);font-size:11.5px;text-align:left;min-height:30px;transition:background .18s ease,border-color .18s ease,color .18s ease}
.qchip:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.2)}
.qchip svg{color:var(--warn);flex:none}
.qchip.fail svg{color:var(--fail)}
.errbox{display:flex;gap:9px;align-items:flex-start;padding:10px 12px;border-radius:13px;background:rgba(255,69,58,.10);border:1px solid rgba(255,69,58,.35)}
.errbox svg{color:var(--fail);flex:none;margin-top:1px}
.errbox b{display:block;font-size:12.5px;font-weight:700;color:#ee8c84}
.errbox small{display:block;font-size:11px;color:rgba(235,235,245,.62);line-height:1.6;margin-top:2px;user-select:text}
.shake{animation:shk .36s cubic-bezier(.36,.07,.19,.97)}
@keyframes shk{0%,100%{transform:none}25%{transform:translateX(-3px)}50%{transform:translateX(3px)}75%{transform:translateX(-2px)}}

/* History tab */
.hcount{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.hcount .hc{padding:10px 6px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid var(--sep);text-align:center}
.hcount .hc b{display:block;font:700 17px/1.1 "Outfit","Geist Mono",ui-monospace,monospace;color:var(--tx-strong)}
.hcount .hc small{display:block;font-size:9.5px;color:var(--mut);margin-top:3px;text-transform:uppercase;letter-spacing:.07em}
.hbar{display:flex;gap:3px;align-items:flex-end;height:26px;margin-top:10px}
.hbar i{flex:1;border-radius:4px 4px 0 0;background:var(--acc);opacity:.75;min-height:2px;transition:opacity .18s ease,background .18s ease}
.hbar i.nil{opacity:.15}
.hdays{display:flex;flex-direction:column;gap:10px}
.dayhd{font:700 10px/1 "Outfit","Geist Mono",ui-monospace,monospace;letter-spacing:.11em;text-transform:uppercase;color:var(--mut);margin:4px 0 -1px 2px}
.hrow{display:flex;flex-direction:column;gap:0;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid var(--sep);overflow:hidden;transition:background .18s ease,border-color .18s ease}
.hrow .hmain{display:flex;align-items:center;gap:9px;padding:10px 12px;cursor:pointer;transition:background .18s ease}
.hrow .hmain:hover{background:rgba(255,255,255,.045)}
.hrow.open{border-color:rgba(255,255,255,.2)}
/* 2.2: same Task ID logged more than once — every row carrying that ID gets the amber highlight */
.hrow.duptid{border-color:rgba(232,197,58,.55);background:rgba(232,197,58,.07);box-shadow:inset 0 0 0 1px rgba(232,197,58,.14)}
.hrow.duptid .hmain:hover{background:rgba(232,197,58,.10)}
.hrow.duptid .hmid b{color:#e8c53a}
.root.light .hrow.duptid{border-color:rgba(178,124,0,.5);background:rgba(178,124,0,.06);box-shadow:inset 0 0 0 1px rgba(178,124,0,.12)}
.root.light .hrow.duptid .hmid b{color:#8f6300}
.stpill{flex:none;font:700 9px/1 "Outfit","Geist Mono",ui-monospace,monospace;letter-spacing:.05em;padding:4px 7px;border-radius:6px;text-transform:uppercase}
.stpill.done{color:#5ecb84;background:rgba(94,203,132,.12);border:1px solid rgba(94,203,132,.35)}
.stpill.skip{color:#ee8c84;background:rgba(238,140,132,.12);border:1px solid rgba(238,140,132,.35)}
.stpill.pend{color:#e8c53a;background:rgba(232,197,58,.10);border:1px solid rgba(232,197,58,.3)}
.stpill.dup{color:#e8c53a;background:rgba(232,197,58,.10);border:1px solid rgba(232,197,58,.3)}
.hmid{flex:1;min-width:0}
.hmid b{display:block;font:700 12.5px/1.2 "Outfit","Geist Mono",ui-monospace,monospace;color:var(--tx-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hmid small{display:block;font-size:10px;color:var(--mut);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.6}
.hacts{display:none;gap:4px;flex:none}
.hrow.open .hacts,.hrow:hover .hacts{display:flex}
.hacts button{width:24px;height:24px;display:grid;place-items:center;border-radius:7px;color:rgba(235,235,245,.5);transition:background .18s ease,color .18s ease}
.hacts button:hover{background:var(--el2);color:rgba(235,235,245,.9)}
.hacts button.del:hover{color:var(--fail)}
.hdet{display:none;padding:2px 12px 11px 12px;font:500 11px/1.7 "Outfit","Geist Mono",ui-monospace,monospace;color:rgba(235,235,245,.72)}
.hrow.open .hdet{display:block}
.hdet .kv{display:flex;gap:8px;min-width:0}
.hdet .kv i{color:var(--mut);font-style:normal;flex:none;width:88px}
.hdet .kv span{flex:1;min-width:0;word-break:break-all;user-select:text}
.hempty{display:flex;flex-direction:column;align-items:center;gap:9px;padding:26px 12px;text-align:center;color:var(--mut);font-size:11.5px;line-height:1.6}
.hempty svg{color:rgba(235,235,245,.25)}

/* search + filters */
.srch{display:flex;align-items:center;gap:8px;padding:8px 11px;border-radius:11px;background:rgba(0,0,0,.28);border:1px solid var(--sep);transition:border-color .18s ease,box-shadow .18s ease}
.srch:focus-within{border-color:var(--acc)}
.srch:focus-within svg{color:var(--acc)}
.srch svg{color:var(--mut);transition:color .18s ease}
.srch input{flex:1;min-width:0;font-size:12px;user-select:text}
.srch input::placeholder{color:rgba(235,235,245,.38)}
.fchips{display:flex;gap:6px;flex-wrap:wrap}
.fchip{font:600 10.5px/1 sans-serif;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.13);color:rgba(235,235,245,.75);white-space:nowrap;min-height:30px;display:inline-flex;align-items:center;transition:color .18s ease,background .18s ease,border-color .18s ease}
.fchip:hover{background:rgba(255,255,255,.11);border-color:rgba(255,255,255,.22)}
.fchip.a{color:#e8c9a8;background:rgba(201,162,126,.16);border-color:rgba(232,201,168,.5)}

/* Settings tab */
.sw{display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:var(--tx);padding:8px 13px;border-radius:9px;font-weight:600;font-size:11px;white-space:nowrap;min-width:52px;min-height:30px;transition:background .18s ease,color .18s ease,border-color .18s ease}
.sw:hover{background:rgba(255,255,255,.1)}
.sw:active{transform:scale(.98)}
.sw.on{color:#5ecb84;border-color:rgba(94,203,132,.5)}
.srow{display:flex;align-items:center;gap:10px;min-height:38px;padding:10px 2px}
.srow + .srow{border-top:1px solid var(--sep)}
.srow .sl{flex:1;min-width:0}
.srow .sl b{display:block;font-size:12px;font-weight:600;color:var(--tx);line-height:1.6}
.srow .sl small{display:block;font-size:10.5px;color:var(--mut);margin-top:1px;line-height:1.6}
.numrow{display:flex;align-items:center;gap:8px;flex:none}
.numrow input{width:64px;padding:5px 7px;border-radius:8px;background:rgba(0,0,0,.28);border:1px solid var(--sep);text-align:right;font:600 12px "Outfit","Geist Mono",ui-monospace,monospace;user-select:text;transition:border-color .18s ease}
.numrow input:focus{border-color:var(--acc)}
.numrow small{font:600 10px "Outfit","Geist Mono",ui-monospace,monospace;color:var(--mut)}
.dangerbtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:10px 0;border-radius:12px;font-weight:700;font-size:12px;color:#ee8c84;background:rgba(238,140,132,.08);border:1px solid rgba(238,140,132,.3);min-height:30px;transition:background .18s ease,border-color .18s ease}
.dangerbtn:hover{background:rgba(238,140,132,.14);border-color:rgba(238,140,132,.45)}

/* 2.1 — icon-headed settings rows + segment control + dup chip + today counter + submit */
.srow .sic{width:26px;height:26px;display:grid;place-items:center;border-radius:8px;background:var(--el);color:var(--acc);flex:none}
.seg{display:flex;gap:3px;padding:3px;border-radius:10px;background:rgba(0,0,0,.28);flex:none}
.seg button{padding:7px 12px;border-radius:8px;font:700 10.5px/1 "Outfit","Geist Mono",ui-monospace,monospace;color:var(--mut);white-space:nowrap;min-height:30px;transition:color .18s ease,background .18s ease}
.seg button:hover{color:var(--tx)}
.seg button.a{color:#201913;background:linear-gradient(135deg,#E8CDB2,#C9A27E)}
.dupchip{display:flex;align-items:center;gap:7px;padding:9px 12px;border-radius:12px;background:rgba(255,69,58,.10);border:1px solid rgba(255,69,58,.35);font-size:11.5px;color:#ee8c84;font-weight:600}
.dupchip svg{color:var(--fail);flex:none}
.dupchip b{color:#ee8c84}
.todaybar{display:flex;align-items:center;gap:9px;padding:10px 12px;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid var(--sep)}
.todaybar svg{color:var(--acc);flex:none}
.todaybar .tb-t{flex:1;min-width:0;font-size:11.5px;color:var(--mut)}
.todaybar .tb-n{font:700 17px/1 "Outfit","Geist Mono",ui-monospace,monospace;color:var(--tx-strong);flex:none}
.todaybar .tb-l{display:block;font-size:9px;text-transform:uppercase;letter-spacing:.07em;color:var(--mut)}
.subbtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:11px 0;border-radius:14px;font-weight:700;font-size:12.5px;color:#201913;background:linear-gradient(135deg,#E8CDB2,#C9A27E);box-shadow:0 6px 18px -6px rgba(201,162,126,.45);min-height:30px;transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}
.subbtn:hover{filter:brightness(1.06);transform:translateY(-1px);box-shadow:0 10px 24px -6px rgba(201,162,126,.55)}
.subbtn:active{transform:translateY(0) scale(.985)}
.subbtn:disabled{opacity:.45;pointer-events:none}
.subbtn.warn{color:#3d2a10;background:linear-gradient(135deg,#F5DCA0,#E5B95E)}
.kbd{font:700 9.5px/1 "Outfit","Geist Mono",ui-monospace,monospace;padding:3px 6px;border-radius:6px;background:var(--el);border:1px solid var(--el2);color:var(--mut);flex:none}
.root.light .seg{background:rgba(0,0,0,.06)}
.root.light .seg button.a{color:#fff}
.root.light .dupchip{background:rgba(215,0,21,.07);border-color:rgba(215,0,21,.3);color:#D70015}
.root.light .todaybar{background:rgba(0,0,0,.045);border-color:rgba(0,0,0,.1)}
.root.light .subbtn.warn{color:#3d2a10}

/* footer + toasts + resize */
.footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 15px;border-top:1px solid var(--sep);flex-shrink:0}
.footer small{font:500 9.5px/1 "Outfit","Geist Mono",ui-monospace,monospace;color:rgba(235,235,245,.35);letter-spacing:.08em}
.toasts{position:absolute;left:0;right:0;bottom:56px;top:auto;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;z-index:5}
.toast{display:flex;align-items:center;gap:8px;padding:9px 15px;border-radius:13px;background:rgba(24,24,28,.95);color:#fff;font-size:12px;font-weight:600;box-shadow:0 10px 30px -8px rgba(0,0,0,.5);max-width:calc(100% - 26px);animation:tin .25s cubic-bezier(.2,1.2,.3,1)}
.toast svg{color:var(--ok);flex:none}
.toast.bad svg{color:var(--fail)}
.toast button{color:#e8c9a8;font-weight:700;font-size:12px;flex:none;padding:2px 4px}
.toast.out{opacity:0;transform:translateY(-6px);transition:opacity .2s,transform .2s}
@keyframes tin{from{opacity:0;transform:translateY(-8px)}}
.resize{position:absolute;right:5px;bottom:5px;width:22px;height:22px;display:grid;place-items:center;color:rgba(235,235,245,.35);cursor:nwse-resize;touch-action:none}
.resize:hover{color:rgba(235,235,245,.7)}

/* the bubble — flat capsule, outline by verdict, thin progress bar */
.orb{--f-ok:#5ecb84;--f-warn:#e8c53a;--f-fail:#ee8c84;--oring:rgba(255,255,255,.22);display:none;position:relative;align-items:center;gap:9px;height:46px;padding:0 15px 0 13px;border-radius:23px;border:1.5px solid var(--oring);background:rgba(22,22,26,.96);box-shadow:0 12px 32px -10px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.3);color:var(--tx);pointer-events:auto;cursor:pointer;transition:transform .18s ease,opacity .18s ease;opacity:0}
.orb.on{opacity:1;transform:none}
.orb.on:hover{transform:translateY(-1px)}
.orb.on:active{transform:scale(.97)}
.orb:focus-visible{outline:2px solid var(--em4);outline-offset:3px}
.orb.ring-pass{--oring:var(--f-ok)}
.orb.ring-warn{--oring:var(--f-warn)}
.orb.ring-fail{--oring:var(--f-fail)}
.orb-glyph{display:grid;place-items:center;width:24px;height:24px;color:var(--acc);flex:none}
.orb-info{display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden}
.oi-s{font:800 10.5px/1 "Outfit","Geist","Inter",system-ui,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);flex:none}
.oi-s.pass{color:var(--f-ok)}
.oi-s.warn{color:var(--f-warn)}
.oi-s.fail{color:var(--f-fail)}
.oi-v{font:700 13px/1 "Outfit","Geist Mono","JetBrains Mono",ui-monospace,monospace;color:var(--tx-strong);letter-spacing:-.01em;flex:none}
.oi-c{font:600 11px/1 "Outfit","Geist Mono","JetBrains Mono",ui-monospace,monospace;color:var(--mut);flex:none}
.orb-prog{position:absolute;left:15px;right:15px;bottom:5px;height:2px;border-radius:1px;background:rgba(255,255,255,.1);overflow:hidden;opacity:0;transition:opacity .2s ease;pointer-events:none}
.orb.busy .orb-prog{opacity:1}
.orb-prog i{display:block;height:100%;width:100%;background:var(--acc);transform-origin:left center;transform:scaleX(0);transition:transform .24s linear}
.orb-dot{position:absolute;top:6px;left:30px;width:7px;height:7px;border-radius:50%;display:none;border:1.5px solid #16161a}
.orb-dot.pend{display:block;background:var(--warn)}
.orb-dot.sent{display:block;background:var(--ok)}

/* fold in / out — transforms + opacity only, anchored top-left like the bubble */
.panel.fold,.panel.unfold{transform-origin:26px 23px}
.panel.fold{transform:scale(.12);opacity:0;pointer-events:none;transition:transform .22s cubic-bezier(.4,0,1,1),opacity .17s ease-in}
.panel.unfold{animation:unfold .34s cubic-bezier(.16,1,.3,1) both}
@keyframes unfold{from{transform:scale(.12);opacity:0}to{transform:scale(1);opacity:1}}
.orb.away{position:absolute;left:0;top:0;z-index:2}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

/* light skin — same re-map as the scanner */
.root.light{
  --tx:rgba(20,20,22,.88);--tx-strong:rgba(0,0,0,.95);--mut:rgba(60,60,67,.60);
  --el:rgba(116,116,128,.14);--el2:rgba(116,116,128,.26);--sep:rgba(0,0,0,.10);--bd:rgba(0,0,0,.16);
  --acc:#A97F54;--acc-light:#B8946E;--ok:#248A3D;--warn:#C99400;--fail:#D70015;--em4:#0071A4;
}
.root.light .panel{background:linear-gradient(158deg,rgba(252,252,253,.97),rgba(245,245,246,.985));box-shadow:0 26px 64px -16px rgba(0,0,0,.25),0 8px 22px -6px rgba(0,0,0,.15),inset 0 1px 0 rgba(255,255,255,.8)}
.root.light .ttl b{color:#111}
.root.light .brand{color:#fff}
.root.light .tab,.root.light .seg button{color:rgba(60,60,67,.7)}
.root.light .tab:hover{color:rgba(0,0,0,.85)}
.root.light .tab.a{color:#111;background:rgba(255,255,255,.85);box-shadow:0 1px 3px rgba(15,23,42,.1)}
.root.light .ctrl{background:rgba(116,116,128,.16)}
.root.light .card{background:rgba(255,255,255,.75);border-color:rgba(0,0,0,.09);box-shadow:0 1px 2px rgba(15,23,42,.08)}
.root.light .fillbx textarea,.root.light .srch input,.root.light .numrow input{background:rgba(0,0,0,.045);color:rgba(0,0,0,.88)}
.root.light .fillbx textarea:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(169,127,84,.12)}
.root.light .srch:focus-within{border-color:var(--acc)}
.root.light .bigbtn,.root.light .subbtn{color:#fff}
.root.light .bigbtn:hover,.root.light .subbtn:hover{box-shadow:0 10px 24px -6px rgba(15,23,42,.25)}
.root.light .pchip,.root.light .fchip{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.12);color:rgba(0,0,0,.8)}
.root.light .pchip b{color:var(--acc)}
.root.light .fchip:hover{background:rgba(0,0,0,.08);border-color:rgba(0,0,0,.2)}
.root.light .fchip.a{color:#7a5a35;background:rgba(169,127,84,.12);border-color:rgba(169,127,84,.5)}
.root.light .resgrid .rc,.root.light .hcount .hc,.root.light .hrow,.root.light .qchip{background:rgba(15,23,42,.04);border-color:rgba(0,0,0,.1)}
.root.light .qchip:hover{background:rgba(15,23,42,.07);border-color:rgba(0,0,0,.18)}
.root.light .resgrid .rc b,.root.light .hcount .hc b{color:#111}
.root.light .hrow .hmain:hover{background:rgba(15,23,42,.05)}
.root.light .hdet{color:rgba(60,60,67,.8)}
.root.light .qchip svg{color:#C99400}
.root.light .qchip.fail svg{color:#D70015}
.root.light .errbox{background:rgba(215,0,21,.07);border-color:rgba(215,0,21,.3)}
.root.light .errbox b{color:#D70015}
.root.light .sw{color:rgba(0,0,0,.85);background:rgba(0,0,0,.045);border-color:rgba(0,0,0,.12)}
.root.light .sw:hover{background:rgba(0,0,0,.08)}
.root.light .sw.on{color:#248A3D;border-color:rgba(36,138,61,.5)}
.root.light .srch{background:rgba(0,0,0,.045)}
.root.light .body::-webkit-scrollbar-thumb{background:rgba(15,23,42,.22)}
.root.light .body::-webkit-scrollbar-thumb:hover{background:rgba(15,23,42,.34)}
.root.light .orb{background:rgba(252,252,253,.97);box-shadow:0 12px 32px -10px rgba(0,0,0,.26),0 2px 6px rgba(0,0,0,.12)}
.root.light .orb{--f-ok:#248A3D;--f-warn:#C99400;--f-fail:#D70015}
.root.light .orb-dot{border-color:#fcfcfd}
.root.light .toast{background:rgba(252,252,253,.97);color:#111}
.root.light .dangerbtn{color:#D70015;background:rgba(215,0,21,.06);border-color:rgba(215,0,21,.3)}
.root.light .dangerbtn:hover{background:rgba(215,0,21,.1);border-color:rgba(215,0,21,.45)}

/* 2.3: live "logging now" strip — the task being logged, top of the History pane */
.lstrip{display:flex;align-items:center;gap:7px;padding:7px 10px;border-radius:10px;background:rgba(232,197,58,.08);border:1px solid rgba(232,197,58,.3);font:700 10px/1 "Outfit","Geist Mono",ui-monospace,monospace;letter-spacing:.06em;color:#e8c53a;flex:none}
.ls-dot{width:6px;height:6px;border-radius:99px;background:#e8c53a;flex:none;animation:afpulse 1.6s ease-in-out infinite}
@keyframes afpulse{0%,100%{opacity:.35}50%{opacity:1}}
.lstrip .ls-t{white-space:nowrap;flex:none}
.lstrip .ls-id{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lstrip.skipsty{background:rgba(238,140,132,.10);border-color:rgba(238,140,132,.35);color:#ee8c84}
.lstrip.skipsty .ls-dot{background:#ee8c84}
.root.light .lstrip{background:rgba(178,124,0,.07);border-color:rgba(178,124,0,.32);color:#8f6300}
.root.light .lstrip.skipsty{background:rgba(215,0,21,.07);border-color:rgba(215,0,21,.32);color:#D70015}
@media (prefers-reduced-motion: reduce){.ls-dot{animation:none!important}}
`;

/* AuraFill 2.0 — part 2: host mount, panel HTML, fold/minimize, drag, toasts, skin */
const host=document.createElement('div');
host.id=HOST_ID;
host.style.cssText='position:fixed;z-index:2147483647;top:24px;right:24px;pointer-events:none;transform-origin:top left;';
const shadow=host.attachShadow({mode:'open'});
const reduceMotion=()=>!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>shadow.querySelector(s);
const $$=s=>Array.from(shadow.querySelectorAll(s));
/* the panel DOM itself is built in part 2b (TT-safe, createElement only) */

/* ===== toasts ===== */
/* messages live on the page itself (top middle), not on the panel; they move to the bottom if the panel is up there */
let toastHost=null;
function toastBox(){
  if(!toastHost||!toastHost.isConnected){
    const old=document.getElementById('aurafill-toasts');if(old)old.remove();
    toastHost=document.createElement('div');toastHost.id='aurafill-toasts';
    const sh=toastHost.attachShadow({mode:'open'}),st=new CSSStyleSheet();
    st.replaceSync(`:host{position:fixed;left:50%;z-index:2147483647;pointer-events:none;transform:translateX(-50%)}
.box{display:flex;flex-direction:column;align-items:center;gap:8px;font-family:AuraManrope,system-ui,sans-serif}
.toast{display:flex;align-items:center;gap:10px;max-width:min(440px,88vw);padding:12px 18px;border-radius:99px;background:#151a29;color:#f6f7fb;border:1px solid rgba(255,255,255,.14);font-size:13px;font-weight:500;line-height:1.35;box-shadow:0 14px 36px -8px rgba(10,16,32,.55);animation:in .42s cubic-bezier(.3,1.35,.5,1)}
.toast svg{flex:none;color:#8ef0cf}.toast.bad svg{color:#ff8f9c}.toast.bad{border-color:rgba(255,143,156,.5)}
.toast button{all:unset;pointer-events:auto;cursor:pointer;flex:none;font-weight:700;font-size:12px;color:#0a1020;background:#8ef0cf;border-radius:99px;padding:6px 12px}
.toast.out{opacity:0;transform:translateY(-10px) scale(.96);transition:opacity .22s,transform .22s}
@keyframes in{from{opacity:0;transform:translateY(-16px) scale(.9)}}
@media (prefers-reduced-motion:reduce){.toast{animation:none}}`);
    sh.adoptedStyleSheets=[st];
    const b=document.createElement('div');b.className='box';b.setAttribute('role','status');sh.appendChild(b);
    document.documentElement.appendChild(toastHost);
  }
  const r=panel.getBoundingClientRect(),mid=window.innerWidth/2,hit=r.width&&r.top<90&&r.left<mid+220&&r.right>mid-220;
  toastHost.style.top=hit?'auto':'20px';toastHost.style.bottom=hit?'20px':'auto';
  return toastHost.shadowRoot.firstChild;
}
/* everything is filled: the form's own Submit button pops once, then keeps a soft glowing ring until it is pressed */
let glowOff=null;
function glowStop(){if(glowOff){glowOff();glowOff=null;}const b=$('#btnSubmit');if(b)b.classList.remove('press');}
function glowSubmit(sb){
  glowStop();
  const b=$('#btnSubmit');if(b)b.classList.add('press');
  if(!sb||!sb.animate)return;
  const box=document.createElement('div');box.className='ring';box.appendChild(document.createElement('i'));box.appendChild(document.createElement('i'));
  ringHost().appendChild(box);
  const put=()=>{const r=sb.getBoundingClientRect();box.style.width=r.width+'px';box.style.height=r.height+'px';box.style.transform='translate('+r.left+'px,'+r.top+'px)';};
  put();
  if(!reduceMotion())sb.animate([{transform:'scale(1)'},{transform:'scale(1.14)',offset:.4},{transform:'scale(.97)',offset:.72},{transform:'scale(1)'}],{duration:620,easing:'cubic-bezier(.32,.72,0,1)'});
  window.addEventListener('scroll',put,{passive:true,capture:true});window.addEventListener('resize',put);
  sb.addEventListener('click',glowStop,{once:true,capture:true});
  glowOff=()=>{window.removeEventListener('scroll',put,{capture:true});window.removeEventListener('resize',put);sb.removeEventListener('click',glowStop,{capture:true});box.remove();};
}
/* the ring sits on its own layer over the button, so the form itself is never redrawn */
let ringEl=null;
function ringHost(){
  if(ringEl&&ringEl.isConnected)return ringEl.shadowRoot;
  const old=document.getElementById('aurafill-ring');if(old)old.remove();
  ringEl=document.createElement('div');ringEl.id='aurafill-ring';
  const sh=ringEl.attachShadow({mode:'open'}),st=new CSSStyleSheet();
  st.replaceSync(`:host{position:fixed;left:0;top:0;z-index:2147483646;pointer-events:none}
.ring{position:absolute;left:0;top:0}
.ring i{position:absolute;inset:-6px;border-radius:12px;border:3px solid #2fbf96;box-shadow:0 0 18px 3px rgba(111,140,255,.6);will-change:transform,opacity}
.ring i+i{opacity:0;animation:out 1.5s ease-out infinite}
.ring i:first-child{animation:in .5s cubic-bezier(.3,1.35,.5,1)}
@keyframes in{from{opacity:0;transform:scale(1.5)}}
@keyframes out{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.35,1.75)}}
@media (prefers-reduced-motion:reduce){.ring i,.ring i+i{animation:none}}`);
  sh.adoptedStyleSheets=[st];document.documentElement.appendChild(ringEl);return sh;
}
function toast(msg,bad,act,fn){
  const t=document.createElement('div');
  t.className='toast'+(bad?' bad':'');
  t.appendChild(icEl(bad?'alert':'check',15));
  const sp=document.createElement('span');sp.textContent=msg;t.appendChild(sp);
  if(act){const b=document.createElement('button');b.type='button';b.textContent=act;b.onclick=()=>{fn&&fn();kill();};t.appendChild(b);}
  const box=toastBox();while(box.children.length>1)box.firstChild.remove();
  box.appendChild(t);
  const kill=()=>{t.classList.add('out');setTimeout(()=>t.remove(),240);};
  setTimeout(kill,act?5200:2600);
}

/* ===== position / scale / size ===== */
function applyPanelSize(){
  const sc=(+S.panelScale||100)/100;
  if(!S.min){host.style.transform='scale('+sc+')';host.style.transformOrigin='top left';}
  panel.style.width=S.width+'px';
  panel.dataset.tier=(S.width>=(+S.edgeAt||860))?'edge':(S.width>=(+S.wideAt||620))?'wide':'standard';
}
function place(l,t){
  const r=host.getBoundingClientRect();
  const w=r.width||S.width,h=r.height||400;
  host.style.left=Math.max(8,Math.min(window.innerWidth-w-8,l))+'px';
  host.style.top=Math.max(8,Math.min(window.innerHeight-Math.min(h,90)-8,t))+'px';
  host.style.right='auto';
}
function savePos(){try{const r=host.getBoundingClientRect();localStorage.setItem('aurafill_pos',JSON.stringify({l:r.left,t:r.top}));}catch(e){}}
let foldT=0,foldT2=0;
function setMin(m){
  if(S.min===m)return;
  S.min=m;
  clearTimeout(foldT);clearTimeout(foldT2);
  const on=(S.foldAnim&&!reduceMotion())?1:0;
  if(m){
    panel.classList.remove('unfold');
    panel.classList.add('fold');
    foldT=setTimeout(()=>{
      panel.style.display='none';
      panel.classList.remove('fold');
      host.style.transform='scale(1)';
      syncOrb();
      orb.style.display='flex';
      requestAnimationFrame(()=>{place(host.getBoundingClientRect().left,host.getBoundingClientRect().top);requestAnimationFrame(()=>orb.classList.add('on'));});
    },220*on);
    markAlive();
  }else{
    orb.classList.remove('on');
    orb.classList.add('away');
    host.style.transition=on?'transform .34s cubic-bezier(.16,1,.3,1)':'';
    applyPanelSize();
    panel.style.display='flex';
    panel.classList.remove('fold');
    panel.classList.add('unfold');
    requestAnimationFrame(()=>{place(host.getBoundingClientRect().left,host.getBoundingClientRect().top);});
    foldT=setTimeout(()=>{panel.classList.remove('unfold');host.style.transition='';},340*on);
    foldT2=setTimeout(()=>{orb.style.display='none';orb.classList.remove('away');},160*on);
    markAlive();
  }
}
function markAlive(){try{sessionStorage.setItem('aurafill_alive',JSON.stringify({min:!!S.min,tab:S.activeTab,x:host.getBoundingClientRect().left,y:host.getBoundingClientRect().top,t:Date.now()}));}catch(e){}}
function clearAlive(){try{sessionStorage.removeItem('aurafill_alive');}catch(e){}}

/* ===== drag ===== */
function drag(handle,onTap){
  handle.addEventListener('pointerdown',e=>{
    if(handle!==orb&&e.target.closest('button, input, textarea, select'))return;
    const r=host.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
    let moved=false;
    try{handle.setPointerCapture(e.pointerId);}catch(err){}
    const mv=ev=>{const dx=ev.clientX-sx,dy=ev.clientY-sy;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(moved)place(r.left+dx,r.top+dy);};
    const up=()=>{handle.removeEventListener('pointermove',mv);handle.removeEventListener('pointerup',up);if(moved){savePos();markAlive();}else if(onTap)onTap();};
    handle.addEventListener('pointermove',mv);
    handle.addEventListener('pointerup',up);
  });
}
/* ===== skin ===== */
function applySkin(){root.classList.toggle('light',!!S.light);root.classList.toggle('obs',S.skin==='obs');root.classList.toggle('glass',S.skin!=='obs');}
function syncThemeBtn(){}


/* AuraFill 2.1.1 — part 2b: TT-safe DOM build (Trusted Types).
   Google Forms serves "require-trusted-types-for 'script'" — every innerHTML sink throws there,
   which is why 2.1 did nothing on the form page. This build uses createElement/textContent only.
   The <style> is applied via the CSSOM (constructed stylesheet) which is never a TT sink. */
function ttWarn(e){
  console.warn('[AuraFill] This page blocks DOM string injection ('+(e&&e.message||'unknown')+').');
}
/* TT-safe icon renderer — <svg> built node by node from the P dictionary (no innerHTML) */
const icEl=(name,size)=>{
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');
  s.setAttribute('stroke-width','2');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
  s.setAttribute('width',size||16);s.setAttribute('height',size||16);s.style.flex='none';
  const shapes=P[name]||'';
  const re=/<(path|line|circle|ellipse|rect|polygon|polyline)([^>]*)\/?>/g;
  let m;
  while((m=re.exec(shapes))){
    const g=document.createElementNS('http://www.w3.org/2000/svg',m[1]);
    const attrs=m[2].trim();
    if(attrs){
      const are=/([a-zA-Z-]+)="([^"]*)"/g;let a;
      while((a=are.exec(attrs)))g.setAttribute(a[1],a[2]);
    }
    s.appendChild(g);
  }
  return s;
};

const AF_CSS=' \n.root{--a:#8ef0cf;--b:#8fb8ff;--c:#c59bff} \n.root .panel,.root .panel :is(button,input,textarea,b,span,div,small){font-family:AuraManrope,system-ui,sans-serif} \n.root:not(.light):not(.obs) .panel{background:radial-gradient(130% 45% at 0% 0%,rgba(142,240,207,.2),transparent 70%),radial-gradient(120% 40% at 100% 4%,rgba(197,155,255,.24),transparent 70%),#111522;border-radius:26px} \n.root:not(.light):not(.obs) .panel #fillCard{background:none;border:0;box-shadow:none;padding:0} \n#fillCard>.acc-hd,.root .panel #todayBar,#resCard .acc-hd,#resCard .resgrid,#resMeta,#submitHint{display:none!important} \n.root:not(.navopen) .panel :is(.ctrl,#btnTheme){display:none} \n.navopen #btnNav{color:var(--a)} \n.navopen .panel #todayBar{display:flex!important} \n.brand{background:linear-gradient(135deg,var(--a),var(--b),var(--c))!important;color:#0a1020!important} \n.panel #prefChips{display:block!important}.panel #prefChips[style*="none"]{display:none!important} \n.af-top{border-radius:18px;padding:18px;background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.12)} \n.af-l{font-size:11px;opacity:.6}.af-id{font-size:34px;font-weight:300;letter-spacing:-.5px;line-height:1.3} \n.af-pill{display:inline-block;margin-top:8px;font-size:12px;font-weight:700;border-radius:99px;padding:6px 12px;color:#ffb3bd;background:rgba(255,111,131,.15)} \n.af-pill.ok{color:var(--a);background:rgba(142,240,207,.13)} \n.light .af-pill{color:#b3243b}.light .af-pill.ok{color:#08684a}.light .af-top{border-color:rgba(0,0,0,.1)} \n.af-tiles{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:8px;margin-top:10px} \n.af-tiles div{border-radius:14px;padding:10px 11px;background:rgba(128,128,160,.1);border-top:2px solid var(--a)} \n.af-tiles div:nth-child(2){border-color:var(--b)}.af-tiles div:nth-child(3){border-color:var(--c)}.af-tiles b{display:block;font-size:14px} \n.af-line{height:4px;border-radius:9px;background:linear-gradient(90deg,var(--a),var(--b),var(--c));margin-bottom:12px} \n.af-list{border-radius:18px;padding:4px 14px;background:rgba(128,128,160,.09);border:1px solid rgba(128,128,160,.18)} \n.af-r{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid rgba(128,128,160,.14);font-size:12.5px} \n.af-r:last-child{border:0}.af-r span{opacity:.65;white-space:nowrap}.af-r b{font-weight:700;text-align:right;overflow-wrap:anywhere}.af-r.warn b{color:#e8a800} \n.root .panel :is(#btnFill,#btnSubmit){background:linear-gradient(100deg,var(--a),var(--b))!important;color:#0a1020!important;border-radius:16px;padding:15px;font-weight:700;box-shadow:0 10px 24px rgba(143,184,255,.28)} \n.root .panel #btnSubmit.warn{background:linear-gradient(100deg,#ffd166,#ff9f6b)!important} \n.panel #btnSubmit{position:relative}.panel #btnSubmit.press::after{content:"";position:absolute;inset:0;border-radius:16px;box-shadow:0 0 0 3px var(--a),0 0 22px 6px var(--b);opacity:0;animation:afpress 1.4s ease-out infinite;pointer-events:none} \n@keyframes afpress{0%{opacity:0;transform:scale(1)}35%{opacity:.75}100%{opacity:0;transform:scale(1.03,1.16)}} \n@media (prefers-reduced-motion:reduce){.panel #btnSubmit.press::after{animation:none;opacity:.7}} \n.done #fillCard>:is(#btnFill,.hint){display:none!important} \n';
/* Manrope is packed in, so the form's security rules have nothing to block */
try{[[300,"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"],[500,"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"],[700,"d09GMgABAAAAADh4AA8AAAAAjvwAADgWAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG78oHJBgBmA/U1RBVCoAhGYRCAqBqCCBh24LhDYAATYCJAOIaAQgBYRIB4pwDAcbjnszo3ar9spzo6JmMFbFIxG2epMqLfu/HHAyxtUBVYqVbYVR1SNEsZ6mo44d8XQ4Ierwu4q/nfKxcv8R2TDu7Ds9ciYFhGCTi5dw8BO76HKq857o8gxsG/mTnLw8RGv83uwt5n7g0STiCTr8hDSVKpa1Wgk09VBhjqc5+3m7bzebEFGyhCQEDxDMg2ip0OaoKS6lAWq/R5sel7ankpqSilPFy11KRaH3ob2K58whnj+Gdy/+osqKBzaB2VpkQDjRiuHBbf3D1bSBuFIxV4WaAxeJA7YbUFBURBAExZEK4k5UcK4cqajY2Da0hTbXz8Y20Lq7xp2aWfvzUNz7+Gfbu+laQSJeqgasdqGAhCximViEPuCftxdzmxneIPSZRCRB4+g/Ec0NP9vP8n1hdRUasUZUV48Ra8SmwuBL6r5rOqUjLLC8zAEV8AjVv2/uc2YhMJNNDoSrY+GuxnxIPtEhLpjE5r/KutYoUmjE9X6We4XWQzOVmusDapb+qi6zc3u4TE0gTMWCcQ6hK1XXZbe6pQg1mHf/E/7PlmXapVLv9Sy39kA6ow61Jg5H1pmyA44dhPT7V1fX1JQGNVpBiw9nUZrdd5ZO9/zUM907kpZIRzLQAWY2tw61xpEBMQLiIHTqzBEGocPNQkOEoYMwJejrT+SbnVBoAQPUeWABrGGm+A/oADsFqnMpyOXhv/1avuhU8PrjNghNPLbZjz4Gbxo1ckgbMQ2FljZyaJHQCBFf1rLnJQLuXTJOpkWKqGn/cjnMTrSs7JJ05H6Fw//fmiCMMEIIY4wwJqRjp2sYm55V+Wh1CQoioxUQ/rZAzxAjiGW5D9r3ogC6C5MKb7iaMgNUz1saqkD1uqG4ElQf8ptqQAUDBsTH4MhDQw0wQIGA0rDQCAyyRPkVPsIwDGIPrzD4YGqIzO7To4KhA7cBElAqrfgaEx6b02xXpAiH6VQD00faaIPiVL0V3Oj54i6WQv3e8vmJRnBgyV8nIxkiYHFRjz4DLhkx7rkXXnrFiSBlYcHTyQ476BDCWWcRunVDevVC+vVDBg1ChgxBRoygjBtHeewJ0jPPkJ57jvbCCxwvvcR45RUuJycXBEZK0bkUKUSnBCUpptT+ORA/GOjtnevLoYOfsEmJJeZN+RmyoaMvvZ3Fem/pYNVZ7miHYaT2/Slyrh37CrHsCtJBALmzcWSt41/nsbSLolDIyD2QdJAcRh5Zu4Oorrz70IXBwADXOQzcZsJFJxxyyD477POFj1jVKDPvdpe7AyLTbq11LOqw1hBkV5irwy233TFizHNOpM7zAuySf74NKA5lHJZVNfIJUP3B8xMOkbOYVkTCJqoX8fLrljmTI7vYWtg72W7IE9qBVXEsx0uNBWRW6vWdy+ysG+oHPyu2gdl/HmID9QqPEC7UcOKSIKvj1bXbMCO5dVIpftJFRB4DI4vjvJllvyutwSudRD8V7VqvE0QfReDTIqvtnldMs9LTWgPE1ciJjcCqNN7vWooGthV6seYcSlY6AI4s8wlew8k/N41HvKpgKY2Nf9I972nHHddDHbYpgGavD6Y9eNprCbb+QU1nzDRggxqn1i0aX64qYns3pkQZLakREopqsaB4xtw4DX3PDA9r4sWYecimsyv9IdZrO/jEl124LtEaAFcnzMuZS3aafm07tXX17c0R8Nc2fPLsfQHb7ZcFAhmX/Y5zjR2HFMpArFXR/aoDtzIwgJbuaKnrCg13Nch3lCqyg9CbzddINNHPEPDZSSUB+RwQwoI5QD/6F0UW38N3ssZla7QQ1bJJ55gk+UQOpBbR0pE4du1kq6ZkyASXXHJsrMgzQ3v52ve2Gm1MDEWxDwr1m3XfqoB96pvEhy8VDUWXvZSfOweuWJ3cmkpAwuApH4jdM7woj0VJVAwdy1PipTEHaDt7VwYfKDO41YPjCGUcYF6Yx9eYw0vxTjruoycZURCCVINsLedRbPFmS6sQg8Pz8VbpzRa3g47Zufx3pdVsgSQ30pHjaZLdpey7FLL4N9xmby3H14JsG93qez0vDtfFD8iJPZhcDz3RAV5D6Ygr72WZjFug9nK3fDViREbporfW3qgq//DaZU77Ikjnl8aQRdRIrTJg49FNd6hVa0mlm9Xassx1CMxV5KBUNlkGqaSNSGOT7V6MuK8m4eJrCnrIK+dd8I+EywnB96UywEY5QpYBgn1+owwG/gOGsn40OYahpIUR/kwhhMiAQRRklJTk1LQUvARgBZlFZ475pljIzMTCospFQ6qNGLHMuHFmz73SwslpBUImhAtz4cIDHx/BD1HUW82H560FIkMwQEKIrkLvRMJE4YgWQyzWpVCceFwJqZQoHS0jKZmyIRP0lJPIRFPw5OpuqnLTUsVkFsZs/cxRbW4y5plPYkFSFiqCFCtRopdSg5WpUK5U5Z1GlTqkeg1cNLqUadKMb1lqmbVw16Y7Sxs+R9i+n5NFNzoXSVa3bnpk9eqmT1a/bgZkDermkqyh5Vb5nX/7f8YWb7zRE0AgQRXynQFhkLgkhTd8LvG3hICQJxEZqlG4gcafhpTRltehRwiQEqQPg4RgfYUsVQOfCOF61pX7Jw2W3sbHTFlEsktwARo/lBv7at1ZO2JFN2kl6pWu0Hbt5KNQAQUq26NpIHhIcSnvC+3nO6Q5qNGgRoMaDWo0qNEQ0AENIZAgDAST+U9hEC8Y6Omq5SoU+YNkiH6fXKAMCy2y2BL5ChQqNowL4SHwkHgwHgoPjYeDh8HDxYNYdwRr2m1Ld1vzbm/aKai3KHFnjCJJshSp0qRXmfsqS7YcCy2y2BL5ChQqKojxr5AOGFgzE0t7n3ZtjPf0F72x17u+lSWZnHTMKlxYg7Goiiif0pZ4Uf6b6006dNYzlw0/Z09+VeaExjcxy+tOdfQsWf4ADOTxDA0trsA+F4Y+vtDvBaLFE0qURSbHNK4tVvzMdd3fQsUCrFQizFIibVJivg7QF6vjIF5XkJDRl+gWY46tKcQytyFLZJsgx1QLLbLYEvkKFCpSqrxRC6VCIGEUGgeD+7V6tUjJFZobDjNp0fYZ3qJ9SiKjJMlSpEYapD9p+VcrGWnwH6EgXrz58OXHn14AQxW6JFrMDeGP5ggqj/pPooEbJVAKAgmj0DgY3B21GDfjMnYhLo94ROPRR92qA5lky4l56JwPAAAAg1BcC9TDICU3GQmj0DgY3KYhgQQSSCCBBBJIoIaHl1yQyfdJh8y4wxtjtLXISIxpnSKdcoI4thMbmUeBUExshS5lNbk1wlrGSTW8jvFLwqElhH70dTGVhgg3VzsTjXeYkGKjk8Muh66QZBNIGIXGweDW5MtcJmZo0RaW8bLzfB47qu61evUbNNQOcyy5vcodZ6yQlswVaBV+UD4hCAmj0DgY3CpxhVGSZClSpUmvMncsS7acmEgmmWxKLCxjEVlsiXwFChVF6XGrZZ90bogdG89bfMqxrPqAjNDJ2Oqv0V/LI/tiDiTdprZ9db4CuQ9Qa6+zdNB6N2+GDoqerqAxpz5Lq417ljdZeX3tvmqyDoHEfWkyF6RpTtN005SOXQzQeRN8elP5B2+qmsD6oq6thnWv+vxCWP0hK82H1g+1hVXQdKU1tIwWjFjwaWl1A8z64jvB9APUJE7FBcpQihIUUaAkxZRHOZRe50LQ+ef7lz06HOO9U+tI74e0UkPc/zoQDGTOOue8CwYMumTIN751zXU33PfAiP8cqA8gMgcdddwJF3Xr0atPP4dhV4y6Z9xvfg8KaGD+xLSqAX+tS3WgP2hzsQtXW4pP/lg3s6tstbFaMyXpiUuXVCVN/Jxj4YhTuSs/yDVZE5HhHeoA9NPrHohmo0WpFsP3ehzwmZUqkFAdA9GHTtBzG+n0o5KDDZ0IoQtxw00jQhb5VSP7Q879ClHpk5BEVATrcolIVV4T8yt/5e8RVCn6mJRD1bSaono+Bhlv5dQOZezjqa6aLqqebs7BknemLjLHdzQgeVWeKbIjlIxWqbmuPoKBH8lrrFM5V1pGm+hCswqpdIUWKZLOU+MuriREmmblFxjw8q8gher6qSUoGpmk5EFUHy3CmkVmKLkXGQs4dHm0vPkE3lJ+l0nBlCCNeHskohIoGxQFCeSRr4roqXmiGXVWnNhAIAONF5nHoqTxGrKlcY35TjQ3fo8sj14pIZdbbBevsNKTjSecFW7EfsJ026/8BdSEeHL+hGq3kX2NGe3uGcuvcUTrW1Luu0TsafPUMFBld9R93NwYG6PlLnJv2lRTxrI+35z4HJm0v6nkZT0unbiXXrS3KabmooEz98IL0q2AfEXCVXIw73mgAK5IOOYYRI82/uL4/b49/mqro/salxy/19DxJ5mk95CExmGHdBsk2pQcdwmIqiDUX4QxuO5vNdoCeYwCqUnJxCEmjg7sGW7+d+s8RuCjfY+qhwNwJEGIDjfI1NHtkZLM+0aw5QiVHxk1V2I8bQhztSKYmBFytSDlmguh5ap0kcNjv0NA09RmvMil80e/ucFHqYopw+AjvItiB5C6WDS12Bd1r7UfkShOabeOj1dGsC+gNd9k9XiTgl4dE1yt2YUCnQaWHbgZrPLJI3K9u7ueBFMsOmzWHY9yJ4KNYPwaM+N3L7C8hsE8BHQLUJe2DRgLQ2IJ0HRzIxHHnsqaEAAzvrpiD6ILHIu7ByLJ6+OSB5jP8qGWEggVb6X/nEThTo+rcTdGD2E6lU6r89L56RJ0mbp9nl6e73q+7yX1UvznQS86YRLYLnrekUY6Vqd+6PFvvxdgByCdDYP/m//Q//qOPQfg46+xhrGRMeEb3PQ/01m31/S15vVLgIC5wEbXAXHRy0cjTofVS/rhiDGnvfRv0DB+WMif8iN7cDt1fcaq43e/Ejmm0PHp3zsCInIKrpTUNLQ86HgJZBAsRKgw0WLEipOgzxn9/nY1pCTKkClbjlxTTWMy2xxzzTPfQsVKlSlXqUq9Bo2aLNMTAuj1pyeOeu61F5whRAySyIUVRv3lcvCQUj78YattIeOf4MCJYNlipXv22+eA42gEjEHh4OKTEZOQcsdyoyLkyY83H3q+fuYvSrgIkeIFqZDCKEmaZKnSZZliokkmmyXPdDNMsEC+RRYrtMQvCtSpVqPWUiWaBShy14ibbrvjFgSlZwEQwwHKQiCegcH/wMSfAGU3UGYC6IVAIpHwSsi1CIEIrekNoCTCRCxmJ0/mVbjSZPQCxCq2zQQDf8I8Ls9mNgtcCOLM35XQIxw6lXetiknIekshiMt57sTGC6XzqhFuHeD3goIor6wuJ3ryEIrKe7Ls1ZlMYMxJupIOgQFFXGS+9rRQ1IPX3FOaCDuQtWfdxpm5JtY4TiE2K5J9CcN86QxPu6aVSDDH+JnkcJrn5yXeZrchyhlawGOnxYs4Sk6n8JvGr5NJFCLIBksuGbbYCYnj5XABn4u5PJ9V3GscKNkbWEFiLIXpJF5YPMR7Co24zbvPYm3dFWfZLim2PIelMaYawscuWDqkmzTLS8VzGCYyh28aP8ZSp3iIyVhth+I86kM5WHI6/gaGPh7mYQbWJLWei3y+BU0bgrFqWcrxOBH5V9IcbQSGtSUxYRp6JPI54nPUrwiJCxlyW80XL6irAKfafX2ZKzIGqKLzWLnkLWcpFiN4T7ohzqWjYTgAlap9Kb4S7ovPmg1ckeGAU3m4XC4WcgWMIG1eYfpGyZYi5asuSAYd8A/fHgfjyLMd4QICjdiWZ2jFwlyTbPWyI8TpGz0iG+p39/uRIRfv2h2SQUHSADuqwLe0UWVSoq8om1PcnLQWqGaz0tpy12o30ZD+xdzJjQm224WsnAytwkLIRSF4rLnAnANMvl1bmmj5NWJpGb5Dc/MX7e8Tbu6/yfZLgQ6cVptphHAqPiOz4s9PrmTetjKfc3hKZPPr4UNJMFvmSX5E9WXofwCt73MJiurXGbskGs2wgHuEFPPhaEOUhcRFZkvXM7arXsRApi5asVit/qS9ENROpfq5aWg+x6G+/CCBVaHZkc5VUq45S5t9M3LmIpSKOWsKtGAxK4zv5TssZrvimKMaIvSOhAqezP2D2+PETQrAB1RAsSUfFUgMrT/diotjdYNy6v7BpHw4B4zFQJc5+4EyzluwNfId5PLXD2U8pM1iNgMCzWb5aMxKc37SQtNwoGvPhI5d84DHy/b8Q7MOju/KYLahEVl3SSUyRTRAhmjGcXXfJcGnBNeVO+RGP500QHuVxWnZs26N1pJlXBF4ZMPSWUd8+5h0VoPKKbTVwtad1/aQ6f0LPc1wH7Lkov1ZOC6jA1ad24T6oSZfp7l6fGVcLf7WqA4/p7O6Nztln+N8+SqTt+TsVN8c6ccnbqfHuvbm5Ey3ijUnuzXGkOM+2AIWfirDlWRBmWoNMDWKniVShAe+a7DyOK2493zdMPbC5ox6aJVlqcdFUY5M9NJyrFGUZann262Xi1xpF1EWUrZM43eo9Edobf+tIXsCHFuno2OOq3Kn9As4mqWzNKzQXtBR6vlITGV14nwbLuDCJz/hRJ8+atAkitRqO3PIxyUCvEnvk0KzTrBp3PeNXLTByVhTQ9ocSbOD3XdjCriJc9+P0Fw5NQLW1ZnMRgcEIyYrPqPRQUAEbr8BM7S0YON2Tps+nXFfOgnDmUziN9SNl6JnQ5g9x5zUWCOuW1IvkMxCxxWbdgvUN1QrFqqdsEqx6jp5m3LCgnxi7gyBuI+sWshWmAzBGHOT1M7j8NYSnfkTe/DMODZ/HSf0Bdpan7JQ5pSgacEfIwzVn+H7r2GbRLTihE/YFfk/yzn1nwl/LNZNSJSTXwIYJE0+FfN0F44DhfIlAv+Ei3aM+LBudxbNLOHam46sHFKgjmb2OPNwTll8+KYp17shcegnCp/soDL4cApNrPfkuwjZKpi0o7pL9s6yHRyPt0Oj8LCM5G8vcgtQRGmjq5VzzZU+Rc8uFASUBLwNGHSXfNIbYSNTNKsBMdYLawS3J23XAS5yGwiQ8XWQNa79XxRBerleUwuZzOZPx/MHo/ywMlooJHnWalFyaI85YIG7avdqAxqwXgMTUXXm0Yfyy8oTt44CWWM1F47aGgdB+Pqfas9fvT2JjLCe74Ec1F1oPA9J2JinG3ijcX4Y1PdxJPQnOwyCXGL6BczGM1xJtnPJSdnHmoXTBp+UlieFP19P53Llp5T4ySS3p1ogXgud0SKI7Si3Tqxc+DJhlLC61n2ZzTQfcwzGGsniwpHV3jY5WG8nlCUuhLwcZ78nLNrHghS91YvgY9PFu0ozUREPTDtySBpagD17hTyhReCODOJar2q+yVYWD8p8mHMocIpBpbeRMVb1zUOHVT61/G31OXax5GiGR3990oS12mhQ2uougDMUbaKAs1ur+EQL1/JRAd1XuhjehzM842PGgICjAjmT2wlk8TpknSr89E103yFVcCzy4W8pmcb7mmo9PlPCdp4OG99FKd4cl4ZDyvnRR3n/i9k6g+/sB3oFI3vlxb1y10h+C8vxYUhFrqBP05E9HXO+i9fIqjMReHiZCTwSoWnhr61K3bWM0BOHNytOAFWSxdOQjjzTXajyBlAdDzhEZ3TIcXUn1wEvxuoeR1/y6fP7kNOKR4LkUSeebCxabe9j/NaQMtItKQxlHQ1upSlj3YgrrjPdrHuhikZUzUjpagA9TvNt37qhJXO7ebl94tb9M6fi8gHk9SM1mFpbWxnGAa9AM4/MCtaNJXp/LCim92H7sREdUHUQkyVn2X3pHBAmjXDQGcFnw2Z7vDGOhtoZ+6J6ejsNhmHqQC4YN9m5gdC84DcSIGT3Ww0Qupc2Yi0hSDYKed4UgmVzc1/4MsEU2Gin0f9095zZurhRR4ekeWY91/oFlgxSKqQ1uMKc7nxz1Pw+flaV9jggqwZwMorx+9PCDP/j27MBXbVDJZvaKsqI/kY2C5mZbNCpyL5yzQBm8B+AxKALTU/7L/Nn2CjI0baF9bsf42z6m76ScA7exdHAOrwLD4qjPqXtRbC6BlkDXn7SSvL8U+TAkczQia5vIBN3fbAsXCBU/hYZxpIIFWzBqSGBZmz4ExMZMnBdd6IfQsWUsJcuTLyDEtF2ZEBXp94PNJL26XK3ZN2lgfnpuo9pqMsZ7h/GGKsCkyRHvU6dykU16ykX/wq34yD8mgGmZvCWKu/ZwbwyLRPClQbPHSsflabmqGQ6XULT+GYfgqlR7F0HH51dc7zv74LUc79VcJNe0O9wXhnf9VM3MQw6ug0yemMIdRzvgjWUzl4g9wLY3Dzg8jqgS9Vg9wJ9ZdBNjjhTK/FGY/Xa5axxKfn4m0Cm3U+d0rBWSr+34daVbmb2lDorNK32TSfcQPIKwk4KMz/qJ1ZF1cwzRS9jftso+NgqZkNPNBIPcwzDvQfy7oyjSL0RWbgX6TyS3oWcsvnimsoye0OF6nqJdGWfoPdjr/85EzRvjsiEZEVDkWvCAkidaR1lk585c2TFiUkwasNoi6eBvj7b+07Ppcmb3HyqfVqm0Vknt9cT5v7/P+Pm9u+X1n5cO7NPweo7bzXXc1A5eFkzFUVdaiUhqJDaHBKKVCfBoXBL/VB+sA9XoFqpG8qtLscZ5dzhiHIsTHuUfcdG1EbTyA2oDUBvmazkyk/9N/Pe1d7muav1fDSLGhDujR7vzh5HxRw692ICDTbQa2jUavo5NxzODfSdo9Oqi0t3HtuA+l2XCtDrfG+u99V0jLaPWi2hIfrCDMgvr7JALt1GSr44yGsM3ZM93rfbeaM3O4pXe+3Ev0H1rW5PWbyEAcTSumwJgSghkwW0mxQkzjXxTK0ugZitLv8XLzCB9LQx9mPD2OcWJchxjUZQvAkIq40mmLtdlnn03bnF0ghv4lfd2gwz3WUlZezd5p1TE8U44piWIYowTzak2WY1p30AZRvSHuP5an13VjPAOv/nWHTrGUncSW5e1gjHElkFr79UIuNOnk9rlGl5gTwkioXxdY9P9MaLNARP2mbX8G2hibxoAvho9dTjnIo2Pa2ieZx7+j30G+7BAg5Rf6N/sOV8Gec9+PIrzvsLZS2DNwYQdQs43IPQb+CJFoGHvfZsbDCDLxj5h9tFkG63AH9xb2A8NrFYGnAZGzIefgsqghjvN/54tcBjfFxAIf2SXj8NAn2kfQxn6XonQ0ub/O5k5/rfkdXxoD4sHfhjIMtWD6s3Z9dTVtE1HOVt027bOfoVCPZGj3Vnj7tsPnTqOyL4CL3e9+Y6X037aMco9B36QoenAP0GdDuzNzmKhD9FePM5wh9zP5jglVX9YtKpSaHJiY9HItyPnV/pveT93ZdN+tLTXc3NkMkyzof+/sS/z5c1Q9LBsEmoWl/0R/3HWmNwW+nndBxPfp69nz2nBXOc/Ryg3LNkNFBK0eM92eOm7LKDLO3aD7R1pL1XxwCNlOw0/R5IJTnLuXzU8nGGKO+GvZqR5wecWj6hDqbGYBwTnLnTekz0jcUbeMCXMid8k9XsttziroDeLaIL7a+Q7AHlNDdRfMX9z6ztft3ls+fNaHothns5Fm29vScvsIjo/vp1cbMBQI1h3BhdYTkbY8xEl8V8idthBAT8kn1ImGrFjLX1qWcOuuqJthmcFyXlbNcMBJsD0S5n2tctu1VzeyVJqtO+ojK2/oqodxqYdgOD5N03eP+r6O7ssZ5sPQHtX9j/MN/dqTr9C0nuuHz2f/u6bs9mIY3KvsUdIoPanC3KGKtzohg6VBpxMU9KuagVFkGP43RhSV+fMmFGxAlCqGWii4slx62eIEJhTAP4FfrPmJAgUyxMQqn+6fkhmIJCvdre+0dd4eXE/J5muPDcLEstQkxXWdFfa+O3ujAAJQze09XZ2dXV08ngz4Cjo7/GrQTLxV9DLIIXvWJLvY6186+LUtP/K2PotnH9dweP0qt15eFVrvR4PBwpPF8kzvid6ZIUGSBLrKs/929CC3gfHif1nrWW6zivDY0TlfsEQ8ig0BAShfIKxLE3rYaQwytcCxgRdelZrL1922/6gEcTD7Qd2gcT4LLVQb261t8Hqj5DKmjepQnMgq1YfL5LAtOrlFqxWHOg9bdeHYgQmKy2NiikphjjqS7vis5Y+GykiUFWFe6pSfJuQC9F93iMPTZ4TDg+HMQKTHvGzGBjA+lLAF0qhvL3+p/XSWbX/IK8VLzu94Ys5b9QCYDSAZD/9eTZtc3kH4QfCPcmvH2yOXJl1ErwPgI+HGke4h/sbw5vi4wATp0u75JM9hw6+pnE93Tm97VrvWyd7XtHZ8BJTe4gM7ItNsKjOC2OYYmBHba5bbl9HcMN1BanFgRX4TdEviBsrn4zMtn8PMFTdH2VlLRz6r1DkORiOncyUryNEHViq57UIdg4fV2v+XaTQ/07Z+y2FIfZgcDZqcYPRLMlHvYpgqYpFR6IwGe+ie4gz2lfdCDqyn/vXA/7qZjqj3LNIgeXxefh3qSsjtzqGrDoP9cD0SA5ln5XmORpEifSul7Gbkmit9QUc8/CgWhpv0T7/8x5Y/CBf5pLfw4dLtGfae4deT6UbL3y9AwT9Bcfa03KZSEHU/oUZxTUojCbsDdkB05tzdEgX8xkfFP0U2touB7NlGb71bRBtI7ngMX5+MeHukycuHi8PoaQtz2k0lEOIxqYh63geEpSPAiUcqJl+DPsRrqsepyae/hxk8MOA33BRukIklWTtQ85tKSeVIP3NP2POtJ0BofTIPfbe7rftBcB1ZYCyKuOPitA2T7vhy+tOc0uSPBV8pLQyhI2lyVmeveLUr0HpEzA0ez50F4MAUOwfTV42ao69efUpoH/MBbRZZwodgFzWy+vp0ZdzcmMsYj84h2u+n4UJGm3EGB3PRsbTOE6Rpsj7AIi0b3qfpnUPwBGq45XHQWQIVUh0LR399xvT4MMD6bpPOrIf8KVMr0HUkXe/WImi1vCRiuTeL7KgoT000vwPZ+Bvg3M0PT8pSj/r3+gfO6vym4wCSoDQl1Xc6pGbosky+1O7dL7LKVk4BiUB/ZmE6qShb8q+h5VNO7r7GzaWwbaYcOOru7G3SvbihS5GEmlFEg1qq8NtT9Vo1V6800De9/vyrYyvPAfExxpGaxobxo7qmo6Xhsri7AN+UT2b9EZXLs09tcYCD4xFSz29jtexSkiPBXjTPdK/nx1zZNFKHtdX6/mr4U+C0boJ1lwyQ9Em4R6m6sulxBxBFSJ+ecitUoN3vgnTuVTkYIIfpXxPguFCc31xAggYR5wr6l0hEGI2DSlqvI6tnFadR9ckMd4GBYhc/jB0S6xVkFBTjt4jX61oul78q78Xkp8kVPd6uLN8RpA2Z4sWe0BPPzy1fyrtbCXqHkU2B5dpWQqCs9uIpa2p+SeuxOiN3XY5fLBVJptF3/nQjat9WAG06jtc0AfKj5pr9Y1Ofdq7hXoAF/lYlbtsq1DFlctAnctWw6UQJ2dB/pnwdxh8E5tRjHbN97TS0AWBYDakv1HEtOPTzw+coeDAahHFPg/XQ3ZGSWJrMyS5DRyqnDPUU5mwZCAenT7be5esKgnFKt/QLjqaVI+XRD5U3KzlWmG5lvkYOeeqv/PNw0MJ03x5uyqBD80D2qa6ya7+hrONHKLo9E9gr7GM8Agt9691cmrMEEk8WlbIZmn1Xp5Ov65RP3F39mC/+89gVLTFEnuz+k8h7W9pg+j9AvXNbOBgWPHyPYbzMhK5YBy/76969Y5h308WH2Pw+21M03rZ5fI+fXXX0MXAM0+WoJ7zXXfvOgs746MWIhYH5U13tgO93+bEd228KVHgGaBNe7RshYvHPNjIQeebPBV87t4hdWGgCgrUYADMFhd/358w9AXBymlLJ4Xwyb4OTjnIgqsq+wGIonZtOTUDjW1bMfF8LwmQ84XJ4YgojD16HpCPx/r3h1OJdayjT10Qi59+ONpYNcEMgwpH5+HQF1zajK25x3LbATXZuJc3Gi+zILESFSC0+4bqyjOM4sOAcux/VaJpdIDPpwdN4XSMWmUb90rJIMQyLGTEqY+LAD9CqPbeoMkRJg9UbeFdWCuD6vDdUH3GfLXzB1Vz6uBDt57rri4HGlY3MUWlSbd1HU4xeqfBRQEyae+tpg2o038GtsLv/fy06Zvv1BvhUEeNU4bRPVnl9PNusC9t5JAa0Y7K0fNryfXrvu8duH59gENcpXvB8iDE49O3Hp4YurER5gKdW7x3ed3QF5rU25sucD8l2mpb269jeU3/g8+MJ++56u7x0qi+Al7wMTAopjzDjvMQIC/vnSbaocLyYfcXerqTZPZz1y9jd0lgs5Uga3dMN52CgTrFqnXqF3xRaGrZ61dkSP/QsHuTBYH5+tDw5hMNxkzV7/UX/D1wlpfldgb4bMjOeRM55GPafah2Tn6MQlI52Q0ZlvubguoiGHIXPvsxbSpVQtY5F7YPlBS2tmXX9gxULKjo78wj4iPDw7FxxJImLiQMDwTOEm/argEk93kr6ZWGFTXNt0Gs78H6DZlu/Jnkk+j5lHw1v8BzQZzTbH7opitr4fTAupG4TbyKDUXmwqv+wVaNN3/lJf/032/+wt+VnZ3/11eUQACCumaDSsKIheGfQ4HQIUVasI/h32ag8pPDVUrDQeXgL4NFKIHQntyoE+2V5B/VjqWHJpDCMyGYL81yx5pcztqXxSWPG0Q+tRl5tLIJ8rjL88A/w3pk1H13fCUvwPMGHIWBZBrsYFZpLSapgwbzb0M9Uxf8KEZ8aw8F0IqX36qNOlGfrX8yetioP13h8Zy6n9G8iciLW8xr0pT9S+IscpUx1UPWKX+5f8sJIq/1ZskxuNzSCRCjhhHjEpHX7iDdfq+RtsQS7defzKnzZ1Ydb9QOlVVVfd8tgys0DS8kVd86B5Tlc9/rOjLuBQUSjm0l5Xu4UcviSCUBv836U8+RE2svleY97C6qvq5Rlb1jiTGEXJIJLw4h0BKDQl4MYmAy3k7gkfWeudyZ/Nm4bPnQIGm6ZW45I4iL+NWqp9eWGRAnEpYLDl5i69Q3Obr61ssjB6OwYLwUt/M23mKHXdei5u0Irk4K6tCkiYqk7jhZeLUQ7GZzPh4ysUywdsbODw616CRl7/vHh8uX/hQ0Z9xISQs/ODe9HQkml4SQdwR/N8RP/IhKqfqfpH0YdW85rlWVvlWEHmcOAdPSn0EMYmQXzCHCNI1PX9r/MT+Lu+pKQwKWhpUWCjDZwQIBsCmKxP0bWExUBMcFkE9okq1wupqBAxwwACC2ab0eW2R1J70ryJqbxudt4pE0eaSFtHTGiVoocamsr/FxmREhsel/PwNxcgEGy1e7BUe3MsfkINC9+pSxrgt0RpPjcG5EBGbiWaD8RRFUzA7piaMUh2LtYsmBfsZzn1Xt4EWSrA715LXuWWJ5gPSZsZgsPQYPEy0nFzgqvt9tN2l/fM/62gGEqpfSUhMVFVDOJi3eK+xDc4+Dme/+Kvvr6i2qFZg4QgHiiyTOjZfZvghA2NjA522kEhbEB44e105wuLV+5ZOMTTkkWs83IleHhqsYNCjq5up4BokrjEqspULTY3s6ojiE/Od12Vl1GKsHDzDXRERLt1vMjPc/BgVocGVjGh6TSOF0YaNjcXJUiwm7u0UyGSBIXfPueo2lzbkHDiM4uuCKTJ6KLEM52BHRgmxuQN1paXu9cvFegtqPHH2pLJQOlVWHxzXhqWSCCQqGYulkDGcQsIc9MF6oVDo8PHGKeCJgYpxLK4xMrKNqVpCwVbrO9dg4fZnzEh39zcwcYDaOAw2FkGYypriP4KvE4ETv82vNMj711A4FQ0lhckgX1dVFCmA89X8qzmhB0qL8AKrdN08PslA8zriBtk7FTaAFgCrN2d62DyDnYiBIxEhsI4nFsQVf1bwmPuDkDWNiKDMi3hM+EUXBVHI3Icnz7eBPydWYHx/Va74vQKcP0o0ly21E5jVPt0ixtPmb/0TTLi7YyhM4QyS2QMkxRwIRlY3OtYec60kmPvxpAa8s8ux235rfwoM7wdGRwU+GL50LbBCcDmOWhEcJqPSwmVlQbTQHUGhMhrVVbAjGHg+PljceVTrh735lLnmw+Mm/YT57NP4dRzdCi++BMwoVZGG1qb5v6dRGhFH+IErXFo2SPPTiALfn68VCRUfoH0JH0lZDHj2BVgrlAtmlAwAkxHliwUDiBwRPcmdYebchSiWS6pGohl5OqdvfYz8EUZW6WhFXnPjZn8ksIEtGdmwJa8RkMtH5d8wq4AjsA17sA9nrLeWMRj5leaNRIM9O8s6O8pjTSaZJc4kZ2bJcWjsyxw6y6pn8qyqrYISvML27fMKZwWvCvO04M6eau2pumCWV3hNWEJQdqYaeVgs9DizxI/k9/XaTprElnd2AOUewOw5+Xga0P9OPwYxe95jJ32UfOUypZqpfqJBoyNl4AyEJA+vMbdq1iVUTsHKswB2ZrAQVqioWLUEKWXVhjEegHgZN/HMrVbGX8vImfHz9DoGusBPzk7KNlyfM6VnSelggD5sb6eHMCy/OXozDTjtqJT5FBC0Gk4pZGeHUN0nbM6m7BpOSBFx0WUp5s4pw+zUvo1nkepgCiu7ljbB3u61XuFaxKPg3YXeQcLtfGISbWuxkQIKBPHjDdCrPcI50AEfVsxd7aqFnlWrm0yvHN5Y/R1IJYF15/fWmp4FX3anq2lNzTR1Rro0aGpS09Iz0s1NCRQo3dxMIS6MgYHPn5UDSt8FGuB2hOw+cH9QUllsc0z0OGNsTHMLI4bZzIhuYebg09cMjTgbCXDfp/lPa00wy5+bZV47u/7b3nULVvfJwaLwVHNZ8YAkLjA0Iso8Ls0lASornJgW7ARWGOW1noHLl5wFJFpaEToUEgTEIXi6F5odJbDSCTnjpTrVXam4MZ8FUPfhj5CTuyN1n+tp9lDdzzwUTiBpyNKrnjIHfOtEBecj+Ay+zP9wvqwRvE1khJVcpnmc90Bz/1YfU6Ntwt0HBuTet/CPjkVfzUw/fIqXk9LNylDZi56QLLkxmcHBTHYoMKK80PpouTNTM2BwldpT7YElu50ZXf4+uoJXqwQCtSBZncxX8wXga/iv39cQueLXr58/FfKfP3xaLn9ANgvIq1cHqY0QGq1GI9XyDEBEuqh/qQMvFCxFjKLjt45pgiLNCBnevuD7uLZcXa5Ra8rUZdoAb/V5NUjkduMKfTPDuWiEy0YWFPfYItturCQ9A3+ZZXsEx9fR2SZ+Pf7xhixb9wmSAXxGJe911ef3AEHk69dvNNPt7WH0YAagfz1ANQZf26BXrHjDHM4QP4k3PMzl8IY43CE+nzs0xEm6gyAhEERHRwRRM47EOyQQYNd9IQCmJDyAA+vs2DwMNDauWSPOmZ5+M70MX22YA0xN1TmG0SogAkM9DzZ7wdQBJvmmIOJ+kP6j2Rv8PEL+zQlQcw92Q0XXL6Yv23VRYnf34mpO56S1ePI6GwJp1LnU9mQ/rTXUIuiNY0RTQKhokMUayczmjIzECrANnumK4nad/HAvkrvn9zVcQ8guwe2RvAn36KoHkU3d5Ee6FbqltGtttdfJRQGFpsSAUbLFLstobwI7nM+kxIXFMzmRUXFskKLJf0gihTV6tuvQo9x6nXxmd/hi/YroO6quSZxsUwyR7EOoe3wP1vlPyJeuL2nQLRgDA5dwFDL0sFHg6dQIXVfjow/1vfX5smPDParaCtcC9MubNIONs9bJXSHhgcUJ+w5rt8BwWwwtSGn+ik3A5raevQIHyS1YP1RKvSSVRlwcKitan4uFrKQAg1PHhcx/nAGDafZEkGwnLPeLwyA+lOXg7hhi8bezEybfgW+eBx+KiEyP4OcWHfOJhxhxqWYxBE8XkpvcLs4sB94XRhGzxNt3TVLxtgaJMWRHZ9wnmtvSZHPpx0FYpDguJ7d1jJSUfDK4sMFQ8MVprRs+dKM7gmDaZOca4i63jTbNsd4VQs2O5XPkR31BLEd6wKlUqy11OnBA5qTRpo4DBx1zU+Z4EBTo46+3id8U4EP0wG5tpdHdWld549twIhTbGE6lCNcSx92LdOTiMrh7yKbRyzC2O9KEpWoLc/AMSuL39JzdbI5N0p5Ps4k/VPKUpVKxnhWXsJ4C0FlS/Kwce0pQAiBVBBo8RacpDQ2UM2kiyumG+tNUUZqkG+sBDGW6saE+W8oAV8nhDHKTOEplIpcng9jKJC57kN4++LxnN0LoDAjRaUtQZ8xoUsSgcOhzLjx1o52XTS7wtT32bw2kbRxWA16qjpxCsP3NHpmi/+jp7/lOB8Mv+9BG6xDJI7/Hjzhc5zrvKoKtWHpA//jjXBfQGvxy7wKH6B8HpwL+sd/9woAXaR1ZQiBIyGQBHUfOi/9X5RkFLpWYP6U8eyCim88anwUt37SX+NvHIBBo7zKcwH8Lr+9TwqT370uNB/qlMIXUouyPD4b1K8P7NXeE3WvXdgnu3OkSkiHsMgRdfd2Cu3cE8KMRdAOgoRQA+AEvAMBBJuBkVAdr8UaXBtlCywh1lT/IIb1BJRBprhtODOKyTRGiw10qCY1opZtGvHeuHE6TsgrlYlb6A7PKDZjV3iBb84qwrBaKsnWcKD8I8M+s6kP6sK7SR/Td+h59r76P7nf9wBa9K/dmXmkHTLvqI8iy7Z1VvW1R6ckByI1OZE2+U2CeM7j2F8hi6iuts/M/sNTHx4BVJoBe/WesJE87YV40LzLSbrOHN+2lfcqRverK2v9/jpCshj290mkHwuQOoCWWSWj2XG+N7dAvor+20d/NceCOx1KoHwWe0XvIq0FLEEuEW2TqwuXMNUD9/538nbo4QeVEAn8wjAWvgL5XgAE/kf9Wdq0uMJ+BeWcxjSxWg/Ogzp7wxrjj+fpoDR0XpvYeIKRr+uzegLLLGWwDcWVOYn3Htp5lqQWdTqFb0OWQCfXe3OT7NK+7SA+gWdI2bYg6D/llO+uEXK6APMr1lh33dNKaX9TnHKmRGWSVnGOt3Lrr0uRHzCBeZbsiUF7nJ0xoTXsc/wz9+5S9AKs5L0KaiByPmSmST2SlkvG7N4Mup2cfmUJM5HLDUWvieh7bz/ml1yoOG6h/+Y20PyuqHczp75dVqPHfZMaNcfJgxNJhsn9F6TbhywAj0hCMuGNZZzaL4bgBpG/0/11oOdkM9Qvz/PxW3sf5k7VCwDY/Hhn1TsW91Z6yxuaxBctHtbFnYW5UfIcQtlCUW72tDUb+jBJGnkdK5HR5ZtumDkX/ywzKb6sjtb+Osw6XF8pqnM2DsgNU22hh3fi0ds7mfvgQUE89+szuWli84Pe6nOQMA7z5vUMOgO9/9un+vfdHMAsmoSA0AiDAuTaZbv0PtMuY4bn7Go7hPcDAJKFfjWPm/fUrrNOLUbak85cj7/e0uNOUmTlxrG09O8OxQeS/oN2MwKOeAp16W/JB2E4HbIkv3MkawWhcOJTpf+yJF17q8ZX2JrfV5GNj9S8OAa/L15Tjgbz7gRePoU5zKGoZU+agav19OnoVAnlA9jVxoj8XGW2QumboKE2USEt2vKFHpv0/dVR64KChg8rWk7qOiUR1mY73GhBQfrmCY+3Er/SijipA3g8ww10j0Z+yMj3jqHcxSrjPIPTzIeMFHJkMrTDklIs8VzPlpMNWYSmodw79i47xwVpVmHuPoq47khdUtot60SrIO25gTudX9lNK2TAyQhtZRlYQC2klR+KrYA61jzXtzIWiqLZgKpJKBGRGTd7POziYaatUUhqk3r9/J15kLpjK8svBlIkcaWjOQ0az837GypZXcB5e8yiaJY0xT6mq2sx4TKBcJQHSkeKk+6o2FNxAXpUHaymhXLZprME6czA7o1HGyewpZgsQo6Zzq5LN1WUcn9Tv6Q/Y6tv6Z7DZ6hxfsRVwMMy9yeMv2YmjbPEOcNn6qHuz4WvJGcYfYz8hdxiqNaOtsZRc58nm6osfmJc4uZmEtOdulyu+k8a1Nsvj/zmp/t7MCRHeKRPe2CaeoumU32gWnz5hHC3WIxxzyRlzLkdWpCB1RM3FWaPNpkq/6g5DnaNdvelK/cLZJOLs+jfNAIEYzlwC3DsNAVQTd3a38ilTufGQh+FzNOITcDSB8fvRpHTHjsZCrD+aolJzNM0g/SihGPx7QgA9gXLhu7nZipUrVaZphbB8nUYJQmUty2KWJePoGk2qlCvcyMZFhlSGNiiVK58SDcR8FrOmrDffFM58sHS1H5pFZpEGVc42UidKiGhh4mXYNd18kE7kfMOTaLocuSZKVMFDcEmVkZjaosEPjRAmXPxDzihIcVEWZfKkQhWS3TRL66tqi79kHX2t3VLlSbDkC4QojKoaAZW1obdKcRNkY21itVRvAOJPgegRxXa7jxlgosEgoF+B/Qod8A5ffor4e0qv2IBLhgQIFMTgG99yuHw+2WsfrkSEYVeUuuZdnewivRR1ctlr6LobytwUL0Eio+eSZC5vVoUa1WyyZKs1wTM56jRoVO9UsNuf4pYmzZaFLiw97ew9+QazPC3aLNdqsxUOmu6VGWaa5S2zzbHSav+z6lQ0uWB6W05ZGHqIgvMuBA1f+io4iEFcxAPZOWz2GWar3KnD5aeP/nYWIhESK1GqTLkKXVXK6qZKd9Vq1OqhTk+99NZHX/30V0+Xn/3iVxIiGlp7YVt52aKbhQBNKiUCDDRIAy74FlkiWWpsNcRQwww3AnFEcshh6eFptDH06HXEUccct9seZ51D4UWsccabYCJkGE0ymXZncCKFtT6KVIReczpBx5OH9+XbJi2wMJEuXoJESZLxxrXeOm/rYPWmxZ5EjsFslGGD2+65467vYuybuvt9NEdsJpZNUP6+HzyGmJRCKJkRRvEc4IvQU53JuqyEeQa1BrTHk/7PTwrGmGrqaEQwx6VRDEzZinGaYplxLdlcVDNkK6OSRo6BoVGvqbMauzxHlW3Z0RVd1TVd1w3d1C3drnaU1dU5svxwWF3lrG7pFrEYq1u6vYPD/bk6/Nh54SFag9KrCJtZNHkCOwu5+UIbnQhw4Uxu3n87DUHPzKIH1W8Ay4v7lNQPwbgxbNWxt4hGOXGKjTHtRV3h/uLT7dfUMjvGayxsEmlwUDXonExZWb6Ma1pLXsyxZvO5nQRoeCUSlzgnGmdi6javqRCAgtl8Qqtk7Pm9AbHjgNxWcEUUxFiZOHG/Q7bN3apiHM8KQ+gBpxFnm9izTHu97axlajmH9aNYG7fe9nAacIavG9byjN+9tv1IrSE99pfxvVT4NxVcFwAAAAA="]].forEach(f=>{const bin=atob(f[1]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const ff=new FontFace('AuraManrope',u.buffer,{weight:String(f[0])});document.fonts.add(ff);ff.load().catch(()=>{});});}catch(e){}
const UI={};   /* shared refs: orb/panel/root for the rest of the parts */
(function buildPanel(){
  try{
    /* style via CSSOM — replaces shadow.innerHTML=`<style>${CSS}</style>` */
    const sheet=new CSSStyleSheet();
    sheet.replaceSync(CSS+AF_CSS+`
.todaybar .kbd{display:none}.todaybar{padding-top:7px;padding-bottom:7px}
#prefChips{display:grid!important;grid-template-columns:1fr 1fr;gap:5px}
#prefChips[style*="none"]{display:none!important}
#prefChips .pchip b{margin-right:7px}
#prefChips .pchip{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#prefChips .pchip:nth-child(-n+3){grid-column:1/-1;font-size:12.5px}
#resCard .rc{padding:6px 4px}#resMeta{font-size:11px}#btnSubmit{flex-shrink:0}

.panel button,.panel .bigbtn,.panel .subbtn{transition:transform .16s cubic-bezier(.2,.8,.3,1),filter .2s,box-shadow .2s,background-color .2s,border-color .2s}
.panel .bigbtn:hover,.panel .subbtn:hover{transform:translateY(-1px);filter:brightness(1.07)}
.panel .bigbtn:active,.panel .subbtn:active,.panel button:active{transform:scale(.97)}
.panel .card{background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.022));box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 8px 22px -14px rgba(0,0,0,.8)}
.panel .tab.a{box-shadow:0 2px 10px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.14),0 0 14px rgba(229,195,166,.2)}
.panel .tab-pane{animation:afin .26s ease-out}
#resCard,#prefChips{animation:afin .3s ease-out}
#resCard .rc b{text-shadow:0 0 14px currentColor}

#hBar>*{border-radius:6px 6px 3px 3px}
@keyframes afin{from{opacity:0;transform:translateY(6px)}}
@media (prefers-reduced-motion:reduce){.panel *{animation:none!important;transition:none!important}}

/* themes: flat fills only, no blur, so a slow PC stays quick */
.root.glass:not(.light){--acc:#8ef0cf;--acc-light:#8ef0cf;--el:rgba(255,255,255,.07);--el2:rgba(255,255,255,.14);--sep:rgba(255,255,255,.13);--bd:rgba(255,255,255,.18)}
.root.glass:not(.light) .panel{background:linear-gradient(150deg,#1b343d,#1f2341 60%,#2c1e3b);border-radius:24px}
.root.obs:not(.light){--acc:#c9a45c;--acc-light:#d9b76f;--tx:#eee6d6;--tx-strong:#f8f1e2;--mut:#a39785;--el:rgba(201,164,92,.07);--el2:rgba(201,164,92,.16);--sep:rgba(201,164,92,.22);--bd:rgba(201,164,92,.4)}
.root.obs:not(.light) .panel{background:#100e0c;border-radius:8px}
.root.obs:not(.light) .panel :is(.hero,.tl,.card,.dk-cm,.dk-chips button,.tab,.ctrl,.rc,.pchip,.bigbtn,.subbtn,.dk-go,.big-scan){border-radius:4px}
.root.obs:not(.light) :is(.ttl b,.big,.dk-go,#btnFill,#btnSubmit){font-family:Georgia,"Times New Roman",serif}
.root:not(.light) .panel :is(.brand,.dk-go:not(.again),#btnFill,#btnSubmit,.big-scan:not(.docked *)){background:var(--acc);color:#10140f;box-shadow:none}
.root:not(.light) .panel .card{box-shadow:none;background:var(--el)}
.root.glass:not(.light) .lanes path[stroke="#4ade80"]{stroke:#d5fff1}
.root.obs:not(.light) .lanes path[stroke="#4ade80"]{stroke:#e9dcbd}
.root:not(.light) .lanes svg{background:rgba(0,0,0,.34)!important}
/* light mode: solid ink on white for every surface */
.root.light{--tx:#1d2128;--tx-strong:#0d1015;--mut:#565e6b;--el:#f1f3f6;--el2:#e4e8ee;--sep:#d9dee5;--bd:#cfd5de;--ok:#0f7a45;--warn:#8a5a00;--fail:#c4261b}
.root.light.glass{--acc:#0c7a5e;--acc-light:#0c7a5e}
.root.light.obs{--acc:#825d0f;--acc-light:#825d0f}
.root.light .panel{background:#fff;color:var(--tx);border-color:var(--bd)}
.root.light .panel :is(.ttl b,.dk-m b,.lane-lb small){color:var(--tx-strong)}
.root.light .panel :is(.ttl small,.ib,.acc-hd,.footer small,.hint,.dk-label,.zones,.ticks){color:var(--mut)}
.root.light .panel .ib:hover{background:var(--el2);color:var(--tx-strong)}
.root.light .panel :is(.brand,#btnFill,#btnSubmit,.dk-go:not(.isok):not(.again),.big-scan:not(.docked *)){background:var(--acc);color:#fff;box-shadow:none;text-shadow:none}
.root.light .panel #dock{background:#f7f8fa}
.root.light .panel .dk-next{color:var(--acc)}
.root.light .panel .dk-chips button{background:#fff;border-color:var(--bd);color:var(--tx);box-shadow:none}
.root.light .panel .dk-chips button.on{background:var(--el2);border-color:var(--acc);box-shadow:0 0 0 1.5px var(--acc)}
.root.light .panel .dk-m em{background:var(--el2)}
.root.light .panel .dk-m.m-fail b,.root.light .dk-chips .m-fail small{color:var(--fail)}
.root.light .panel .dk-m.m-warn b,.root.light .dk-warn{color:var(--warn)}
.root.light .panel .dk-cm{background:#fff;color:var(--tx)}
.root.light .panel .dk-go.isok{background:#fff;border:1.5px solid var(--acc);color:var(--acc)}
.root.light .panel.docked .big-scan,.root.light .panel :is(.open-g,.dk-fold){background:var(--el);color:var(--tx-strong);border:1px solid var(--bd)}
.root.light .panel .lanes svg{background:#f7f8fa!important}
.root.light .lanes path[stroke="#4ade80"],.root.light .lanes .pkdot[stroke="#4ade80"]{stroke:#12875a}
.root.light .lanes path[stroke="#ffd60a"]{stroke:#b57700}
.root.light .lanes path[stroke="#ff6b61"]{stroke:#d92d20}
.root.light .lanes line{opacity:.9}
.root.light .panel #resCard .rc b{text-shadow:none}
.root.light .panel :is(.card,.pchip,.rc,.todaybar){border-color:var(--bd)}
.root.light .panel :is(.heat,.heat *,.copyb,[data-copy],.tl .ch,.tl .ch *){color:var(--mut)}
.root.light .panel .footer{background:#fff}
.root.light .panel .footer :is(.big-scan,.open-g){background:var(--el)!important;color:var(--tx-strong)!important}
.root.light .panel :is(.acc-hd,.acc-hd>svg,.acc-hd .fr-count,.thrl,.ax,.nodata){color:var(--mut)!important}
.root.light .panel .acc{background:var(--el);border-color:var(--bd)}
.root.light .panel .acc-hd>span{color:var(--tx-strong)}
.root.light .panel .srch{background:#fff;border-color:var(--bd)}
.root.light .panel .srch input::placeholder{color:#7a828e}
.root.light .panel :is(#btnExport,#btnImport,.seg button.a){background:var(--acc);color:#fff;box-shadow:none}
.root.light .panel .fchip.a{background:var(--el2);border-color:var(--acc);color:var(--acc)}
.root.light .panel .pr-h .lock{color:var(--ok)}
.root.light .panel .pr-h .prop{color:var(--warn)}
#btnFill{font-size:14.5px;padding-top:13px;padding-bottom:13px;color:#20201f;background:linear-gradient(135deg,#E8CDB2,#C9A27E)}
.pastetgl{display:block;width:100%;margin-top:6px;text-align:center;font-size:11px;text-decoration:underline;opacity:.65}
`);
    shadow.adoptedStyleSheets=[sheet];
    /* 2.2: the premium font — loaded inside the shadow so the panel wears it even when the
       host page (Google Forms) hasn't loaded it. id-keyed so repeated injections don't double. */
    if(!shadow.querySelector('#af-font')){
      const lf=document.createElement('link');
      lf.id='af-font';lf.rel='stylesheet';
      lf.href='https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap';
      lf.crossOrigin='anonymous';
      shadow.appendChild(lf);
    }
  }catch(e){ttWarn(e);throw e;}

  /* tiny builders */
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
  const I=(name,size)=>icEl(name,size);

  /* ---- root / orb ---- */
  const root=el('div','root');root.id='root';
  const orb=el('div','orb');orb.id='orb';orb.setAttribute('role','button');orb.tabIndex=0;
  orb.setAttribute('aria-label','Open AuraFill');orb.title='Open AuraFill';
  const orbGlyph=el('span','orb-glyph');orbGlyph.appendChild(I('pen',18));orb.appendChild(orbGlyph);
  const orbInfo=el('span','orb-info');orbInfo.id='orbInfo';
  const oiS=el('span','oi-s','AuraFill');oiS.id='oiS';
  const oiV=el('span','oi-v');oiV.id='oiV';oiV.style.display='none';
  const oiC=el('span','oi-c');oiC.id='oiC';
  orbInfo.append(oiS,oiV,oiC);orb.appendChild(orbInfo);
  const orbDot=el('i','orb-dot');orbDot.id='orbDot';
  const orbProg=el('i','orb-prog');orbProg.id='orbProg';
  const orbFill=el('i');orbFill.id='orbFill';orbProg.appendChild(orbFill);
  orb.append(orbDot,orbProg);root.appendChild(orb);

  /* ---- panel shell ---- */
  const panel=el('section','panel');panel.id='panel';
  const hd=el('header','hd');hd.id='hd';
  const brand=el('div','brand');brand.appendChild(I('pen',17));hd.appendChild(brand);
  const ttl=el('div','ttl');
  const ttlB=el('b',null,'AuraFill');ttl.appendChild(ttlB);
  const ttlSmall=el('small');
  const dot=el('i','dot');dot.id='dot';ttlSmall.appendChild(dot);
  const sub=el('span',null,'Ready');sub.id='sub';ttlSmall.appendChild(sub);
  ttl.appendChild(ttlSmall);hd.appendChild(ttl);
  const btnTheme=el('button','ib');btnTheme.id='btnTheme';btnTheme.title='Light / dark skin';
  btnTheme.setAttribute('aria-label','Toggle light skin');btnTheme.appendChild(I('sun',14));
  const btnMin=el('button','ib');btnMin.id='btnMin';btnMin.title='Minimize';
  btnMin.setAttribute('aria-label','Minimize the panel');btnMin.appendChild(I('min',15));
  const btnHide=el('button','ib');btnHide.id='btnHide';btnHide.title='Hide (one click brings it back)';
  btnHide.setAttribute('aria-label','Hide');btnHide.appendChild(I('x',14));
  const btnNav=el('button','ib');btnNav.id='btnNav';btnNav.title='Tabs and history';btnNav.setAttribute('aria-label','Show tabs and history');btnNav.appendChild(I('sliders',15));
  btnNav.onclick=()=>{const r=panel.closest('.root');if(!r.classList.toggle('navopen')){const t=panel.querySelector('[data-tab=fill]');if(t)t.click();}};
  hd.append(btnNav,btnTheme,btnMin,btnHide);panel.appendChild(hd);

  const ctrl=el('div','ctrl');
  const tabs=el('div','tabs');tabs.id='tabs';
  const mkTab=(tab,label,iconName,bdgId)=>{
    const b=el('button','tab');b.dataset.tab=tab;b.appendChild(I(iconName,13));
    b.appendChild(el('span',null,label));
    if(bdgId){const bdg=el('span','bdg');bdg.id=bdgId;b.appendChild(bdg);}
    return b;
  };
  tabs.append(mkTab('fill','Fill','clip','bdgFill'),mkTab('history','History','history','bdgHist'),mkTab('settings','Settings','sliders'));
  ctrl.appendChild(tabs);panel.appendChild(ctrl);

  const body=el('div','body');body.id='body';

  /* ---- Fill pane ---- */
  const pf=el('div','tab-pane');pf.id='pane-fill';
  const todayBar=el('div','todaybar');todayBar.id='todayBar';
  todayBar.appendChild(I('clockFast',16));
  todayBar.appendChild(el('div','tb-t','sent today'));
  const todayN=el('div','tb-n','0');todayN.id='todayN';todayBar.appendChild(todayN);
  todayBar.appendChild(el('span','kbd','Alt+F'));
  pf.appendChild(todayBar);
  const fillCard=el('div','card');fillCard.id='fillCard';
  const fillHd=el('div','acc-hd');fillHd.appendChild(I('clip',12));
  fillHd.appendChild(el('span',null,'This task'));   /* renamed from the old project label */
  fillCard.appendChild(fillHd);
  const pasteTgl=el('button','pastetgl','Paste by hand');pasteTgl.type='button';
  const fillbx=el('div','fillbx');fillbx.style.display='none';
  pasteTgl.onclick=()=>{fillbx.style.display=fillbx.style.display==='none'?'':'none';if(!fillbx.style.display)pasteBox.focus();};
  const pasteBox=el('textarea');pasteBox.id='pasteBox';
  pasteBox.placeholder='Paste here when the clipboard is blocked';
  fillbx.appendChild(pasteBox);
  const prefChips=el('div','prefchips');prefChips.id='prefChips';prefChips.style.display='none';
  fillCard.appendChild(prefChips);
  const dupChip=el('div','dupchip');dupChip.id='dupChip';dupChip.style.display='none';
  dupChip.appendChild(I('alert',14));
  const dupChipT=el('span');dupChipT.id='dupChipT';dupChip.appendChild(dupChipT);
  fillCard.appendChild(dupChip);
  const btnFill=el('div','bigbtn');btnFill.id='btnFill';btnFill.style.marginTop='10px';
  btnFill.appendChild(I('pen',15));btnFill.appendChild(el('span',null,'Fill the form'));
  fillCard.appendChild(btnFill);
  const fillHint=el('div','hint','Check the answers, then press Submit.');fillHint.style.marginTop='9px';
  fillCard.appendChild(fillHint);fillCard.appendChild(pasteTgl);fillCard.appendChild(fillbx);
  pf.appendChild(fillCard);
  const resCard=el('div','card');resCard.id='resCard';resCard.style.display='none';
  const resHd=el('div','acc-hd');resHd.appendChild(I('check',12));
  resHd.appendChild(el('span',null,'Last fill'));resCard.appendChild(resHd);
  const resgrid=el('div','resgrid');
  const mkRc=(id,cls,label)=>{const d=el('div','rc '+(cls||''));d.id=id;d.appendChild(el('b',null,'0'));d.appendChild(el('small',null,label));return d;};
  resgrid.append(mkRc('rcOk','','filled'),mkRc('rcMan','warn','by hand'),mkRc('rcFail','bad','failed'));
  resCard.appendChild(resgrid);
  const resMeta=el('div','hint');resMeta.id='resMeta';resMeta.style.marginTop='8px';
  resCard.appendChild(resMeta);
  const resChips=el('div');resChips.id='resChips';
  resChips.style.cssText='display:flex;flex-direction:column;gap:6px;margin-top:9px';
  resCard.appendChild(resChips);pf.appendChild(resCard);
  const errBox=el('div','errbox');errBox.id='errBox';errBox.style.display='none';
  errBox.appendChild(I('alert',16));
  const errInner=el('div');
  const errT=el('b',null,'Fill error');errT.id='errT';
  const errM=el('small');errM.id='errM';
  const btnForce=el('button','fchip','Fill anyway');btnForce.id='btnForce';btnForce.type='button';btnForce.style.cssText='display:none;margin-top:7px';
  errInner.append(errT,errM,btnForce);errBox.appendChild(errInner);pf.appendChild(errBox);
  const btnSubmit=el('div','subbtn');btnSubmit.id='btnSubmit';btnSubmit.style.display='none';
  btnSubmit.appendChild(I('send',15));btnSubmit.appendChild(el('span',null,'Submit the form'));
  pf.insertBefore(btnSubmit,resCard);
  const submitHint=el('div','hint',"Clicks the form's own Submit button.");
  submitHint.id='submitHint';submitHint.style.display='none';submitHint.style.textAlign='center';
  pf.appendChild(submitHint);
  body.appendChild(pf);

  /* ---- History pane ---- */
  const ph=el('div','tab-pane');ph.id='pane-history';
  const hCount=el('div','hcount');hCount.id='hCount';ph.appendChild(hCount);
  const hBar=el('div','hbar');hBar.id='hBar';hBar.title='Submissions per day, last 7 days';ph.appendChild(hBar);
  const hcard=el('div','card');hcard.style.marginTop='10px';
  const srch=el('div','srch');srch.appendChild(I('search',14));
  const hSearch=el('input');hSearch.id='hSearch';
  hSearch.placeholder='Search task id, project, comment…';srch.appendChild(hSearch);
  hcard.appendChild(srch);
  const hFilters=el('div','fchips');hFilters.id='hFilters';hFilters.style.marginTop='8px';
  [['all','All'],['done','Complete'],['skip','Skipped'],['pend','Pending'],['dup','Re-submitted']].forEach(([f,label])=>{
    const b=el('button','fchip'+(f==='all'?' a':''));b.dataset.f=f;b.textContent=label;hFilters.appendChild(b);
  });
  hcard.appendChild(hFilters);ph.appendChild(hcard);
  const hDays=el('div','hdays');hDays.id='hDays';ph.appendChild(hDays);
  const hActions=el('div','card');hActions.style.cssText='display:flex;gap:8px';
  const btnExport=el('div','bigbtn');btnExport.id='btnExport';btnExport.style.flex='1';
  btnExport.appendChild(I('dl',14));btnExport.appendChild(el('span',null,'Export'));
  const btnImport=el('div','bigbtn');btnImport.id='btnImport';btnImport.style.flex='1';
  btnImport.appendChild(I('copy',14));btnImport.appendChild(el('span',null,'Import'));
  hActions.append(btnExport,btnImport);ph.appendChild(hActions);
  body.appendChild(ph);

  /* ---- Settings pane ---- */
  const ps=el('div','tab-pane');ps.id='pane-settings';
  function row(){const r=el('div','srow');return r;}
  function sic(iconName){const c=el('div','sic');c.appendChild(I(iconName,13));return c;}
  function sl(label,extra){const d=el('div','sl');d.appendChild(el('b',null,label));if(extra)d.appendChild(extra);return d;}
  function sw(id){const b=el('button','sw');b.id=id;b.textContent='Off';return b;}
  function num(id,attrs,unit){const wrap=el('div','numrow');const i=el('input');i.id=id;
    for(const k in attrs)i.setAttribute(k,attrs[k]);
    wrap.appendChild(i);if(unit)wrap.appendChild(el('small',null,unit));return wrap;}

  const cardFill=el('div','card');
  const c1=el('div','acc-hd');c1.appendChild(I('zap',12));c1.appendChild(el('span',null,'Fill'));cardFill.appendChild(c1);
  let r=row();r.append(sic('zap'),sl('Fill on open'),sw('swAutoFill'));cardFill.appendChild(r);
  r=row();const speedNote=el('small','kbd','Safe is slower');speedNote.style.cssText='display:inline-block;margin-top:4px';
  const segSpeed=el('div','seg');segSpeed.id='segSpeed';
  const sFast=el('button',null,'Fast');sFast.dataset.v='fast';
  const sSafe=el('button',null,'Safe');sSafe.dataset.v='safe';
  segSpeed.append(sFast,sSafe);
  r.append(sic('clockFast'),sl('Fill speed',speedNote),segSpeed);cardFill.appendChild(r);
  r=row();r.append(sic('check'),sl('Tick Record email'),sw('swTick'));cardFill.appendChild(r);
  r=row();r.append(sic('alert'),sl('Pop open on errors'),sw('swOpenErr'));cardFill.appendChild(r);
  ps.appendChild(cardFill);

  const cardAlerts=el('div','card');
  const c2=el('div','acc-hd');c2.appendChild(I('bell',12));c2.appendChild(el('span',null,'Alerts'));cardAlerts.appendChild(c2);
  r=row();r.append(sic('shield'),sl('Warn if logged today'),sw('swDupToday'));cardAlerts.appendChild(r);
  r=row();r.append(sic('clockFast'),sl('Re-submit window'),num('numDup',{type:'number',min:'1',max:'720'},'min'));cardAlerts.appendChild(r);
  ps.appendChild(cardAlerts);

  const cardPanel=el('div','card');
  const c3=el('div','acc-hd');c3.appendChild(I('layout',12));c3.appendChild(el('span',null,'Panel'));cardPanel.appendChild(c3);
  r=row();const look=el('button','fchip');look.id='btnSkin';const lbl=()=>look.textContent=S.skin==='obs'?'Obsidian':'Soft Glass';lbl();look.onclick=()=>{S.skin=S.skin==='obs'?'glass':'obs';persist();applySkin();lbl();};r.append(sic('sun'),sl('Look'),look);cardPanel.appendChild(r);
  r=row();r.append(sic('arrowR'),sl('Smooth jumps'),sw('swSmooth'));cardPanel.appendChild(r);
  r=row();r.append(sic('zap'),sl('Shake on errors'),sw('swShake'));cardPanel.appendChild(r);
  r=row();r.append(sic('sun'),sl('Light skin'),sw('swLight'));cardPanel.appendChild(r);
  r=row();r.append(sic('target'),sl('Scale'),num('numScale',{type:'number',min:'75',max:'125',step:'5'},'%'));cardPanel.appendChild(r);
  r=row();r.append(sic('layout'),sl('Width'),num('numWidth',{type:'number',min:'380',max:'960'},'px'));cardPanel.appendChild(r);
  ps.appendChild(cardPanel);

  const cardData=el('div','card');
  const c4=el('div','acc-hd');c4.appendChild(I('db',12));c4.appendChild(el('span',null,'Data'));cardData.appendChild(c4);
  r=row();r.append(sic('history'),sl('Keep last'),num('numCap',{type:'number',min:'20',max:'1000'},'rows'));cardData.appendChild(r);
  r=row();r.append(sic('reset'),sl('Restore after reload'),sw('swRestore'));cardData.appendChild(r);
  r=row();const clearWrap=el('div','numrow');const btnClearHist=el('button','fchip','Clear');
  btnClearHist.id='btnClearHist';clearWrap.appendChild(btnClearHist);
  r.append(sic('trash'),sl('Clear history'),clearWrap);cardData.appendChild(r);
  const btnWipe=el('div','dangerbtn');btnWipe.id='btnWipe';btnWipe.style.marginTop='8px';
  btnWipe.appendChild(I('reset',14));btnWipe.appendChild(el('span',null,'Wipe everything'));
  cardData.appendChild(btnWipe);
  ps.appendChild(cardData);
  body.appendChild(ps);

  panel.appendChild(body);

  const footer=el('div','footer');
  const f1=el('small',null,'AuraFill 3.2');
  const f2=el('small');f2.id='ftCount';
  footer.append(f1,f2);panel.appendChild(footer);
  const toasts=el('div','toasts');toasts.id='toasts';panel.appendChild(toasts);
  const resize=el('div','resize');resize.id='resize';resize.title='Drag to resize';
  resize.appendChild(I('grip',14));panel.appendChild(resize);

  root.appendChild(panel);
  shadow.appendChild(root);
  document.body.appendChild(host);
  UI.orb=orb;UI.panel=panel;UI.root=root;
})();
const panel=UI.panel,orb=UI.orb,root=UI.root;   /* aliases for every later part */


/* ===== wiring that needs the built nodes (moved from p2) ===== */
drag($('#hd'));
drag(UI.orb,()=>setMin(false));
UI.orb.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setMin(false);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&host.style.display!=='none'&&document.body.contains(host)){if(!S.min)setMin(true);}});

/* ===== resize ===== */
let rsX=0,rsW=0,dragRaf=0,pendingW=0;
$('#resize').addEventListener('pointerdown',e=>{
  rsX=e.clientX;const r=host.getBoundingClientRect();rsW=r.width||S.width;
  try{$('#resize').setPointerCapture(e.pointerId);}catch(err){}
  const mv=ev=>{pendingW=Math.max(380,Math.min(960,Math.round(rsW+ev.clientX-rsX)));if(!dragRaf)dragRaf=requestAnimationFrame(()=>{dragRaf=0;S.width=pendingW;applyPanelSize();});};
  const up=()=>{$('#resize').removeEventListener('pointermove',mv);$('#resize').removeEventListener('pointerup',up);persist();};
  $('#resize').addEventListener('pointermove',mv);
  $('#resize').addEventListener('pointerup',up);
});

/* ===== tabs ===== */
function applyTab(){
  $$('.tab').forEach(b=>b.classList.toggle('a',b.dataset.tab===S.activeTab));
  $$('.tab-pane').forEach(p=>p.style.display=(p.id==='pane-'+S.activeTab)?'flex':'none');
}
$$('.tab').forEach(b=>b.addEventListener('click',()=>{S.activeTab=b.dataset.tab;persist();applyTab();markAlive();}));
if(S.activeTab!=='fill'&&S.activeTab!=='history'&&S.activeTab!=='settings')S.activeTab='fill';



$('#btnTheme').onclick=()=>{S.light=!S.light;persist();applySkin();toast(S.light?'Light skin':'Dark skin back');};
$('#btnMin').onclick=()=>setMin(true);
$('#btnHide').onclick=()=>{host.style.display='none';};

/* AuraFill 2.0 — part 3: the fill engine, ported verbatim from v1 (findQ/fillT/pickR/pickDD/fillTime),
   plus preflight chips, quiet result reporting and jump-to-question chips */

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 2.1 Fast mode: v1's fixed sleeps become poll-until-there waits with the SAME total cap,
   so Fast is never slower than Safe — it just stops waiting once the DOM caught up. */
function fillWait(baseMs){
  const cap=S.fillSpeed==='fast'?baseMs:baseMs; /* same worst case either way */
  if(S.fillSpeed!=='fast')return sleep(Math.min(baseMs,150));
  return sleep(Math.min(baseMs,30));
  const start=Date.now();
  return new Promise(res=>{const t=setInterval(()=>{if(Date.now()-start>=cap-pollMs){clearInterval(t);res();}},pollMs);});
}
/* poll for a DOM condition, capped — used where Fast waits for options to appear */
async function pollUntil(fn,capMs){
  const start=Date.now();
  for(;;){
    const v=fn();
    if(v)return v;
    if(Date.now()-start>=capMs)return null;
    await sleep(S.fillSpeed==='fast'?20:50);
  }
}

function findQ(label){
  const items=document.querySelectorAll('[role="listitem"]');
  const lower=label.toLowerCase();
  for(const it of items){
    const h=it.querySelector('[role="heading"]');
    if(!h)continue;
    const t=h.textContent.replace(/\s+/g,' ').trim().toLowerCase();
    if(t.includes(lower))return it;
  }
  return null;
}
async function waitForQ(label,timeout){
  const start=Date.now();
  while(Date.now()-start<(timeout||2000)){
    const q=findQ(label);
    if(q)return q;
    await sleep(S.fillSpeed==='fast'?20:50);
  }
  return null;
}
function setVal(el,v){
  const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
  const setter=Object.getOwnPropertyDescriptor(proto,'value').set;
  setter.call(el,v);
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.dispatchEvent(new Event('change',{bubbles:true}));
}
function fireClick(el){
  const events=['pointerdown','mousedown','pointerup','mouseup','click'];
  for(const evt of events){
    try{
      const Ctor=evt.startsWith('pointer')?PointerEvent:MouseEvent;
      el.dispatchEvent(new Ctor(evt,{bubbles:true,cancelable:true,view:window}));
    }catch(e){
      try{el.dispatchEvent(new MouseEvent(evt.replace('pointer','mouse'),{bubbles:true,cancelable:true,view:window}));}catch(e2){}
    }
  }
}
function fireSelect(el){
  try{el.focus({preventScroll:true});}catch(e){}
  const events=['pointerdown','mousedown','focus','pointerup','mouseup','click','keydown','keypress','keyup'];
  for(const evt of events){
    try{
      const isKey=evt.startsWith('key');
      const isPtr=evt.startsWith('pointer');
      const Ctor=isKey?KeyboardEvent:(isPtr?PointerEvent:MouseEvent);
      const opts={bubbles:true,cancelable:true,view:window};
      if(isKey){opts.key='Enter';opts.code='Enter';opts.keyCode=13;opts.which=13;}
      el.dispatchEvent(new Ctor(evt,opts));
    }catch(e){
      try{
        const isKey=evt.startsWith('key');
        const isPtr=evt.startsWith('pointer');
        const Ctor=isKey?KeyboardEvent:MouseEvent;
        const opts={bubbles:true,cancelable:true,view:window};
        if(isKey){opts.key='Enter';opts.code='Enter';opts.keyCode=13;opts.which=13;}
        el.dispatchEvent(new Ctor(isPtr?evt.replace('pointer','mouse'):evt,opts));
      }catch(e2){}
    }
  }
}
async function selectDropdownElement(trigger,targetValue){
  if(!trigger)return false;
  const want=String(targetValue).trim().toLowerCase();
  const text=o=>(o.textContent||'').trim().toLowerCase();
  const shown=o=>o.offsetParent!==null&&o.getBoundingClientRect().height>0;
  const match=list=>list.find(o=>text(o)===want)||list.find(o=>text(o).includes(want));
  const chosen=()=>{const o=trigger.querySelector('[role="option"][aria-selected="true"]');return !!o&&text(o).includes(want);};
  if(chosen())return true;
  /* look in this question's own list first, so another closed list is never mistaken for it */
  const find=()=>match(Array.from(trigger.querySelectorAll('[role="option"]')).filter(shown))
    ||match(Array.from(document.querySelectorAll('[role="option"]')).filter(o=>!o.closest('[role="listbox"]')&&shown(o)));
  /* Fast: no fixed waits. Click the option every 25ms until the form takes it, then wait only for the list to close. */
  if(S.fillSpeed==='fast'){
    const closed=()=>Array.from(trigger.querySelectorAll('[role="option"]')).filter(shown).length<=1;
    for(let n=0;n<3;n++){
      fireSelect(trigger);
      const from=Date.now();
      while(Date.now()-from<900){
        if(chosen()){await pollUntil(closed,300);return true;}
        const o=find();if(o){fireSelect(o);if(chosen())continue;}
        await sleep(25);
      }
      document.body.click();await sleep(100);
    }
  }
  for(const settle of [450,500,650]){
    fireSelect(trigger);
    const target=await pollUntil(find,1500);
    if(!target){document.body.click();await sleep(150);continue;}
    await sleep(settle);
    fireSelect(find()||target);
    if(await pollUntil(chosen,700)){await sleep(S.fillSpeed==='fast'?200:300);return true;}
    document.body.click();await sleep(250);
  }
  return false;
}
function fillT(label,v,log,fail){
  const c=findQ(label);
  if(!c){fail.push(label+': question not found');return;}
  const inp=c.querySelector('input[type="text"],input:not([type]),textarea');
  if(!inp){fail.push(label+': no text input');return;}
  setVal(inp,v);
  log.push(label);
}
function pickR(label,v,log,fail){
  const c=findQ(label);
  if(!c){fail.push(label+': question not found');return;}
  const rs=c.querySelectorAll('[role="radio"],[role="checkbox"]');
  for(const r of rs){
    const t=(r.getAttribute('aria-label')||r.getAttribute('data-value')||r.textContent||'').trim();
    if(t===v){fireClick(r);log.push(label);return;}
  }
  for(const r of rs){
    const t=(r.getAttribute('aria-label')||r.getAttribute('data-value')||r.textContent||'').trim();
    if(t.toLowerCase()===v.toLowerCase()){fireClick(r);log.push(label+' (fuzzy)');return;}
  }
  fail.push(label+': option "'+v+'" not found');
}
async function pickDD(label,v,log,fail){
  const c=findQ(label);
  if(!c){fail.push(label+': question not found');return;}
  const trigger=
    c.querySelector('[role="listbox"],[role="combobox"]')||
    c.querySelector('div[jsname="LgbsSe"]')||
    c.querySelector('.quantumWizMenuPaperselectEl');
  if(!trigger){fail.push(label+': dropdown trigger not found');return;}
  const success=await selectDropdownElement(trigger,v);
  if(success)log.push(label);
  else fail.push(label+': option "'+v+'" not found');
}
async function fillTime(label,h,m,ampm,log,fail){
  const c=findQ(label);
  if(!c){fail.push(label+': question not found');return;}
  const inputs=Array.from(c.querySelectorAll('input[type="text"],input:not([type])'))
    .filter(el=>el.offsetParent!==null&&el.type!=='hidden');
  if(inputs.length<2){fail.push(label+': expected hour+minute inputs');return;}
  const hourInput=c.querySelector('input[aria-label="Hour" i]')||inputs[0];
  const minuteInput=c.querySelector('input[aria-label="Minute" i]')||inputs[1];
  setVal(hourInput,String(h));
  setVal(minuteInput,String(m).padStart(2,'0'));
  if(!ampm){log.push(label);return;}
  const desired=String(ampm).trim().toUpperCase();
  const listbox=c.querySelector('[role="listbox"][aria-label="AM or PM"]');
  if(!listbox){fail.push(label+': AM/PM listbox not found');return;}
  const currentSelected=listbox.querySelector('[role="option"][aria-selected="true"]')?.getAttribute('data-value');
  if(currentSelected===desired){log.push(label);return;}
  const trigger=listbox.querySelector('[jsname="LgbsSe"]');
  if(!trigger){fail.push(label+': AM/PM trigger not found');return;}
  if(await selectDropdownElement(listbox,desired))log.push(label);
  else fail.push(label+': AM/PM selection not confirmed (wanted '+desired+')');
}
function detectEmail(){
  const sels=['.freebirdFormviewerViewHeaderEmailAddress','[jsname="V67aGc"]','[data-email]'];
  for(const sel of sels){
    const el=document.querySelector(sel);
    if(el){
      const m=el.textContent.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
      if(m)return m[0];
    }
  }
  const m=document.body.innerText.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  return m?m[0]:null;
}
async function autoTickEmailCheckbox(){
  const cbs=document.querySelectorAll('[role="checkbox"]');
  for(const cb of cbs){
    const labelText=(cb.parentElement&&cb.parentElement.textContent)||'';
    if(labelText.toLowerCase().includes('record')&&labelText.toLowerCase().includes('email')){
      if(cb.getAttribute('aria-checked')!=='true'){fireClick(cb);await fillWait(150);}
      return true;
    }
  }
  return false;
}
/* v1's jump-to-question with the gold highlight, driven from a chip */
async function jumpToQuestion(label){
  const behavior=(S.smoothScroll&&!reduceMotion())?'smooth':'auto';
  const target=findQ(label);
  if(!target)return false;
  const highlight=el=>{
    try{
      el.style.outline='2px solid rgba(238,190,86,.96)';
      el.style.outlineOffset='5px';
      el.style.boxShadow='0 0 0 5px rgba(238,190,86,.10),0 0 28px rgba(238,190,86,.22)';
      el.style.borderRadius='12px';
      el.style.scrollMarginTop='96px';
    }catch(e){}
  };
  const move=()=>{
    const live=findQ(label)||target;
    if(live&&live.isConnected){highlight(live);live.scrollIntoView({behavior,block:'center',inline:'nearest'});}
  };
  highlight(target);move();
  requestAnimationFrame(()=>requestAnimationFrame(move));
  setTimeout(move,320);
  return true;
}

/* ===== the fill run (v1 main flow, panel-shaped) ===== */
let busy=false,lastFill=null,forceTid=null;
const tidOf=x=>String(x.answers&&x.answers['Task ID']||x.payload&&x.payload.taskId||'');
/* the 2.1 clipboard funnel — newest first, Aura-only:
   1. the paste box (if the user pasted something)
   2. the live clipboard, if it parses as SC3 TaskFlow JSON
   3. the live clipboard, if an SC3 JSON blob is embedded inside a bigger copied text
   4. aurafill_last — the last SC3 payload this panel ever saw (the "latest Aura line"),
      which survives any later junk copy                          */
function extractSC3(text){
  if(text==null)return null;
  const s=String(text);
  if(s.indexOf('__sc3tf')===-1)return null;
  const i=s.indexOf('__sc3tf');
  /* the marker sits inside an object — walk left to the opening brace of that object */
  let start=-1;
  for(let k=i;k>=Math.max(0,i-200);k--){
    if(s[k]==='{'){start=k;break;}
  }
  if(start===-1)return null;
  /* then try progressively longer candidates ending at the last } after the marker */
  const tail=s.length;
  for(let end=tail;end>start;end--){
    const c=s.lastIndexOf('}',end);
    if(c<=start)break;
    const cand=s.slice(start,c+1);
    try{
      const d=JSON.parse(cand);
      if(d&&d.__sc3tf)return d;
    }catch(e){}
  }
  return null;
}
async function readSource(){
  const box=$('#pasteBox').value.trim();
  if(box){
    try{const d=JSON.parse(box);if(d&&d.__sc3tf)return{d,raw:box,src:'box'};}catch(e){}
    const x=extractSC3(box);if(x)return{d:x,raw:box,src:'box'};
  }
  let clip='';
  try{clip=await navigator.clipboard.readText();}catch(e){}
  if(clip){
    try{const d=JSON.parse(clip);if(d&&d.__sc3tf)return{d,raw:clip,src:'clip'};}catch(e){}
    const x=extractSC3(clip);if(x)return{d:x,raw:clip,src:'clip-embedded'};
  }
  /* not on the clipboard (or overwritten by a later non-Aura copy) — the remembered line */
  const m=loadLastAura();
  if(m){try{const d=JSON.parse(m.raw);if(d&&d.__sc3tf)return{d,raw:m.raw,src:'mirror'};}catch(e){}}
  return null;
}
/* never stomp manual work: if any target field already holds an answer, skip the auto-fill */
function formHasAnswers(){
  const items=document.querySelectorAll('[role="listitem"]');
  for(const it of items){
    const inp=it.querySelector('input[type="text"],input:not([type]),textarea');
    if(inp&&inp.value&&inp.value.trim())return true;
    if(it.querySelector('[role="radio"][aria-checked="true"],[role="checkbox"][aria-checked="true"]'))return true;
  }
  return false;
}
async function doFill(via){
  if(busy)return;
  busy=true;
  const btn=$('#btnFill');
  btn.disabled=true;
  panel.classList.add('busy');
  const log=[],fail=[],manual=[];
  glowStop();
  let okFill=false; /* 2.3: set when the fill run reached lastFill — drives the live strip below */
  const errT=$('#errT'),errM=$('#errM'),errBox=$('#errBox');
  errBox.style.display='none';
  try{
    const src=await readSource();
    if(!src)throw{af:'nodata'};
    const d=src.d;
    saveLastAura(src.raw);
    $('#btnForce').style.display='none';
    const tid=String(d.taskId||'');
    const sent=tid&&forceTid!==tid?HIST.filter(x=>tidOf(x)===tid).slice(-1)[0]:null;
    forceTid=null;
    if(sent)throw{af:'sent',tid,when:new Date(sent.ts).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})};

    await fillTime('Start Time',d.startHour,d.startMinute,d.startAmPm,log,fail);
    await fillTime('End Time',d.endHour,d.endMinute,d.endAmPm,log,fail);
    const gap=()=>S.fillSpeed==='fast'?0:sleep(90);
    await gap();
    fillT('Task ID',d.taskId,log,fail);await gap();
    fillT('Task Link',d.taskLink,log,fail);await gap();
    pickR('Location',d.location,log,fail);await gap();
    pickR('# of Frame',d.frames,log,fail);await gap();
    fillT('# of Objects',String(d.objects),log,fail);await gap();
    pickR('Project',d.project,log,fail);await gap();
    pickR('Task Type',d.taskType,log,fail);await gap();
    pickR('Task Status',d.status,log,fail);
    if(d.status==='Skipped'&&d.skipExplanation){
      await waitForQ('Skip Explanation');
      await pickDD('Skip Explanation',d.skipExplanation,log,fail);
    }
    if(d.comment)fillT('Comment',d.comment,log,fail);
    let emailTicked=false;
    if(S.autoTickEmail)emailTicked=await autoTickEmailCheckbox();
    const detectedEmail=detectEmail();

    lastFill={d,log,fail,manual,emailTicked,detectedEmail,ts:Date.now()};
    renderResult(log,manual,fail,detectedEmail,emailTicked);
    preflight(); /* re-check the dup chip with the payload just filled */
    okFill=true; /* 2.3: fill succeeded — finally asserts the live strip below */

    if(fail.length){
      if(S.autoOpenErr&&S.min)setMin(false);
      if(S.errShake&&!reduceMotion()){panel.classList.remove('shake');void panel.offsetWidth;panel.classList.add('shake');}
      toast('Filled '+log.length+' · '+fail.length+' failed — check the chips',true);
    }else{
      toast('Filled '+log.length+(via==='boot'?' · from clipboard':' · verify, then Submit'));
    }
    if(d.status==='Skipped'&&d.skipExplanation){
      await fillWait(120);
    }
    /* all filled: leave the page at the form's Submit button (again shortly after, in case the form moves focus) */
    if(!fail.length){const down=()=>{const sb=findSubmit();if(sb)sb.scrollIntoView({block:'center'});};down();setTimeout(()=>{down();glowSubmit(findSubmit());},250);}
    markAlive();
  }catch(e){
    const t={
      sent:['Already sent','Task '+(e&&e.tid)+' was sent '+(e&&e.when)+'. Copy the next task in Aura.'],
      nodata:['No task data','Copy from Aura first — press Copy for form, then click Fill again.'],
      badjson:['Invalid JSON','Could not parse the data: '+(e&&e.msg||'')+' — did you copy the whole thing?'],
      notsc3:['Wrong data','The clipboard does not contain a task payload. Did you click "Copy for form" (not "Copy all")?']
    }[e&&e.af];
    if(t){
      errT.textContent=t[0];errM.textContent=t[1];
      errBox.style.display='flex';
      if(e.af==='sent'){const b=$('#btnForce');b.style.display='';b.onclick=()=>{forceTid=e.tid;doFill();};}
      if(e.af==='nodata')$('#pasteBox').parentNode.style.display='';
      if(S.autoOpenErr&&S.min)setMin(false);
      if(S.errShake&&!reduceMotion()){panel.classList.remove('shake');void panel.offsetWidth;panel.classList.add('shake');}
      toast(t[0],true);
    }else{
      errT.textContent='Fill error';
      errM.textContent=(e&&e.message)?e.message:String(e);
      errBox.style.display='flex';
      if(S.autoOpenErr&&S.min)setMin(false);
      toast('Fill error',true);
    }
  }finally{
    busy=false;
    btn.disabled=false;
    panel.classList.remove('busy');
    syncOrb();
    /* 2.3: live strip — this task is being logged now; runs after syncOrb so the orb value
       mirror sticks (syncOrb rewrites #oiV, lastFill-log wins between the two write points).
       A Skipped payload tints it red and reads SKIP · id. */
    if(okFill)showLive(lastFill.d.taskId,lastFill.d.status==='Skipped');
  }
}
/* preflight: quietly read what would be filled + warn if this Task ID is already logged today */
async function preflight(){
  const chips=$('#prefChips'),dup=$('#dupChip');
  while(chips.firstChild)chips.removeChild(chips.firstChild);
  const src=await readSource();
  if(!src){chips.style.display='none';dup.style.display='none';return;}
  const d=src.d;
  saveLastAura(src.raw);
  const mk=(tag,cls,txt,to)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);(to||chips).appendChild(n);return n;};
  const tm=(h,m)=>String(h||'')+':'+String(m||'0').padStart(2,'0');
  const skip=d.status==='Skipped';
  const done=!!(lastFill&&lastFill.d&&String(lastFill.d.taskId)===String(d.taskId)&&!lastFill.fail.length);
  chips.closest('.panel').classList.toggle('done',done);
  if(done){
    mk('div','af-line');
    const list=mk('div','af-list');
    const row=(k,v,cls)=>{if(v===undefined||v===null||v==='')return;const r=mk('div','af-r'+(cls||''),undefined,list);mk('span','',k,r);mk('b','',v,r);};
    row('Task',d.taskId);row('Status',d.status);row('Reason',skip?d.skipExplanation:'');
    row('Time',tm(d.startHour,d.startMinute)+' '+(d.startAmPm||'')+' \u2013 '+tm(d.endHour,d.endMinute)+' '+(d.endAmPm||''));
    row('Frames',d.frames);row('Objects',d.objects);row('Project',d.project);row('Type',d.taskType);row('Comment',d.comment);
    row('Record email',lastFill.emailTicked?'Ticked':'Tick it yourself',lastFill.emailTicked?'':' warn');
  }else{
    const top=mk('div','af-top');mk('div','af-l','Task',top);mk('div','af-id',d.taskId,top);
    mk('div','af-pill'+(skip?'':' ok'),skip?'Skip \u00b7 '+(d.skipExplanation||''):(d.status||''),top);
    const tiles=mk('div','af-tiles');
    [['Time',tm(d.startHour,d.startMinute)+'\u2013'+tm(d.endHour,d.endMinute)],['Frames',parseInt(d.frames,10)||d.frames],['Objects',d.objects]].forEach(x=>{const t=mk('div','',undefined,tiles);mk('span','af-l',x[0],t);mk('b','',x[1],t);});
  }
  chips.style.display='block';
  if(d.taskId){
    const already=loggedToday(d.taskId);
    if(already&&S.warnDupToday){
      const t=$('#dupChipT');
      while(t.firstChild)t.removeChild(t.firstChild);
      t.appendChild(document.createTextNode('Already logged today: task '+d.taskId+' at '+already.time+(src.src==='mirror'?' · from last Aura copy':'')));
      dup.style.display='flex';
    }else dup.style.display='none';
  }else dup.style.display='none';
}
function renderResult(log,manual,fail,detectedEmail,emailTicked){
  $('#resCard').style.display=manual.length||fail.length?'flex':'none';
  $('#resCard').style.flexDirection='column';   /* 2.3: header/tiles/meta stack vertically — was a horizontal row */
  $('#rcOk').querySelector('b').textContent=log.length;
  $('#rcMan').querySelector('b').textContent=manual.length;
  $('#rcFail').querySelector('b').textContent=fail.length;
  $('#resMeta').textContent=(detectedEmail?'Signed in: '+detectedEmail+' · ':'')+'Record email checkbox: '+(emailTicked?'auto-ticked':'tick manually');
  const box=$('#resChips');
  while(box.firstChild)box.removeChild(box.firstChild);
  [...manual.map(m=>['m',m]),...fail.map(f=>['f',f])].forEach(pair=>{
    const b=document.createElement('button');
    b.type='button';
    b.className='qchip'+(pair[0]==='f'?' fail':'');
    b.appendChild(icEl('target',13));
    const sp=document.createElement('span');sp.textContent=pair[1];b.appendChild(sp);
    const label=pair[1].split(':')[0];
    b.onclick=()=>{jumpToQuestion(label);toast('Jumped to '+label);};
    box.appendChild(b);
  });
}

/* AuraFill 2.0 — part 4: submit capture (click snapshot + fetch/XHR confirm), history store, history UI */

/* ===== history store ===== */
let HIST=loadHistory();
/* 2.1: "already logged today" — same Task ID, same calendar day, ANY form.
   Checked against submitted rows only (pending/unconfirmed count too — a submit was pressed). */
function loggedToday(taskId){
  if(!taskId)return null;
  const today=dayKeyOf(Date.now());
  for(let i=HIST.length-1;i>=0;i--){
    const e=HIST[i];
    if(dayKeyOf(e.ts)!==today)continue;
    const id=e.answers&&e.answers['Task ID']||e.payload&&e.payload.taskId;
    if(String(id)===String(taskId)){
      return{time:new Date(e.ts).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}),form:e.formTitle||e.formId};
    }
  }
  return null;
}
function dayKeyOf(ts){const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function renderTodayBar(){
  const n=$('#todayN');
  if(!n)return;
  n.textContent=HIST.filter(x=>dayKeyOf(x.ts)===dayKeyOf(Date.now())).length;
}
function histAdd(entry){
  HIST.push(entry);
  if(HIST.length>S.cap)HIST=HIST.slice(-S.cap);
  saveHistory(HIST);
  renderHistory();
}
function histRemove(id){
  HIST=HIST.filter(x=>String(x.id)!==String(id));
  saveHistory(HIST);
  renderHistory();
}
function histUpdate(id,patch){
  const e=HIST.find(x=>String(x.id)===String(id));
  if(e){Object.assign(e,patch);saveHistory(HIST);renderHistory();}
}

/* ===== 2.3: live "logging now" strip — the task currently being logged, top of the History pane =====
   In-memory only (never written to localStorage); a fill sets it, the capture click clears it. */
let liveTid=null,liveSkip=false;
function liveStrip(taskId){
  const n=document.createElement('div');
  n.className='lstrip'+(liveSkip?' skipsty':'');
  const dot=document.createElement('span');dot.className='ls-dot';
  const t=document.createElement('span');t.className='ls-t';t.textContent=liveSkip?'SKIP ·':'LOGGING NOW ·';
  const id=document.createElement('b');id.className='ls-id';id.textContent=taskId;
  n.append(dot,t,id);
  return n;
}
function showLive(taskId,isSkip){liveTid=String(taskId==null?'':taskId);liveSkip=!!isSkip;renderHistory();}
function hideLive(){if(liveTid===null)return;liveTid=null;liveSkip=false;renderHistory();syncOrb();/* re-assert the orb value — clears the #oiV mirror */}
/* fresh boot — liveTid can't survive a reload, clear anyway so no stale id is ever shown */
hideLive();

/* ===== scrape the form as actually answered (snapshot on Submit) ===== */
function scrapeAnswers(){
  const a={};
  const grab=(label,kind)=>{
    const c=findQ(label);
    if(!c)return;
    if(kind==='text'){
      const inp=c.querySelector('input[type="text"],input:not([type]),textarea');
      if(inp&&inp.value)a[label]=inp.value;
    }else if(kind==='choice'){
      const sel=c.querySelectorAll('[role="radio"][aria-checked="true"],[role="checkbox"][aria-checked="true"]');
      const vs=Array.from(sel).map(r=>(r.getAttribute('aria-label')||r.getAttribute('data-value')||r.textContent||'').trim());
      if(vs.length)a[label]=vs.join(' / ');
    }
  };
  ['Task ID','Task Link','# of Objects','Comment'].forEach(l=>grab(l,'text'));
  ['Location','# of Frame','Project','Task Type','Task Status'].forEach(l=>grab(l,'choice'));
  const stq=findQ('Start Time');
  if(stq){
    const h=stq.querySelector('input[aria-label="Hour" i]'),m=stq.querySelector('input[aria-label="Minute" i]');
    if(h||m)a['Start Time']=(h&&h.value||'')+':'+(m&&m.value||'');
  }
  const etq=findQ('End Time');
  if(etq){
    const h=etq.querySelector('input[aria-label="Hour" i]'),m=etq.querySelector('input[aria-label="Minute" i]');
    if(h||m)a['End Time']=(h&&h.value||'')+':'+(m&&m.value||'');
  }
  const sk=findQ('Skip Explanation');
  if(sk){
    const act=sk.querySelector('[role="option"][aria-selected="true"]');
    if(act)a['Skip Explanation']=act.getAttribute('data-value')||act.textContent.trim();
  }
  return a;
}
function formId(){
  const m=location.href.match(/\/forms[^\s]*?\/([a-zA-Z0-9_-]{20,})/);
  return m?m[1]:location.href.slice(0,80);
}
function formTitle(){
  const el=document.querySelector('.freebirdFormviewerViewFormTitle,[role="heading"][aria-level="1"],h1');
  return el?el.textContent.trim().slice(0,80):'';
}
/* the Submit button on a Google Form */
function findSubmit(){
  const cands=Array.from(document.querySelectorAll('[role="button"],button')).filter(b=>{
    const t=(b.textContent||'').trim().toLowerCase();
    return t==='submit'&&b.offsetParent!==null;
  });
  return cands[cands.length-1]||null;
}

/* ===== phase A: capture-phase click listener snapshots + writes immediately ===== */
let pendingId=null;
document.addEventListener('click',e=>{
  const sb=findSubmit();
  if(!sb||!sb.contains(e.target))return;
  const answers=scrapeAnswers();
  const payload=lastFill&&lastFill.d?JSON.parse(JSON.stringify(lastFill.d)):null;
  const fillInfo=lastFill?{n:lastFill.log.length,manual:lastFill.manual.length,fail:lastFill.fail.length}:{n:0,manual:0,fail:0};
  const dup=HIST.some(x=>x.formId===formId()&&String(x.answers&&x.answers['Task ID']||'')===String(answers['Task ID']||payload&&payload.taskId||'')&&Date.now()-x.ts<S.dupWindow*60000);
  /* 2.2: skip explanation AND a comment both present → the record is a skip, marked automatically */
  /* 2.3: OR the STATUS itself says skipped — Skip/Skipped records are marked skip without manual pressing */
  const statSkip=String(answers['Task Status']||payload&&payload.status||'').toLowerCase().indexOf('skip')>-1;
  const isSkip=((answers['Skip Explanation']&&String(answers['Skip Explanation']).trim()!=='')&&(answers['Comment']&&String(answers['Comment']).trim()!==''))||statSkip;
  const entry={
    id:'af'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    ts:Date.now(),
    formId:formId(),formTitle:formTitle(),formUrl:location.href.slice(0,200),
    email:lastFill&&lastFill.detectedEmail||detectEmail()||'',
    answers,payload,
    fill:fillInfo,
    state:'pending',dup,
    skipped:isSkip
  };
  pendingId=entry.id;
  histAdd(entry);
  /* 2.3: the live strip cleared when the entry lands in HIST (liveTid stays in-memory only — never persisted) */
  hideLive();
  /* 2.1: the same Task ID already logged today (any form) → red toast at submit time */
  const tid=String(answers['Task ID']||payload&&payload.taskId||'');
  const today=dayKeyOf(Date.now());
  const prior=HIST.filter(x=>x.id!==entry.id&&dayKeyOf(x.ts)===today&&String(x.answers&&x.answers['Task ID']||x.payload&&x.payload.taskId||'')===tid).slice(-1)[0];
  if(prior&&tid){
    const ptime=new Date(prior.ts).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
    toast('DUPLICATE — task '+tid+' was already logged at '+ptime,true);
  }else{
    toast('Submit pressed — recording'+(dup?' · re-submitted':'')+(isSkip?' · marked as skip':''),false);
  }
  /* the confirmation flip happens in the fetch/XHR hook; unconfirmed aging below */
  setTimeout(()=>{
    if(pendingId===entry.id){
      const e2=HIST.find(x=>x.id===entry.id);
      if(e2&&e2.state==='pending')histUpdate(entry.id,{state:'unconfirmed'});
    }
  },3*60*1000);
},true);

/* ===== phase B: patched fetch/XHR — never double-wrapped ===== */
window.AF2=window.AF2||{};
if(window.AF2.of===undefined){
  window.AF2.of=window.fetch;
  window.fetch=function(u,o){
    const url=(typeof u==='string')?u:(u&&u.url)||'';
    if(url.indexOf('formResponse')!==-1&&pendingId){
      const id=pendingId;
      return window.AF2.of.apply(this,arguments).then(r=>{
        histUpdate(id,{state:'confirmed'});
        toast('Recorded · submitted');
        return r;
      },err=>{histUpdate(id,{state:'unconfirmed'});return err;});
    }
    return window.AF2.of.apply(this,arguments);
  };
}
if(window.AF2.ox===undefined){
  window.AF2.ox=XMLHttpRequest.prototype.open;
  const orig=window.AF2.ox;
  XMLHttpRequest.prototype.open=function(m,u){
    this.__afurl=String(u||'');
    return orig.apply(this,arguments);
  };
  if(window.AF2.os===undefined){
    window.AF2.os=XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send=function(){
      if(this.__afurl.indexOf('formResponse')!==-1&&pendingId){
        const id=pendingId;
        this.addEventListener('load',()=>{histUpdate(id,{state:'confirmed'});toast('Recorded · submitted');});
      }
      return window.AF2.os.apply(this,arguments);
    };
  }
}

/* ===== history tab rendering ===== */
let hFilter='all',hQuery='',hSearchT=0;
function pillOf(e){
  if(e.skipped)return['skip','skip'];
  if(e.state==='pending'||e.state==='unconfirmed')return ['pend',e.state==='pending'?'sent?':'pend?'];
  /* 2.2: the auto-skip mark (skip explanation + comment both present at submit) */
  if(e.skipped)return['skip','skip'];
  if(e.dup)return['dup','again'];
  const st=String(e.answers&&e.answers['Task Status']||e.payload&&e.payload.status||'').toLowerCase();
  if(st.indexOf('skip')!==-1)return['skip','skip'];
  return['done',st?'ok':st];
}
function dayKey(ts){const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dayLabel(ts){
  const d=new Date(ts),n=new Date();n.setHours(0,0,0,0);
  const t=new Date(ts);t.setHours(0,0,0,0);
  const dd=Math.round((n-t)/86400000);
  if(dd===0)return'Today';
  if(dd===1)return'Yesterday';
  return d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
}
function renderHistory(){
  const list=HIST.slice().reverse();
  const days=$('#hDays');
  if(!days)return;
  /* counters */
  const today=HIST.filter(x=>dayKey(x.ts)===dayKey(Date.now())).length;
  const total=HIST.length;
  const skips=HIST.filter(x=>{const p=pillOf(x);return p[0]==='skip';}).length;
  const hc=$('#hCount');
  while(hc.firstChild)hc.removeChild(hc.firstChild);
  [[today,'today'],[total,'total'],[total?Math.round(skips/total*100):0+'%','skipped']].forEach(pair=>{
    const d=document.createElement('div');d.className='hc';
    const b=document.createElement('b');b.textContent=String(pair[0]);d.appendChild(b);
    d.appendChild(document.createTextNode(pair[1]));
    /* keep <b> + <small> structure: small carries the label */
    d.removeChild(d.lastChild);
    const sm=document.createElement('small');sm.textContent=pair[1];d.appendChild(sm);
    hc.appendChild(d);
  });
  $('#ftCount').textContent=total?total+' recorded':'';
  renderTodayBar();
  /* 7-day bar */
  const bar=$('#hBar');
  const counts=[];
  for(let i=6;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);
    counts.push(HIST.filter(x=>dayKey(x.ts)===dayKey(d.getTime())).length);
  }
  const mx=Math.max(1,...counts);
  while(bar.firstChild)bar.removeChild(bar.firstChild);
  counts.forEach(c=>{
    const i=document.createElement('i');
    if(!c)i.className='nil';
    i.style.height=Math.max(6,Math.round(c/mx*100))+'%';
    i.title=String(c);
    bar.appendChild(i);
  });
  /* filter + search */
  const q=hQuery.toLowerCase();
  /* 2.1: search is debounced — the input listener schedules this render, not per keystroke */
  const flt=list.filter(e=>{
    if(hFilter==='pend'&&!(!e.skipped&&(e.state==='pending'||e.state==='unconfirmed')))return false;
    if(hFilter==='dup'&&!e.dup)return false;
    if(hFilter==='done'&&!(e.state==='confirmed'&&pillOf(e)[0]==='done'))return false;
    if(hFilter==='skip'&&pillOf(e)[0]!=='skip')return false;
    if(q){
      const blob=(String(e.answers&&e.answers['Task ID']||e.payload&&e.payload.taskId||'')+' '+(e.formTitle||'')+' '+(e.answers&&e.answers['Comment']||e.payload&&e.payload.comment||'')+' '+(e.email||'')).toLowerCase();
      if(blob.indexOf(q)===-1)return false;
    }
    return true;
  });
  /* badge: pending count */
  const pend=HIST.filter(x=>!x.skipped&&(x.state==='pending'||x.state==='unconfirmed')).length;
  const bdg=$('#bdgHist');
  if(bdg){bdg.textContent=pend;bdg.classList.toggle('on',pend>0);}
  while(days.firstChild)days.removeChild(days.firstChild);
  /* 2.3: the live strip rides first — before day rows, not an entry, never counted in stats or filters;
     the task id is also mirrored into the orb value so it shows in the Fill pane bubble */
  if(liveTid){
    days.appendChild(liveStrip(liveTid));
    const ov=$('#oiV');
    if(ov)ov.textContent=liveTid;
  }
  if(!flt.length){
    const card=document.createElement('div');card.className='card';
    const emp=document.createElement('div');emp.className='hempty';
    emp.appendChild(icEl('history',30));
    emp.appendChild(document.createTextNode(HIST.length?'No rows match this filter':'Press Submit to log rows'));
    card.appendChild(emp);days.appendChild(card);
    return;
  }
  /* 2.2: duplicate Task IDs — count every ID across ALL history (not just the filtered view),
     then tag each row whose ID is logged more than once */
  const tidCounts={};
  HIST.forEach(x=>{const t=String(x.answers&&x.answers['Task ID']||x.payload&&x.payload&&x.payload.taskId||'');if(t)tidCounts[t]=(tidCounts[t]||0)+1;});
  let lastDay='';
  flt.forEach(e=>{
    const dk=dayKey(e.ts);
    if(dk!==lastDay){
      const dh=document.createElement('div');dh.className='dayhd';dh.textContent=dayLabel(e.ts);
      days.appendChild(dh);lastDay=dk;
    }
    const p=pillOf(e);
    const tid=e.answers&&e.answers['Task ID']||e.payload&&e.payload.taskId||'(no task id)';
    const time=new Date(e.ts).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
    const open=!!(e.__open);
    const row=document.createElement('div');
    const rowTid=String(e.answers&&e.answers['Task ID']||e.payload&&e.payload.taskId||'');
    row.className='hrow'+(open?' open':'')+(rowTid&&tidCounts[rowTid]>1?' duptid':'');
    if(rowTid&&tidCounts[rowTid]>1)row.title='This task ID is logged '+(tidCounts[rowTid])+' times — check for duplicates';
    row.dataset.id=e.id;
    const hmain=document.createElement('div');hmain.className='hmain';
    const st=document.createElement('span');st.className='stpill '+p[0];st.textContent=p[1];
    const hmid=document.createElement('div');hmid.className='hmid';
    const hmidB=document.createElement('b');hmidB.textContent=tid;
    const hmidS=document.createElement('small');
    hmidS.textContent=(e.formTitle||'Untitled form')+' · '+time+(e.dup?' · re-submitted':'')+(e.state==='unconfirmed'&&!e.skipped?' · unconfirmed':'');
    hmid.append(hmidB,hmidS);
    const hacts=document.createElement('div');hacts.className='hacts';
    [['copy','Copy the payload JSON','copy'],['confirm','Mark recorded','check'],['del','Delete row','trash']].forEach(([act,title,icon])=>{
      const b=document.createElement('button');b.dataset.act=act;b.title=title;
      if(act==='del')b.className='del';
      b.appendChild(icEl(icon,13));hacts.appendChild(b);
    });
    hmain.append(st,hmid,hacts);
    const hdet=document.createElement('div');hdet.className='hdet';
    const kv=(k,v)=>{const d=document.createElement('div');d.className='kv';
      const it=document.createElement('i');it.textContent=k;d.appendChild(it);
      const sp=document.createElement('span');sp.textContent=v;d.appendChild(sp);return d;};
    if(e.formUrl)hdet.appendChild(kv('form',e.formTitle||''));
    if(e.email)hdet.appendChild(kv('email',e.email));
    if(e.fill)hdet.appendChild(kv('fill',e.fill.n+' filled · '+e.fill.manual+' manual · '+e.fill.fail+' failed'));
    Object.keys(e.answers||{}).forEach(k=>hdet.appendChild(kv(k.slice(0,13),String(e.answers[k]).slice(0,90))));
    row.append(hmain,hdet);
    days.appendChild(row);
  });
}
/* row interactions (one delegated listener) */
$('#hDays').addEventListener('click',e=>{
  const row=e.target.closest('.hrow');
  if(!row)return;
  const id=row.dataset.id;
  const ent=HIST.find(x=>x.id===id);
  const act=e.target.closest('button');
  if(act&&act.dataset.act){
    e.stopPropagation();
    if(act.dataset.act==='del'){
      histRemove(id);
      toast('Row deleted',false,'Undo',()=>{HIST.push(ent);HIST.sort((a,b)=>a.ts-b.ts);saveHistory(HIST);renderHistory();});
    }else if(act.dataset.act==='confirm'){
      histUpdate(id,{state:'confirmed'});
      toast('Marked recorded');
    }else if(act.dataset.act==='copy'){
      const t=JSON.stringify(ent&&ent.payload||{},null,1);
      const ok=()=>toast('Payload copied');
      const fb=()=>{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok();}catch(e2){toast('Copy failed',true);}a.remove();};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb();
    }
    return;
  }
  ent.__open=!ent.__open;
  renderHistory();
});
$('#hSearch').addEventListener('input',e=>{
  hQuery=e.target.value.trim();
  clearTimeout(hSearchT);
  hSearchT=setTimeout(renderHistory,120);
});
/* ===== the panel's own Submit button — clicks the form's Submit, gated by dup-today ===== */
$('#btnSubmit').onclick=()=>{
  const sb=findSubmit();
  if(!sb){toast('Submit button not found',true);return;}
  if(lastFill&&lastFill.d&&lastFill.d.taskId){
    const already=loggedToday(lastFill.d.taskId);
    if(already){
      toast('DUPLICATE — already logged at '+already.time+'. Submit again?',true,'Submit anyway',()=>{fireClick(sb);});
      return;
    }
  }
  fireClick(sb);
};
function syncSubmitBtn(){
  const b=$('#btnSubmit'),h=$('#submitHint');
  if(!b)return;
  const show=!!lastFill;
  b.style.display=show?'flex':'none';
  if(h)h.style.display=show?'block':'none';
  const warn=show&&lastFill&&lastFill.d&&loggedToday(lastFill.d.taskId);
  b.classList.toggle('warn',!!warn);
  while(b.firstChild)b.removeChild(b.firstChild);
  b.appendChild(icEl('send',15));
  b.appendChild(document.createTextNode(warn?'Submit again (logged today)':'Submit the form'));
}
$$('#hFilters .fchip').forEach(b=>b.addEventListener('click',()=>{
  hFilter=b.dataset.f;
  $$('#hFilters .fchip').forEach(x=>x.classList.toggle('a',x===b));
  renderHistory();
}));

/* export / import / clear */
$('#btnExport').onclick=()=>{
  try{
    const blob=new Blob([JSON.stringify(HIST,null,1)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='aurafill-history-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    toast('History exported');
  }catch(e){toast('Export failed',true);}
};
$('#btnImport').onclick=async()=>{
  try{
    const txt=await navigator.clipboard.readText();
    const imp=JSON.parse(txt);
    if(!Array.isArray(imp))throw new Error('not a history array');
    const keys=new Set(HIST.map(x=>x.formId+'|'+(x.answers&&x.answers['Task ID']||x.payload&&x.payload.taskId||'')+'|'+x.ts));
    let added=0;
    imp.forEach(x=>{
      if(x&&x.ts&&!keys.has(x.formId+'|'+(x.answers&&x.answers['Task ID']||x.payload&&x.payload.taskId||'')+'|'+x.ts)){
        HIST.push({id:x.id||('af'+x.ts.toString(36)+Math.random().toString(36).slice(2,5)),ts:x.ts,formId:x.formId||'',formTitle:x.formTitle||'',formUrl:x.formUrl||'',email:x.email||'',answers:x.answers||{},payload:x.payload||null,fill:x.fill||null,state:x.state==='pending'?'unconfirmed':x.state||'unconfirmed',dup:!!x.dup});
        added++;
      }
    });
    HIST.sort((a,b)=>a.ts-b.ts);
    if(HIST.length>S.cap)HIST=HIST.slice(-S.cap);
    saveHistory(HIST);renderHistory();
    toast('Imported '+added+' rows'+(added?'':' — all duplicates'));
  }catch(e){toast('Import failed: paste the exported JSON first',true);}
};
$('#btnClearHist').onclick=()=>{
  if(!HIST.length){toast('History already empty');return;}
  const old=HIST.slice();
  HIST=[];saveHistory(HIST);renderHistory();
  toast('History cleared',false,'Undo',()=>{HIST=old;saveHistory(HIST);renderHistory();});
};

/* AuraFill 2.0 — part 5: settings wiring, orb sync, boot / restore */

/* ===== settings switches ===== */
function swBtn(el,on){el.textContent=on?'On':'Off';el.classList.toggle('on',on);}
function bindSwitch(id,key,after){
  const el=$(id);
  el.onclick=()=>{
    S[key]=!S[key];
    persist();swBtn(el,S[key]);
    if(after)after(S[key]);
  };
  swBtn(el,!!S[key]);
}
function bindNum(id,key,lo,hi,after){
  const el=$(id);
  el.value=S[key];
  el.onchange=()=>{
    const v=Math.max(lo,Math.min(hi,+el.value||S[key]));
    el.value=v;S[key]=v;persist();
    if(after)after(v);
  };
}
bindSwitch('#swSmooth','smoothScroll');
bindSwitch('#swShake','errShake');
bindSwitch('#swOpenErr','autoOpenErr');
bindSwitch('#swTick','autoTickEmail');
bindSwitch('#swRestore','autoRestore');
bindSwitch('#swAutoFill','autoFillOnBoot');
bindSwitch('#swDupToday','warnDupToday');
bindSwitch('#swLight','light',()=>applySkin());
bindNum('#numDup','dupWindow',1,720);
bindNum('#numCap','cap',20,1000);
bindNum('#numScale','panelScale',75,125,()=>applyPanelSize());
bindNum('#numWidth','width',380,960,()=>{applyPanelSize();});
/* Fill speed segment — Fast (default) vs Safe (v1's exact waits) */
$$('#segSpeed button').forEach(b=>b.addEventListener('click',()=>{
  S.fillSpeed=b.dataset.v==='safe'?'safe':'fast';
  persist();
  $$('#segSpeed button').forEach(x=>x.classList.toggle('a',x===b));
}));
$$('#segSpeed button').forEach(x=>x.classList.toggle('a',(x.dataset.v||'fast')===S.fillSpeed));

/* wipe-all (the deliberate hard reset) */
$('#btnWipe').onclick=()=>{
  try{
    localStorage.removeItem('aurafill_cfg');
    localStorage.removeItem('aurafill_history');
    localStorage.removeItem('aurafill_pos');
    localStorage.removeItem('aurafill_last');
    clearAlive();
  }catch(e){}
  toast('All AuraFill data wiped — reload the page for a clean slate');
  HIST=[];renderHistory();
};

/* ===== orb sync ===== */
function syncOrb(){
  const oiS=$('#oiS'),oiV=$('#oiV'),oiC=$('#oiC'),dot=$('#dot'),od=$('#orbDot');
  orb.classList.remove('ring-pass','ring-warn','ring-fail','busy');
  od.className='orb-dot';
  if(busy){
    orb.classList.add('busy');
    oiS.textContent='Filling';oiS.className='oi-s';
    oiV.style.display='none';oiC.textContent='';
    $('#orbFill').style.transform='scaleX(0)';/* fill runs quickly — a thin busy bar is enough */
  }else if(HIST.length&&pendingId===null&&HIST[HIST.length-1].state==='confirmed'){
    orb.classList.add('ring-pass');
    oiS.textContent='Recorded';oiS.className='oi-s pass';
    oiV.style.display='inline';oiV.textContent=HIST[HIST.length-1].answers&&HIST[HIST.length-1].answers['Task ID']||'';
    oiC.textContent=HIST.length+' logged';
  }else if(lastFill){
    const f=lastFill.fail.length;
    if(f){
      orb.classList.add('ring-fail');
      oiS.textContent='Fill issue';oiS.className='oi-s fail';
      oiV.style.display='inline';oiV.textContent=f+' failed';
      oiC.textContent=lastFill.log.length+' filled';
    }else{
      orb.classList.add('ring-warn');
      oiS.textContent='Filled';oiS.className='oi-s warn';
      oiV.style.display='inline';oiV.textContent=lastFill.log.length+'';
      oiC.textContent='verify · submit';
    }
  }else{
    oiS.textContent='AuraFill';oiS.className='oi-s';
    oiV.style.display='none';oiC.textContent=HIST.length?HIST.length+' logged':'await fill';
  }
  /* pending pip: amber while a submit is unconfirmed, green when confirmed */
  const pend=HIST.find(x=>!x.skipped&&(x.state==='pending'||x.state==='unconfirmed'));
  if(pend){od.className='orb-dot '+(pend.state==='pending'?'pend':'pend');od.classList.add('pend');}
  /* header dot */
  const d=$('#dot');
  if(d){
    d.className='dot';
    if(lastFill&&lastFill.fail.length)d.classList.add('fail');
    else if(pend)d.classList.add('warn');
    else if(HIST.length)d.classList.add('ok');
  }
  $('#bdgFill').textContent='';$('#bdgFill').classList.remove('on');
  syncSubmitBtn();
  renderTodayBar();
}

/* ===== boot / restore ===== */
function boot(){
  applySkin();
  applyPanelSize();
  applyTab();
  /* position: saved, else top-right with a 20px gap from AuraScanner's default */
  let pos=null;
  try{pos=JSON.parse(localStorage.getItem('aurafill_pos')||'null');}catch(e){}
  if(pos&&pos.l!=null)place(pos.l,pos.t);
  else{const w=Math.min(S.width,window.innerWidth-24);place(window.innerWidth-w-24,96);}
  panel.classList.add('entering');
  renderHistory();
  syncOrb();
  S.min=false;
  host.style.display='';
  /* restore-after-reload: one click brings it back exactly as it was */
  let alive=null;
  try{alive=JSON.parse(sessionStorage.getItem('aurafill_alive')||'null');}catch(e){}
  if(alive&&S.autoRestore&&Date.now()-(alive.t||0)<12*3600*1000){
    if(alive.x!=null)place(alive.x,alive.y);
    if(alive.tab&&['fill','history','settings'].includes(alive.tab)){S.activeTab=alive.tab;applyTab();}
    if(alive.min)setMin(true);
  }
  markAlive();
  toast('AuraFill 3.2 ready'+(HIST.length?' · '+HIST.length+' rows recorded':''));
  /* the speed workflow: first click → read the clipboard right away and fill if it holds
     SC3 data — one attempt per injection, skipped entirely if any field already has an
     answer (never stomp manual work), and only after the form DOM actually exists. */
  preflight();
  window.addEventListener('focus',()=>{if(!busy)preflight();}); /* a newly copied task shows as soon as you come back */
  if(S.autoFillOnBoot){
    setTimeout(async()=>{
      if(busy)return;
      if(host.style.display==='none')return;   /* hidden panel — user asked for quiet */
      /* wait up to 2.5 s for the form DOM to exist, then decide once */
      if(!await pollUntil(()=>document.querySelector('[role="listitem"]')||null,2500))return;
      if(formHasAnswers())return;               /* manual work present — never stomp */
      if(!loadLastAura()&&!await peekClip())return; /* nothing Aura on it — stay quiet */
      doFill('boot');
    },300);
  }
}
/* peekClip: does the clipboard (or an embedded blob in it) hold SC3 data right now? */
async function peekClip(){
  try{
    const t=await navigator.clipboard.readText();
    if(!t)return false;
    if(t.indexOf('__sc3tf')===-1)return false;
    try{const d=JSON.parse(t);if(d&&d.__sc3tf)return true;}catch(e){}
    return !!extractSC3(t);
  }catch(e){return false;}
}
/* ===== keyboard shortcuts (mirror AuraScanner's Alt habits) ===== */
document.addEventListener('keydown',e=>{
  if(!e.altKey||e.ctrlKey||e.metaKey)return;
  const k=(e.key||'').toLowerCase();
  if(k==='f'){e.preventDefault();if(!busy)doFill();}
  else if(k==='1'){e.preventDefault();S.activeTab='fill';persist();applyTab();markAlive();}
  else if(k==='2'){e.preventDefault();S.activeTab='history';persist();applyTab();markAlive();}
  else if(k==='3'){e.preventDefault();S.activeTab='settings';persist();applyTab();markAlive();}
});
/* the paste box previews whatever is in it; Enter in the box fills */
const pb=$('#pasteBox');
pb.addEventListener('input',()=>{preflight();});
pb.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();doFill();}});
$('#btnFill').onclick=doFill;

boot();
})();