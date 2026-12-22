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
  pen:'<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.972.938a.5.5 0 0 1-.62-.62l.838-2.972a2 2 0 0 1 .506-.854z"/>',
  history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.94L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  sliders:'<path d="M4 21L4 14"/><path d="M4 10L4 3"/><path d="M12 21L12 12"/><path d="M12 8L12 3"/><path d="M20 21L20 16"/><path d="M20 12L20 3"/><path d="M2 14L6 14"/><path d="M10 8L14 8"/><path d="M18 16L22 16"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  min:'<path d="M4.5 12h15"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8L12 12"/><path d="M12 16L12.01 16"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  reset:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.94L3 8"/><path d="M3 3v5h5"/>',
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
  shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.92a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'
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
function toast(msg,bad,act,fn){
  const t=document.createElement('div');
  t.className='toast'+(bad?' bad':'');
  t.appendChild(icEl(bad?'alert':'check',15));
  const sp=document.createElement('span');sp.textContent=msg;t.appendChild(sp);
  if(act){const b=document.createElement('button');b.type='button';b.textContent=act;b.onclick=()=>{fn&&fn();kill();};t.appendChild(b);}
  $('#toasts').appendChild(t);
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

const UI={};   /* shared refs: orb/panel/root for the rest of the parts */
(function buildPanel(){
  try{
    /* style via CSSOM — replaces shadow.innerHTML=`<style>${CSS}</style>` */
    const sheet=new CSSStyleSheet();
    sheet.replaceSync(CSS+`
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
  hd.append(btnTheme,btnMin,btnHide);panel.appendChild(hd);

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
  const f1=el('small',null,'AuraFill 2.9');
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
  const keepX=window.scrollX,keepY=window.scrollY; /* the page stays where you left it */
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
      window.scrollTo(keepX,keepY);
    }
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
  const c=[
    ['Task',d.taskId],['Status',d.status],['Skip reason',d.status==='Skipped'?d.skipExplanation:''],['Frames',d.frames],['Objects',d.objects],
    ['Project',d.project],['Type',d.taskType],
    ['Start',String(d.startHour||'')+':'+String(d.startMinute||'0').padStart(2,'0')+' '+(d.startAmPm||'')],
    ['End',String(d.endHour||'')+':'+String(d.endMinute||'0').padStart(2,'0')+' '+(d.endAmPm||'')]
  ];
  c.filter(x=>x[1]!==undefined&&x[1]!==null&&x[1]!=='').forEach(x=>{
    const sp=document.createElement('span');sp.className='pchip';
    const b=document.createElement('b');b.textContent=x[0];sp.appendChild(b);
    sp.appendChild(document.createTextNode(String(x[1])));
    chips.appendChild(sp);
  });
  chips.style.display='flex';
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
  $('#resCard').style.display='flex';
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
  toast('AuraFill 2.9 ready'+(HIST.length?' · '+HIST.length+' rows recorded':''));
  /* the speed workflow: first click → read the clipboard right away and fill if it holds
     SC3 data — one attempt per injection, skipped entirely if any field already has an
     answer (never stomp manual work), and only after the form DOM actually exists. */
  preflight();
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