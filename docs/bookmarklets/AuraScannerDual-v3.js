javascript:(function(){
const HOST_ID='aura-scanner-host';
const existingHost=document.getElementById(HOST_ID);
if(existingHost){existingHost.style.display=existingHost.style.display==='none'?'':'none';return;}

/* ===== State =====
   Two independent switches, exactly as approved in the v5 mockups:
     profile (header)  'sc3'   = calibrated math, deltas × 25/70 — the live rules, unchanged
                       'urban' = raw values, proposed limits (editable in Settings)
     mode (tab bar)    'default' = worst V/H/Roll across ALL lidar sensors
                       'em4'     = lidar_main_front only
   AV-Jumping (ego pose) is switch-independent and always rendered below.      */
const TD_AV={
  tplV_av:'lidar shifting vertically over 30cm (frame {r}).',
  tplH_av:'lidar shifting horizontally over 25cm (frame {r}).',
  tplR_av:'lidar rolling over 15 cm (frame {r}).'
};
const TD_EM4={
  tplV_em4:'lidar constantly shifting vertically over 30cm frame ({r}).',
  tplH_em4:'lidar shifting horizontally over 25cm (frame {r}).',
  tplR_em4:'lidar rolling over 15 cm (frame {r}).'
};
/* urban wording mirrors the live EM4 style with the urban limits — editable
   like every other template; the defaults follow the urban limit defaults  */
const TD_UAV={
  tplV_uav:'lidar constantly shifting vertically over 30cm frame ({r}).',
  tplH_uav:'lidar shifting horizontally over 25cm (frame {r}).',
  tplR_uav:'lidar rolling over 15 cm (frame {r}).'
};
const TD_UEM4={
  tplV_uem4:'lidar constantly shifting vertically over 30cm frame ({r}).',
  tplH_uem4:'lidar shifting horizontally over 25cm (frame {r}).',
  tplR_uem4:'lidar rolling over 15 cm (frame {r}).'
};
const TD=Object.assign({},TD_AV,TD_EM4,TD_UAV,TD_UEM4);
/* PM frame-count rules — which frame counts make a task skippable, per
   queue. One field per rule: the queue, exactly as it appears in the task
   URL (project__queue@version). A rule applies when the task's queue tag
   CONTAINS that string, so a shorter fragment still matches across queue
   version bumps.                                                        */
const DEF_FRAME_RULES=[
  {queue:'full_scene_urban_labeling_v4__full_scene_urban_3d_100frames_v4_em4@0.0.1',normal:100,min:100},
  {queue:'full_scene_urban_labeling_v4__full_scene_urban_3d_v4_em4@0.0.1',normal:200,min:196}
];
/* the v5.3 rule shape: a short "match" substring + a display "queue" name.
   v5.4 merges them into the single queue string, so saved rules migrate:
   rules still on the shipped defaults become the new defaults, anything
   the user edited keeps the field that did the matching.               */
const OLD_FRAME_RULES=[
  {match:'full_scene_urban_3d_100frames',queue:'full_scene_urban_labeling_v4__full_scene_urban_3d_100frames_v4@0.0.1',normal:100,min:100},
  {match:'full_scene_urban_3d_v4',queue:'full_scene_urban_labeling_v4__full_scene_urban_3d_v4@0.0.1',normal:200,min:196}
];
const S=Object.assign({
  cfgv:4,autoSkipBox:true,reasonCm:{},skin:'glass',showReasons:false,width:420,panelScale:100,activeTab:'main',wideAt:620,edgeAt:860,
  profile:'sc3',mode:'em4',pref:'em4',autoCopy2:false,
  urbanVw:13,urbanVf:30,urbanHf:25,urbanRfCm:15,urbanAVw:2.5,urbanAVf:15,
  frameRules:JSON.parse(JSON.stringify(DEF_FRAME_RULES)),skipLog:[],
  skipReason:'Under frames',autoTrack:false,light:false,
  min:false,taskId:null,taskType:null,frame:1,totalFrames:100,taskData:null,tele:null
},TD);
const PERSIST_KEYS=['cfgv','width','panelScale','activeTab','wideAt','edgeAt','profile','mode','pref','autoCopy2','urbanVw','urbanVf','urbanHf','urbanRfCm','autoSkipBox','reasonCm','skin','showReasons','urbanAVw','urbanAVf','frameRules','skipLog','skipReason','autoTrack','light','tplV_av','tplH_av','tplR_av','tplV_em4','tplH_em4','tplR_em4','tplV_uav','tplH_uav','tplR_uav','tplV_uem4','tplH_uem4','tplR_uem4'];
try{
  const cf=JSON.parse(localStorage.getItem('aura_scanner_cfg')||'null');
  if(cf){
    for(const k in cf){if(PERSIST_KEYS.includes(k))S[k]=cf[k];}
    /* v5.0 saved its proposal limits (5/2/5) into the config on every change —
       one-time migration so they cannot override the calibrated defaults.
       Everything else you set (templates, width, profile, auto-copy) stays.  */
    if(!(cf.cfgv>=3)){S.urbanVw=13;S.urbanVf=30;S.urbanHf=25;S.urbanAVw=2.5;S.urbanAVf=15;}
    if(!(cf.cfgv>=4)){S.urbanRfCm=15;S.urbanAVw=2.5;['tplR_uav','tplR_uem4'].forEach(k=>{S[k]=String(S[k]).replace('over 1.5\u00b0','over 15 cm').replace('over 1.5°','over 15 cm');});}
    S.cfgv=4;
    /* v5.3 rules carried two fields; v5.4 has the one queue string. A rule
       still on a shipped default becomes the matching new default (full queue
       name), whatever else is in the list; anything edited keeps the field
       that did the matching.                                              */
    const frSame=(a,b)=>!!a&&!!b&&['match','queue','normal','min'].every(k=>String(a[k]||'')===String(b[k]||''));
    if(Array.isArray(S.frameRules)&&S.frameRules.some(r=>r&&(r.match!==undefined||OLD_FRAME_RULES.some(o=>frSame(r,o))))){
      S.frameRules=S.frameRules.map(r=>{
        if(!r)return r;
        const oi=OLD_FRAME_RULES.findIndex(o=>frSame(r,o));
        if(oi>=0)return JSON.parse(JSON.stringify(DEF_FRAME_RULES[oi]));
        if(r.match!==undefined)return{queue:String(r.match||r.queue||''),normal:+(r.normal||0),min:+(r.min||0)};
        return r;
      });
    }
  }
}catch(e){}
/* a width saved by the old panel can sit outside the v5 range — bring it in */
S.width=Math.max(380,Math.min(960,+S.width||420));
/* the graph tier thresholds are editable. Clamped so the presets always keep
   their tiers: 380/420 stay standard, 680 always lands in wide (wideAt ≤ 680),
   960 always lands in edge (edgeAt ≤ 960 and > any preset below it).        */
S.wideAt=Math.max(440,Math.min(680,+S.wideAt||620));
S.edgeAt=Math.max(700,Math.min(960,+S.edgeAt||860));
/* a corrupt or missing rules list falls back to the defaults */
if(!Array.isArray(S.frameRules)||!S.frameRules.length)S.frameRules=JSON.parse(JSON.stringify(DEF_FRAME_RULES));
if(!Array.isArray(S.skipLog))S.skipLog=[];
/* the daily tracker is capped — a forgotten clear can never grow it forever */
if(S.skipLog.length>200)S.skipLog=S.skipLog.slice(-200);
function persist(){try{const o={};PERSIST_KEYS.forEach(k=>{o[k]=S[k];});localStorage.setItem('aura_scanner_cfg',JSON.stringify(o));}catch(e){}}

/* Templates are keyed [profile][sensor]. SC3 keeps its live keys (tpl*_av /
   tpl*_em4), so templates saved by the current panel carry over untouched.   */
const TPL_KEY={
  sc3:{default:{vertical:'tplV_av',horizontal:'tplH_av',roll:'tplR_av'},em4:{vertical:'tplV_em4',horizontal:'tplH_em4',roll:'tplR_em4'}},
  urban:{default:{vertical:'tplV_uav',horizontal:'tplH_uav',roll:'tplR_uav'},em4:{vertical:'tplV_uem4',horizontal:'tplH_uem4',roll:'tplR_uem4'}}
};
/* Limits per profile. SC3 is the live math, untouched (incl. the fixed AV
   6/30 cm reference). Urban reads the editable Settings values — the defaults
   are the calibrated ones (V 30/13, H 25, roll 1.5°, AV 15/5); sideways shares
   the horizontal limit because its flags already join the horizontal reason. */
const EM4_SCALE=25/70;
function LIMS(){
  const u=S.profile==='urban';
  return{
    V:{warn:u?+S.urbanVw||13:6,fail:u?+S.urbanVf||30:30,unit:'cm'},
    H:{warn:null,fail:u?+S.urbanHf||25:25,unit:'cm'},
    R:{warn:null,fail:u?(+S.urbanRfCm||15)*8.6/15:8.6,unit:'°'},
    S:{warn:null,fail:u?+S.urbanHf||25:25,unit:'cm'},
    AV:{warn:u?+S.urbanAVw||2.5:2.5,fail:u?+S.urbanAVf||15:30,unit:'cm'}
  };
}
const SCALE=()=>S.profile==='urban'?1:EM4_SCALE;
/* The queue tag comes from the task payload (QueueTags). A rule matches when
   its queue string sits inside the tag; with no match the rule whose
   normal count is closest is used and flagged as inferred.               */
function frameRuleFor(n){
  const qt=(S.taskData&&Array.isArray(S.taskData.QueueTags)?S.taskData.QueueTags.join(' '):'')||'';
  let rule=null;
  for(const r of S.frameRules){if(r&&r.queue&&qt.indexOf(r.queue)>=0){rule=r;break;}}
  const inferred=!rule;
  if(inferred){
    const sorted=S.frameRules.filter(r=>r&&+r.normal>0).slice().sort((a,b)=>Math.abs(+a.normal-n)-Math.abs(+b.normal-n)||(+b.normal-+a.normal));
    if(sorted.length)rule=sorted[0];
  }
  return{rule:rule,qt:qt,inferred:inferred,under:!!(rule&&n<(+rule.min||0)),min:rule?(+rule.min||0):0};
}
/* the exact skip comment shape from the PM instruction, with the real count */
const skipComment=(rule,n)=>'Task has less than '+(+rule.min||0)+' frames (actual frame count: '+n+' frames).';
/* ReviewSkip is SellClumping work: only SellClumping tasks may be skipped or
   tracked. On any other modality the panel stays a scanner, but the skip
   banner, the tracker and auto-track are off, and the panel wears the red
   wrong-modality state so the mistake is impossible to miss. parseCtx
   lives further down the file — these helpers only run after boot.     */
const SKIP_MODALITY='sellclumping';
const SKIP_REASONS=['Under frames','Movement defect','Sensor issue','Other'];
function curModality(){try{return parseCtx().type.toLowerCase();}catch(e){return null;}}
function inSkipModality(){return curModality()===SKIP_MODALITY;}

/* ===== Icons ===== */
const P={
  link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  aura:'<path d="M12 2 2 7v10l10 5 10-5V7z"/><path d="M2 7l10 5 10-5"/><path d="M12 12v10"/>',
  activity:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  minus:'<path d="M5 12h14"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  alert:'<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  droplet:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  panel:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/><path d="M9 21V9"/>',
  reset:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  sliders:'<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
  scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" x2="17" y1="12" y2="12"/>',
  mv:'<path d="M12 2v20"/><path d="m8 18 4 4 4-4"/><path d="m8 6 4-4 4 4"/>',
  mh:'<path d="m18 8 4 4-4 4"/><path d="M2 12h20"/><path d="m6 8-4 4 4 4"/>',
  rot:'<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  pen:'<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
  radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  min:'<path d="M4.5 12h15"/>',
  swap:'<path d="M17 3l4 4-4 4"/><path d="M21 7H7"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h14"/>',fold:'<rect width="13" height="13" x="3" y="3" rx="3.5"/><rect x="16.5" y="16.5" width="4.5" height="4.5" rx="1.5" fill="currentColor" stroke="none"/>',grip:'<path d="m13 21 8-8"/><path d="m18 21 3-3"/>',plus:'<path d="M5 12h14"/><path d="M12 5v14"/>'
};
const ic=(n,s)=>'<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+(P[n]||'')+'</svg>';

/* ===== Font ===== */
const fl=document.createElement('link');
fl.rel='stylesheet';
fl.href='https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@500;600;700&display=swap';
document.head.appendChild(fl);

/* ===== CSS ===== */
const CSS=`
:host{all:initial;display:block;pointer-events:none}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.root{--tx:rgba(255,255,255,.89);--tx-strong:rgba(255,255,255,.96);--mut:rgba(235,235,245,.60);--el:rgba(118,118,128,.16);--el2:rgba(118,118,128,.30);--sep:rgba(255,255,255,.09);--bd:rgba(255,255,255,.13);--acc:#C9A27E;--acc-light:#E5C3A6;--ok:#30D158;--warn:#FFD60A;--fail:#FF453A;--em4:#64D2FF;font:13px/1.5 "Geist","Inter",-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;font-feature-settings:"tnum" 1;letter-spacing:-.005em;color:var(--tx);-webkit-font-smoothing:antialiased;user-select:none}
/* :where() keeps this reset at zero specificity, so every button's own class
   keeps its padding, border and background */
:where(.panel button){font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}
.panel :focus-visible{outline:2px solid var(--em4);outline-offset:1px}
svg{flex:none}
.mono{font-family:"Geist Mono","JetBrains Mono",ui-monospace,monospace}
.num,.snum,.aim,.vc,.big,.ticks,.hread,.zchip,.zl,.nmb{font-family:"Geist Mono","JetBrains Mono",ui-monospace,monospace}
.num{font-variant-numeric:tabular-nums;font-weight:700}

/* ---------- panel shell (v5: height follows the content) ----------
   Solid, barely translucent: nothing behind the panel is blurred — that
   blur was the single biggest cost while resizing and hovering, and the
   panel reads just as well with a hint of transparency.               */
.panel{pointer-events:auto;position:relative;isolation:isolate;display:flex;flex-direction:column;width:420px;min-width:380px;max-width:calc(100vw - 16px);max-height:calc(100vh - 80px);overflow:hidden;border-radius:24px;background:rgba(24,24,28,.94);border:1px solid var(--bd);box-shadow:0 24px 60px -18px rgba(0,0,0,.6),0 10px 24px -8px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.06)}
.panel.entering{animation:pop .5s cubic-bezier(.2,1.25,.3,1)}
@keyframes pop{from{opacity:0;transform:scale(.96) translateY(10px)}}
@keyframes sp{to{transform:rotate(360deg)}}
@keyframes ping{50%{transform:scale(1.5);opacity:.6}}
@keyframes beam{to{transform:translateX(100%)}}
@keyframes shim{to{background-position:-200% 0}}
@keyframes gin{from{opacity:0;transform:translateX(14px)}}

/* ---------- header: brand + status + SC3 | Urban + window buttons ---------- */
.hd{position:relative;display:flex;align-items:center;gap:10px;padding:13px 15px 11px;cursor:grab;touch-action:none;flex-shrink:0}
.hd:active{cursor:grabbing}
.hd::after{content:"";position:absolute;left:0;bottom:-1px;height:2px;width:100%;background:linear-gradient(90deg,transparent,var(--acc-light),transparent);transform:translateX(-100%);opacity:0}
.panel.scanning .hd::after{opacity:1;animation:beam 1.1s ease-in-out infinite}
.brand{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:#20201f;background:linear-gradient(135deg,#E8CDB2,#C9A27E);flex:none}
.ttl{flex:1;min-width:0}
.ttl b{display:block;font-size:14.5px;font-weight:650;color:#fff;line-height:1.25}
.ttl small{display:flex;align-items:center;gap:6px;font-size:10.5px;color:rgba(235,235,245,.66);font-family:"Geist Mono",ui-monospace,monospace;white-space:nowrap;margin-top:1px}
.ttl small span{overflow:hidden;text-overflow:ellipsis;min-width:0}
.dot{width:6px;height:6px;border-radius:99px;background:#8e8e99;flex:none}
.panel.ready .dot{background:var(--ok);box-shadow:0 0 8px var(--ok)}
.panel.scanning .dot{background:var(--acc-light);animation:ping 1s infinite}
/* profile segment: which math runs */
.prof-seg{display:flex;padding:2px;border-radius:8px;background:rgba(118,118,128,.22);font-size:10px;font-weight:600;flex:none}
.prof-seg button{display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:6px;color:rgba(235,235,245,.66);white-space:nowrap}
.prof-seg button:hover{color:#fff}
.prof-seg button.a{color:#fff;background:rgba(255,255,255,.12)}
.ib{width:24px;height:24px;display:grid;place-items:center;border-radius:7px;color:rgba(235,235,245,.5);flex:none}
.ib:hover{background:var(--el2);color:rgba(235,235,245,.9)}
.ib:active{transform:scale(.88)}

/* ---------- control bar: one bar, two groups — views | sensor source ---------- */
.ctrl{display:flex;align-items:center;gap:6px;margin:0 13px;padding:3px;border-radius:11px;background:rgba(118,118,128,.20);flex-shrink:0}
.tabs{flex:1;min-width:0;display:flex;gap:4px}
.tab{flex:1;text-align:center;padding:6px 0;border-radius:8px;font-weight:600;font-size:12px;color:rgba(235,235,245,.66);white-space:nowrap}
.tab:hover{color:#fff}
.tab.a{color:#fff;background:rgba(255,255,255,.12)}
.csep{width:1px;height:16px;border-radius:1px;background:rgba(255,255,255,.13);flex:none}
.sensor{display:flex;align-items:center;gap:1px;padding:2px;border-radius:9px;flex:none;transition:box-shadow .25s}
.sensor.em4{box-shadow:inset 0 0 0 1px rgba(100,210,255,.45),0 0 16px -4px rgba(100,210,255,.6)}
.sensor>svg{color:rgba(235,235,245,.5);margin:0 4px 0 5px;flex:none}
.sensor.em4>svg{color:#64D2FF}
/* same height as the Main | Settings tabs next to it (18px line + 8px padding) */
.sensor button{padding:4px 9px;border-radius:7px;font-weight:600;font-size:11px;line-height:18px;color:rgba(235,235,245,.66);white-space:nowrap}
.sensor button:hover{color:#fff}
.sensor button.a{color:#fff;background:rgba(255,255,255,.13)}
.sensor.em4 button.a{color:#0e1512;background:#64D2FF;font-weight:700}
.sensor button.na{opacity:.35;text-decoration:line-through;cursor:not-allowed}

/* ---------- task strip ---------- */
.strip{display:flex;align-items:center;gap:9px;margin:8px 13px 0;padding:6px 8px 6px 10px;border-radius:13px;background:rgba(201,162,126,.10);border:1px solid rgba(201,162,126,.28);color:#e5c3a6;flex-shrink:0}
.strip.off{display:none}
.strip .ico{display:grid;place-items:center;color:#e5c3a6;flex:none}
.strip.sent{border-color:rgba(48,209,88,.5)}
.strip.sent .ico{color:var(--ok)}
.strip.unsure{border-color:rgba(255,214,10,.55)}
.strip.unsure .ico{color:var(--warn)}
/* an under-frame task turns the strip red: the alert stays visible even when
   the banner itself is scrolled out of the body                        */
.strip.under{border-color:rgba(238,110,102,.55);background:rgba(228,96,88,.10)}
.strip.under .ico{color:#ee8c84}
.strip.under .si b{color:#f2988f}
.strip.reading .ico{animation:ping 1s infinite}
.si{flex:1;min-width:0}
.si b{display:block;font-size:12px;color:rgba(255,255,255,.92);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.si small{display:block;font-size:10.5px;color:rgba(235,235,245,.64);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.strip button{display:flex;align-items:center;gap:6px;padding:7px 11px;border-radius:9px;font-size:11.5px;font-weight:600;color:#20201f;background:linear-gradient(135deg,#E8CDB2,#C9A27E);white-space:nowrap;flex:none}
.strip button:active{transform:scale(.95)}
.strip button:disabled{opacity:.4;cursor:default}

/* ---------- body: one grid, tiers by the panel's own width (data-tier) -----
   standard < 620 px  one column, no graphs card (Graphs button in the footer)
   wide     620-859  graphs column beside the verdict, full-width timeline
   edge     >= 860   same, graphs in a 2x2 grid                              */
.body{flex:1;overflow-y:auto;min-height:0;display:flex;flex-direction:column;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.15) transparent}
.body::-webkit-scrollbar{width:6px}
.body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:10px}
.tab-pane{display:none;min-height:0}
.tab-pane.a{display:block;flex:1;animation:tabFade .3s ease-out}
@keyframes tabFade{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
.tab-pane[data-pane="settings"].a{display:flex;flex-direction:column;gap:8px;padding:10px 13px}
/* the wide/edge grid columns can round up to 1px wider than the body — the
   cells are minmax(0,...) and never bleed on purpose, so clip the rounding */
#teleRes{display:grid;gap:8px;padding:10px 13px;overflow:hidden;grid-template-columns:minmax(0,1fr);grid-template-areas:"hero" "timeline" "reasons"}
.hero{grid-area:hero}.reasons{grid-area:reasons}.tl{grid-area:timeline}.graphs{grid-area:graphs}
.panel[data-tier="wide"] #teleRes,.panel[data-tier="edge"] #teleRes{grid-template-columns:minmax(380px,42%) minmax(0,1fr);grid-template-areas:"hero graphs" "timeline graphs" "reasons graphs"}
.panel[data-tier="wide"] .graphs,.panel[data-tier="edge"] .graphs{animation:gin .4s cubic-bezier(.2,.9,.3,1) both}
/* each card is its own layout + paint root: resizing the panel (or anything
   happening on the page underneath) cannot cascade a relayout card-to-card */
.card{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.075);border-radius:15px;padding:12px;min-width:0;flex-shrink:0;contain:layout paint}
.ch{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:9px;min-width:0}
.h{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(235,235,245,.7);white-space:nowrap;display:flex;align-items:center;gap:6px}

/* ---------- hero: verdict donut + worst vertical shift ---------- */
.hero{display:flex;gap:14px;align-items:center;padding:10px 12px;border-radius:15px;min-width:0;border:1px solid rgba(228,96,88,.25);background:linear-gradient(180deg,rgba(228,96,88,.10),rgba(228,96,88,.03))}
.hero.ok{border-color:rgba(94,203,132,.25);background:linear-gradient(180deg,rgba(94,203,132,.10),rgba(94,203,132,.02))}
.hero.warn{border-color:rgba(232,197,58,.3);background:linear-gradient(180deg,rgba(232,197,58,.10),rgba(232,197,58,.03))}
.donut{position:relative;width:64px;height:64px;flex:none}
.donut svg{width:100%;height:100%;transform:rotate(-90deg)}
.donut circle{fill:none;stroke-width:6}
.donut circle:first-child{stroke:rgba(255,255,255,.10)}
.donut .arc{stroke:#5ecb84;stroke-linecap:round;stroke-dasharray:188.5;transition:stroke-dashoffset 1.2s cubic-bezier(.25,.8,.25,1)}
.hero.fail .donut .arc{stroke:#ee8c84}
.hero.warn .donut .arc{stroke:#e8c53a}
.donut>div{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.donut b{font-size:17px;font-weight:700;color:#fff;line-height:1.1}
.donut small{font-size:9px;color:rgba(235,235,245,.74);text-transform:uppercase;letter-spacing:.06em}
.hv{flex:1;min-width:0}
.tag{display:block;font-size:10px;font-weight:700;letter-spacing:.10em;color:#f2988f;margin-bottom:3px;white-space:nowrap}
.tag.ok{color:#5ecb84}
.tag.warn{color:#e8c53a}
.bigrow{display:flex;align-items:center;gap:9px}
.big{font-size:24px;font-weight:700;letter-spacing:-.02em;color:#fff;white-space:nowrap;line-height:1.2}
.bcopy{width:24px;height:24px;border-radius:7px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);display:grid;place-items:center;color:rgba(255,255,255,.6);flex:none}
.bcopy:hover{color:#fff}
.bcopy.done{color:#5ecb84;border-color:rgba(94,203,132,.5)}
.vs{font-size:11px;color:rgba(235,235,245,.68);margin-top:2px;white-space:nowrap}
.vs u{color:#f3dcc2;font-weight:600;text-decoration:none;cursor:pointer;pointer-events:auto}

/* ---------- reasons: three rows, copies never disabled ---------- */
.ch .acts-r{display:flex;gap:6px;align-items:center;flex:none}
.cpall,.fillbx{display:flex;gap:5px;align-items:center;font:600 10.5px "Geist",sans-serif;color:rgba(245,244,242,.88);padding:5px 9px;border-radius:8px;background:rgba(255,255,255,.07);white-space:nowrap}
.cpall:hover,.fillbx:hover{background:rgba(255,255,255,.12)}
.fillbx{background:transparent;border:1px solid rgba(255,255,255,.10);color:rgba(235,235,245,.7)}
.fillbx:hover{background:rgba(255,255,255,.06)}
.rl{padding:6px 11px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);margin-bottom:6px;min-width:0}
.rl:last-of-type{margin-bottom:0}
.rl.fail{border-color:rgba(238,140,132,.30);background:rgba(228,96,88,.08)}
.rl.warn{border-color:rgba(232,197,58,.30);background:rgba(232,197,58,.06)}
.l1{display:flex;align-items:center;gap:7px;min-width:0}
.l1 b{font-size:12.5px;font-weight:600;color:rgba(255,255,255,.94);white-space:nowrap}
.st{width:8px;height:8px;border-radius:99px;flex:none}
.rl.fail .st{background:#ee8c84;box-shadow:0 0 8px rgba(238,140,132,.5)}
.rl.warn .st{background:#e8c53a}
.rl.pass .st{background:#5ecb84}
.stt{font-size:10.5px;color:rgba(235,235,245,.76);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.rl.fail .stt{color:#ee8c84}
.rl.warn .stt{color:#e8c53a}
.vc{display:inline-flex;align-items:center;gap:6px;margin-left:auto;font-size:11.5px;font-weight:700;padding:4px 9px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);color:rgba(255,255,255,.9);white-space:nowrap;flex:none}
.vc:hover{background:rgba(255,255,255,.12)}
.rl.fail .vc{color:#ee8c84}
.rl.warn .vc{color:#e8c53a}
.cmt{font-size:11.5px;line-height:1.45;color:rgba(235,235,245,.72);margin-top:3px;overflow-wrap:anywhere;user-select:text}
.rl.fail .cmt{color:rgba(255,236,234,.86)}
.acts{display:flex;gap:6px;align-items:center;margin-top:4px;flex-wrap:nowrap;min-width:0}
.aim{font:600 10px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;padding:5px 7px;border-radius:6px;white-space:nowrap;flex:none;display:inline-flex;align-items:center;gap:5px;color:rgba(255,255,255,.8);background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10)}
.aim.flag{color:#ee8c84;border-color:rgba(238,140,132,.35);background:rgba(228,96,88,.10)}
.aim.fb{color:#e8c53a;border-color:rgba(232,197,58,.35);background:rgba(232,197,58,.08)}
.aim.sel{color:#e8c9a8;border-color:rgba(232,201,168,.5);background:rgba(201,162,126,.14)}
.aim i{font-style:normal;color:rgba(255,255,255,.45);margin-left:2px}
.ab{display:flex;gap:5px;align-items:center;font:600 10.5px "Geist",sans-serif;padding:5px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.04);color:rgba(255,255,255,.88);white-space:nowrap;flex:none}
.ab:hover{background:rgba(255,255,255,.09)}
.ab.pri{background:rgba(255,255,255,.11);border-color:rgba(255,255,255,.16)}
.ab.done{color:#5ecb84;border-color:rgba(94,203,132,.5)}
/* sideways is a fourth measure, not a fourth reason: its flags already join the
   horizontal reason, so it gets one quiet footer line with a copyable value */
.rfoot{display:flex;align-items:center;gap:6px;margin-top:8px;padding:6px 2px 0;border-top:1px dashed rgba(255,255,255,.12);min-width:0;font-size:10.5px;color:rgba(235,235,245,.66)}
.rfoot>svg{color:rgba(235,235,245,.66);flex:none}
.rfoot b{font-weight:600;color:rgba(235,235,245,.86);white-space:nowrap}
.rfoot .why{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.rfoot .vc{padding:3px 8px;font-size:11px}
.rfoot.fail .vc{color:#ee8c84}
.rfoot.warn .vc{color:#e8c53a}

/* ---------- frame timeline: 3 metric lanes + zones ---------- */
.tl .ch{margin-bottom:5px}
/* zone chips left the header: they wrap on their own compact line under the
   axis, so the header can never overflow at small widths                 */
.zchip{font:600 9.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;padding:2px 5px;border-radius:5px;color:#ee8c84;background:rgba(228,96,88,.14);border:1px solid rgba(238,140,132,.3);white-space:nowrap}
.tsel{display:flex;align-items:center;gap:8px;margin:6px 0 0 16px;min-width:0;flex-wrap:wrap}
.selinfo{font:600 9.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:#e8c9a8;white-space:nowrap}
.legend{display:flex;align-items:center;gap:4px;font-size:10px;color:rgba(235,235,245,.7);white-space:nowrap;flex:none}
.legend i{width:7px;height:7px;border-radius:2px;display:inline-block;margin-left:5px}
/* zones / lanes / ticks / selection all start at the same 16px gutter, which
   holds the V / H / R lane labels, so nothing is painted over the first frame */
.zones{height:8px;margin:0 0 2px 16px}
.zones-in{position:relative;height:100%}
.zbr{position:absolute;top:3px;height:5px;border-top:2px solid #ee8c84;border-left:1.5px solid #ee8c84;border-right:1.5px solid #ee8c84;border-radius:2px 2px 0 0;box-sizing:border-box}
.lanes{position:relative;display:flex;align-items:center;height:36px;padding-left:16px;cursor:crosshair;touch-action:none}
.track{position:relative;flex:1;min-width:0;height:36px}
.track svg{display:block;width:100%;height:100%;border-radius:4px}
.panel[data-tier="wide"] .lanes,.panel[data-tier="wide"] .track,.panel[data-tier="edge"] .lanes,.panel[data-tier="edge"] .track{height:40px}
.lane-lb{position:absolute;left:2px;font:700 10px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:rgba(235,235,245,.86);transform:translateY(-50%);pointer-events:none}
.hcursor{position:absolute;top:-2px;bottom:-2px;width:2px;margin-left:-1px;background:rgba(232,201,168,.95);box-shadow:0 0 8px rgba(201,162,126,.9);border-radius:2px;pointer-events:none}
.hsel{position:absolute;top:1px;bottom:1px;background:rgba(232,201,168,.22);border:1.5px solid rgba(232,201,168,.9);border-radius:3px;box-sizing:border-box;pointer-events:none}
/* axis row: frame ticks, and while the pointer is on the lanes the frame + its
   V / H / R values in the same row (the tick labels step aside while it shows) */
.ticks{position:relative;display:flex;justify-content:space-between;align-items:center;height:20px;font-size:10px;margin:3px 0 0 16px;color:rgba(235,235,245,.66)}
.ticks.has-read>span{opacity:0}
.hread{position:absolute;top:50%;transform:translate(-50%,-50%);padding:2px 7px;border-radius:6px;background:rgba(16,16,18,.97);border:1px solid rgba(232,201,168,.45);font:600 10px/1.3 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:#fff;white-space:nowrap;z-index:3;pointer-events:none;display:none}

/* ---------- graphs column (wide / edge) ---------- */
.graphs{flex-direction:column}
.g-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.panel[data-tier="edge"] .g-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.gi{min-width:0;border-radius:10px;background:rgba(0,0,0,.22);padding:6px 7px 5px}
.gi .gh{display:flex;align-items:baseline;gap:6px;min-width:0}
.gi .gh b{font-size:10.5px;font-weight:600;color:rgba(235,235,245,.74);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.gi .gh em{font:700 11px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;font-style:normal;white-space:nowrap}
.gi .chart{position:relative;height:44px;margin-top:4px}
.panel[data-tier="edge"] .gi .chart{height:66px}
.chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.pk{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;border:1.5px solid rgba(20,20,22,.9);pointer-events:none}
.cc{position:absolute;top:-2px;bottom:-2px;width:1.5px;margin-left:-.75px;background:rgba(232,201,168,.95);pointer-events:none;border-radius:2px}
/* hover line + per-graph readout chip (every graph behaves like the
   timeline); the drag / selection band matches the timeline's */
.hline{position:absolute;top:0;bottom:0;width:1px;margin-left:-.5px;background:rgba(255,255,255,.42);border-radius:2px;pointer-events:none;display:none}
.cread{position:absolute;top:1px;padding:2px 6px;border-radius:5px;background:rgba(16,16,18,.97);border:1px solid rgba(232,201,168,.4);font:600 9px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:#fff;white-space:nowrap;pointer-events:none;display:none;z-index:3;transform:translateX(-50%)}
.csel{position:absolute;top:0;bottom:0;background:rgba(232,201,168,.16);border-left:1px solid rgba(232,201,168,.75);border-right:1px solid rgba(232,201,168,.75);pointer-events:none}
/* limit label: a small dark pill at the left end of its dashed line, above the
   line — or under it when the line sits near the top of the chart. When the
   limit is above the chart's scale the pill moves to the top-left corner.   */
.thrl{position:absolute;left:5px;padding:1px 4px;border-radius:4px;background:rgba(20,20,22,.93);font:700 9.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;transform:translateY(calc(-100% - 2px));pointer-events:none;white-space:nowrap;z-index:2}
.thrl.below{transform:translateY(2px)}
.thrl.off{top:0;padding:1px 5px;font-size:9px;transform:translateY(1px)}
.thrl .up{display:inline-flex;margin-left:3px;transform:rotate(-90deg)}
/* frames with no value at the start of a series (sideways starts where the AV
   path can be followed) are marked instead of left looking empty */
.nodata{position:absolute;left:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;overflow:hidden;border-right:1px dashed rgba(255,255,255,.14);background:repeating-linear-gradient(135deg,rgba(255,255,255,.028) 0 4px,transparent 4px 9px);font:600 8.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;letter-spacing:.04em;color:rgba(235,235,245,.62);text-shadow:0 0 3px rgba(20,20,22,1),0 0 3px rgba(20,20,22,1),0 0 6px rgba(20,20,22,.9);pointer-events:none}

.zl{font:600 9.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;padding:4px 7px;border-radius:6px;color:#ee8c84;background:rgba(228,96,88,.12);border:1px solid rgba(238,140,132,.28);white-space:nowrap;cursor:pointer}
.zl:hover{filter:brightness(1.45)}
.zl-ok{color:#5ecb84;border-color:rgba(94,203,132,.3);background:rgba(94,203,132,.1);cursor:default}
.zl-ok:hover{background:rgba(94,203,132,.1)}
.lg-dash{display:inline-block;width:14px;height:0;border-top:2px dashed #ee8c84;border-radius:0;margin-left:6px}
.gi-av{margin-top:8px}

/* ---------- settings tab ---------- */
.acc{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.075);border-radius:13px;padding:0 12px;flex-shrink:0}
.acc-hd{display:flex;align-items:center;gap:8px;padding:8px 0;font-size:12.5px;font-weight:600;color:rgba(255,255,255,.92);cursor:pointer}
.acc-hd:hover{opacity:.8}
.acc-hd>span{flex:1;min-width:0}
.acc-hd .fr-count{flex:none}
.acc-hd>svg:first-child{color:rgba(235,235,245,.5);flex:none}
.acc-hd>svg:last-child{color:rgba(235,235,245,.4);transform:rotate(90deg)}
.acc.open .acc-hd>svg:last-child{transform:rotate(-90deg)}
.acc-bd{padding:0 0 12px;display:flex;flex-direction:column;gap:8px}
.acc:not(.open) .acc-bd{display:none}
.pr{background:rgba(0,0,0,.2);border-radius:11px;padding:8px 11px}
.pr-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}
.pr-h b{font-size:12px;color:#fff}
.lock,.prop{display:flex;gap:4px;align-items:center;font:600 9.5px "Geist",sans-serif}
.lock{color:#5ecb84}.prop{color:#e8c53a}
.pr-r{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:11px;color:rgba(235,235,245,.72);padding:3px 0}
.pr-r>span:last-child{white-space:nowrap;flex:none;display:flex;align-items:center;gap:4px}
.snum{font:600 10.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;font-style:normal;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:6px;padding:3px 6px}
.nmb{width:54px;font:600 10.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:6px;padding:3px 6px;text-align:right;pointer-events:auto}
.nmb:focus{border-color:var(--em4);outline:none}
.hint{font-size:10.5px;line-height:1.45;color:rgba(235,235,245,.58)}
.sec{display:grid;gap:8px}
.lb{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:600;color:rgba(255,255,255,.92)}
.rng-wrap{display:flex;align-items:center;gap:10px}
.rng{-webkit-appearance:none;appearance:none;flex:1;height:5px;border-radius:99px;background:var(--el2);outline:0;cursor:pointer;pointer-events:auto}
.rng::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.3),0 0 0 .5px var(--sep);cursor:pointer;transition:transform .15s cubic-bezier(.3,1.4,.5,1)}
.rng::-webkit-slider-thumb:hover{transform:scale(1.12)}
.rng::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:0;cursor:pointer}
.rng-val{font-size:11px;font-weight:600;color:var(--tx-strong);min-width:52px;text-align:right;background:var(--el);padding:3px 8px;border-radius:8px}
.sw{display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:var(--tx-strong);padding:10px 12px;border-radius:11px;font-weight:600;font-size:11.5px;transition:background .2s,transform .12s}
.sw:hover{background:rgba(255,255,255,.1)}
.sw:active{transform:scale(.98)}
.seg{display:flex;padding:2px;border-radius:9px;background:rgba(118,118,128,.22);gap:2px}
.seg button{flex:1;padding:5px 0;border-radius:7px;color:rgba(235,235,245,.66);font-weight:600;font-size:11px;white-space:nowrap;min-width:0}
.seg button:hover{color:#fff}
.seg button.a{color:#fff;background:rgba(255,255,255,.13)}
.tpl{width:100%;resize:vertical;min-height:54px;border-radius:11px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.2);color:var(--tx-strong);padding:9px 11px;font:500 12px/1.45 "Geist",system-ui,sans-serif;outline:0;user-select:text;pointer-events:auto;transition:border-color .2s,box-shadow .2s}
.tpl:focus{border-color:var(--acc-light);box-shadow:0 0 0 3px rgba(201,162,126,.2)}

/* ---------- footer / toasts / resize grip ---------- */
.footer{display:flex;gap:8px;padding:4px 13px 12px;flex-shrink:0;background:rgba(0,0,0,.12);border-top:1px solid var(--sep)}
/* Graphs button: only at the standard size on the Main tab. It widens the panel
   to the size where the graphs open, so it costs no panel height. It sits left
   of Start Scan so the resize grip keeps its beige corner.                  */
.open-g{display:flex;align-items:center;justify-content:center;gap:6px;flex:none;padding:0 13px;border-radius:13px;font-weight:600;font-size:12.5px;color:rgba(255,255,255,.9);background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.10);white-space:nowrap}
.open-g:hover{background:rgba(255,255,255,.12)}
.open-g svg:last-child{color:rgba(235,235,245,.6)}
.big-scan{position:relative;overflow:hidden;flex:1;border-radius:13px;padding:11px;font-weight:700;font-size:14px;display:flex;gap:9px;align-items:center;justify-content:center;color:#20201f;background:linear-gradient(135deg,#E8CDB2,#C9A27E);box-shadow:inset 0 1px 0 rgba(255,255,255,.35);transition:transform .15s,opacity .2s}
.big-scan:active{transform:scale(.97)}
.big-scan:disabled{opacity:.8;cursor:default;transform:none}
.big-scan svg,.big-scan span{position:relative}
.spin{width:18px;height:18px;border-radius:50%;border:2.5px solid #20201f;border-right-color:transparent;animation:sp .8s linear infinite;flex:none}
/* toasts sit under the header like in the live panel: the timeline and the
   reasons stay visible while a toast is up (they never catch the pointer) */
.toasts{position:absolute;left:0;right:0;top:64px;bottom:auto;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;z-index:50}
.toast{display:flex;align-items:center;gap:8px;padding:9px 15px;border-radius:13px;background:rgba(24,24,28,.95);color:#fff;font-size:12px;font-weight:500;box-shadow:0 10px 28px rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.12);animation:pop .3s cubic-bezier(.2,1.25,.3,1);white-space:nowrap;pointer-events:none}
.toast svg{color:var(--ok);flex:none}
.toast.bad svg{color:var(--fail)}
/* a toast can carry one action (Undo on the skip-tracker clear): the button
   takes the pointer, the toast itself still never does                     */
.toast.act{pointer-events:none}
.toast.act button{pointer-events:auto;flex:none;margin-left:2px;padding:4px 10px;border-radius:8px;border:none;background:linear-gradient(135deg,#E8CDB2,#C9A27E);color:#20201f;font:600 10.5px "Geist",sans-serif;cursor:pointer;white-space:nowrap}
.toast.act button:active{transform:scale(.95)}
/* corner grip, same place as today: dragging it is how the panel gets wide
   enough for the graphs */
.resize{position:absolute;bottom:0;right:0;width:26px;height:26px;cursor:nwse-resize;z-index:10;display:grid;place-items:end;padding:6px;color:rgba(32,32,31,.6);transition:color .2s;pointer-events:auto;touch-action:none}
.resize:hover{color:rgba(32,32,31,.95)}

/* ---------- empty / skeleton / orb (unchanged) ---------- */
.empty{text-align:center;color:var(--mut);padding:36px 16px;font-size:13px;line-height:1.55}
.empty .ring{width:54px;height:54px;border-radius:50%;background:var(--el);color:var(--acc-light);display:grid;place-items:center;margin:0 auto 14px;border:1px solid var(--sep);box-shadow:0 0 24px rgba(201,162,126,.25)}
.sk{border-radius:17px;background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.11) 50%,rgba(255,255,255,.04) 70%);background-size:200% 100%;animation:shim 1.3s linear infinite;margin-bottom:10px}
.sk:last-child{margin-bottom:0}
/* the minimized FAB is solid too — nothing in the panel blurs anything */
.orb{--f-ok:#5ecb84;--f-warn:#e8c53a;--f-fail:#ee8c84;--oring:var(--acc-line);display:none;position:relative;align-items:center;gap:9px;height:46px;padding:0 15px 0 13px;border-radius:23px;border:1.5px solid var(--oring);background:rgba(22,22,26,.96);color:var(--tx);box-shadow:0 12px 32px -10px rgba(0,0,0,.6),0 2px 6px rgba(0,0,0,.22);cursor:pointer;pointer-events:auto;touch-action:none;user-select:none;white-space:nowrap;max-width:calc(100vw - 16px);opacity:0;transform:scale(.72);transition:transform .26s cubic-bezier(.2,1.1,.3,1),opacity .16s ease,border-color .2s ease}
.orb.on{opacity:1;transform:none}
.orb.on:hover{transform:translateY(-1px)}
.orb.on:active{transform:scale(.97)}
.orb:focus-visible{outline:2px solid var(--em4);outline-offset:3px}
.orb.ring-pass{--oring:var(--f-ok)}
.orb.ring-warn{--oring:var(--f-warn)}
.orb.ring-fail{--oring:var(--f-fail)}
.orb-glyph{display:grid;place-items:center;width:24px;height:24px;color:var(--acc);flex:none}
.orb-glyph svg{display:block}
.orb.em4 .orb-glyph{color:var(--em4)}
.orb-info{display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden}
.oi-s,.oi-a{font:800 10.5px/1 "Geist","Inter",-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);flex:none}
.oi-s.pass{color:var(--f-ok)}
.oi-s.warn{color:var(--f-warn)}
.oi-s.fail{color:var(--f-fail)}
.oi-a{color:var(--f-warn)}
.oi-sep{width:1px;height:12px;background:var(--sep);flex:none}
.oi-v{font:700 13px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:var(--tx-strong);letter-spacing:-.01em;flex:none}
.oi-c{font:600 11px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:var(--mut);flex:none}
.orb-prog{position:absolute;left:15px;right:15px;bottom:5px;height:2px;border-radius:1px;background:rgba(255,255,255,.1);overflow:hidden;opacity:0;transition:opacity .2s ease;pointer-events:none}
.orb.scanning .orb-prog{opacity:1}
.orb-prog i{display:block;height:100%;width:100%;background:var(--acc);transform-origin:left center;transform:scaleX(0);transition:transform .24s linear}
.orb-dot{position:absolute;top:6px;left:30px;width:7px;height:7px;border-radius:50%;display:none;border:1.5px solid #16161a}
.orb-dot.ready,.orb-dot.unsure{display:block;background:var(--warn)}
.orb-dot.sent{display:block;background:var(--ok)}

/* ---------- PM frame alert: under-count task = skip with this comment ---------- */
.falert{grid-area:falert;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:rgba(238,110,102,.10);border:1px solid rgba(238,140,132,.35)}
.falert .fa-ico{color:#ee8c84;flex:none;margin-top:1px}
.falert .fa-bd{flex:1;min-width:0}
.falert .fa-bd b{display:block;font-size:12.5px;font-weight:700;color:#ee8c84;letter-spacing:.01em}
.falert .fa-bd small{display:block;font:500 9.5px/1.4 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:rgba(255,235,232,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.falert .fa-cmt{display:block;font:600 10.5px/1.5 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:rgba(255,236,234,.92);background:rgba(0,0,0,.24);border:1px solid rgba(238,140,132,.25);border-radius:7px;padding:5px 7px;margin-top:6px;overflow-wrap:anywhere}
.falert .fa-note{display:block;font-size:9.5px;color:rgba(235,235,245,.55);margin-top:4px}
.falert .fa-acts{display:flex;flex-direction:column;gap:5px;flex:none}
/* the skip-reason chips: the pick is what Track skip logs */
.fa-reasons{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
.fr-chip{font:600 10.5px/1 Geist,sans-serif;padding:5px 9px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.13);color:rgba(255,255,255,.85);white-space:nowrap}
.fr-chip:hover{background:rgba(255,255,255,.11)}
.fr-chip.on{color:#e8c9a8;background:rgba(201,162,126,.16);border-color:rgba(232,201,168,.5)}
.fr-chip.on i{font-style:normal;font-weight:700;margin-right:3px}
/* the orb keeps a pulsing "!" while minimized on an under-frame task */
/* wrong modality: the red panel edge plus the hazard bar that spans the
   whole panel top — sweeping stripes via a compositor-only transform, so
   the animation never paints                                             */
.panel.danger{border-color:rgba(238,110,102,.6);box-shadow:0 0 0 4px rgba(238,110,102,.10),0 24px 60px -18px rgba(0,0,0,.6),0 10px 24px -8px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.06)}
.hazbar{display:none;position:relative;flex:none;height:26px;align-items:center;justify-content:center;overflow:hidden;background:#5e1d17;border-bottom:1px solid rgba(238,110,102,.55)}
.panel.danger .hazbar{display:flex}
.haz-move{position:absolute;top:0;bottom:0;left:0;width:calc(100% + 48px);background:repeating-linear-gradient(45deg,rgba(255,255,255,.12) 0 10px,transparent 10px 20px);animation:hazsweep 1.15s linear infinite}
@keyframes hazsweep{to{transform:translateX(-20px)}}
.haz-txt{position:relative;z-index:1;display:flex;align-items:center;gap:6px;font:700 9.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;letter-spacing:.13em;color:#ffd9d5;white-space:nowrap;text-transform:uppercase}
.haz-txt svg{flex:none}
/* the takeover veil: on the Main tab the scan itself yields to the message
   until "View scan anyway" is tapped for this task — nothing about it can
   be mistaken for the under-frame banner                                */
.modveil{display:none;flex-direction:column;align-items:center;justify-content:center;padding:26px 22px;text-align:center;background:radial-gradient(120% 70% at 50% 0%,rgba(238,110,102,.10),transparent 60%),rgba(22,13,13,.4)}
.body.offmod .modveil{display:flex;flex:1;min-height:0}
.body.offmod>.tab-pane{display:none!important}
.mv-box{display:flex;flex-direction:column;align-items:center;gap:9px;max-width:340px;animation:pop .18s ease-out}
.mv-ico{width:58px;height:58px;border-radius:17px;display:flex;align-items:center;justify-content:center;color:#ff9d94;background:rgba(238,110,102,.13);border:1px solid rgba(238,110,102,.4);animation:mvpulse 1.6s ease-in-out infinite}
@keyframes mvpulse{50%{opacity:.65}}
.mv-box>b{font-size:16px;font-weight:750;color:#ffb3ab;letter-spacing:.01em}
.mv-box small{font:500 10px/1.5 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:rgba(255,220,216,.66);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mv-box small b{font-weight:700;color:rgba(255,220,216,.85)}
.mv-box p{font-size:11px;line-height:1.55;color:rgba(235,235,245,.72);margin:2px 0 4px}
.mv-box .sw{margin-top:4px}
/* the header status line goes red with it */
.ttl small.offmod{color:#ee8c84}
.ttl small.offmod .dot{background:var(--fail);box-shadow:0 0 8px var(--fail)}

/* ---------- Settings: editable frame rules ---------- */
.frr{padding:8px 9px;border-radius:11px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);margin-bottom:6px}
.frr:last-of-type{margin-bottom:8px}
.frr-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:5px}
.frr-h b{font-size:11.5px;font-weight:650;color:rgba(255,255,255,.92)}
.frr-x{opacity:.5}
.frr-x:hover{opacity:1}
.txt{width:100%;max-width:230px;font:600 11px "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.24);border:1px solid rgba(255,255,255,.14);border-radius:7px;padding:4px 7px;min-width:0}
.txt:focus{outline:1px solid var(--acc);outline-offset:0}
/* one line per rule holds the full queue name, so the input takes the row */
.frr-q{align-items:center}
.frr-q .txt{max-width:none;flex:1;min-width:0}
.fr-t{display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
/* the accordion header count: "2 rules" turns yellow the moment a rule
   has a problem — warnings never block saving                            */
.fr-count{font:700 9.5px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;padding:4px 8px;border-radius:7px;white-space:nowrap;flex:none}
.fr-count.ok{color:rgba(235,235,245,.6);background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10)}
.fr-count.warn{color:#e8c53a;background:rgba(232,197,58,.12);border:1px solid rgba(232,197,58,.35)}
.frr-warn{display:flex;gap:7px;align-items:flex-start;padding:6px 8px;border-radius:9px;background:rgba(232,197,58,.09);border:1px solid rgba(232,197,58,.4);color:#e8c53a;font-size:10.5px;line-height:1.45;margin-top:6px}
.frr-warn svg{color:#e8c53a;flex:none;margin-top:1px}
.frr-warn b{font-weight:700}
.frr-warn span{color:rgba(255,240,205,.85)}
/* auto-track toggle in the green "on" state */
.sw.on{color:#5ecb84;border-color:rgba(94,203,132,.5)}
/* EOD guard: yesterday's (or older) tracked tasks must be copied to the
   production tracker before the list is cleared for the new day          */
.eod{display:none;align-items:flex-start;gap:7px;padding:8px 10px;border-radius:10px;background:rgba(232,197,58,.09);border:1px solid rgba(232,197,58,.4);color:#e8c53a;font-size:10.5px;line-height:1.45}
.eod svg{color:#e8c53a;flex:none;margin-top:1px}
.eod b{font-weight:700}
.eod span{color:rgba(255,240,205,.85)}

@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

/* ===== Host + Shadow ===== */
const host=document.createElement('div');
host.id=HOST_ID;
host.style.cssText='position:fixed;z-index:2147483647;top:24px;right:24px;pointer-events:none;transform-origin:top left;';
const shadow=host.attachShadow({mode:'open'});
const $=s=>shadow.querySelector(s);
const $$=(s,r)=>[...(r||shadow).querySelectorAll(s)];
const sl=(id,label,min,max,step,val,u)=>`<div class="sec"><div class="lb"><span>${label}</span></div><div class="rng-wrap"><input type="range" class="rng" id="r-${id}" min="${min}" max="${max}" step="${step}" value="${val}"><span class="rng-val" id="v-${id}">${val} ${u}</span></div></div>`;

/* Manrope is packed in: nothing to download, nothing for the site to block */
try{[[500,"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"],[700,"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"]].forEach(f=>{const bin=atob(f[1]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const ff=new FontFace('AuraManrope',u.buffer,{weight:String(f[0])});document.fonts.add(ff);ff.load().catch(()=>{});});}catch(e){}
shadow.innerHTML=`<style>${CSS}
/* ===== 3.0.1 ===== */
.root{--acc-line:rgba(201,162,126,.45)}
/* F: the frame heat strip — one 8px row + its range label, each on its own line */
.heat{position:relative;margin:2px 0 0 16px}
.heat-in{position:relative;height:8px;border-radius:2px;overflow:hidden}
.heat i{position:absolute;top:0;bottom:0;width:.6%;border-radius:1px}
.heat i.ok{background:rgba(94,203,132,.55)}
.heat i.w{background:#e8c53a}
.heat i.f{background:#ee8c84;box-shadow:0 0 5px rgba(238,140,132,.55)}
.heat-in.has-hits i{width:1.2%}
.heat-lab{display:flex;justify-content:space-between;font:600 9px/1 "Geist Mono","JetBrains Mono",ui-monospace,monospace;color:rgba(235,235,245,.5);margin-top:4px}
.heat-lab b{font-weight:700;color:rgba(240,95,85,.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:70%;margin:0 auto}
/* G: zone rows never wrap — one line; the rest scrolls behind two chevrons */
.zwrap{display:flex;align-items:center;gap:6px;min-width:0}
.zwrap.tzone{margin:6px 0 0 16px}
.zwrap.zlist{margin-top:8px}
.zrow{display:flex;flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;scroll-behavior:smooth;overscroll-behavior-x:contain;padding:1px 0}
.zrow::-webkit-scrollbar{display:none}
.zwrap.tzone .zrow{gap:4px}
.zwrap.zlist .zrow{gap:5px}
.zwrap.r .zrow{-webkit-mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 22px),transparent 100%);mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 22px),transparent 100%)}
.zwrap.l .zrow{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 22px,#000 100%);mask-image:linear-gradient(90deg,transparent 0,#000 22px,#000 100%)}
.zwrap.l.r .zrow{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 22px,#000 calc(100% - 22px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 22px,#000 calc(100% - 22px),transparent 100%)}
.znav{display:none;flex:none;align-items:center;gap:2px}
.zwrap.ovf .znav{display:flex}
.znav button{width:20px;height:22px;display:grid;place-items:center;border-radius:6px;background:var(--el);color:var(--mut);padding:0}
.znav button:hover{background:var(--el2);color:var(--tx-strong)}
.znav button svg{display:block}
.znav button[data-znav="-1"] svg{transform:rotate(90deg)}
.znav button[data-znav="1"] svg{transform:rotate(-90deg)}
/* a chevron with nothing more to show dims instead of disappearing */
.zwrap:not(.l) .znav button[data-znav="-1"]{opacity:.35;pointer-events:none}
.zwrap:not(.r) .znav button[data-znav="1"]{opacity:.35;pointer-events:none}
/* C: the scan button is the progress bar — one scaleX per tick, eased by CSS */
.bs-pct{min-width:3.4em;text-align:left;opacity:.72;font-variant-numeric:tabular-nums}
.bs-pct:empty{display:none}
.bs-track{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(32,32,31,.16);pointer-events:none}
.bs-fill{position:absolute;left:0;top:0;bottom:0;width:100%;background:#20201f;transform-origin:left center;transform:scaleX(0);transition:transform .24s linear}
/* E: fold in / out between the panel and its bubble — transforms + opacity only,
   anchored where the bubble sits (the panel's top-left corner) */
.panel.fold,.panel.unfold{transform-origin:26px 23px}
.panel.fold{transform:scale(.12);opacity:0;pointer-events:none;transition:transform .22s cubic-bezier(.4,0,1,1),opacity .17s ease-in}
.panel.unfold{animation:unfold .34s cubic-bezier(.16,1,.3,1) both}
@keyframes unfold{from{transform:scale(.12);opacity:0}to{transform:scale(1);opacity:1}}
/* while the panel grows back, the bubble leaves the flow so it cannot
   drop below the panel — it fades out over the corner it came from   */
.orb.away{position:absolute;left:0;top:0;z-index:2}
/* ===== 3.1 workflow bar ===== */
.lanes,.panel[data-tier] .lanes,.track,.panel[data-tier] .track{height:136px}
.lanes{padding-left:24px}.zones,.ticks,.heat{margin-left:24px}.lane-lb{left:1px}
#dock{flex:0 0 auto;max-height:60vh;overflow-y:auto;padding:10px 13px;border-top:1px solid var(--sep);background:rgba(0,0,0,.18);scrollbar-width:thin}
.body{flex:1 1 auto;min-height:110px}
.panel.docked .strip button,.panel.docked .falert{display:none}
.panel.docked .open-g svg:last-child{display:none}
.panel.docked .big-scan{padding:7px;font-size:12px;background:var(--el);color:var(--tx-strong);box-shadow:none}
.panel.docked .bs-fill{background:var(--acc-light)}
.panel.docked .spin{border-color:var(--acc-light);border-right-color:transparent}
.dk-next{font-size:12.5px;font-weight:700;color:var(--acc-light);margin-bottom:8px}
.panel .dk-seg{display:flex;gap:3px;padding:3px;border-radius:10px;background:var(--el);margin-bottom:8px}
.panel .dk-seg button{flex:1;padding:6px;border-radius:7px;font-size:11.5px;font-weight:600;color:var(--mut)}
.panel .dk-seg button.on{background:var(--el2);color:var(--tx-strong)}
.dk-chips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px}
.panel .dk-chips button{min-height:34px;padding:3px 4px;border-radius:9px;font-size:11.5px;font-weight:600;line-height:1.25;border:1px solid var(--sep);background:var(--el)}
.panel .dk-chips button.on{background:rgba(201,162,126,.24);border-color:var(--acc-light)}
.panel .dk-cm{display:flex;gap:8px;align-items:center;width:100%;text-align:left;padding:8px 10px;border-radius:9px;border:1px solid var(--sep);background:var(--el);font-size:11.5px;margin-bottom:8px}
.dk-cm span{flex:1;min-width:0;max-height:3em;overflow:hidden}.dk-cm b{color:var(--acc-light);white-space:nowrap}
.panel .dk-go{display:block;width:100%;padding:12px;border-radius:12px;font-weight:700;font-size:14px;color:#20201f;background:linear-gradient(135deg,#E8CDB2,#C9A27E)}
.panel .dk-go.off,.panel .dk-go.again{background:var(--el);color:var(--mut)}
.panel .dk-go.again{color:var(--tx-strong)}
.panel .dk-link{display:block;width:100%;text-align:center;font-size:11.5px;color:var(--mut);padding:7px 0 1px;text-decoration:underline}
.panel .dk-sw{display:block;width:100%;text-align:center;font-size:10.5px;color:var(--mut);padding:7px 0 0}
.dk-done{padding:12px;border-radius:11px;border:1px solid rgba(48,209,88,.5);background:rgba(48,209,88,.10);font-size:12px;line-height:1.6}
.dk-done b{display:block;font-size:14px;color:var(--ok)}
.panel .dk-fold{display:block;width:100%;padding:9px;border-radius:12px;border:1px solid var(--sep);background:var(--el);font-size:11.5px;font-weight:600;color:var(--mut)}
.panel.docked{max-height:calc(100vh - 32px)}
.panel.docked .strip{display:none}
.panel.docked .hd{padding:8px 13px 7px}
.panel.docked #teleRes{padding-top:7px;padding-bottom:7px;gap:6px}
.panel.docked .hero{padding:5px 10px}.panel.docked .donut{width:46px;height:46px}.panel.docked .big{font-size:19px}
.panel.docked .footer{padding-bottom:8px}
.panel.docked .tl{padding:8px 12px}
@media (max-height:860px){
  .lanes,.panel[data-tier] .lanes,.track,.panel[data-tier] .track{height:104px}
  .panel.docked .tl .zwrap{display:none}.panel.docked .tl .ch{margin-bottom:2px}
  #dock{padding:7px 13px}.dk-next{margin-bottom:4px}.panel .dk-seg,.dk-chips,.panel .dk-cm{margin-bottom:5px}
  .panel .dk-chips button{min-height:28px}.panel .dk-go{padding:9px}.panel .dk-cm{padding:6px 10px}.dk-cm span{max-height:1.5em;white-space:nowrap;text-overflow:ellipsis}
}
@media (max-height:720px){
  .panel.docked .hero{display:none}
  .panel.docked .ctrl{margin-bottom:0}.panel.docked .hd{padding:5px 13px}
  .panel.docked .footer{display:none}
  .panel.docked .tl .heat{display:none}
}

/* polish: depth, glow and short motion (transform and opacity only) */
.panel button{transition:transform .16s cubic-bezier(.2,.8,.3,1),background-color .2s,border-color .2s,color .2s,box-shadow .2s,opacity .2s}
.panel button:active{transform:scale(.96)}
.panel .dk-seg button.on{background:linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.08));box-shadow:0 2px 10px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.14)}
.panel .dk-chips button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.025));box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.panel .dk-chips button:hover{transform:translateY(-1px);border-color:rgba(229,195,166,.45)}
.panel .dk-chips button.on{background:linear-gradient(180deg,rgba(229,195,166,.34),rgba(201,162,126,.14));border-color:var(--acc-light);color:var(--tx-strong);box-shadow:0 0 0 1px rgba(229,195,166,.35),0 0 18px rgba(229,195,166,.34),inset 0 1px 0 rgba(255,255,255,.18)}
.dk-chips small{font-size:9.5px;font-weight:600;opacity:.75;line-height:1.1}
.dk-chips .m-fail small{color:#ff8a80;opacity:1}.dk-chips .m-warn small{color:#ffd60a;opacity:1}
.panel .dk-chips button.m-fail:not(.on){border-color:rgba(255,107,97,.42)}
.dk-warn{font-size:11px;color:#ffd60a;margin:-2px 0 7px}
.panel .dk-go:not(.off):not(.again){box-shadow:0 6px 20px -6px rgba(229,195,166,.65),inset 0 1px 0 rgba(255,255,255,.55)}
.panel .dk-go:not(.off):hover{transform:translateY(-1px)}
.panel .pop{animation:dkpop .34s cubic-bezier(.2,1.5,.4,1)}
.dk-cm.fresh,.dk-more.fresh{animation:dkin .28s ease-out}
.dk-done{animation:dkin .3s ease-out}
.lanes{border-radius:11px;overflow:hidden}
@keyframes dkpop{0%{transform:scale(.9)}100%{transform:scale(1)}}
@keyframes dkin{from{opacity:0;transform:translateY(5px)}}
@media (max-height:860px){.dk-chips small{display:none}.panel .dk-chips button.m-fail:not(.on){border-color:rgba(255,107,97,.6)}}
@media (prefers-reduced-motion:reduce){.panel button{transition:none}.panel .pop,.dk-cm.fresh,.dk-more.fresh,.dk-done{animation:none}}

/* 3.4: taller graph with peak values, bigger reason buttons */
.lanes,.panel[data-tier] .lanes,.track,.panel[data-tier] .track{height:184px}
.lanes{padding-left:44px}.zones,.ticks,.heat{margin-left:44px}.panel .lane-lb{left:1px;font-size:11px}
.lane-lb small{display:block;margin-top:3px;font-size:9.5px;font-weight:600;color:var(--tx)}
.panel .dk-chips button{min-height:42px;font-size:12px}
.panel .dk-go.isok{background:var(--el2);color:var(--tx-strong);box-shadow:none}
.root:not(.light) .panel .dk-go.isok{background:var(--el2);color:var(--tx-strong)}
@media (max-height:860px){.lanes,.panel[data-tier] .lanes,.track,.panel[data-tier] .track{height:128px}.panel .dk-chips button{min-height:32px}.lane-lb small{display:none}}


/* 3.5: meter tiles */
.lanes .pkdot[stroke="#4ade80"]{stroke:var(--acc-light)}
#dock{background:rgba(0,0,0,.26)}
.dk-next{font-size:12px;margin-bottom:7px}
.dk-label{font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);margin-bottom:5px}
.panel .dk-chips button.dk-m{align-items:stretch;text-align:left;gap:3px;padding:7px 9px;border-radius:12px}
.dk-m span{font-size:11px;color:var(--mut)}.dk-m.on span{color:var(--tx-strong)}
.dk-m b{font-size:19px;line-height:1.05;color:var(--tx-strong)}.dk-m b i{font-style:normal;font-size:10px;margin-left:2px;color:var(--mut)}
.dk-m em{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden}
.dk-m u{display:block;height:100%;border-radius:2px;background:var(--acc-light)}
.dk-m.m-warn u{background:#ffd60a}.dk-m.m-warn b{color:#ffd60a}.dk-m.m-fail u{background:#ff6b61}.dk-m.m-fail b{color:#ff8a80}
.panel .dk-chips .dk-m small{display:block;font-size:9px;opacity:.6;color:var(--mut)}
.panel .dk-chips button:not(.dk-m){min-height:32px;border-radius:99px;font-size:11px}
.panel .dk-go.isok,.root:not(.light) .panel .dk-go.isok{background:transparent;border:1.5px solid var(--acc-light);color:var(--acc-light)}
@media (max-height:860px){.panel .dk-chips button.dk-m{padding:4px 8px;gap:2px}.dk-m b{font-size:15px}.panel .dk-chips .dk-m small,.dk-label{display:none}.panel .dk-chips button:not(.dk-m){min-height:26px}}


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
/* 3.7: the timeline takes the spare height of the screen */
.lanes,.panel[data-tier] .lanes,.track,.panel[data-tier] .track{height:clamp(130px,calc(100vh - 635px),360px)}
.panel.docked .dk-fold{padding:4px;font-size:10.5px}
.panel.docked #dock{padding-top:7px;padding-bottom:8px}
.panel.docked .dk-next{margin-bottom:5px;font-size:11px}.panel.docked .dk-label{display:none}
.panel.docked .big-scan{padding:5px}
.panel.docked .tl .heat{display:none}
.panel.docked #teleRes{gap:5px}
@media (max-height:860px){.lanes,.panel[data-tier] .lanes,.track,.panel[data-tier] .track{height:clamp(128px,calc(100vh - 545px),300px)}}

/* 3.8: steps, shortcut hints, sent state */
.dk-steps{display:flex;gap:5px;margin-bottom:6px}
.dk-steps span{flex:1;display:flex;align-items:center;gap:5px;padding:0 0 5px;border-bottom:2px solid var(--sep);font-size:10.5px;font-weight:600;color:var(--mut);white-space:nowrap}
.dk-steps i{font-style:normal;width:15px;height:15px;border-radius:50%;display:grid;place-items:center;font-size:9px;background:var(--el2)}
.dk-steps span.now{border-color:var(--acc-light);color:var(--tx-strong)}.dk-steps .now i{background:var(--acc-light);color:#10140f}
.dk-steps span.done{border-color:var(--ok);color:var(--ok)}
.panel .dk-chips button,.panel .dk-go{position:relative}
.panel .dk-chips button[data-pick]::after{position:absolute;top:4px;right:6px;font:700 9px/1 ui-monospace,monospace;opacity:.45}
.panel .dk-chips:not(.dk-more) button:nth-child(1)::after{content:"1"}.panel .dk-chips:not(.dk-more) button:nth-child(2)::after{content:"2"}.panel .dk-chips:not(.dk-more) button:nth-child(3)::after{content:"3"}.panel .dk-chips:not(.dk-more) button:nth-child(4)::after{content:"4"}.panel .dk-chips:not(.dk-more) button:nth-child(5)::after{content:"5"}
.dk-go kbd{position:absolute;right:10px;top:50%;transform:translateY(-50%);font:700 9px/1 ui-monospace,monospace;padding:3px 5px;border:1px solid currentColor;border-radius:5px;opacity:.55}
.panel .dk-go.again,.root:not(.light) .panel .dk-go.again{background:transparent;border:1.5px solid var(--ok);color:var(--ok);box-shadow:none}
@media (max-height:760px){.dk-steps{display:none}}

/* 4.0: graph cards, tabs tucked away until asked */
.root:not(.navopen) .panel:not([data-tier="wide"]) :is(#ctrlBar,.navx,#btnTheme,.tl>.ch,.dk-fold,.dk-steps),.root:not(.navopen) .panel.docked:not([data-tier="wide"]) .hero{display:none}
.panel[data-tier="wide"] #btnNav{display:none}
#btnNav svg{transition:transform .2s}.navopen #btnNav{color:var(--acc-light)}
.panel .tl{padding:0;background:none;border:0;box-shadow:none}
.panel .lanes{padding-left:0}.panel .lanes .lane-lb{display:none}.panel .tl :is(.zones,.ticks){margin-left:0}
.panel:not([data-tier="wide"]) .lanes,.panel:not([data-tier="wide"]) .track{height:clamp(200px,calc(100vh - 370px),660px)}
.panel .lanes svg{border-radius:13px}
.lanes{position:relative}
.gcards{position:absolute;inset:0;display:grid;grid-template-rows:repeat(4,1fr);pointer-events:none}
.gc{border:1px solid var(--sep);border-radius:13px;margin:3px 0;background:rgba(255,255,255,.025);min-height:0}
.gc.on{border-color:var(--acc-light);box-shadow:0 0 0 1px var(--acc-light);background:color-mix(in srgb,var(--acc-light) 10%,transparent)}
.panel .gh{display:flex;align-items:center;gap:7px;width:100%;padding:3px 9px;font-size:11px;color:var(--mut);background:none;border:0;text-align:left;border-radius:12px 12px 0 0}
.panel button.gh{pointer-events:auto;cursor:pointer}.panel button.gh:hover{background:rgba(255,255,255,.07)}.panel button.gh:active{transform:none}
.gh kbd{font:700 9px ui-monospace,monospace;border:1px solid var(--bd);border-radius:4px;padding:1px 4px}
.gh b{font-size:13.5px;color:var(--tx-strong)}.gh b.bad{color:#ff8a80}.gh q{margin-left:auto;quotes:none;font-size:10px;color:var(--acc-light)}
.root.light .gh b.bad{color:var(--fail)}
@media (max-height:760px){.panel:not([data-tier="wide"]) .lanes,.panel:not([data-tier="wide"]) .track{height:clamp(170px,calc(100vh - 345px),440px)}.panel .gh{padding:1px 8px;font-size:10px}.gh b{font-size:11.5px}}
/* closed view = the picture he chose: bare cards, slim tiles, nothing else */
.panel .lanes,.panel .track,.panel .lanes svg{background:none;border:0;box-shadow:none}
.root:not(.navopen) .panel:not([data-tier="wide"]) :is(.footer,.dk-label,.strip){display:none}
.root:not(.navopen) .panel:not([data-tier="wide"]) .ticks{height:0;min-height:0;margin:0;padding:0;overflow:visible}
.root:not(.navopen) .panel:not([data-tier="wide"]) .ticks>span{display:none}
.root:not(.navopen) .panel:not([data-tier="wide"]) .ticks .hread{bottom:2px;top:auto}
.root .panel:not([data-tier="wide"]) .card.tl{background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
.root:not(.navopen) .panel:not([data-tier="wide"]) :is(.dk-label,.dk-next.tip){display:none!important}

/* 4.1: Aurora colours, Manrope, iOS-style motion. Only transform, opacity and colour move, so it stays light on slow PCs */
.root{--a:#8ef0cf;--b:#8fb8ff;--c:#c59bff;--rose:#ff8f9c;--ink:#0a1020;--spring:cubic-bezier(.3,1.35,.5,1);--ease:cubic-bezier(.32,.72,0,1)}
.root.obs{--a:#d9b76f;--b:#c98f5a;--c:#a8795f}
.root.light{--a:#0c7a5e;--b:#2f62c9;--c:#7a48c4;--rose:#c4261b;--ink:#fff}
.root.root:not(.obs) .panel,.root.root:not(.obs) .panel *:not(kbd){font-family:AuraManrope,system-ui,sans-serif}
.root.glass:not(.light) .panel{background:radial-gradient(130% 40% at 0% 0%,rgba(142,240,207,.17),transparent 70%),radial-gradient(120% 38% at 100% 2%,rgba(197,155,255,.22),transparent 70%),radial-gradient(120% 34% at 50% 104%,rgba(143,184,255,.2),transparent 70%),#111522;border-radius:26px}
.root.glass .panel .brand{background:linear-gradient(135deg,var(--a),var(--b),var(--c))!important;color:var(--ink)!important}
.panel .ttl b{font-weight:700;letter-spacing:-.01em}
.root.glass:not(.light) .panel :is(.hcursor){background:var(--b)}
.gc{transition:border-color .35s var(--ease),background-color .35s var(--ease),box-shadow .35s var(--ease);border-radius:16px}
.gc:nth-child(1){--h:var(--a)}.gc:nth-child(2){--h:var(--b)}.gc:nth-child(3){--h:var(--c)}.gc:nth-child(4){--h:var(--mut)}
.gc.on{border-color:var(--h);box-shadow:0 0 0 1px var(--h),0 8px 26px -12px var(--h);background:color-mix(in srgb,var(--h) 11%,transparent)}
.gh b{font-weight:700;letter-spacing:-.02em}.gh b.bad{color:var(--rose)}.gh q{color:var(--h);font-weight:600;opacity:.75}.gc.on .gh q{opacity:1}
.panel button{transition:transform .38s var(--spring),background-color .3s var(--ease),border-color .3s var(--ease),color .3s var(--ease),box-shadow .3s var(--ease),opacity .3s}
.panel button:active{transform:scale(.955);transition-duration:.09s}
.panel button:focus-visible{outline:2px solid var(--b);outline-offset:2px}
/* the bottom part */
.panel #dock{background:none;border-top:0;padding-top:4px}
.root .panel .dk-next:not(.tip){display:block;margin:0 2px 9px;font-size:12px;font-weight:500;line-height:1.4;color:var(--tx-strong);opacity:.85;animation:dkin .45s var(--ease)}
.dk-chips{position:relative;gap:7px;margin-bottom:9px}
.dk-glow{position:absolute;left:0;top:0;opacity:0;pointer-events:none;z-index:0;background:linear-gradient(135deg,color-mix(in srgb,var(--a) 30%,transparent),color-mix(in srgb,var(--b) 26%,transparent));box-shadow:inset 0 0 0 1.5px var(--a),0 10px 24px -12px var(--a);transition:transform .46s var(--spring),width .34s var(--ease),height .34s var(--ease),opacity .2s}
.root .panel .dk-chips button,.root .panel .dk-chips button.m-fail:not(.on){z-index:1;border:1px solid transparent;background:var(--el);box-shadow:none;border-radius:16px;color:var(--tx-strong);transform:none}
.root.light .panel .dk-chips button{background:#fff;border-color:var(--bd)}
.root .panel .dk-chips button:hover{background:var(--el2)}
.root .panel .dk-chips button:active{transform:scale(.955)}
.root .panel .dk-chips button.on{background:transparent;border-color:transparent;box-shadow:none}
.root .panel .dk-more button.on{background:color-mix(in srgb,var(--a) 24%,transparent);border-color:var(--a)}
.root .panel .dk-chips button.dk-m{display:grid;grid-template-columns:1fr;gap:3px;padding:9px 11px 10px;text-align:left}
.root .panel .dk-m span{font-size:11px;font-weight:500;color:var(--mut);text-transform:capitalize}
.root .panel .dk-m.on span{color:var(--tx-strong);font-weight:700}
.root .panel .dk-m b{font-size:20px;font-weight:500;letter-spacing:-.035em;line-height:1.1}
.root .panel .dk-m b i{font-size:10px;font-weight:500;letter-spacing:0;margin-left:3px}
.root .panel .dk-m.m-fail b{color:var(--rose);font-weight:700}
.root .panel .dk-m small{display:none}
.dk-m em{height:3px;margin-top:2px}.dk-m u{text-decoration:none;transition:width .6s var(--ease);background:linear-gradient(90deg,var(--a),var(--b))}
.dk-m.m-fail u{background:linear-gradient(90deg,#ffb27a,var(--rose))}
.root .panel .dk-chips button:not(.dk-m){border-radius:99px;min-height:34px;font-weight:500;font-size:11.5px}
.root .panel .dk-chips button:not(.dk-m).on{font-weight:700}
.root .panel .dk-chips button.dk-m::after{top:10px;right:11px}
.panel .dk-chips button:not(.dk-m)::after{display:none}
.root .panel .dk-cm{border-radius:16px;border:1px solid transparent;background:var(--el);padding:11px 13px;font-size:12px;line-height:1.45;font-weight:500;margin-bottom:9px}
.root .panel .dk-cm:hover{background:var(--el2)}.dk-cm b{font-weight:700}
.panel #dockCm{border-radius:16px;animation:dkin .35s var(--ease)}
.root .panel .dk-go{display:flex;align-items:center;justify-content:center;gap:9px;min-height:50px;border-radius:18px;padding:0 14px;font-size:14.5px;font-weight:700;letter-spacing:-.01em;border:0;overflow:hidden}
.root .panel .dk-go:not(.again):not(.isok){background:linear-gradient(100deg,var(--a),var(--b))!important;color:var(--ink)!important;box-shadow:0 12px 26px -10px color-mix(in srgb,var(--b) 70%,transparent),inset 0 1px 0 rgba(255,255,255,.45)!important}
.root .panel .dk-go:not(.again):not(.isok):hover{filter:brightness(1.05)}
.root .panel .dk-go:active{transform:scale(.97)}
.root .panel .dk-go.isok:not(.again){background:color-mix(in srgb,var(--a) 9%,transparent)!important;color:var(--a)!important;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--a) 65%,transparent)!important}
.root .panel .dk-go.again{justify-content:flex-start;background:color-mix(in srgb,var(--a) 13%,transparent)!important;color:var(--tx-strong)!important;box-shadow:none!important;border:0}
.dk-go.again>span{animation:dkin .4s var(--ease) .08s both}
.dk-go em{margin-left:auto;font-style:normal;font-size:11.5px;font-weight:700;color:var(--a);padding:7px 12px;border-radius:99px;background:color-mix(in srgb,var(--a) 14%,transparent)}
.dk-ok{width:26px;height:26px;flex:none;animation:dkbig .5s var(--spring)}
.dk-ok circle{fill:var(--a)}.dk-ok path{fill:none;stroke:var(--ink);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;animation:dkdraw .36s var(--ease) .18s both}
.dk-go kbd{border-radius:7px;opacity:.5}
.root .panel .dk-box{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:38px;margin-top:8px;border-radius:14px;font-size:12.5px;font-weight:700;color:var(--b);background:color-mix(in srgb,var(--b) 11%,transparent);animation:dkin .45s var(--ease) .1s both}
.dk-box i{font-style:normal;font-size:17px;line-height:1;margin-top:-2px}
.dk-done{border-radius:18px;border-color:color-mix(in srgb,var(--a) 45%,transparent);background:color-mix(in srgb,var(--a) 11%,transparent);padding:14px 16px}
.panel .pop{animation:none}.panel .dk-go.pop{animation:dkpop .4s var(--spring)}
.dk-cm.fresh span,.dk-more{animation:dkin .4s var(--ease)}.dk-cm.fresh,.dk-more.fresh{animation:none}.dk-more{animation:dkin .4s var(--ease)!important}
.navopen .panel :is(#ctrlBar,.navx,.hero,.dk-steps){animation:dkin .4s var(--ease)}
@keyframes dkbig{0%{transform:scale(.3);opacity:0}}
@keyframes dkdraw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@media (max-height:760px){.root .panel .dk-chips button.dk-m{padding:6px 10px 7px;gap:1px}.root .panel .dk-m b{font-size:16px}.root .panel .dk-chips button:not(.dk-m){min-height:28px}.root .panel .dk-go{min-height:42px}.root .panel .dk-cm{padding:7px 12px}.root .panel .dk-box{min-height:30px;margin-top:6px}.dk-chips,.root .panel .dk-cm{margin-bottom:6px}}
@media (prefers-reduced-motion:reduce){.panel *,.panel *::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
.root .panel .dk-cm.short{padding:8px 13px}.dk-cm.short span{max-height:1.45em;white-space:nowrap;text-overflow:ellipsis}
.dk-go.again>span{text-align:left;line-height:1.25;min-width:0}.dk-go.again small{display:block;font-size:10.5px;font-weight:500;letter-spacing:0;color:var(--mut)}.dk-go.again em{white-space:nowrap;padding:7px 10px;font-size:11px}
.root .panel .dk-go.again{border:0!important}
.root:not(.navopen) .panel:not([data-tier="wide"]) .tzone{display:none}
.root.light .dk-glow{background:color-mix(in srgb,var(--a) 13%,#fff)}
.root .panel .dk-go.again{min-height:46px}.root .panel .dk-go.again+.dk-box{min-height:32px;margin-top:6px}
.root .panel .dk-cm.short{margin-bottom:7px}
/* wide view: all six reasons on one line */
.panel[data-tier="wide"] .dk-chips{grid-template-columns:repeat(6,minmax(0,1fr))}
.root .panel[data-tier="wide"] .dk-chips button:not(.dk-m){border-radius:16px}
@media (max-height:760px){.root .panel .dk-go.again{min-height:42px}.root .panel .dk-go.again+.dk-box{min-height:30px}}
.root .panel[data-tier="wide"] .dk-chips button.dk-m{padding:5px 10px 6px;gap:1px}.root .panel[data-tier="wide"] .dk-m b{font-size:17px}.root .panel[data-tier="wide"] .dk-go{min-height:42px}
@media (prefers-reduced-motion:reduce){.orb,.orb-prog,.orb-prog i,.bs-fill,.panel{transition:none!important;animation:none!important}}
/* L: the light skin — one class re-maps the variables; the rules below
   cover every dark surface v5.4 renders (v5.5-only surfaces dropped) */
.root.light{
  --tx:rgba(20,20,22,.88);--tx-strong:rgba(0,0,0,.95);--mut:rgba(60,60,67,.60);
  --el:rgba(116,116,128,.14);--el2:rgba(116,116,128,.26);--sep:rgba(0,0,0,.10);--bd:rgba(0,0,0,.16);
  --acc:#A97F54;--acc-light:#B8946E;--ok:#248A3D;--warn:#C99400;--fail:#D70015;--em4:#0071A4;
  --acc-line:rgba(169,127,84,.55);
}
.root.light .ab.done{color:#248A3D;border-color:rgba(36,138,61,.5)}
.root.light .ab{background:rgba(0,0,0,.045);border-color:rgba(0,0,0,.1);color:rgba(0,0,0,.88)}
.root.light .acc-hd{color:rgba(0,0,0,.88)}
.root.light .acc{background:rgba(255,255,255,.75);border-color:rgba(0,0,0,.09)}
.root.light .aim.fb{color:#C99400;border-color:rgba(201,148,0,.35);background:rgba(201,148,0,.08)}
.root.light .aim.flag{color:#D70015;border-color:rgba(215,0,21,.35);background:rgba(215,0,21,.08)}
.root.light .aim.sel{color:#7a5a35;border-color:rgba(169,127,84,.5);background:rgba(169,127,84,.12)}
.root.light .aim{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.12);color:rgba(0,0,0,.8)}
.root.light .big{color:#111}
.root.light .brand{color:#fff}
.root.light .card{background:rgba(255,255,255,.75);border-color:rgba(0,0,0,.09)}
.root.light .cmt{color:rgba(60,60,67,.8)}
.root.light .cpall,.root.light .fillbx{color:rgba(0,0,0,.88);background:rgba(0,0,0,.06)}
.root.light .cread{background:rgba(255,255,255,.97);color:#111}
.root.light .donut b{color:#111}
.root.light .donut circle:first-child{stroke:rgba(0,0,0,.10)}
.root.light .donut small{color:rgba(60,60,67,.75)}
.root.light .empty .ring{background:rgba(116,116,128,.14);border-color:rgba(0,0,0,.1);color:#A97F54}
.root.light .empty{color:rgba(60,60,67,.8)}
.root.light .falert .fa-bd b{color:#D70015}
.root.light .falert .fa-bd small{color:rgba(60,60,67,.7)}
.root.light .falert .fa-cmt{background:rgba(0,0,0,.05);border-color:rgba(215,0,21,.2);color:rgba(0,0,0,.88)}
.root.light .falert{background:rgba(215,0,21,.07);border-color:rgba(215,0,21,.3)}
.root.light .fr-chip.on{color:#7a5a35;background:rgba(169,127,84,.14);border-color:rgba(169,127,84,.5)}
.root.light .fr-chip{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.12);color:rgba(0,0,0,.85)}
.root.light .gi .gh b{color:rgba(60,60,67,.8)}
.root.light .gi .gh em{color:#111}
.root.light .gi{background:rgba(0,0,0,.045)}
.root.light .haz-txt{color:#8f1218}
.root.light .hazbar{background:#fbe3df;border-bottom-color:rgba(215,0,21,.4)}
.root.light .hero.ok{border-color:rgba(36,138,61,.3);background:linear-gradient(180deg,rgba(36,138,61,.08),rgba(36,138,61,.02))}
.root.light .hero.warn{border-color:rgba(201,148,0,.32);background:linear-gradient(180deg,rgba(201,148,0,.08),rgba(201,148,0,.02))}
.root.light .hero{border-color:rgba(215,0,21,.25);background:linear-gradient(180deg,rgba(215,0,21,.07),rgba(215,0,21,.02))}
.root.light .hint{color:rgba(60,60,67,.7)}
.root.light .hread{background:rgba(255,255,255,.97);border-color:rgba(169,127,84,.5);color:#111}
.root.light .h{color:rgba(60,60,67,.7)}
.root.light .ib:hover{background:rgba(0,0,0,.07);color:rgba(0,0,0,.9)}
.root.light .ib{color:rgba(60,60,67,.6)}
.root.light .l1 b{color:rgba(0,0,0,.9)}
.root.light .lb,.root.light .frr-h b{color:#111}
.root.light .legend{color:rgba(60,60,67,.75)}
.root.light .mv-box p{color:rgba(60,60,67,.8)}
.root.light .mv-box small{color:rgba(88,42,38,.7)}
.root.light .mv-box>b{color:#b3261e}
.root.light .panel{background:rgba(252,252,253,.96);box-shadow:0 24px 60px -18px rgba(0,0,0,.25),0 10px 24px -8px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.7)}
.root.light .pr-h b{color:#111}
.root.light .pr-r{color:rgba(60,60,67,.8)}
.root.light .prof-seg button.a{color:#111;background:rgba(255,255,255,.85)}
.root.light .prof-seg button:hover{color:#111}
.root.light .prof-seg button{color:rgba(60,60,67,.7)}
.root.light .prof-seg{background:rgba(116,116,128,.16)}
.root.light .pr{background:rgba(0,0,0,.045)}
.root.light .rfoot b{color:rgba(0,0,0,.85)}
.root.light .rfoot{color:rgba(60,60,67,.75);border-top-color:rgba(0,0,0,.14)}
.root.light .rl.fail .stt{color:#D70015}
.root.light .rl.fail{border-color:rgba(215,0,21,.3);background:rgba(215,0,21,.05)}
.root.light .rl.warn .stt{color:#C99400}
.root.light .rl.warn{border-color:rgba(201,148,0,.3);background:rgba(201,148,0,.05)}
.root.light .rl{background:rgba(255,255,255,.6);border-color:rgba(0,0,0,.07)}
.root.light .sensor.em4 button.a{color:#0e1512}
.root.light .si b{color:#111}
.root.light .si small{color:rgba(60,60,67,.72)}
.root.light .sk{background:linear-gradient(100deg,rgba(0,0,0,.05) 30%,rgba(0,0,0,.10) 50%,rgba(0,0,0,.05) 70%);background-size:200% 100%}
.root.light .snum,.root.light .nmb{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.14);color:#111}
.root.light .strip .ico{color:#7a5a35}
.root.light .strip{background:rgba(169,127,84,.10);border-color:rgba(169,127,84,.35);color:#7a5a35}
.root.light .stt{color:rgba(60,60,67,.8)}
.root.light .sw.on{color:#248A3D;border-color:rgba(36,138,61,.5)}
.root.light .sw{color:rgba(0,0,0,.85);background:rgba(0,0,0,.045);border-color:rgba(0,0,0,.12)}
.root.light .tab,.root.light .sensor button,.root.light .seg button{color:rgba(60,60,67,.7)}
.root.light .tab.a,.root.light .sensor button.a,.root.light .seg button.a{color:#111;background:rgba(255,255,255,.85)}
.root.light .tabs,.root.light .sensor,.root.light .seg{background:rgba(116,116,128,.16)}
.root.light .tag.ok{color:#248A3D}
.root.light .tag.warn{color:#C99400}
.root.light .tag{color:#D70015}
.root.light .thrl{background:rgba(255,255,255,.94)}
.root.light .ticks{color:rgba(60,60,67,.75)}
.root.light .toast{background:rgba(252,252,253,.97);color:#111;border-color:rgba(0,0,0,.14);box-shadow:0 10px 28px rgba(0,0,0,.18)}
.root.light .ttl b{color:#111}
.root.light .ttl small.offmod{color:#D70015}
.root.light .ttl small{color:rgba(60,60,67,.7)}
.root.light .txt{background:rgba(255,255,255,.8);color:#111;border-color:rgba(0,0,0,.16)}
.root.light .vc{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.12);color:rgba(0,0,0,.85)}
.root.light .vs u{color:#8a6a45}
.root.light .vs{color:rgba(60,60,67,.8)}
.root.light .orb{background:rgba(252,252,253,.97);box-shadow:0 12px 32px -10px rgba(0,0,0,.26),0 2px 6px rgba(0,0,0,.12);--f-ok:#248A3D;--f-warn:#C99400;--f-fail:#D70015}
.root.light .orb-prog{background:rgba(0,0,0,.08)}
.root.light .orb-dot{border-color:#fcfcfd}
</style>
<div class="root">
<div class="orb" id="orb" role="button" tabindex="0" aria-label="Open Aura Scanner" title="Open Aura Scanner"><span class="orb-glyph">${ic('aura',18)}</span><span class="orb-info" id="orbInfo"><b class="oi-s">Aura Scanner</b></span><span class="orb-dot" id="orbDot"></span><span class="orb-prog"><i id="orbFill"></i></span></div>
<section class="panel" id="panel">
<div class="hazbar" id="hazBar"><div class="haz-move"></div><span class="haz-txt">${ic('alert',12)}NOT A SELLCLUMPING TASK · SKIP FLOW OFF</span></div>
<header class="hd" id="hd">
<div class="brand">${ic('aura',17)}</div>
<div class="ttl"><b>Aura Scanner</b><small><i class="dot"></i><span id="sub">No task open</span></small></div>
<div class="prof-seg" id="profSeg" title="Which math runs: SC3 (calibrated) or Urban (raw)">
<button data-profile="sc3">SC3</button>
<button data-profile="urban">Urban</button>
</div>
<button class="ib" id="btnNav" title="Show tabs and options" aria-label="Show tabs and options">${ic('sliders',15)}</button>
<button class="ib" id="btnTheme" title="Light / dark skin" aria-label="Toggle light skin">${ic('sun',14)}</button>
<button class="ib min-btn" id="btnMin" title="Minimize" aria-label="Minimize the panel">${ic('min',15)}</button>
<button class="ib" id="btnHide" title="Hide">${ic('x',14)}</button>
</header>
<div class="ctrl" id="ctrlBar">
<div class="tabs" id="tabs">
<button class="tab" data-tab="main">Main</button>
<button class="tab" data-tab="settings">Settings</button>
</div>
<i class="csep"></i>
<div class="sensor" id="sensorSeg" title="Sensor source (Alt+M)">${ic('target',12)}
<button data-sensor="default">Default</button>
<button data-sensor="em4">EM4</button>
</div>
</div>
<div class="strip none" id="strip"><span class="ico">${ic('link',14)}</span><div class="si"><b id="stT">Max-frame link</b><small id="stS">Open a task</small></div><button id="stBtn" title="Send to Aura (Alt+A)">${ic('copy',13)}<span>Send to Aura</span></button></div>
<div class="body">
<div class="modveil" id="modVeil"><div class="mv-box">
<div class="mv-ico">${ic('alert',44)}</div>
<b>Not a SellClumping task</b>
<small id="mvSub"></small>
<p>The skip flow is off — skip tracking and auto-track stay disabled on this task. Review it normally, or move on to a SellClumping task.</p>
<button class="sw" id="mvDismiss">View scan anyway</button>
</div></div>
<div class="tab-pane a" data-pane="main"><div id="teleRes"><div class="empty"><div class="ring">${ic('activity',24)}</div>Open a task and tap <b>Start Scan</b> to check for movement issues.</div></div></div>
<div class="tab-pane" data-pane="settings" id="settingsPane">
<div class="acc" data-acc="limits"><div class="acc-hd">${ic('target',14)}<span>Profiles &amp; limits</span>${ic('chevron',14)}</div><div class="acc-bd">
<div class="pr"><div class="pr-h"><b>SC3</b><span class="lock">${ic('check',11)}live math</span></div>
<div class="pr-r"><span>Vertical shift</span><span><i class="snum">30 cm</i>fail · <i class="snum">6 cm</i>warn</span></div>
<div class="pr-r"><span>Horizontal jump</span><span><i class="snum">25 cm</i>fail</span></div>
<div class="pr-r"><span>Sensor roll</span><span><i class="snum">15 cm</i>fail</span></div>
<div class="pr-r"><span>AV-Jumping (ego pose)</span><span><i class="snum">30 cm</i>fail · <i class="snum">2.5 cm</i>warn</span></div></div>
<div class="pr"><div class="pr-h"><b>Urban</b><span class="prop">${ic('pen',11)}editable</span></div>
<div class="pr-r"><span>Vertical shift</span><span><input class="nmb" id="uVf" type="number" min="0.5" step="0.5">cm fail · <input class="nmb" id="uVw" type="number" min="0" step="0.5">cm warn</span></div>
<div class="pr-r"><span>Horizontal jump</span><span><input class="nmb" id="uHf" type="number" min="0.5" step="0.5">cm fail</span></div>
<div class="pr-r"><span>Sensor roll</span><span><input class="nmb" id="uRf" type="number" min="1" step="0.5">cm fail</span></div>
<div class="pr-r"><span>AV-Jumping (ego pose)</span><span><input class="nmb" id="uAVf" type="number" min="0.5" step="0.5">cm fail · <input class="nmb" id="uAVw" type="number" min="0" step="0.5">cm warn</span></div></div>
</div></div>
<div class="acc" data-acc="frames"><div class="acc-hd">${ic('alert',14)}<span>Frame rules &amp; skip alert</span><span class="fr-count ok" id="frCount"></span>${ic('chevron',14)}</div><div class="acc-bd">
<div class="hint">A task with fewer frames than a rule's minimum gets a red skip banner with the ready comment. One queue per rule — paste it from the task URL, e.g. full_scene_urban_labeling_v4__full_scene_urban_3d_v4_em4@0.0.1; a rule applies when the task's queue contains it. Without a match the closest normal count decides.</div>
<div id="frRules"></div>
<div class="pr-r"><span>Auto-track under-frame tasks</span><span class="fr-t"><button class="sw" id="autoTrack" title="Log an under-frame SellClumping task the moment it is opened, with the picked reason">Off</button></span></div>
<div class="pr-r"><span>Skip tracker</span><span class="fr-t"><i class="snum" id="skipCount">0 tasks</i><button class="sw" id="copySkipLog">${ic('copy',12)} Copy list</button><button class="sw" id="clearSkipLog">${ic('x',12)} Clear</button></span></div>
<div class="eod" id="eodNote" style="display:none"></div>
</div></div>
<div class="acc" data-acc="source"><div class="acc-hd">${ic('target',14)}<span>Sensor source</span>${ic('chevron',14)}</div><div class="acc-bd">
<div class="pr-r"><span>Default</span><span>every lidar</span></div>
<div class="pr-r"><span>EM4</span><span>lidar_main_front only</span></div>
<div class="hint">Switch on the tab bar or with Alt+M. EM4 is offered only when the task has that sensor.</div>
</div></div>
<div class="acc" data-acc="graphs"><div class="acc-hd">${ic('activity',14)}<span>Graphs</span>${ic('chevron',14)}</div><div class="acc-bd">
<div class="pr-r"><span>Show graphs when the panel is wider than</span><span><input class="nmb" id="gWide" type="number" min="440" max="680" step="10"> px</span></div>
<div class="pr-r"><span>Big 2 × 2 graphs from</span><span><input class="nmb" id="gEdge" type="number" min="700" max="960" step="10"> px</span></div>
<div class="hint">Wider than the first number the graphs column opens next to the reasons; from the second they sit in a 2 × 2 grid. The size presets keep their tiers at every setting.</div>
</div></div>
<div class="acc" data-acc="size"><div class="acc-hd">${ic('scan',14)}<span>Panel size</span>${ic('chevron',14)}</div><div class="acc-bd">
<div class="sec"><div class="lb"><span>Quick size</span></div><div class="seg" data-k="preset"><button data-v="380">Compact</button><button data-v="420">Standard</button><button data-v="680">Wide</button><button data-v="960">Max</button></div></div>
${sl('width','Width',380,960,10,420,'px')}${sl('scale','Scale',50,125,1,100,'%')}
<button class="sw" id="rstPanel">${ic('reset',12)} Reset panel size</button>
</div></div>
<div class="acc" id="tplAcc"></div>
<div class="acc" data-acc="link"><div class="acc-hd">${ic('link',14)}<span>Aura link</span>${ic('chevron',14)}</div><div class="acc-bd">
<button class="sw" id="acTgl"></button>
<button class="sw" id="boxTgl"></button>
<button class="sw" id="skinTgl"></button>
<button class="sw" id="acTest">${ic('copy',12)} Test copy (Alt+A)</button>
<div class="hint">Sends only the task you are on: task link, ID, queue, frame count, mode, result, shift values, skip reason, skip comment and time. No logins or personal data.</div>
<button class="sw" id="acReset">${ic('reset',12)} Clear saved scans</button>
</div></div>
</div>
</div>
<div id="dock" style="display:none"></div>
<div class="footer"><button class="open-g" id="openGraphs" title="Opens the graphs by widening the panel — dragging the corner grip does the same">${ic('activity',15)}Graphs${ic('chevron',13)}</button><button class="big-scan" id="scan">${ic('scan',18)}<span class="bs-lab">Start Scan</span><span class="bs-pct"></span><i class="bs-track"><i class="bs-fill"></i></i></button></div>
<div class="toasts" id="toasts"></div>
<div class="resize" id="resize" title="Drag to resize — wider panels show the graphs">${ic('grip',14)}</div>
</section>
</div>`;
document.body.appendChild(host);
const panel=$('#panel'),orb=$('#orb'),profSeg=$('#profSeg'),sensorSeg=$('#sensorSeg');

/* ===== Reason templates (Settings) — rebuilt on profile / sensor flip =====
   Every profile × sensor pair owns its own triplet of templates. SC3 keeps the
   live keys (tplV_av / tplV_em4 / ...), so templates saved by the current
   panel carry over untouched; urban adds tplV_uav / tplV_uem4 / ...          */
function tplMeta(){
  const em4=S.mode==='em4';
  if(S.profile!=='urban')return{keys:em4?{v:'tplV_em4',h:'tplH_em4',r:'tplR_em4'}:{v:'tplV_av',h:'tplH_av',r:'tplR_av'},dfts:em4?TD_EM4:TD_AV,label:(em4?'EM4 (calibrated)':'Default (all lidars)')};
  return{keys:em4?{v:'tplV_uem4',h:'tplH_uem4',r:'tplR_uem4'}:{v:'tplV_uav',h:'tplH_uav',r:'tplR_uav'},dfts:em4?TD_UEM4:TD_UAV,label:'Urban · '+(em4?'EM4 (raw)':'Default (all lidars, raw)')};
}
function buildTemplatesAcc(){
  const m=tplMeta();
  $('#tplAcc').innerHTML=`<div class="acc-hd">${ic('pen',14)}<span>Reason templates</span>${ic('chevron',14)}</div><div class="acc-bd">
<div class="hint">Editing <b>${m.label}</b> templates · {r} = frame range, e.g. 47-100.</div>
<div class="sec"><div class="lb"><span>Vertical</span></div><textarea class="tpl" id="tV">${esc(S[m.keys.v])}</textarea></div>
<div class="sec"><div class="lb"><span>Horizontal</span></div><textarea class="tpl" id="tH">${esc(S[m.keys.h])}</textarea></div>
<div class="sec"><div class="lb"><span>Rolling</span></div><textarea class="tpl" id="tR">${esc(S[m.keys.r])}</textarea></div>
<button class="sw" id="rstTpl">${ic('reset',12)} Reset ${m.label} templates</button></div>`;
  [['tV',m.keys.v],['tH',m.keys.h],['tR',m.keys.r]].forEach(p=>{
    const ta=$('#'+p[0]);
    ['keydown','keyup','keypress'].forEach(ev=>ta.addEventListener(ev,e=>e.stopPropagation()));
    ta.addEventListener('input',()=>{S[p[1]]=ta.value;persist();refreshReason();});
  });
  $('#rstTpl').onclick=()=>{
    Object.assign(S,m.dfts);
    persist();
    buildTemplatesAcc();
    refreshReason();
    toast('Reset '+m.label+' templates');
  };
}
buildTemplatesAcc();

/* ===== Utilities ===== */
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(msg,bad,act){const t=document.createElement('div');t.className='toast'+(bad?' bad':'')+(act?' act':'');t.innerHTML=(bad?ic('alert',15):ic('check',15))+'<span>'+msg+'</span>';if(act){const b=document.createElement('button');b.type='button';b.textContent=act.label;b.onclick=()=>{act.fn();if(t.parentNode)t.remove();};t.appendChild(b);}const box=$('#toasts');while(box.children.length>=2)box.firstElementChild.remove();box.appendChild(t);setTimeout(()=>{if(t.parentNode)t.remove();},bad?4000:act?5000:2400);}
function markSeg(row,test){if(!row)return;$$('button',row).forEach(b=>b.classList.toggle('a',test(b)));}
function countUp(el,to,ms){const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/ms);el.textContent=Math.round(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step);};requestAnimationFrame(step);}

/* ===== Panel / Tab helpers ===== */
const RG=[['width','width','px'],['scale','panelScale','%']];
/* width tiers (the approved v5 sizes): standard keeps the compact panel,
   wide opens the graphs column, edge gives the 2x2 grid. The two thresholds
   are editable in Settings (clamped so every preset keeps its tier).       */
const MIN_W=380,MAX_W=960;
const tierOf=w=>w>=(+S.edgeAt||860)?'edge':w>=(+S.wideAt||620)?'wide':'standard';
/* the Graphs button opens at a width safely inside the wide tier */
const openW=()=>Math.min(960,Math.max(700,(+S.wideAt||620)+80));
/* bumped on every width/tier change: the timeline and graph hover caches
   re-read their rects on the NEXT move (never per move), so the cursor
   mapping stays in sync while the panel is being resized                   */
let rectEpoch=0;
function applyWidth(w){
  panel.dataset.tier=tierOf(w);
  rectEpoch++;
  const open=$('#openGraphs');
  if(open)open.style.display=(tierOf(w)==='standard'&&S.activeTab==='main')?'flex':'none';
  requestAnimationFrame(()=>{const r=host.getBoundingClientRect();if(!S.min&&r.width&&r.right>window.innerWidth-8)place(window.innerWidth-r.width-8,r.top);syncZoneRows();});
}
function applyPanelSize(){const scale=(+S.panelScale||100)/100;if(!S.min){host.style.transform='scale('+scale+')';host.style.transformOrigin='top left';panel.style.width=S.width+'px';}applyWidth(+S.width);}
function applyTab(){$('#strip').classList.toggle('off',S.activeTab!=='main');$$('.tab-pane').forEach(p=>p.classList.toggle('a',p.dataset.pane===S.activeTab));$$('.tab').forEach(t=>t.classList.toggle('a',t.dataset.tab===S.activeTab));syncModalityUI();renderDock();applyWidth(+S.width);}
function syncPanelUI(){RG.forEach(r=>{$('#r-'+r[0]).value=S[r[1]];$('#v-'+r[0]).textContent=S[r[1]]+' '+r[2];});markSeg($('[data-k="preset"]'),b=>+b.dataset.v===+S.width);}
/* profile segment (header) + sensor switch (tab bar) + EM4 availability */
function applyModeUI(){
  orb.classList.toggle('em4',S.mode==='em4');
  sensorSeg.classList.toggle('em4',S.mode==='em4');
  if(S.min)syncOrb();
  $$('#profSeg button').forEach(b=>b.classList.toggle('a',b.dataset.profile===S.profile));
  $$('#sensorSeg button').forEach(b=>b.classList.toggle('a',b.dataset.sensor===S.mode));
}
function ui(){syncPanelUI();applyPanelSize();applyTab();applyModeUI();}
/* One width change, everywhere: the slider, presets, the Graphs button and the
   corner grip all go through here.
   live = during a drag or a slider sweep: the width is applied once per frame
   (no layout thrash per pointermove), nothing is persisted, and the main pane
   re-renders ONLY when the tier actually flips — so the graphs column is never
   missing mid-drag and everything else just reflows. The settle path skips
   the re-render when the tier did not change: charts and lanes are %-based,
   so a same-tier width change needs nothing beyond the CSS reflow. A tier
   flip that happens while Settings is open marks the main pane stale
   (mainDirty) so returning to Main renders the right layout.                 */
let dragRaf=0,pendingW=0;
function setWidth(w,live){
  const nw=Math.max(MIN_W,Math.min(MAX_W,Math.round(+w||S.width)));
  if(live){
    pendingW=nw;
    if(!dragRaf)dragRaf=requestAnimationFrame(()=>{
      dragRaf=0;
      const prev=panel.dataset.tier;
      S.width=pendingW;
      panel.style.width=pendingW+'px';
      applyWidth(pendingW);
      syncPanelUI();
      if(panel.dataset.tier!==prev&&S.tele){if(S.activeTab==='main')renderTelemetry(S.tele);else mainDirty=true;}
    });
    return;
  }
  const prev=panel.dataset.tier;
  S.width=nw;
  applyPanelSize();syncPanelUI();persist();
  if(panel.dataset.tier!==prev&&S.tele){if(S.activeTab==='main')renderTelemetry(S.tele);else mainDirty=true;}
}


/* ============================================================
   POSE EXTRACTION
   - Lidar sensors: each lidar's transforms.chassis.cruise_frame
   - Ego pose: frame.pose.position (for the AV-Jumping card only)
   ============================================================ */

function pickLidarName(frame){
  if(!frame||typeof frame!=='object')return null;
  const L=frame.lidars;if(!L||typeof L!=='object')return null;
  const names=Object.keys(L);if(!names.length)return null;
  if(names.indexOf('lidar_main_front')>=0)return'lidar_main_front';
  names.sort((a,b)=>a.length-b.length||(a<b?-1:a>b?1:0));
  return names[0];
}
function getLidarTF(frame){
  if(!frame||typeof frame!=='object')return null;
  const name=pickLidarName(frame);if(!name)return null;
  const node=frame.lidars&&frame.lidars[name];
  const t=node&&node.transforms&&node.transforms.chassis&&node.transforms.chassis.cruise_frame;
  if(!t)return null;
  return{t:t,name:name};
}
function getLidarPos(frame){
  const L=getLidarTF(frame);
  if(L&&L.t.translation){const p=L.t.translation;return{x:+p.x||0,y:+p.y||0,z:+p.z||0};}
  return null;
}
function getLidarQuat(frame){
  const L=getLidarTF(frame);
  if(L&&L.t.rotation){const q=L.t.rotation;return{x:+q.x||0,y:+q.y||0,z:+q.z||0,w:+q.w||1};}
  return null;
}
/* Per-sensor pose by name (for multi-sensor Default mode) */
function getSensorPose(frame,name){
  if(!frame||!frame.lidars||!frame.lidars[name])return null;
  const node=frame.lidars[name];
  const t=node&&node.transforms&&node.transforms.chassis&&node.transforms.chassis.cruise_frame;
  if(!t||!t.translation||!t.rotation)return null;
  return{
    pos:{x:+t.translation.x||0,y:+t.translation.y||0,z:+t.translation.z||0},
    quat:{x:+t.rotation.x||0,y:+t.rotation.y||0,z:+t.rotation.z||0,w:+t.rotation.w||1}
  };
}
/* Ego pose (for the AV-Jumping card only) */
function getEgoPos(frame){
  if(!frame)return null;
  const p=frame.pose&&frame.pose.position||frame.position||frame.ego_pose&&frame.ego_pose.position||frame.pose;
  if(!p)return null;
  if(Array.isArray(p)&&p.length>=3&&p.length!==16)return{x:parseFloat(p[0])||0,y:parseFloat(p[1])||0,z:parseFloat(p[2])||0};
  if(Array.isArray(p)&&p.length===16)return{x:parseFloat(p[12])||0,y:parseFloat(p[13])||0,z:parseFloat(p[14])||0};
  if(typeof p==='object'){
    const x=p.x!=null?p.x:p.X!=null?p.X:p[0];
    const y=p.y!=null?p.y:p.Y!=null?p.Y:p[1];
    const z=p.z!=null?p.z:p.Z!=null?p.Z:p[2];
    return{x:parseFloat(x)||0,y:parseFloat(y)||0,z:parseFloat(z)||0};
  }
  return null;
}
function calcRollDeg(q){if(!q)return 0;const sinr=2.0*(q.w*q.x+q.y*q.z),cosr=1.0-2.0*(q.x*q.x+q.y*q.y);return Math.atan2(sinr,cosr)*(180/Math.PI);}

/* ============================================================
   ANALYZERS — parametrized by the active profile:
     scale = 25/70 on SC3 (the live math, unchanged), 1 on Urban (raw)
     L = the profile limits (SC3: 30/6, 25, 8.6° — Urban: editable)
   Default = multi-sensor MAX across every lidar in the frame.
   EM4     = lidar_main_front only.
   AV-Jump = ego-pose vertical only (switch-independent reference card).
   Roll is NEVER scaled (angular, not translational).
   ============================================================ */

/* EM4: single-sensor lidar_main_front, scaled */
function analyzeLidar(frames,scale,mode,L){
  const keys=Object.keys(frames).sort((a,b)=>a.length-b.length||(a<b?-1:a>b?1:0));
  let mV=0,mVF=1,mH=0,mHF=1,mR=0,mRF=1,lastStep=null;
  const valsV=[],valsH=[],valsR=[],flags=[];
  let prevPos=null,prevQuat=null;
  for(let i=0;i<keys.length;i++){
    const fr=frames[keys[i]];
    const cur=getLidarPos(fr);
    if(!cur){prevPos=null;prevQuat=null;lastStep=null;continue;}
    const curQ=getLidarQuat(fr);
    if(prevPos){
      const frameIdx=i+1;
      const dz=Math.abs(cur.z-prevPos.z)*100*scale;
      valsV.push({frame:frameIdx,val:dz});
      if(dz>mV){mV=dz;mVF=frameIdx;}
      if(dz>=L.V.fail)flags.push({frame:frameIdx,metric:'vertical',value:dz,severity:'fail'});
      else if(dz>=L.V.warn)flags.push({frame:frameIdx,metric:'vertical',value:dz,severity:'warn'});
      const step=Math.hypot(cur.x-prevPos.x,cur.y-prevPos.y)*scale;
      if(lastStep!==null){
        const dh=Math.abs(step-lastStep)*100;
        valsH.push({frame:frameIdx,val:dh});
        if(dh>mH){mH=dh;mHF=frameIdx;}
        if(dh>=L.H.fail)flags.push({frame:frameIdx,metric:'horizontal',value:dh,severity:'fail'});
      }
      lastStep=step;
      if(prevQuat&&curQ){
        let dr=Math.abs(calcRollDeg(curQ)-calcRollDeg(prevQuat));
        if(dr>180)dr=360-dr;
        valsR.push({frame:frameIdx,val:dr});
        if(dr>mR){mR=dr;mRF=frameIdx;}
        if(dr>=L.R.fail)flags.push({frame:frameIdx,metric:'roll',value:dr,severity:'fail'});
      }
    }
    prevPos=cur;prevQuat=curQ;
  }
  return{n:keys.length,vCm:mV,vF:mVF,hCm:mH,hF:mHF,rDeg:mR,rF:mRF,valsV,valsH,valsR,flags,mode,scale};
}

/* Default: multi-sensor MAX. For each frame transition, find every lidar
   present in BOTH frames, compute per-sensor V/H/Roll deltas, and keep
   the worst (max) across sensors. Scaled like the active profile
   (SC3 keeps the live × 25/70) — same calibration as EM4 mode, different source.
   Per-sensor lastStep state is tracked so horizontal works correctly;
   state resets when a sensor goes missing.                              */
function analyzeDefault(frames,scale,L){
  const keys=Object.keys(frames).sort((a,b)=>a.length-b.length||(a<b?-1:a>b?1:0));
  let mV=0,mVF=1,mH=0,mHF=1,mR=0,mRF=1;
  const valsV=[],valsH=[],valsR=[],flags=[];
  const st={}; /* name -> {prevPos, prevQuat, lastStep} or null */
  for(let i=0;i<keys.length;i++){
    const frame=frames[keys[i]];
    const lidarNames=(frame&&frame.lidars)?Object.keys(frame.lidars):[];
    /* reset state for sensors absent from this frame */
    for(const name in st){if(lidarNames.indexOf(name)<0)st[name]=null;}
    let fMaxDz=0,fMaxDh=0,fMaxDr=0;
    let hasV=false,hasH=false,hasR=false;
    for(const name of lidarNames){
      const cur=getSensorPose(frame,name);
      if(!cur)continue;
      const ps=st[name];
      if(ps&&ps.prevPos){
        hasV=true;
        const dz=Math.abs(cur.pos.z-ps.prevPos.z)*100*scale;
        if(dz>fMaxDz)fMaxDz=dz;
        const step=Math.hypot(cur.pos.x-ps.prevPos.x,cur.pos.y-ps.prevPos.y);
        if(ps.lastStep!=null){
          hasH=true;
          const dh=Math.abs(step-ps.lastStep)*100*scale;
          if(dh>fMaxDh)fMaxDh=dh;
        }
        hasR=true;
        let dr=Math.abs(calcRollDeg(cur.quat)-calcRollDeg(ps.prevQuat));
        if(dr>180)dr=360-dr;
        if(dr>fMaxDr)fMaxDr=dr;
        st[name]={prevPos:cur.pos,prevQuat:cur.quat,lastStep:step};
      }else{
        st[name]={prevPos:cur.pos,prevQuat:cur.quat,lastStep:null};
      }
    }
    if(i===0)continue;
    const frameIdx=i+1;
    if(hasV){
      valsV.push({frame:frameIdx,val:fMaxDz});
      if(fMaxDz>mV){mV=fMaxDz;mVF=frameIdx;}
      if(fMaxDz>=L.V.fail)flags.push({frame:frameIdx,metric:'vertical',value:fMaxDz,severity:'fail'});
      else if(fMaxDz>=L.V.warn)flags.push({frame:frameIdx,metric:'vertical',value:fMaxDz,severity:'warn'});
    }
    if(hasH){
      valsH.push({frame:frameIdx,val:fMaxDh});
      if(fMaxDh>mH){mH=fMaxDh;mHF=frameIdx;}
      if(fMaxDh>=L.H.fail)flags.push({frame:frameIdx,metric:'horizontal',value:fMaxDh,severity:'fail'});
    }
    if(hasR){
      valsR.push({frame:frameIdx,val:fMaxDr});
      if(fMaxDr>mR){mR=fMaxDr;mRF=frameIdx;}
      if(fMaxDr>=L.R.fail)flags.push({frame:frameIdx,metric:'roll',value:fMaxDr,severity:'fail'});
    }
  }
  return{n:keys.length,vCm:mV,vF:mVF,hCm:mH,hF:mHF,rDeg:mR,rF:mRF,valsV,valsH,valsR,flags,mode:'default',scale:scale};
}

/* AV-Jumping: ego-pose vertical only. Mode-independent reference card. */
function analyzeAVJumping(frames){
  const keys=Object.keys(frames).sort((a,b)=>a.length-b.length||(a<b?-1:a>b?1:0));
  let mV=0,mVF=1;
  const valsV=[];
  let prevPos=null;
  for(let i=0;i<keys.length;i++){
    const pos=getEgoPos(frames[keys[i]]);
    if(!pos){prevPos=null;continue;}
    if(prevPos){
      const frameIdx=i+1;
      const dz=Math.abs(pos.z-prevPos.z)*100;
      valsV.push({frame:frameIdx,val:dz});
      if(dz>mV){mV=dz;mVF=frameIdx;}
    }
    prevPos=pos;
  }
  return{n:keys.length,vCm:mV,vF:mVF,valsV};
}

/* Sideways shift: how far the lidar steps left or right of the car's own path.
   Path direction comes from 5 frames either side, so normal curves stay small. */
function analyzeSideways(frames,mode,scale,sfail){
  const keys=Object.keys(frames).sort((a,b)=>a.length-b.length||(a<b?-1:a>b?1:0));
  const names={};
  if(mode==='em4'){names.main=keys.map(k=>{const n=pickLidarName(frames[k]);return n?getSensorPose(frames[k],n):null;});}
  else{keys.forEach(k=>{const L=frames[k]&&frames[k].lidars;if(L)Object.keys(L).forEach(n=>{names[n]=null;});});Object.keys(names).forEach(n=>{names[n]=keys.map(k=>getSensorPose(frames[k],n));});}
  const best=[];
  Object.keys(names).forEach(n=>{
    const P=names[n].map(x=>x?x.pos:null);
    for(let i=2;i<P.length;i++){
      const a=P[i-2],b=P[i-1],c=P[i];
      if(!a||!b||!c)continue;
      let lo=i,hi=i;
      while(lo>0&&i-lo<5&&P[lo-1])lo--;
      while(hi<P.length-1&&hi-i<5&&P[hi+1])hi++;
      const dx=P[hi].x-P[lo].x,dy=P[hi].y-P[lo].y,len=Math.hypot(dx,dy);
      if(len<1)continue;
      const v=Math.abs(dx*(c.y-2*b.y+a.y)-dy*(c.x-2*b.x+a.x))/len*100*scale;
      if(best[i]==null||v>best[i])best[i]=v;
    }
  });
  const vals=[],flags=[];
  let max=0,maxF=1;
  best.forEach((v,i)=>{
    if(v==null)return;
    vals.push({frame:i+1,val:v});
    if(v>max){max=v;maxF=i+1;}
    if(v>sfail)flags.push({frame:i+1,metric:'lateral',value:v,severity:'fail'});
  });
  return{cm:max,frame:maxF,vals:vals,flags:flags};
}

function analyzeTelemetry(frames){
  const L=LIMS(),sc=SCALE();
  const d=S.mode==='em4'
    ? analyzeLidar(frames,sc,'em4',L)
    : analyzeDefault(frames,sc,L);
  const l=analyzeSideways(frames,S.mode,sc,L.S.fail);
  d.latCm=l.cm;d.latF=l.frame;d.valsL=l.vals;d.flags=(d.flags||[]).concat(l.flags);
  return d;
}

/* ===== Scrubbing ===== */
function jumpToFrame(targetFrame){
  const frame=parseInt(targetFrame,10);
  if(isNaN(frame))return;
  let h=window.location.hash;
  if(h.includes('frame/'))h=h.replace(/frame\/\d+/,'frame/'+frame);
  else h+='/frame/'+frame;
  if(window.location.hash!==h){window.location.hash=h;window.dispatchEvent(new HashChangeEvent('hashchange'));}
  const ti=document.querySelector('input[type="range"], input[aria-label*="frame" i], .timeline-slider input');
  if(ti){
    const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value')&&Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    if(setter)setter.call(ti,frame);else ti.value=frame;
    ti.dispatchEvent(new Event('input',{bubbles:true}));
    ti.dispatchEvent(new Event('change',{bubbles:true}));
  }
}

/* ===== Rendering =====
   The Aura payload keeps the live rules (reasonRanges / reasonList below, used
   by makeEntry); the panel itself renders the approved v5 view, built from one
   model: v5Data().                                                            */
const rollCm=v=>v>=8.6?Math.max(15,v*15/8.6):v*15/8.6;
/* the frame the page is on (hash frame) is the cursor on the charts + lanes */
function updateScrubbingCursor(){
  if(!S.tele||!S.totalFrames)return;
  const n=Math.max(2,+S.totalFrames),f=Math.max(1,Math.min(n,+S.frame||1));
  const pct=((f-1)/(n-1))*100;
  $$('#teleRes .cc').forEach(l=>{l.style.left=pct.toFixed(2)+'%';});
  const t=$('#track');
  if(t){const m=t.querySelector('.hcursor');if(m)m.style.left='calc('+pct.toFixed(2)+'% + '+(50/n).toFixed(2)+'%)';}
}

/* ===== v5 view model =====
   Same rules the approved boards were checked with:
     limits  per profile (LIMS()); SC3 = the live numbers, untouched
     range   first flag -> last flag or the peak frame (the live reasonRanges)
     zones   same-metric fail flags with a gap of at most 1 frame
     clean   100 x (1 - distinct fail frames / frames)
   A range dragged on the timeline is kept in SEL and re-aims every reason row. */
let SEL=null;
const VLAB={V:'Vertical shift',H:'Horizontal jump',R:'Sensor roll'};
const vfmtR=rg=>!rg?'':(rg[0]===rg[1]?String(rg[0]):rg[0]+'-'+rg[1]);
const vunit=(v,dec,u)=>v.toFixed(dec)+(u==='°'?'':' ')+u;
const sevOfV=(v,lim)=>v>=lim.fail?'fail':(lim.warn!=null&&v>=lim.warn?'warn':'pass');
/* en-dash on the chips; the clipboard keeps the live "a-b" format */
const enD=v=>String(v).replace('-','–');
const vfr=(a,b)=>enD(a===b?a:a+'-'+b);
function v5Metric(vals,lim){
  const m={vals:vals,lim:lim,max:{v:0,f:1},failFlags:[],warnFlags:[],sev:'pass',range:null,rangeSev:null};
  vals.forEach(p=>{if(p[1]>m.max.v)m.max={v:p[1],f:p[0]};});
  vals.forEach(p=>{const s=sevOfV(p[1],lim);if(s==='fail')m.failFlags.push(p[0]);else if(s==='warn')m.warnFlags.push(p[0]);});
  m.sev=m.failFlags.length?'fail':(m.warnFlags.length?'warn':'pass');
  return m;
}
/* live reasonRanges(): start = first flag, end = last flag or the peak frame */
function v5Range(m,sev,n){
  const fr=(sev==='fail'?m.failFlags:m.warnFlags).slice().sort((a,b)=>a-b);
  if(!fr.length)return null;
  const start=fr[0],last=fr[fr.length-1],peak=m.max.f>1?m.max.f:last;
  return[start,Math.min(n,Math.max(last,peak,start))];
}
const u2cm=deg=>Math.round(deg*15/8.6*100)/100;
function v5Data(){
  const d=S.tele;
  if(!d||!d.valsV||!d.valsV.length)return null;
  const L=LIMS(),n=Math.max(2,d.n);
  const pr=a=>(a||[]).map(p=>[p.frame,p.val]);
  const M={V:v5Metric(pr(d.valsV),L.V),H:v5Metric(pr(d.valsH),L.H),R:v5Metric((d.valsR||[]).map(p=>[p.frame,p.val*15/8.6]),{warn:null,fail:u2cm(L.R.fail),unit:'cm'}),S:v5Metric(pr(d.valsL),L.S)};
  /* live: sideways ("lateral") flags join the horizontal reason */
  M.S.failFlags.forEach(f=>M.H.failFlags.push(f));
  M.H.failFlags.sort((a,b)=>a-b);
  if(M.S.sev==='fail'&&M.H.sev!=='fail')M.H.sev='fail';
  ['V','H','R'].forEach(k=>{
    M[k].range=v5Range(M[k],'fail',n);M[k].rangeSev=M[k].range?'fail':null;
    if(!M[k].range){M[k].range=v5Range(M[k],'warn',n);M[k].rangeSev=M[k].range?'warn':null;}
  });
  /* live getDefectZones(): same metric, gap <= 1 frame */
  const valAt=(vals,f)=>{const p=vals.find(x=>x[0]===f);return p?p[1]:0;};
  const zones=[];
  ['V','H','R'].forEach(k=>{let cz=null;M[k].failFlags.forEach(f=>{
    if(cz&&f<=cz.b+1){cz.b=f;cz.max=Math.max(cz.max,valAt(M[k].vals,f));}
    else{if(cz)zones.push(cz);cz={m:k,a:f,b:f,max:valAt(M[k].vals,f)};}
  });if(cz)zones.push(cz);});
  const failFrames=new Set();
  ['V','H','R'].forEach(k=>M[k].failFlags.forEach(f=>failFrames.add(f)));
  const bad=['V','H','R'].some(k=>M[k].sev==='fail'),warns=!bad&&['V','H','R'].some(k=>M[k].sev==='warn');
  return{n:n,profile:S.profile,limits:L,M:M,zones:zones,
    av:(S.avJump&&S.avJump.valsV&&S.avJump.valsV.length)?v5Metric(pr(S.avJump.valsV),L.AV):null,
    bad:bad,warns:warns,clean:Math.round(100*(1-failFrames.size/Math.max(1,n)))};
}
/* what one reason row shows and copies. aim = [a,b] dragged on the timeline,
   else null. A flagged row uses its own range; a clean row is a live fallback
   aimed at the selection, else at its peak frame — never disabled.           */
function v5Row(VD,k,aim){
  const m=VD.M[k],lim=m.lim,flagged=!!m.range;
  const range=aim?aim.slice():(m.range||[m.max.f,m.max.f]);
  const mk=k==='V'?'vertical':k==='H'?'horizontal':'roll';
  const txt=String(S[TPL_KEY[S.profile][S.mode][mk]]).replace(/\{r\}/g,function(){return vfmtR(range);});
  return{k:k,label:VLAB[k],sev:m.sev,unit:lim.unit,v:m.max.v,vf:m.max.f,peak:m.max.f,range:range,sel:!!aim,flagged:flagged&&!aim,fallback:!flagged,text:txt,frames:vfmtR(range),value:vunit(m.max.v,2,lim.unit),
    state:m.sev==='fail'?'over the '+lim.fail+(lim.unit==='°'?'':' ')+lim.unit+' limit':m.sev==='warn'?'above the '+lim.warn+(lim.unit==='°'?'':' ')+lim.unit+' warn line':'within the '+lim.fail+(lim.unit==='°'?'':' ')+lim.unit+' limit'};
}



/* ===== Skip reason =====
   Single range per metric: start = first flag frame, end = last flag
   frame (or the peak frame if the shift is still running at task end).
   Peak frame is fetched from the analysis itself — never a static value.
   reasonRanges(d, sev) filters by severity: 'fail' or 'warn'.            */
function reasonRanges(d,sev){
  const out={};
  const peaks={vertical:d.vF,horizontal:d.latCm>d.hCm?d.latF:d.hF,roll:d.rF};
  ['vertical','horizontal','roll'].forEach(m=>{
    const fr=(d.flags||[]).filter(f=>(f.metric===m||(m==='horizontal'&&f.metric==='lateral'))&&f.severity===sev).map(f=>f.frame).sort((a,b)=>a-b);
    if(!fr.length)return;
    const start=fr[0];
    const lastFlag=fr[fr.length-1];
    const peak=peaks[m]&&peaks[m]>1?peaks[m]:lastFlag;
    const end=Math.max(lastFlag,peak,start);
    out[m]=[[start,Math.min(d.n,end)]];
  });
  return out;
}
const fmtR=rg=>rg.map(r=>r[0]===r[1]?r[0]:r[0]+'-'+r[1]).join(', ');
/* Three-tier reason list — the card ALWAYS has copyable content:
   tier 1: fails exist    → templates + fail ranges (red)
   tier 2: warns only     → templates + warn ranges (yellow)
   tier 3: fully clean    → copyable no-issue line (green)            */
function reasonList(){
  if(!S.tele)return[];
  const d=S.tele,L=[];
  const RF=reasonRanges(d,'fail');
  ['vertical','horizontal','roll'].forEach(m=>{
    if(RF[m]){const txt=fmtR(RF[m]);L.push({m:m,sev:'fail',text:String(S[TPL_KEY[S.profile][S.mode][m]]).replace(/\{r\}/g,function(){return txt;})});}
  });
  if(L.length)return L;
  const RW=reasonRanges(d,'warn');
  ['vertical','horizontal','roll'].forEach(m=>{
    if(RW[m]){const txt=fmtR(RW[m]);L.push({m:m,sev:'warn',text:String(S[TPL_KEY[S.profile][S.mode][m]]).replace(/\{r\}/g,function(){return txt;})});}
  });
  if(L.length)return L;
  L.push({m:'clean',sev:'pass',text:'No lidar shift detected across '+d.n+' frames.'});
  return L;
}
function copyText(t,el,quiet){
  const done=()=>{if(el){el.classList.add('ok');setTimeout(()=>el.classList.remove('ok'),900);}if(!quiet)toast('Copied');};
  const fb=()=>{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done();}catch(e){toast('Copy failed',true);}a.remove();};
  try{navigator.clipboard.writeText(t).then(done,fb);}catch(e){fb();}
}
function fillBox(t){
  let ta=document.activeElement&&document.activeElement.tagName==='TEXTAREA'?document.activeElement:null;
  if(!ta){const all=[...document.querySelectorAll('textarea')].filter(x=>x.offsetParent!==null);ta=all[all.length-1]||null;}
  if(!ta){toast('No text box found. Copied instead.',true);copyText(t);return;}
  const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
  set.call(ta,t);
  ta.dispatchEvent(new Event('input',{bubbles:true}));
  ta.dispatchEvent(new Event('change',{bubbles:true}));
  toast('Filled into the reason box');
}
/* ===== v5 view (the approved boards, wired to the live data) ===== */
const VC_OK='rgba(94,203,132,',VC_WA='rgba(232,197,58,',VC_FA='rgba(238,110,102,';
const sevCol=s=>s==='fail'?'#ee8c84':s==='warn'?'#e8c53a':'#5ecb84';
/* per-metric accents for the zone annotations (chips, brackets, lane labels,
   zone list). Deliberately distinct from the ok/warn/fail state colors, which
   stay reserved for the heat cells and the severity dots.                */
const MC={V:'#7db1f5',H:'#5fd3c0',R:'#b79cf0'};
const mcTint=(c,a)=>{const h=parseInt(c.slice(1),16);return'rgba('+((h>>16)&255)+','+((h>>8)&255)+','+(h&255)+','+a+')';};
let gid=0,lastClean=null,mainDirty=false;
/* the pointer's last known position over the timeline or a graph, so a
   re-render (tier flip mid-drag, re-aim, limit edit) can re-show the readout
   without waiting for the pointer to leave and re-enter the element      */
const lastPtr={x:0,y:0,in:null};
const cursorFrame=VD=>(S.frame&&S.frame>=1&&S.frame<=VD.n)?Math.round(S.frame):VD.M.V.max.f;
/* one heat cell: colour = state, brightness = how close the value is to its
   limit. The panel is solid now (no saturation filter behind it), so the
   lane colours are baked in vivid — not washed out like on a plain dark bg */
function cellC(v,lim){
  const fail=v>=lim.fail,warn=!fail&&lim.warn!=null&&v>=lim.warn;
  if(fail)return VC_FA+(0.84+0.16*Math.min(1,v/lim.fail-1)).toFixed(2)+')';
  if(warn)return VC_WA+(0.74+0.26*Math.min(1,(v-lim.warn)/(lim.fail-lim.warn))).toFixed(2)+')';
  const t=Math.min(1,lim.warn!=null?v/lim.warn:v/lim.fail);
  return VC_OK+(0.34+0.58*t).toFixed(2)+')';
}
/* sparkline, same rules as the live chart: area + a red band behind every frame
   at or over the limit + dashed limit lines, on the live y-scale (data peak x
   1.25, at least half the limit). A limit line is drawn only where it falls
   inside that scale; when the limit sits above the scale a corner note says
   so. The "edge" tier also labels the warn line.                           */
function chartSvg(vals,lim,n,color,cursor,tier){
  if(!vals||vals.length<2)return'<span class="nodata" style="width:100%">no data</span>';
  const H=40,dMax=Math.max.apply(null,vals.map(p=>p[1]).concat([0.01])),max=Math.max(dMax*1.25,lim.fail*0.5);
  const X=f=>((f-1)/(n-1))*100,Y=v=>H-(v/max)*H;
  let d='';
  vals.forEach((p,i)=>{
    const x=X(p[0]).toFixed(2),y=Y(p[1]).toFixed(2);
    if(!i)d+='M'+x+','+y;
    else{const px=X(vals[i-1][0]),c=((px+X(p[0]))/2).toFixed(2);d+='C'+c+','+Y(vals[i-1][1]).toFixed(2)+' '+c+','+y+' '+x+','+y;}
  });
  const area=d+'L'+X(vals[vals.length-1][0]).toFixed(2)+','+H+'L'+X(vals[0][0]).toFixed(2)+','+H+'Z';
  const g='g'+(++gid),bw=100/(n-1);
  const bands=vals.filter(p=>p[1]>=lim.fail).map(p=>'<rect x="'+(X(p[0])-bw/2).toFixed(2)+'" y="0" width="'+bw.toFixed(2)+'" height="'+H+'" fill="rgba(255,69,58,.18)"/>').join('');
  const line=(t,c)=>t&&Y(t)>=0?'<line x1="0" x2="100" y1="'+Y(t).toFixed(2)+'" y2="'+Y(t).toFixed(2)+'" stroke="'+c+'" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" opacity=".8"/>':'';
  const txt=t=>t+(lim.unit==='°'?'':' ')+lim.unit;
  const lbl=(t,c,kind)=>{
    if(!t)return'';
    const top=Y(t)/H*100;
    if(top>100)return'';
    if(top<0)return kind==='fail'?'<span class="thrl off" style="color:'+c+'">limit '+txt(t)+'<i class="up">'+ic('chevron',8)+'</i></span>':'';
    return'<span class="thrl'+(top<20?' below':'')+'" style="top:'+top.toFixed(1)+'%;color:'+c+'">'+txt(t)+'</span>';
  };
  const pk=vals.reduce((a,b)=>(b[1]>a[1]?b:a));
  /* a series with no value for the first frames (sideways starts where the AV
     path can be followed) says so instead of looking empty */
  const miss=X(vals[0][0]);
  const gap=miss>=5?'<span class="nodata" style="width:'+miss.toFixed(2)+'%">no data</span>':'';
  return'<svg viewBox="0 0 100 '+H+'" preserveAspectRatio="none"><defs><linearGradient id="'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+color+'" stop-opacity=".42"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></linearGradient></defs>'
    +bands+'<path d="'+area+'" fill="url(#'+g+')"/>'
    +line(lim.fail,'#ee8c84')+(tier==='edge'?line(lim.warn,'#e8c53a'):'')
    +'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'
    +gap+lbl(lim.fail,'#ee8c84','fail')+(tier==='edge'?lbl(lim.warn,'#e8c53a','warn'):'')
    +'<i class="pk" style="left:'+X(pk[0]).toFixed(2)+'%;top:'+(Y(pk[1])/H*100).toFixed(1)+'%;background:'+color+'"></i>'
    +(cursor?'<i class="cc" style="left:'+X(cursor).toFixed(2)+'%"></i>':'')
    +(SEL?'<i class="csel" style="left:'+X(SEL[0]).toFixed(2)+'%;width:'+(X(SEL[1])-X(SEL[0])).toFixed(2)+'%"></i>':'');
}
function heroHtml(VD){
  const V=VD.M.V,under=frameRuleFor(VD.n).under&&inSkipModality(),ok=!under&&!VD.bad&&!VD.warns;
  return'<div class="hero '+(ok?'ok':VD.warns&&!under?'warn':'fail')+'">'
    +'<div class="donut"><svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="30"/><circle class="arc" cx="36" cy="36" r="30" stroke-dashoffset="188.5" data-off="'+(188.5*(1-VD.clean/100)).toFixed(1)+'"/></svg>'
    +'<div><b class="num" id="cleanNum">0</b><small>% clean</small></div></div>'
    +'<div class="hv"><span class="tag'+(ok?' ok':'')+'">'+(under?'SKIP · Under frames':VD.bad?'SKIP · Defect detected':VD.warns?'CHECK · Minor variance':'OK · no defect detected')+'</span>'
    +'<div class="bigrow"><div class="big num">'+V.max.v.toFixed(1)+' cm</div><button type="button" class="bcopy" data-copy="value" title="Copy the worst vertical shift" aria-label="Copy the worst vertical shift">'+ic('copy',11)+'</button></div>'
    +'<div class="vs">Vertical shift · limit '+VD.limits.V.fail+' cm · peak <u data-jump="'+V.max.f+'">f'+V.max.f+'</u> · '+VD.n+' frames</div></div></div>';
}
/* PM frame-count alert: the open task has fewer frames than its queue
   allows — skip it with this comment, and track it for
   the daily list. Sits between the hero and the reason rows.
   The chips pick the reason that Track skip logs; "Under frames" is the
   default and the last pick sticks for the next task.                */
function frameAlertHtml(VD){
  const f=frameRuleFor(VD.n);
  if(!f.under||!inSkipModality())return'';
  const qt=(S.taskData&&Array.isArray(S.taskData.QueueTags)&&S.taskData.QueueTags[0])||f.rule.queue;
  const tracked=S.skipLog.some(x=>String(x.id)===String(S.taskId));
  const cur=SKIP_REASONS.indexOf(S.skipReason)>=0?S.skipReason:SKIP_REASONS[0];
  return'<div class="card falert">'
    +'<div class="fa-ico">'+ic('alert',16)+'</div>'
    +'<div class="fa-bd"><b>Skip task · under '+f.min+' frames</b>'
    +'<small>'+VD.n+' frames · '+(f.inferred?'no rule matched · closest rule used':'queue '+qt)+'</small>'
    +'<span class="fa-cmt">'+esc(skipComment(f.rule,VD.n))+'</span>'
    +'<div class="fa-reasons">'+SKIP_REASONS.map(r=>'<button type="button" class="fr-chip'+(r===cur?' on':'')+'" data-skipreason="'+esc(r)+'">'+(r===cur?'<i>✓</i>':'')+r+'</button>').join('')+'</div>'
    +'<span class="fa-note">reason “'+esc(cur)+'” goes to the daily list · tap a chip to change</span></div>'
    +'<div class="fa-acts"><button type="button" class="ab pri" data-skipcopy="1">'+ic('copy',11)+'Comment</button>'
    +'<button type="button" class="ab'+(tracked?' done':'')+'" data-trackskip="1">'+ic(tracked?'check':'pen',11)+(tracked?'Tracked':'Track skip')+'</button></div></div>';
}
/* the wrong-modality takeover: the hazard bar (gated by .panel.danger)
   spans the panel top in every tab, and on the Main tab the veil REPLACES
   the scan with the message until "View scan anyway" is tapped for this
   task. The dismissal is per task id — the next task takes over again. */
let modVeilOff=null;
function syncModalityUI(){
  const off=!inSkipModality(),id=curId();
  const show=off&&S.activeTab==='main'&&!!id&&modVeilOff!==id;
  $('.body').classList.toggle('offmod',show);
  if(show){
    let qt=(S.taskData&&Array.isArray(S.taskData.QueueTags)&&S.taskData.QueueTags[0])||'';
    let tp='';
    try{const c=parseCtx();tp=c.type;qt=qt||c.queue||'';}catch(e){}
    const sub=$('#mvSub');
    if(sub)sub.innerHTML='modality <b>'+esc(tp||'—')+'</b>'+(qt?' · queue '+esc(qt):'');
  }
}
function reasonsHtml(VD){
  const rows=['V','H','R'].map(k=>{
    const r=v5Row(VD,k,SEL);
    const cls=r.flagged?'flag':r.sel?'sel':'fb';
    const aim=r.flagged?'f'+enD(r.frames):r.sel?'sel '+enD(r.frames)+'<i>×</i>':'fallback · f'+r.peak;
    return'<div class="rl '+r.sev+(r.fallback?' fbrow':'')+'">'
      +'<div class="l1"><i class="st"></i><b>'+r.label+'</b><span class="stt">· '+r.state+'</span>'
      +'<button type="button" class="vc" data-copy="value" data-k="'+k+'" title="Copy the value">'+vunit(r.v,1,r.unit)+' '+ic('copy',10)+'</button></div>'
      +'<div class="cmt">'+esc(r.text)+'</div>'
      +'<div class="acts"><span class="aim '+cls+'">'+aim+'</span>'
      +'<button class="ab pri" data-copy="comment" data-k="'+k+'">'+ic('copy',11)+'Comment</button>'
      +'<button class="ab" data-copy="frames" data-k="'+k+'">'+ic('copy',11)+'Frames</button></div></div>';
  }).join('');
  const Sw=VD.M.S;
  const foot='<div class="rfoot '+Sw.sev+'">'+ic('swap',13)+'<b>Sideways shift</b><span class="why">· joins the horizontal reason</span>'
    +'<button type="button" class="vc" data-copy="value" data-k="S" title="Copy the sideways value">'+vunit(Sw.max.v,1,'cm')+' '+ic('copy',10)+'</button></div>';
  return'<div class="card"><div class="ch"><span class="h">Reasons</span><div class="acts-r">'
    +'<button class="cpall" data-copy="all">'+ic('copy',12)+'Copy all</button>'
    +'<button class="fillbx" data-copy="fill">'+ic('pen',11)+'Fill box</button></div></div>'+rows+foot+'</div>';
}
/* hover readout: the frame under the pointer, or the worst values inside a
   dragged range. It sits on the axis row under the lanes, so it never covers
   the lanes, the zone brackets or the header.                              */
function readoutTxt(VD,a,b){
  const worst=k=>{let v=0;VD.M[k].vals.forEach(p=>{if(p[0]>=a&&p[0]<=b&&p[1]>v)v=p[1];});return v;};
  return(a===b?'f'+a:a+'–'+b)+' · V '+worst('V').toFixed(2)+' · H '+worst('H').toFixed(2)+' · R '+worst('R').toFixed(2)+(VD.av?' · AV '+(()=>{let v=0;VD.av.vals.forEach(p=>{if(p[0]>=a&&p[0]<=b&&p[1]>v)v=p[1];});return v.toFixed(2);})():'');
}
/* 3.0.1 F: the frame heat strip — every flagged frame a tick.
   Ranges are named under the strip; a clean task reads green.         */
function heatStrip(VD){
  const zonesTxt=VD.zones.map(z=>z.m+' '+vfr(z.a,z.b)).join(' · ');
  const mk=(frames,cls)=>frames.map(f=>'<i class="'+cls+'" style="left:'+((f-1)/VD.n*100).toFixed(2)+'%"></i>').join('');
  const fails=[].concat(VD.M.V.failFlags||[],VD.M.H.failFlags||[],VD.M.R.failFlags||[]);
  const warns=[].concat(VD.M.V.warnFlags||[],VD.M.H.warnFlags||[],VD.M.R.warnFlags||[]);
  const ticks=mk(fails,'f')+mk(warns,'w');
  const hasHits=ticks.length>0;
  return'<div class="heat"><div class="heat-in'+(hasHits?' has-hits':'')+'">'+(hasHits?ticks:'<i class="ok" style="left:0;width:100%"></i>')
    +'</div><div class="heat-lab"><span>f1</span>'+(hasHits?'<b>'+zonesTxt+'</b>':'<b style="color:rgba(94,203,132,.85)">no flagged frames</b>')+'<span>f'+VD.n+'</span></div></div>';
}

/* 3.0.1 G: zone rows never wrap. The chips live in one scrolling line;
   when it overflows, two chevrons page through it and the hidden edge
   fades. syncZoneRows runs after a render and after a width change.     */
const znav=()=>'<span class="znav"><button type="button" data-znav="-1" aria-label="More zones to the left" title="More zones">'+ic('chevron',12)+'</button><button type="button" data-znav="1" aria-label="More zones to the right" title="More zones">'+ic('chevron',12)+'</button></span>';
const zScroll={tzone:0,zlist:0},zKey=r=>r.closest('.zwrap').classList.contains('zlist')?'zlist':'tzone';
function syncZoneRows(){
  $$('.zwrap').forEach(w=>{
    const r=w.querySelector('.zrow');if(!r)return;
    /* a row rebuilt by a re-render picks up where the last one was scrolled */
    if(!r.dataset.live){r.dataset.live='1';r.scrollLeft=zScroll[zKey(r)]||0;}
    const max=r.scrollWidth-r.clientWidth-1;
    w.classList.toggle('ovf',max>0);
    w.classList.toggle('l',r.scrollLeft>1);
    w.classList.toggle('r',max>0&&r.scrollLeft<max);
  });
}
function timelineHtml(VD){
  const n=VD.n,pc=f=>((f-1)/n*100).toFixed(2),wd=(a,b)=>((b-a+1)/n*100).toFixed(2);
  const chips=VD.zones.map(z=>'<span class="zchip" style="color:'+MC[z.m]+';background:'+mcTint(MC[z.m],.13)+';border-color:'+mcTint(MC[z.m],.38)+'">'+z.m+' '+vfr(z.a,z.b)+'</span>').join('');
  const brackets=VD.zones.map(z=>'<i class="zbr" style="left:'+pc(z.a)+'%;width:'+wd(z.a,z.b)+'%;border-color:'+MC[z.m]+'" title="'+z.m+' '+vfr(z.a,z.b)+'"></i>').join('');
  let over='';
  if(SEL)over+='<i class="hsel" style="left:calc('+pc(SEL[0])+'% + 1px);width:calc('+wd(SEL[0],SEL[1])+'% - 2px)"></i>';
  const cf=cursorFrame(VD);
  over+='<i class="hcursor" style="left:calc('+pc(cf)+'% + '+(50/n).toFixed(2)+'%)"></i>';
  /* zone chips sit on ONE line under the axis (3.0.1 G) — the row scrolls
     behind two chevrons instead of wrapping onto a second line             */
  const zline=(chips?'<div class="zwrap tzone"><div class="zrow">'+chips+'</div>'+znav()+'</div>':'')
    +(SEL?'<div class="tsel"><span class="selinfo">Rows aim at '+SEL[0]+'–'+SEL[1]+' · '+(SEL[1]-SEL[0]+1)+' frames</span><button class="ab" data-clear="1">'+ic('x',10)+'Clear</button></div>':'');
  return'<div class="card tl"><div class="ch"><span class="h">'+ic('scan',13)+'Frame timeline</span>'
    +'<div class="legend"><i style="background:'+VC_OK+'.8)"></i>ok<i style="background:#e8c53a"></i>warn<i style="background:#ee8c84"></i>fail</div></div>'
    +'<div class="zones"><div class="zones-in">'+brackets+'</div></div>'
    +'<div class="lanes"><span class="lane-lb" style="top:12.5%;color:'+MC.V+'">V<small>'+PK(VD.M.V)+'</small></span><span class="lane-lb" style="top:37.5%;color:'+MC.H+'">H<small>'+PK(VD.M.H)+'</small></span><span class="lane-lb" style="top:62.5%;color:'+MC.R+'">R<small>'+PK(VD.M.R)+'</small></span><span class="lane-lb" style="top:87.5%;color:#f0b27a">AV<small>'+PK(VD.av)+'</small></span>'
    +'<div class="track" id="track">'+laneSvg(VD)+over+'</div></div>'
    +'<div class="ticks" id="ticks"><span>1</span><span>'+Math.round(n/4)+'</span><span>'+Math.round(n/2)+'</span><span>'+Math.round(n*3/4)+'</span><span>'+n+'</span></div>'
    +heatStrip(VD)+zline+'</div>';
}
function graphsHtml(VD){
  const tier=panel.dataset.tier;
  const item=(title,m,unit,k)=>'<div class="gi"><div class="gh"><b>'+title+'</b><em style="color:'+sevCol(m.sev)+'">'+vunit(m.max.v,1,unit)+'</em></div>'
    +'<div class="chart" data-k="'+k+'">'+chartSvg(m.vals,m.lim,VD.n,sevCol(m.sev),cursorFrame(VD),tier)+'</div></div>';
  const items=[['Vertical shift',VD.M.V,'cm','V'],['Horizontal jump',VD.M.H,'cm','H'],['Sensor roll',VD.M.R,'cm','R'],['Sideways shift',VD.M.S,'cm','S']].map(x=>item(x[0],x[1],x[2],x[3])).join('');
  const avPart=VD.av?'<div class="gi gi-av"><div class="gh"><b>AV-Jumping (ego pose)</b><em style="color:'+sevCol(VD.av.sev)+'">'+VD.av.max.v.toFixed(2)+' cm</em></div>'
    +'<div class="chart" data-k="AV">'+chartSvg(VD.av.vals,VD.av.lim,VD.n,sevCol(VD.av.sev),cursorFrame(VD),tier)+'</div></div>':'';
  const zones=VD.zones.length?VD.zones.map(z=>'<span class="zl" style="color:'+MC[z.m]+';background:'+mcTint(MC[z.m],.1)+'" data-jump="'+z.a+'" title="Open this frame on the page">'+z.m+' '+vfr(z.a,z.b)+' · '+z.max.toFixed(1)+' cm</span>').join('')
    :'<span class="zl zl-ok">no defect zones</span>';
  return'<div class="card graphs"><div class="ch"><span class="h">'+ic('activity',13)+'Graphs</span><span class="legend"><i class="lg-dash"></i>limit</span></div>'
    +'<div class="g-grid">'+items+'</div>'+avPart+'<div class="zwrap zlist"><div class="zrow">'+zones+'</div>'+znav()+'</div></div>';
}

/* What a copy control puts on the clipboard — one place, the same rule the
   approved boards show. "fill" goes to the page's reason box instead.        */
function clipText(kind,k,VD){
  if(kind==='value'){const t=k?v5Row(VD,k,SEL).value:VD.M.V.max.v.toFixed(2)+' cm';return{text:t,toast:'Copied — '+t};}
  if(kind==='comment'){const r=v5Row(VD,k,SEL);return{text:r.text,toast:'Copied comment'};}
  if(kind==='frames'){const r=v5Row(VD,k,SEL);return{text:r.frames,toast:'Copied — '+r.frames};}
  const all=['V','H','R'].map(x=>v5Row(VD,x,SEL).text).join(' ');
  if(kind==='fill')return{text:all,toast:'Filled into the reason box'};
  return{text:all,toast:'Copied 3 comments'};
}
/* the copied control flashes a check for a moment */
function copyDone(b){
  if(!b)return;
  const was=b.dataset.copy==='fill'?'pen':'copy';
  const sv=b.querySelector('svg'),w=sv?parseInt(sv.getAttribute('width'),10)||12:12;
  b.classList.add('done');
  if(sv)sv.outerHTML=ic('check',w);
  setTimeout(()=>{b.classList.remove('done');const c=b.querySelector('svg');if(c)c.outerHTML=ic(was,w);},900);
}
function wireCopies(VD){
  $$('#teleRes [data-copy]').forEach(b=>{
    b.onclick=e=>{
      e.stopPropagation();
      const c=clipText(b.dataset.copy,b.dataset.k,VD);
      if(b.dataset.copy==='fill')fillBox(c.text);
      else{copyText(c.text,b,true);toast(c.toast);}
      copyDone(b);
    };
  });
}
/* Timeline pointer behaviour — same gestures as the old heat bar:
     hover = the frame + its V / H / R on the axis row (worst values while dragging)
     drag  = a frame range; every reason row re-aims its copies at it
     click = clear the range and open that frame on the page
   The element rect is cached on enter/down (no layout read per move), the
   readout element is reused (no churn at pointer-event rate), and the move
   listeners are passive. The cache re-reads itself after any width/tier
   change (rectEpoch), so the cursor keeps mapping to the right frame while
   the panel is being resized.                                                */
function wireTimeline(VD){
  const t=$('#track');
  if(!t)return;
  const n=VD.n;
  let rect=null,rectEp=0,a=null,sx=0,dg=false,selEl=null,chip=null;
  const cache=()=>{rect=t.getBoundingClientRect();rectEp=rectEpoch;};
  const fr=x=>Math.round(Math.max(0,Math.min(1,(x-rect.left)/rect.width))*(n-1))+1;
  const pc=f=>((f-1)/n*100).toFixed(2),wd=(a2,b2)=>((b2-a2+1)/n*100).toFixed(2);
  const show=(lo,hi)=>{
    const ticks=$('#ticks');if(!ticks)return;
    if(!chip){chip=document.createElement('div');chip.className='hread';ticks.appendChild(chip);}
    chip.style.display='block';
    chip.textContent=readoutTxt(VD,lo,hi);
    const half=Math.round(chip.textContent.length*3.1+10);
    chip.style.left='clamp('+half+'px,'+(((lo+hi)/2-0.5)/n*100).toFixed(2)+'%,calc(100% - '+half+'px))';
    ticks.classList.add('has-read');
  };
  const hide=()=>{
    const ticks=$('#ticks');if(!ticks)return;
    ticks.classList.remove('has-read');
    if(chip)chip.style.display='none';
  };
  t.addEventListener('pointerenter',cache,{passive:true});
  t.addEventListener('pointerdown',e=>{
    cache();
    a=fr(e.clientX);sx=e.clientX;dg=false;
    try{t.setPointerCapture(e.pointerId);}catch(x){}
    e.preventDefault();e.stopPropagation();
  });
  t.addEventListener('pointermove',e=>{
    if(!rect)return;
    if(rectEp!==rectEpoch)cache();
    lastPtr.x=e.clientX;lastPtr.y=e.clientY;lastPtr.in='track';
    const f=fr(e.clientX);
    if(a!==null&&Math.abs(e.clientX-sx)>4){
      dg=true;
      const lo=Math.min(a,f),hi=Math.max(a,f);
      if(!selEl){selEl=document.createElement('i');selEl.className='hsel';t.appendChild(selEl);}
      selEl.style.left='calc('+pc(lo)+'% + 1px)';selEl.style.width='calc('+wd(lo,hi)+'% - 2px)';
      show(lo,hi);
    }else show(f,f);
  },{passive:true});
  t.addEventListener('pointerup',e=>{
    if(!rect)return;
    const f=fr(e.clientX);
    if(a!==null){
      if(dg){dockRow(Math.floor((e.clientY-rect.top)/rect.height*4),Math.min(a,f),Math.max(a,f));SEL=[Math.min(a,f),Math.max(a,f)];renderTelemetry(S.tele);}
      else{const had=!!SEL;SEL=null;if(had)renderTelemetry(S.tele);jumpToFrame(f);}
      selEl=null;
    }
    a=null;dg=false;
  });
  t.onpointercancel=null;
  t.addEventListener('pointerleave',()=>{if(a===null){hide();lastPtr.in=null;}},{passive:true});
  /* the pointer never left when a re-render replaced the timeline — pick the
     readout back up immediately instead of freezing until the next enter   */
  if(lastPtr.in==='track'){rect=t.getBoundingClientRect();rectEp=rectEpoch;show(fr(lastPtr.x),fr(lastPtr.x));}
}
/* Every graph behaves like the timeline: hovering shows that graph's own frame
   and value, dragging a range re-aims the reason rows, clicking opens the frame
   on the page. The readout is a small chip inside the chart; the hover line is
   white so it reads differently from the beige page-frame cursor.           */
function wireChart(el,VD,k){
  const M=k==='AV'?VD.av:VD.M[k];
  if(!el||!M)return;
  const n=VD.n,unit=M.lim.unit;
  let rect=null,rectEp=0,a=null,sx=0,dg=false,selEl=null,line=null,chip=null;
  const cache=()=>{rect=el.getBoundingClientRect();rectEp=rectEpoch;};
  const fr=x=>Math.round(Math.max(0,Math.min(1,(x-rect.left)/rect.width))*(n-1))+1;
  const pc=f=>((f-1)/(n-1)*100).toFixed(2);
  const valAt=f=>{let v=null;M.vals.forEach(p=>{if(p[0]===f)v=p[1];});return v;};
  const worst=(lo,hi)=>{let v=0;M.vals.forEach(p=>{if(p[0]>=lo&&p[0]<=hi&&p[1]>v)v=p[1];});return v;};
  const show=(f,lo,hi)=>{
    if(!line){line=document.createElement('i');line.className='hline';el.appendChild(line);}
    if(!chip){chip=document.createElement('span');chip.className='cread';el.appendChild(chip);}
    /* lo/hi are null on a plain hover — undefined would slip past the drag
       check below (undefined !== null) */
    if(lo==null){lo=null;hi=null;}
    const drag=lo!==null;
    const txt=drag?((lo===hi?'f'+lo:lo+'–'+hi)+' · '+vunit(worst(lo,hi),2,unit)):'f'+f+' · '+(valAt(f)==null?'no data':vunit(valAt(f),2,unit));
    chip.style.display='block';
    chip.textContent=txt;
    const half=Math.round(txt.length*3+8);
    chip.style.left='clamp('+half+'px,'+(drag?((lo+hi)/2-0.5)/n*100:pc(f))+'%,calc(100% - '+half+'px))';
    if(!drag){line.style.display='block';line.style.left='calc('+pc(f)+'% + 0.5px)';}
    else line.style.display='none';
  };
  const hide=()=>{if(line)line.style.display='none';if(chip)chip.style.display='none';};
  el.addEventListener('pointerenter',cache,{passive:true});
  el.addEventListener('pointerdown',e=>{
    cache();
    a=fr(e.clientX);sx=e.clientX;dg=false;
    try{el.setPointerCapture(e.pointerId);}catch(x){}
    e.preventDefault();e.stopPropagation();
  });
  el.addEventListener('pointermove',e=>{
    if(!rect)return;
    if(rectEp!==rectEpoch)cache();
    lastPtr.x=e.clientX;lastPtr.y=e.clientY;lastPtr.in=k;
    const f=fr(e.clientX);
    if(a!==null&&Math.abs(e.clientX-sx)>4){
      dg=true;
      const lo=Math.min(a,f),hi=Math.max(a,f);
      if(!selEl){selEl=document.createElement('i');selEl.className='csel';el.appendChild(selEl);}
      selEl.style.left=pc(lo)+'%';selEl.style.width=(pc(hi)-pc(lo))+'%';
      show(f,lo,hi);
    }else show(f);
  },{passive:true});
  el.addEventListener('pointerup',e=>{
    if(!rect)return;
    const f=fr(e.clientX);
    if(a!==null){
      if(dg){SEL=[Math.min(a,f),Math.max(a,f)];renderTelemetry(S.tele);}
      else{const had=!!SEL;SEL=null;if(had)renderTelemetry(S.tele);jumpToFrame(f);}
      selEl=null;
    }
    a=null;dg=false;
  });
  el.addEventListener('pointerleave',()=>{if(a===null){hide();lastPtr.in=null;}},{passive:true});
  if(lastPtr.in===k){rect=el.getBoundingClientRect();rectEp=rectEpoch;show(fr(lastPtr.x));}
}
function renderTelemetry(d){
  mainDirty=false;
  /* the wrong-modality takeover follows the task's URL, not the scan */
  panel.classList.toggle('danger',!inSkipModality());
  syncModalityUI();
  const VD=v5Data();
  if(!VD){$('#teleRes').innerHTML='<div class="empty"><div class="ring">'+ic('activity',24)+'</div>Open a task and tap <b>Start Scan</b> to check for movement issues.</div>';return{bad:0,warns:0,issues:0};}
  if(SEL){SEL=[Math.max(1,Math.min(VD.n,SEL[0])),Math.max(1,Math.min(VD.n,SEL[1]))];if(SEL[0]>SEL[1])SEL=null;}
  const wide=panel.dataset.tier!=='standard';
  $('#teleRes').innerHTML=heroHtml(VD)+frameAlertHtml(VD)+timelineHtml(VD)+'<div class="reasons">'+(S.showReasons?reasonsHtml(VD):'')+'<button type="button" class="dk-fold" data-fold="1">'+(S.showReasons?'Hide reason cards':'Show reason cards (copy frames, fill box)')+'</button></div>'+(wide?graphsHtml(VD):'');
  syncZoneRows();
  /* the banner gets its own row under the hero — the template is only set
     when a banner exists, so clean tasks keep the exact same spacing */
  $('#teleRes').style.gridTemplateAreas=$('#teleRes').querySelector('.falert')
    ?(wide?'"hero graphs" "falert graphs" "timeline graphs" "reasons graphs"':'"hero" "falert" "timeline" "reasons"')
    :'';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    $$('#teleRes .arc').forEach(a=>{a.style.strokeDashoffset=a.dataset.off;});
    /* the counter only animates when the value actually changed — selections
       and limit edits must not replay the count-up */
    const cn=$('#cleanNum');
    if(cn){if(lastClean!==VD.clean){lastClean=VD.clean;countUp(cn,VD.clean,700);}else cn.textContent=VD.clean;}
    updateScrubbingCursor();
  }));
  wireCopies(VD);
  wireTimeline(VD);
  const fo=$('[data-fold]');
  if(fo)fo.onclick=e=>{e.stopPropagation();S.showReasons=!S.showReasons;persist();renderTelemetry(S.tele);};
  if(String(SEL)!==F.selKey){F.selKey=String(SEL);F.sent=false;}
  renderDock();
  $$('#teleRes .chart[data-k]').forEach(el=>wireChart(el,VD,el.dataset.k));
  const clr=$('[data-clear]');
  if(clr)clr.onclick=e=>{e.stopPropagation();SEL=null;renderTelemetry(S.tele);};
  const sc=$('[data-skipcopy]');
  if(sc)sc.onclick=e=>{
    e.stopPropagation();
    const f=frameRuleFor(VD.n);
    if(!f.rule)return;
    copyText(skipComment(f.rule,VD.n),sc,true);
    toast('Copied skip comment');
    copyDone(sc);
  };
  const tk=$('[data-trackskip]');
  if(tk)tk.onclick=e=>{e.stopPropagation();trackSkip(VD);};
  $$('#teleRes [data-skipreason]').forEach(b=>b.onclick=e=>{e.stopPropagation();setSkipReason(b.dataset.skipreason);});
  /* auto-track (opt-in, Settings): the first render of an under-frame
     SellClumping task logs it — trackSkip dedupes, so re-renders are free */
  maybeAutoTrack(VD);
  /* 3.0.1 D: the minimized bubble follows this render (only while folded in) */
  if(S.min)syncOrb();
  return{bad:VD.bad?1:0,warns:VD.warns?1:0,issues:(d.flags||[]).length};
}
/* limit edits and template edits can happen while the Settings tab is open —
   the main pane is then marked stale and re-rendered on return, instead of
   blindly re-rendering (and replaying the counter) on every tab switch      */
function refreshReason(){if(!S.tele)return;if(S.activeTab==='main')renderTelemetry(S.tele);else mainDirty=true;}
/* one tap logs the task for the daily tracker list (Task ID · queue · frames
   · skip reason), deduped by task id, capped at 200 entries so a forgotten
   clear can never grow it forever. The reason is the chip picked in the
   banner — "Under frames" unless the user says otherwise.                 */
function trackSkip(VD,auto){
  const f=frameRuleFor(VD.n);
  if(!f.under||!S.taskId||!inSkipModality())return;
  const qt=(S.taskData&&Array.isArray(S.taskData.QueueTags)&&S.taskData.QueueTags[0])||f.rule.queue;
  const reason=SKIP_REASONS.indexOf(S.skipReason)>=0?S.skipReason:SKIP_REASONS[0];
  S.skipLog=S.skipLog.filter(x=>String(x.id)!==String(S.taskId))
    .concat([{id:String(S.taskId),queue:qt,frames:VD.n,reason:reason,date:new Date().toISOString().slice(0,10)}])
    .slice(-200);
  persist();
  renderFrameRules();
  toast(auto?'Auto-tracked · reason “'+reason+'”':'Task '+S.taskId+' tracked · reason “'+reason+'”');
  renderTelemetry(S.tele);
}
/* the chips: the pick sticks for the next task, and a task that is already
   tracked has its logged reason updated in place — no re-track, no dupe    */
function setSkipReason(r){
  if(SKIP_REASONS.indexOf(r)<0)return;
  S.skipReason=r;persist();
  const ent=S.skipLog.find(x=>String(x.id)===String(S.taskId));
  if(ent&&ent.reason!==r){ent.reason=r;persist();toast('Reason updated · “'+r+'”');}
  renderTelemetry(S.tele);
}
/* auto-track hook — runs on every render, but only ever fires once per
   task because trackSkip and the tracker dedupe by task id            */
function maybeAutoTrack(VD){
  if(!S.autoTrack||!inSkipModality()||!S.taskId)return;
  const f=frameRuleFor(VD.n);
  if(!f.under||S.skipLog.some(x=>String(x.id)===String(S.taskId)))return;
  trackSkip(VD,true);
}
/* paste-ready list for the Daily Monitoring Production Tracker */
function skipLogText(){
  return['Task ID\tQueue\tFrames\tSkip reason\tDate']
    .concat(S.skipLog.map(x=>[x.id,x.queue,x.frames+' frames',x.reason||'Other',x.date||''].join('\t')))
    .join('\n');
}
/* Settings: the frame rules, rendered from state so edits, adds and removes
   always stay in sync (the inputs are wired by delegation). One line per
   rule holds the queue; problems get a quiet yellow strip while typing.   */
function renderFrameRules(){
  const box=$('#frRules');
  if(!box)return;
  box.innerHTML=S.frameRules.map((r,i)=>'<div class="frr" data-i="'+i+'">'
    +'<div class="frr-h"><b>Rule '+(i+1)+'</b><button class="ib frr-x" data-frrdel="'+i+'" title="Remove this rule">'+ic('x',12)+'</button></div>'
    +'<div class="pr-r frr-q"><span>Queue</span><input class="txt" data-frr="queue" value="'+esc(r.queue||'')+'" title="The task’s queue name contains this — paste the full queue from the task URL"></div>'
    +'<div class="pr-r"><span>Normal frames</span><span><input class="nmb" type="number" min="1" step="1" data-frr="normal" value="'+(+r.normal||0)+'"></span></div>'
    +'<div class="pr-r"><span>Skip under frames</span><span><input class="nmb" type="number" min="1" step="1" data-frr="min" value="'+(+r.min||0)+'"></span></div>'
    +'<div class="frr-warns"></div></div>').join('')
    +'<button class="sw" data-frradd="1">'+ic('plus',12)+' Add rule</button>';
  const sc=$('#skipCount');
  if(sc)sc.textContent=S.skipLog.length+(S.skipLog.length===1?' task':' tasks');
  /* EOD guard: entries from a previous day are still tracked — they belong in
     the production tracker, so they must be copied before anyone clears     */
  const eg=$('#eodNote');
  if(eg){
    const today=new Date().toISOString().slice(0,10);
    const stale=S.skipLog.filter(x=>x.date!==today);
    eg.style.display=stale.length?'flex':'none';
    if(stale.length){
      const days={};stale.forEach(x=>{days[x.date||'earlier']=(days[x.date||'earlier']||0)+1;});
      eg.innerHTML=ic('alert',13)+'<span><b>'+stale.length+' task'+(stale.length===1?'':'s')+' from '+Object.keys(days).join(', ')+'</b> still tracked — copy the list to the tracker before clearing</span>';
    }
  }
  updateRuleWarns();
}
/* the rule checks: quiet warnings, never a gate. Written for the four ways
   a queue change can silently decide skips — an empty queue, a minimum
   above the normal count, a duplicate, and a rule whose queue contains an
   earlier rule's queue so it can never win.                              */
function frameRuleWarns(){
  const W=S.frameRules.map(()=>[]);
  S.frameRules.forEach((r,i)=>{
    const q=String(r&&r.queue||'').trim();
    if(!q)W[i].push('<b>Empty queue</b> — this rule catches every task the earlier rules miss');
    else if(+r.min>0&&+r.normal>0&&+r.min>+r.normal)W[i].push('<b>skip-under '+(+r.min)+' &gt; normal '+(+r.normal)+'</b> — every task on this queue would be skipped');
    else{
      for(let j=0;j<i;j++){
        const pj=String(S.frameRules[j]&&S.frameRules[j].queue||'').trim();
        if(!pj)continue;
        if(q===pj){W[i].push('<b>same queue as Rule '+(j+1)+'</b> — this rule is never reached');break;}
        if(q.indexOf(pj)>=0){W[i].push('<b>Rule '+(j+1)+'’s shorter queue matches first</b> — move this rule above it or make its queue more specific');break;}
      }
    }
  });
  return W;
}
/* rewrites only the warning strips and the header count, so typing in a
   rule input never loses the caret to a re-render                        */
function updateRuleWarns(){
  const box=$('#frRules');
  if(!box)return;
  const W=frameRuleWarns();
  box.querySelectorAll('.frr').forEach((el,i)=>{
    const w=el.querySelector('.frr-warns');
    if(w)w.innerHTML=(W[i]||[]).map(t=>'<div class="frr-warn">'+ic('alert',12)+'<span>'+t+'</span></div>').join('');
  });
  const c=$('#frCount');
  if(c){
    const bad=W.filter(x=>x.length).length;
    c.textContent=bad?bad+' of '+S.frameRules.length+' need a look':S.frameRules.length+(S.frameRules.length===1?' rule':' rules');
    c.className='fr-count '+(bad?'warn':'ok');
  }
}

/* ===== App Core ===== */
function parseCtx(){
  const m=location.hash.match(/tasks\/do\/([^\/]+)\/id\/(\d+)/);
  if(!m)throw new Error('Open a Gulp task first.');
  const f=location.hash.match(/frame\/(\d+)/);
  const q=location.hash.match(/queue\/([^\/]+)/);
  return{type:m[1],id:m[2],fn:f?parseInt(f[1],10):1,queue:q?decodeURIComponent(q[1]):''};
}
const curId=()=>{try{return parseCtx().id;}catch(e){return null;}};

let isScanning=false,scannedId=null,failedId=null,scannedMode=null,rescanT=null;
const retried={};

function setSub(){
  const el=$('#sub');
  const modeLbl=S.mode==='em4'?'EM4':'Multi';
  if(isScanning)el.textContent='Scanning '+(S.taskId||'')+' · '+modeLbl+'...';
  else if(curId()&&!inSkipModality())el.textContent='Not SellClumping · '+modeLbl;
  else if(curId())el.textContent='Ready · '+modeLbl;
  else el.textContent='No task open';
  el.parentElement.classList.toggle('offmod',curId()&&!inSkipModality());
}

/* EM4 is only offered when the task data has the lidar_main_front sensor. The user's choice is kept in S.pref. */
let em4Id=null,em4Ok=false,em4Warned=null;
function em4Available(){return em4Ok&&em4Id===curId();}
function syncEm4(){
  const id=curId();
  if(!id)return;
  const known=id===em4Id,ok=known&&em4Ok;
  const b=$('#sensorSeg [data-sensor="em4"]');
  b.classList.toggle('na',!ok);
  b.title=ok?'':(known?'No lidar_main_front sensor in this task':'Checking sensors');
  if(!known)return;
  if(!ok&&em4Warned!==id){em4Warned=id;toast('EM4 not available: no lidar_main_front sensor in this task');}
  const m=ok?S.pref:'default';
  if(m!==S.mode){S.mode=m;applyModeUI();buildTemplatesAcc();}
}

function readEm4(id,frames){
  em4Id=id;
  em4Ok=Object.keys(frames).some(k=>{const L=frames[k]&&frames[k].lidars;return !!(L&&L.lidar_main_front);});
  syncEm4();
}
let lastModality=null;
function refreshCtx(){
  syncEm4();
  panel.classList.toggle('danger',!inSkipModality());
  syncModalityUI();
  const m=curModality();
  if(m!==lastModality){
    if(lastModality!==null)scannedId=null;
    lastModality=m;
  }
  if(cur&&curId()!==cur.taskId){cur=null;strip('none',curId()?'Waiting for scan':'Open a task');}
  try{const c=parseCtx();S.taskType=c.type;S.taskId=c.id;S.frame=c.fn;updateScrubbingCursor();}catch(e){}
  setSub();
  renderDock();
  /* 3.0.1 D: a new task or modality re-labels the bubble at once */
  if(S.min){const k=curId()+'|'+m;if(k!==orbKey)syncOrb();}
}

/* If we already have task data cached for the current task, switching
   mode just re-analyzes — no refetch needed. */
function reanalyzeFromCache(){
  if(!S.taskData)return;
  const frames=(S.taskData.InputData&&S.taskData.InputData.frames)||{};
  S.totalFrames=Object.keys(frames).length||100;
  S.tele=analyzeTelemetry(frames);
  S.avJump=analyzeAVJumping(frames);
  renderTelemetry(S.tele);
  scannedMode=S.mode;
  setSub();
  if(cur&&curId()===cur.taskId){offer({id:cur.taskId},true);}
}

function maybeRescan(){
  const id=curId();
  if(!id||id===scannedId||id===failedId||isScanning)return;
  clearTimeout(rescanT);
  rescanT=setTimeout(()=>{if(curId()===id&&id!==scannedId&&!isScanning)runAutoScan();},350);
}

/* 3.0.1 C: the payload is streamed instead of swallowed in one piece, so
   the scan button can show real progress. With a Content-Length the bar
   is exact; without one (compressed transfer) it eases toward 100%.   */
async function loadTask(cx){
  const r=await fetch('/api/v1/task/'+cx.id+'?taskType='+cx.type);
  if(!r.ok)throw new Error('Task payload request failed ('+r.status+').');
  if(!r.body||!r.body.getReader)return r.json();
  const total=+r.headers.get('content-length')||0;
  const exact=total>0&&!r.headers.get('content-encoding');
  const reader=r.body.getReader(),chunks=[];let got=0,last=0;
  for(;;){
    const st=await reader.read();
    if(st.done)break;
    chunks.push(st.value);got+=st.value.length;
    const now=performance.now();
    /* no usable length (compressed transfer): the bar eases toward 100% */
    if(now-last>70){last=now;setScanProgress(exact?Math.min(.995,got/total):got/(got+1500000));}
  }
  setScanProgress(1);
  scanPhase('Analyzing');
  /* let the full bar paint before the synchronous parse + render */
  await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));
  return new Response(new Blob(chunks)).json();
}

/* ===== Aura link ===== */
const RKEY='aura_scanner_recent';
let recent=[];
try{recent=JSON.parse(localStorage.getItem(RKEY)||'[]');if(!Array.isArray(recent))recent=[];}catch(e){recent=[];}
let cur=null;
function saveRecent(){try{localStorage.setItem(RKEY,JSON.stringify(recent));}catch(e){}}
function strip(state,msg){
  const st=$('#strip');
  st.className='strip '+state+(S.activeTab!=='main'?' off':'');
  let ft=cur?cur.taskId+' · '+(cur.frames?cur.frames+(cur.unsure?' frames?':' frames'):'frames unknown'):'Max-frame link',under=false;
  if(cur&&cur.frames&&curId()===cur.taskId&&S.taskData){
    const fi=frameRuleFor(cur.frames);
    if(fi.rule){
      under=fi.under&&inSkipModality();
      const exp=under?(+fi.rule.min||+fi.rule.normal||0):(+fi.rule.normal||0);
      if(exp)ft=cur.taskId+' · '+cur.frames+'/'+exp+' frames';
    }
  }
  st.classList.toggle('under',under);
  $('#stT').textContent=ft;
  $('#stS').textContent=msg;
  $('#stBtn').disabled=!cur;
  $('#orbDot').className='orb-dot '+state;
  renderDock();
}
function makeEntry(cx,ok){
  let n=ok&&S.taskData?Object.keys((S.taskData.InputData&&S.taskData.InputData.frames)||{}).length:0;
  const unsure=!n;
  if(!n){const sd=document.querySelector('input[type="range"][max]');n=sd?parseInt(sd.max,10)||0:0;}
  if(!n){const m=location.hash.match(/frame\/(\d+)/);n=m?parseInt(m[1],10):0;}
  let h=location.hash;
  if(n){h=/frame\/\d+/.test(h)?h.replace(/frame\/\d+/,'frame/'+n):h.replace(/\/?$/,'/frame/'+n);}
  const q=h.match(/\/queue\/([^\/?#]+)/);
  const d=ok&&!unsure?S.tele:null;
  const L=d?reasonList():[];
  const bad=L.filter(x=>x.sev==='fail');
  const val=d?{vertical:[d.vCm,d.vF],horizontal:d.latCm>d.hCm?[d.latCm,d.latF]:[d.hCm,d.hF],roll:[rollCm(d.rDeg),d.rF]}:{};
  return{link:location.href.split('#')[0]+h,taskId:cx.id,queue:q?q[1]:'',frames:n,unsure:unsure,mode:S.mode,
    verdict:!d?'unknown':bad.length?'fail':(L[0]&&L[0].sev==='warn'?'warn':'clean'),
    fails:bad.map(x=>({category:x.m,cm:+val[x.m][0].toFixed(1),frame:val[x.m][1]})),
    comment:bad.map(x=>x.text).join(' ').slice(0,500),scannedAt:Date.now()};
}
function keep(en){recent=recent.filter(x=>x.taskId!==en.taskId).concat(en).slice(-5);cur=en;saveRecent();}
function send(manual){
  if(!cur){if(manual)toast('No scanned task to send',true);return;}
  if(curId()!==cur.taskId){if(manual)toast('Wait for this task to finish scanning',true);return;}
  if(S.tele&&scannedId===cur.taskId){const at=cur.scannedAt;keep(makeEntry({id:cur.taskId},true));cur.scannedAt=at;saveRecent();}
  const en=Object.assign({},cur,flowFields()),held=cur,text=JSON.stringify({__aurascan:1,sentAt:Date.now(),tasks:[en]});
  const ok=()=>{if(cur!==held)return;flowSent();strip(en.unsure?'unsure':'sent',en.unsure?'Copied · check frame count':'Copied · switch to Aura');if(manual)toast('Copied for Aura');};
  const no=()=>{if(cur!==held)return;strip('ready','Not copied · tap Send or Alt+A');if(manual)toast('Copy failed',true);};
  const old=()=>{if(!manual)return no();const a=document.createElement('textarea');a.value=text;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let r=false;try{r=document.execCommand('copy');}catch(e){}a.remove();if(r){ok();}else{no();}};
  try{navigator.clipboard.writeText(text).then(ok,old);}catch(e){old();}
}
function offer(cx,ok){
  keep(makeEntry(cx,ok));
  if(S.autoCopy2){send(false);}else{strip(cur.unsure?'unsure':'ready',cur.unsure?'Frame count unsure · check it':'Ready · tap Send or Alt+A');}
}
/* 3.0.1 L: the light skin — one class on the root. v5.4 paints its
   panel background from the stylesheet (no inline glass to clear). */
function applySkin(){const r=shadow.querySelector('.root');if(r)r.classList.toggle('light',!!S.light);r.classList.toggle('obs',S.skin==='obs');r.classList.toggle('glass',S.skin!=='obs');}
function syncThemeBtn(){const b=$('#btnTheme');if(b)b.classList.toggle('a',!!S.light);}

/* 3.0.1 C: the scan button doubles as the progress bar. One innerHTML
   swap per state change, then one scaleX per progress tick (eased by
   the CSS transition, so the bar glides between network chunks).      */
let scanPct=-1;                                   /* -1 = no scan in flight */
const SCAN_BTN_IDLE=()=>ic('scan',18)+'<span class="bs-lab">Start Scan</span><span class="bs-pct"></span><i class="bs-track"><i class="bs-fill"></i></i>';
function scanBtnIdle(){const b=$('#scan');if(b)b.innerHTML=SCAN_BTN_IDLE();}
function scanBtnBusy(){const b=$('#scan');if(b)b.innerHTML='<span class="spin"></span><span class="bs-lab">Scanning</span><span class="bs-pct">0%</span><i class="bs-track"><i class="bs-fill"></i></i>';}
function orbProgress(p){
  const f=$('#orbFill');if(f)f.style.transform='scaleX('+p.toFixed(4)+')';
  const t=$('#orbPct');if(t)t.textContent=Math.round(p*100)+'%';
}
function setScanProgress(p){
  scanPct=p;
  const f=$('.big-scan .bs-fill');if(f)f.style.transform='scaleX('+p.toFixed(4)+')';
  const t=$('.big-scan .bs-pct');if(t)t.textContent=Math.round(p*100)+'%';
  if(S.min)orbProgress(p);
}
/* the payload is in — parse + analysis follow with the bar full */
function scanPhase(label){
  const l=$('.big-scan .bs-lab');if(l)l.textContent=label;
  const o=$('#orbInfo .oi-s');if(o&&S.min&&isScanning)o.textContent=label;
}

/* 3.0.1 D: the minimized bubble — an outlined capsule that says the
   verdict, the worst vertical shift and the clean share. It is rebuilt
   when the panel folds in and on every state change while minimized;
   nothing here runs while the panel is open.                           */
function syncOrb(){
  const info=$('#orbInfo');if(!info)return;
  const id=curId();let ring='',html='',scan=false;
  orbKey=id+'|'+curModality();
  /* the task type wins: a background scan of a non-skip task must not
     read as "Scanning" on the bubble                               */
  if(id&&!inSkipModality()){
    ring='fail';html='<b class="oi-s fail">!</b><span class="oi-v">Not SellClumping</span>';
  }else if(isScanning){
    scan=true;
    html='<b class="oi-s">Scanning</b><span class="oi-v" id="orbPct">'+Math.round(scanPct*100)+'%</span>';
  }else if(!id){
    html='<b class="oi-s">Aura Scanner</b>';
  }else if(!S.tele||S.taskId!==id||scannedId!==id){
    /* no verdict for THIS task yet: queued, or its scan failed */
    ring=failedId===id?'fail':'';
    html=failedId===id?'<b class="oi-s fail">!</b><span class="oi-v">Scan failed</span>':'<b class="oi-s">Task</b><span class="oi-v">'+esc(String(id))+'</span>';
  }else{
    const VD=v5Data();
    if(!VD)html='<b class="oi-s">Aura Scanner</b>';
    else{
      const under=frameRuleFor(VD.n).under&&inSkipModality();
      ring=VD.bad?'fail':((VD.warns||under)?'warn':'pass');
      html='<b class="oi-s '+ring+'">'+(VD.bad?'Skip':(VD.warns?'Check':'OK'))+'</b>'
        +'<i class="oi-sep"></i><span class="oi-v">'+VD.M.V.max.v.toFixed(1)+' cm</span>'
        +'<i class="oi-sep"></i>'+(under?'<b class="oi-a">Under frames</b>':'<span class="oi-c">'+VD.clean+'% clean</span>');
    }
  }
  info.innerHTML=html;
  orb.classList.remove('ring-pass','ring-warn','ring-fail');
  if(ring)orb.classList.add('ring-'+ring);
  orb.classList.toggle('scanning',scan);
  if(scan)orbProgress(scanPct<0?0:scanPct);
}

/* 3.0.1 E: fold in / out — see setMin below (it replaces the v5.4 one).
   The bubble sits where the panel's top-left corner is, so the panel
   shrinks into that spot and grows back from it.                       */
let foldT=null,foldT2=null,orbKey='';
const reduceMotion=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function syncAuto(){$('#skinTgl').textContent='Look: '+(S.skin==='obs'?'Obsidian':'Soft Glass')+' (tap to switch)';$('#acTgl').textContent='Auto-copy after each scan: '+(S.autoCopy2?'On':'Off');$('#boxTgl').textContent='Open Gulp’s skip box when I come back: '+(S.autoSkipBox?'On':'Off');}

async function runAutoScan(){
  if(isScanning)return;
  isScanning=true;SEL=null;
  const btn=$('#scan');
  btn.disabled=true;
  scanBtnBusy();setScanProgress(0);
  if(S.min)syncOrb();
  panel.classList.add('scanning');
  panel.classList.remove('ready');
  S.activeTab='main';persist();applyTab();
  let cx=null;
  try{
    cx=parseCtx();
    cur=null;S.tele=null;strip('reading','Reading task...');
    S.taskId=cx.id;S.taskType=cx.type;S.frame=cx.fn;
    setSub();
    $('#teleRes').innerHTML='<div class="sk" style="height:116px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:230px"></div>';
    const td=await loadTask(cx);
    if(curId()!==cx.id)return;
    S.taskData=td;
    const frames=(td.InputData&&td.InputData.frames)||{};
    if(!Object.keys(frames).length)throw new Error('No frame data in this task.');
    S.totalFrames=Object.keys(frames).length||100;
    readEm4(cx.id,frames);
    S.tele=analyzeTelemetry(frames);
    S.avJump=analyzeAVJumping(frames);
    const res=renderTelemetry(S.tele);
    scannedId=cx.id;scannedMode=S.mode;failedId=null;
    offer(cx,true);
    panel.classList.add('ready');
    toast('Task '+cx.id+' · '+(S.mode==='em4'?'EM4':'Multi')+' · '+(res.issues?res.issues+' flagged frames':'all clear'),res.bad>0);
  }catch(e){
    failedId=cx?cx.id:null;
    if(cx&&curId()===cx.id){if(retried[cx.id]){offer(cx,false);}else{strip('reading','Retrying...');}}else{strip('none','Open a task');}
    $('#teleRes').innerHTML='<div class="empty"><div class="ring" style="color:var(--fail)">'+ic('alert',24)+'</div>'+esc(e.message)+'</div>';
    if(cx&&!retried[cx.id]){retried[cx.id]=1;const id=cx.id;setTimeout(()=>{if(curId()===id&&scannedId!==id){failedId=null;maybeRescan();}},2500);}
  }finally{
    isScanning=false;
    panel.classList.remove('scanning');
    btn.disabled=false;
    scanBtnIdle();scanPct=-1;
    if(S.min)syncOrb();
    setSub();
    setTimeout(maybeRescan,60);
  }
}

/* ===== Event Handlers ===== */
$('#scan').onclick=()=>{scannedId=null;failedId=null;SEL=null;runAutoScan();};

$$('.tab').forEach(t=>{t.onclick=()=>{S.activeTab=t.dataset.tab;persist();applyTab();if(t.dataset.tab==='main'&&S.tele&&mainDirty)renderTelemetry(S.tele);};});

/* Two switches, as approved in v5:
   profile (header)  SC3 = calibrated live math · Urban = raw values, editable limits
   sensor (tab bar)  Default = every lidar · EM4 = lidar_main_front only
   With the task cached either switch just re-analyzes; otherwise it rescans. */
$$('#profSeg button').forEach(b=>{
  b.onclick=()=>{
    const p=b.dataset.profile;
    if(p===S.profile)return;
    S.profile=p;persist();applyModeUI();buildTemplatesAcc();
    if(S.taskData&&curId()===S.taskId){reanalyzeFromCache();toast('Switched to '+(p==='sc3'?'SC3 (calibrated, × 25/70)':'Urban (raw values)')+' math');}
    else{scannedId=null;failedId=null;runAutoScan();}
  };
});
$$('#sensorSeg button').forEach(b=>{
  b.onclick=()=>{
    const m=b.dataset.sensor;
    if(m===S.mode)return;
    if(m==='em4'&&!em4Available()){toast('EM4 not available: no lidar_main_front sensor in this task',true);return;}
    S.mode=m;S.pref=m;persist();applyModeUI();buildTemplatesAcc();
    if(S.taskData&&curId()===S.taskId){reanalyzeFromCache();toast('Switched to '+(m==='em4'?'EM4 (eye-calibrated)':'Default (all lidars)')+' sensor');}
    else{scannedId=null;failedId=null;runAutoScan();}
  };
});
/* the Graphs button (standard size only) opens the graphs by widening the
   panel — at a width safely inside the wide tier, whatever its threshold  */
$('#openGraphs').onclick=()=>setWidth(openW());
/* re-analyze the cached task after any Settings edit — shared by the urban
   limits and the frame rules                                                  */
function reanalyzeOpen(){
  if(S.taskData&&curId()===S.taskId){
    const frames=(S.taskData.InputData&&S.taskData.InputData.frames)||{};
    S.totalFrames=Object.keys(frames).length||100;
    S.tele=analyzeTelemetry(frames);
    if(S.activeTab==='main')renderTelemetry(S.tele);else mainDirty=true;
  }
}
/* urban limits (incl. the AV-Jumping limit): every keystroke re-analyzes the
   cached task, but never re-sends — the Aura payload is rebuilt when Send
   is tapped                                                             */
[['uVf','urbanVf'],['uVw','urbanVw'],['uHf','urbanHf'],['uRf','urbanRfCm'],['uAVf','urbanAVf'],['uAVw','urbanAVw']].forEach(p=>{
  const el=$('#'+p[0]);
  el.value=S[p[1]];
  ['keydown','keyup','keypress'].forEach(ev=>el.addEventListener(ev,e=>e.stopPropagation()));
  el.addEventListener('input',()=>{
    const v=parseFloat(el.value);
    if(isNaN(v)||v<=0)return;
    S[p[1]]=v;persist();
    reanalyzeOpen();
  });
});
/* the graph tier thresholds: clamped to their ranges, applied on the spot —
   the panel re-renders only if the new thresholds actually change its tier */
[['gWide','wideAt',440,680],['gEdge','edgeAt',700,960]].forEach(p=>{
  const el=$('#'+p[0]);
  el.value=S[p[1]];
  ['keydown','keyup','keypress'].forEach(ev=>el.addEventListener(ev,e=>e.stopPropagation()));
  el.addEventListener('input',()=>{
    const v=Math.round(+el.value);
    if(isNaN(v)||v<=0)return;
    const prev=panel.dataset.tier;
    S[p[1]]=Math.max(p[2],Math.min(p[3],v));
    persist();
    applyWidth(+S.width);
    if(panel.dataset.tier!==prev&&S.tele){if(S.activeTab==='main')renderTelemetry(S.tele);else mainDirty=true;}
  });
});
/* frame rules are free inputs (queue text + numbers): same re-analysis per
   keystroke, the warnings refresh without touching the inputs (so the
   caret never jumps), and keys typed inside the rows never reach the page
   shortcuts (the global listener lives on window)                       */
shadow.addEventListener('input',e=>{
  const el=e.target;
  if(!el.dataset||!el.dataset.frr)return;
  const i=+el.closest('.frr').dataset.i;
  S.frameRules[i][el.dataset.frr]=el.dataset.frr==='queue'?el.value:Math.max(0,Math.round(+el.value||0));
  persist();
  updateRuleWarns();
  reanalyzeOpen();
});
['keydown','keyup','keypress'].forEach(ev=>shadow.addEventListener(ev,e=>{if(e.target.closest&&e.target.closest('.frr'))e.stopPropagation();}));
/* the daily skip tracker: what got skipped goes to the production tracker —
   copy as a paste-ready list, or clear it once the day is sent. Clearing
   can be undone from the toast for a few seconds.                        */
$('#copySkipLog').onclick=()=>{
  if(!S.skipLog.length){toast('No skipped tasks tracked yet',true);return;}
  copyText(skipLogText(),null,true);
  toast('Copied '+S.skipLog.length+' tracked task'+(S.skipLog.length===1?'':'s')+' for the tracker');
};
$('#clearSkipLog').onclick=()=>{
  if(!S.skipLog.length){toast('Skip tracker cleared');return;}
  const keepLog=S.skipLog.slice();
  S.skipLog=[];persist();renderFrameRules();
  toast('Skip tracker cleared',false,{label:'Undo',fn:()=>{S.skipLog=keepLog;persist();renderFrameRules();toast('Restored '+keepLog.length+' task'+(keepLog.length===1?'':'s'));}});
};
/* auto-track (opt-in, default Off): when on, opening an under-frame
   SellClumping task logs it with the picked reason at once                */
const syncAutoTrackUI=()=>{const b=$('#autoTrack');if(b){b.textContent=S.autoTrack?'On':'Off';b.classList.toggle('on',S.autoTrack);}};
syncAutoTrackUI();
$('#autoTrack').onclick=()=>{
  S.autoTrack=!S.autoTrack;persist();syncAutoTrackUI();
  toast(S.autoTrack?'Auto-track on — under-frame tasks are logged on open':'Auto-track off');
  if(S.autoTrack&&S.tele)renderTelemetry(S.tele);
};


/* the takeover veil yields with one tap, for this task only — the hazard
   bar keeps warning, and the next task takes over again                  */
$('#mvDismiss').onclick=()=>{
  modVeilOff=curId();
  syncModalityUI();
  toast('Scan shown — the skip flow stays off on this task');
};

$('#teleRes').addEventListener('click',e=>{
  const zn=e.target.closest('[data-znav]');
  if(zn){e.stopPropagation();const row=zn.closest('.zwrap').querySelector('.zrow');row.scrollBy({left:(+zn.dataset.znav)*Math.max(80,row.clientWidth-48),behavior:'smooth'});return;}
  const j=e.target.closest('[data-jump]');
  if(j){e.stopPropagation();const f=parseInt(j.dataset.jump,10);if(!isNaN(f))jumpToFrame(f);}
});

shadow.addEventListener('click',e=>{
  const hd=e.target.closest('.acc-hd');
  if(hd){
    const acc=hd.parentElement,pane=acc.closest('.tab-pane')||shadow,was=acc.classList.contains('open');
    $$('.acc',pane).forEach(a=>a.classList.remove('open'));
    if(!was)acc.classList.add('open');
    return;
  }
  const rd=e.target.closest('[data-frrdel]');
  if(rd){
    S.frameRules.splice(+rd.dataset.frrdel,1);
    persist();renderFrameRules();reanalyzeOpen();
    return;
  }
  const ra=e.target.closest('[data-frradd]');
  if(ra){S.frameRules.push({queue:'',normal:0,min:0});persist();renderFrameRules();return;}
  const b=e.target.closest('.seg button');
  if(!b)return;
  if(b.parentNode.dataset.k==='preset')setWidth(b.dataset.v);
});

RG.forEach(r=>{
  /* the width slider sweeps live (rAF-batched, re-render only on tier flip)
     and settles on release; the scale applies directly */
  $('#r-'+r[0]).addEventListener('input',e=>{
    const v=Math.round(+e.target.value);
    S[r[1]]=v;
    $('#v-'+r[0]).textContent=v+' '+r[2];
    if(r[1]==='width')setWidth(v,true);
    else{applyPanelSize();persist();}
  });
  $('#r-'+r[0]).addEventListener('change',e=>{
    if(r[1]==='width')setWidth(+e.target.value);
  });
});

$('#dock').addEventListener('click',dockClick);
$('#stBtn').onclick=()=>send(true);
$('#acTest').onclick=()=>send(true);
$('#skinTgl').onclick=()=>{S.skin=S.skin==='obs'?'glass':'obs';persist();applySkin();syncAuto();};
{const nb=$('#btnNav'),rt=$('.root'),pr=$('[data-profile]');if(pr)pr.parentNode.classList.add('navx');nb.onclick=()=>{const open=rt.classList.toggle('navopen');if(!open){const m=$('[data-tab=main]');if(m)m.click();}};}
$('#boxTgl').onclick=()=>{S.autoSkipBox=!S.autoSkipBox;persist();syncAuto();};
$('#acTgl').onclick=()=>{S.autoCopy2=!S.autoCopy2;persist();syncAuto();};
$('#acReset').onclick=()=>{recent=cur?[cur]:[];saveRecent();toast('Saved scans cleared');};
syncAuto();
$('#rstPanel').onclick=()=>{S.panelScale=100;setWidth(420);ui();};

window.addEventListener('hashchange',()=>{refreshCtx();maybeRescan();});
setInterval(()=>{refreshCtx();maybeRescan();},800);

window.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.isContentEditable)return;
  if(e.altKey&&e.code==='KeyX'){e.preventDefault();host.style.display=host.style.display==='none'?'':'none';}
  if(e.altKey&&e.code==='KeyA'){e.preventDefault();if(flowReady())flowSend();else send(true);}
  if(e.altKey&&e.code==='KeyS'){e.preventDefault();scannedId=null;failedId=null;runAutoScan();}
  if(e.altKey&&e.code==='KeyM'){
    e.preventDefault();
    if(!em4Available()){toast('EM4 not available for this task',true);return;}
    const newMode=S.mode==='em4'?'default':'em4';
    S.mode=newMode;S.pref=newMode;persist();applyModeUI();buildTemplatesAcc();
    if(S.taskData&&curId()===S.taskId){reanalyzeFromCache();toast('Alt+M → '+(newMode==='em4'?'EM4 (eye-calibrated)':'Default (all lidars)')+' mode');}
    else{scannedId=null;failedId=null;runAutoScan();}
  }
  if(e.altKey&&e.code==='KeyC'){e.preventDefault();const VD=v5Data();if(!VD){toast('Nothing to copy',true);return;}copyText(clipText('all',null,VD).text,null);}
});

/* ===== Workflow bar (v3.1): reason, comment, send, then Gulp's skip box ===== */
const AURA_REASONS=['Not a freeway','Camera Projection Issue','Lidar point shifting vertically','Lidar point shifting horizontally','Lidar Points mismatch between sensors of gt_long_front and gt_long_rear','Degraded Lidar Return','Lidar points are rolling','Camera Blurry Issue','Presence of a crater','3D Map Issue','Distorted 3D Map','This is Freeway (Urban Labeling)','Others'];
const UNDER='Under frames';
const MAIN_CHIPS=[['Lidar point shifting vertically','Lidar vertical'],['Lidar point shifting horizontally','Lidar horizontal'],['Lidar points are rolling','Lidar rolling'],['3D Map Issue','3D map issue'],[UNDER,UNDER]];
const MORE_NAMES={'Not a freeway':'Not a freeway','Camera Projection Issue':'Camera projection','Lidar Points mismatch between sensors of gt_long_front and gt_long_rear':'Lidar mismatch','Degraded Lidar Return':'Degraded lidar','Camera Blurry Issue':'Camera blurry','Presence of a crater':'Crater','Distorted 3D Map':'Distorted map','This is Freeway (Urban Labeling)':'This is freeway','Others':'Others'};
const METRIC_OF={'Lidar point shifting vertically':'V','Lidar point shifting horizontally':'H','Lidar points are rolling':'R'};
const F={id:null,pick:null,picked:false,edit:null,editing:false,more:false,sent:false,staged:null,staging:false,msg:'',selKey:'null'};
function flowReset(id){Object.assign(F,{id:id,pick:null,picked:false,edit:null,editing:false,more:false,sent:false,staged:null,msg:''});}
function flowReady(){const id=curId();return !!id&&!!cur&&cur.taskId===id&&inSkipModality();}
function autoPick(){
  const VD=v5Data();if(!VD)return null;
  if(frameRuleFor(VD.n).under&&inSkipModality())return UNDER;
  const k=['V','H','R'].find(x=>VD.M[x].sev==='fail');
  return k?Object.keys(METRIC_OF).find(r=>METRIC_OF[r]===k):null;
}
function pickNow(){return F.picked?F.pick:autoPick();}
function flowComment(){
    if(F.edit!==null)return F.edit;
  const p=pickNow(),VD=v5Data();if(!p)return'';
  if(p===UNDER){if(!VD)return'';const f=frameRuleFor(VD.n);return f.rule?skipComment(f.rule,VD.n):'';}
  const k=METRIC_OF[p];
  if(k&&VD){const keys=[k].concat(['V','H','R'].filter(x=>x!==k&&VD.M[x].sev==='fail'));return keys.map(x=>v5Row(VD,x,x===k?SEL:null).text).join(' ');}
  return String((S.reasonCm||{})[p]||'');
}
function flowFields(){
  if(F.id!==curId())return{};
  const p=pickNow();
  if(!p)return{status:'Submitted',reason:'',comment:''};
  return{status:'Skipped',reason:p===UNDER?'Others':p,comment:flowComment().slice(0,500)};
}
function flowSend(){
  if(!flowReady()){toast('Wait for the scan to finish',true);return;}
  send(true);
}
/* called after a good copy: the skip tracker keeps working for under frames */
function flowSent(){
  F.sent=true;F.msg='';
  const VD=v5Data();
  if(pickNow()===UNDER&&VD&&S.taskId){
    const f=frameRuleFor(VD.n),qt=(S.taskData&&S.taskData.QueueTags&&S.taskData.QueueTags[0])||(f.rule&&f.rule.queue)||'';
    S.skipLog=S.skipLog.filter(x=>String(x.id)!==String(S.taskId)).concat([{id:String(S.taskId),queue:qt,frames:VD.n,reason:UNDER,date:new Date().toISOString().slice(0,10)}]).slice(-200);
    persist();renderFrameRules();
  }
  renderDock();
}
const PK=m=>m&&m.vals&&m.vals.length?m.vals.reduce((a,x)=>Math.max(a,x[1]),0).toFixed(1):'';
const VD_SEV=(VD,k)=>VD&&VD.M[k]?String(VD.M[k].sev||'ok'):'none';
/* update only what changed, so buttons stay the same element and their colours and sizes can glide */
const mkey=n=>n.nodeType!==1?'#'+n.nodeType:n.tagName+'|'+(n.dataset.k||n.dataset.pick||n.dataset.dk||n.dataset.row||(n.getAttribute('class')||'').split(' ')[0]);
function morphKids(from,to){
  let at=from.firstChild;
  [...to.childNodes].forEach(w=>{
    let m=at;while(m&&mkey(m)!==mkey(w))m=m.nextSibling;
    if(!m){from.insertBefore(w,at);return;}
    while(at!==m){const x=at;at=at.nextSibling;x.remove();}
    at=m.nextSibling;
    if(m.nodeType===3){if(m.data!==w.data)m.data=w.data;return;}
    if(m.nodeType!==1||m.classList.contains('dk-glow'))return;
    [...m.attributes].forEach(a=>{if(!w.hasAttribute(a.name))m.removeAttribute(a.name);});
    [...w.attributes].forEach(a=>{if(m.getAttribute(a.name)!==a.value)m.setAttribute(a.name,a.value);});
    if(m.tagName==='TEXTAREA'){if(m.value!==w.value)m.value=w.value;}else morphKids(m,w);
  });
  while(at){const x=at;at=at.nextSibling;x.remove();}
}
function morph(el,html){const t=document.createElement('template');t.innerHTML=html;morphKids(el,t.content);}
/* the highlight slides from reason to reason, like an iOS switch */
function placeGlow(){
  const g=$('#dock .dk-glow');if(!g)return;
  const b=g.parentNode.querySelector('button.on');
  if(!b){g.style.opacity='0';return;}
  const jump=g.style.opacity!=='1';
  if(jump)g.style.transition='opacity .2s';
  g.style.width=b.offsetWidth+'px';g.style.height=b.offsetHeight+'px';
  g.style.transform='translate('+b.offsetLeft+'px,'+b.offsetTop+'px)';
  g.style.borderRadius=getComputedStyle(b).borderRadius;
  g.style.opacity='1';
  if(jump){void g.offsetWidth;g.style.transition='';}
}
let glowRO=null;
function stepsHtml(skip){
  const at=F.staged?3:F.sent?(skip?3:4):(skip?2:1);
  const names=['Reason','Send to Aura',skip||F.staged?'Skip in Gulp':'Finish'];
  return'<div class="dk-steps">'+names.map((n,i)=>'<span class="'+(i+1<at?'done':i+1===at?'now':'')+'"><i>'+(i+1<at?'\u2713':i+1)+'</i>'+n+'</span>').join('')+'</div>';
}
/* one card per graph; its title bar is the reason button, the rest of the card stays for dragging frames */
const ROWS=[['Vertical','V'],['Horizontal','H'],['Rolling','R'],['AV jump','AV']];
function cardsSync(){
  const box=$('.lanes'),VD=v5Data();if(!box||!VD)return;
  let w=box.querySelector('.gcards');
  if(!w){
    w=document.createElement('div');w.className='gcards';box.appendChild(w);
    w.addEventListener('click',e=>{const b=e.target.closest('[data-row]');if(!b)return;const k=MAIN_CHIPS[+b.dataset.row][0];setPick(k===pickNow()?null:k);});
  }
  const p=flowReady()?pickNow():null;
  const h=ROWS.map((r,i)=>{
    const m=r[1]==='AV'?VD.av:VD.M[r[1]],v=PK(m),over=m&&m.vals.some(x=>x[1]>=m.lim.fail),on=i<3&&MAIN_CHIPS[i][0]===p;
    const inner='<kbd>'+(i<3?i+1:'\u2013')+'</kbd><span>'+r[0]+'</span><b class="'+(over?'bad':'')+'">'+(v||'0.0')+' cm</b><q>'+(on?'\u2713 skip':i<3?'tap to skip':'')+'</q>';
    return'<div class="gc'+(on?' on':'')+'">'+(i<3?'<button type="button" class="gh" data-row="'+i+'">'+inner+'</button>':'<div class="gh">'+inner+'</div>')+'</div>';
  }).join('');
  if(w._h!==h){w._h=h;morph(w,h);}
}
function setPick(k){
  F.pick=k;F.picked=true;F.edit=null;F.editing=false;F.more=false;F.sent=false;F.msg='';
  renderDock();
}
/* a drag picks a reason only when that graph is over its limit inside the dragged frames */
function dockRow(row,lo,hi){
  const VD=v5Data();if(!(row>=0&&row<3)||!VD||!flowReady()||F.staged)return;
  const m=VD.M[ROWS[row][1]];
  if(m&&m.vals.some(x=>x[0]>=lo&&x[0]<=hi&&x[1]>=m.lim.fail))setPick(MAIN_CHIPS[row][0]);
}
function renderDock(){
  setTimeout(cardsSync,0);
  const d=$('#dock');if(!d)return;
  const id=curId();
  if(id!==F.id)flowReset(id);
  const show=S.activeTab==='main'&&flowReady();
  d.style.display=show?'':'none';
  panel.classList.toggle('docked',show);
  const lab=$('.big-scan .bs-lab');if(lab&&!isScanning)lab.textContent=show?'Scan again':'Start Scan';
  if(show){const sub=$('#sub'),t=id+' · '+(cur.frames||'?')+' frames · '+(S.mode==='em4'?'EM4':'Multi');if(sub&&sub.textContent!==t)sub.textContent=t;}
  if(!show)return;
  if(F.editing&&shadow.activeElement&&shadow.activeElement.id==='dockCm')return;
  let h;
  if(F.staged){
    h=stepsHtml(true)+'<div class="dk-next">Last step: click Skip in Gulp</div><div class="dk-done"><b>Skip box is filled</b>Reason: '+esc(F.staged)+'<br>Check it, then click Gulp\u2019s Skip button.</div><button type="button" class="dk-link" data-dk="stage">Box not open? Open it again</button>';
  }else{
    const p=pickNow(),skip=!!p,cm=flowComment();
    const next=F.msg?F.msg:F.sent?(skip?'Sent. Now log it in Aura, send the form, then come back':'Sent. Now log it in Aura and send the form'):(skip?'Tap the reason again if the task is OK':'Pick a skip reason, or send it as OK');
    h=stepsHtml(skip)+'<div class="dk-next'+(F.msg?'':' tip')+'">'+esc(next)+'</div><div class="dk-label">Lidar shift \u00b7 tap to skip</div>';
    {
      const extra=p&&MORE_NAMES[p];
      const VD=v5Data(),peak=k=>VD&&VD.M[k]&&VD.M[k].vals.length?VD.M[k].vals.reduce((a,x)=>Math.max(a,x[1]),0):null;
      const chip=c=>{const k=METRIC_OF[c[0]],v=k?peak(k):null,on=c[0]===p,attr=' data-pick="'+esc(c[0])+'"',name='<span>'+(on?'\u2713 ':'')+c[1].replace('Lidar ','')+'</span>';
        if(v===null)return'<button type="button" class="'+(on?'on':'')+'"'+attr+'><span>'+(on?'\u2713 ':'')+c[1]+'</span></button>';
        const lim=+VD.M[k].lim.fail||1;
        return'<button type="button" class="dk-m m-'+VD_SEV(VD,k)+(on?' on':'')+'"'+attr+'>'+name+'<b>'+v.toFixed(1)+'<i>cm</i></b><em><u style="width:'+Math.max(4,Math.min(100,v/lim*100)).toFixed(0)+'%"></u></em><small>limit '+lim+'</small></button>';};
      h+='<div class="dk-chips" data-k="main">'+MAIN_CHIPS.map(chip).join('')
        +'<button type="button" class="'+(extra?'on':'')+'" data-dk="more">'+(extra?'\u2713 '+MORE_NAMES[p]:'More reasons\u2026')+'</button><i class="dk-glow"></i></div>';
      if(F.more)h+='<div class="dk-chips dk-more" data-k="extra">'+Object.keys(MORE_NAMES).map(r=>'<button type="button" class="'+(r===p?'on':'')+'" data-pick="'+esc(r)+'">'+MORE_NAMES[r]+'</button>').join('')+'</div>';
      const mk=METRIC_OF[p];
      if(mk&&VD&&VD.M[mk]&&VD.M[mk].sev!=='fail'&&peak(mk)!==null)h+='<div class="dk-warn">Scan shows '+peak(mk).toFixed(1)+' cm, under the limit. Check before you send.</div>';
      if(!p){}else if(F.editing)h+='<textarea class="tpl" id="dockCm" maxlength="500" placeholder="Type a comment">'+esc(cm)+'</textarea><button type="button" class="dk-link" data-dk="done">Done editing</button>';
      else h+='<button type="button" class="dk-cm'+(F.sent?' short':'')+'" data-dk="edit"><span>'+esc(cm||(p?'No comment yet. Tap to add one.':'Comment fills in when you pick a reason'))+'</span><b>Edit</b></button>';
    }
    h+='<button type="button" class="dk-go'+(skip?'':' isok')+(F.sent?' again':'')+'" data-dk="send">'+(F.sent?'<svg class="dk-ok" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path pathLength="1" d="M7 12.6l3.4 3.4L17 9"/></svg><span>Sent to Aura<small>'+(skip?'Next: log it in Aura, send the form, come back':'Next: log it in Aura and send the form')+'</small></span><em>Send again</em>':'<span>'+(skip?'Send skip to Aura':'Send to Aura \u00b7 task is OK')+'</span><kbd>Alt A</kbd>')+'</button>';
    if(skip&&F.sent)h+='<button type="button" class="dk-box" data-dk="stage">Open Gulp\u2019s skip box<i>\u203a</i></button>';
  }
  if(d._h===h)return;
  d._h=h;morph(d,h);placeGlow();
  if(!glowRO&&window.ResizeObserver){glowRO=new ResizeObserver(placeGlow);glowRO.observe(d);}
  const ta=$('#dockCm');
  if(ta&&!ta._w){
    ta._w=1;
    ['keydown','keyup','keypress'].forEach(ev=>ta.addEventListener(ev,e=>e.stopPropagation()));
    ta.addEventListener('input',()=>{F.edit=ta.value;F.sent=false;const p=pickNow();if(p&&p!==UNDER&&!METRIC_OF[p]){S.reasonCm=Object.assign({},S.reasonCm);S.reasonCm[p]=ta.value;persist();}});
  }
}
function dockClick(e){
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset.dk;
  if(b.dataset.pick){F.pick=b.dataset.pick===pickNow()?null:b.dataset.pick;F.picked=true;F.edit=null;F.editing=false;F.more=false;F.sent=false;F.msg='';}
  else if(a==='more')F.more=!F.more;
  else if(a==='edit'){F.editing=true;}
  else if(a==='done'){F.editing=false;}
  else if(a==='send'){flowSend();return;}
  else if(a==='stage'){stageSkip(true);return;}
  renderDock();
  const hit=b.dataset.pick?$('#dock .dk-chips button.on'):null;
  if(hit){hit.classList.add('pop');const cm=$('#dock .dk-cm');if(cm)cm.classList.add('fresh');}
  if(a==='more'){const m=$('#dock .dk-more');if(m)m.classList.add('fresh');}
  if(a==='edit'){const t=$('#dockCm');if(t)t.focus();}
}
/* ----- Gulp's skip box. Fills it and focuses Skip. Never clicks Skip. ----- */
const nap=ms=>new Promise(r=>setTimeout(r,ms));
const press=el=>{['mousedown','mouseup','click'].forEach(n=>el.dispatchEvent(new MouseEvent(n,{bubbles:true,cancelable:true})));};
const skipModal=()=>{const el=document.querySelector('.ReactModal__Content--after-open');return el&&el.textContent.includes('Skip this task')?el:null;};
async function openSkipBox(reason,comment){
  let modal=skipModal();
  if(!modal){
    const save=document.querySelector('button[class*="SaveButton"]')||[...document.querySelectorAll('button')].find(x=>x.textContent.trim().toLowerCase()==='save');
    const prev=save&&save.previousElementSibling;
    if(!prev)throw new Error('Could not find the Save or 3-dots button on Gulp');
    const dots=prev.tagName==='BUTTON'?prev:prev.querySelector('button');
    if(!dots)throw new Error('Could not find the 3-dots button');
    dots.click();await nap(250);
    const items=[...document.querySelectorAll('li, [role="menuitem"], div, span, a')];
    const item=items.find(el=>el.textContent.trim().toLowerCase()==='skip task'&&!el.querySelector('*'))||items.find(el=>el.textContent.trim().toLowerCase()==='skip task');
    if(!item)throw new Error('Could not find Skip task in the menu');
    item.click();
    for(let k=0;k<15&&!modal;k++){await nap(100);modal=skipModal();}
  }
  if(!modal)throw new Error('The skip box did not open');
  const control=modal.querySelector('.select__control, [class*="select__control"]');
  const input=modal.querySelector('.select__control input, input[id^="react-select"]');
  if(!control)throw new Error('Could not find the reason list in the skip box');
  press(control);
  if(input){input.focus();input.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',code:'ArrowDown',keyCode:40,which:40,bubbles:true}));}
  let opts=[];
  for(let k=0;k<20&&!opts.length;k++){await nap(60);opts=[...document.querySelectorAll('.select__option, [class*="select__option"], div[id*="-option-"]')];}
  if(!opts.length)throw new Error('The reason list did not load');
  const low=String(reason||'').toLowerCase(),has=w=>opts.find(el=>el.textContent.toLowerCase().includes(w));
  let pick=null;
  if(low.includes('camera')&&low.includes('project'))pick=has('camera');
  else if(low.includes('vertic'))pick=has('vertic');
  else if(low.includes('freeway'))pick=has('freeway');
  else if(low.includes('degraded')||low.includes('return'))pick=has('degraded');
  else if(low.includes('horizont'))pick=has('horizont');
  if(!pick)pick=opts.find(el=>/^others?$/i.test(el.textContent.trim()));
  if(pick){press(pick);await nap(120);}
  const ta=modal.querySelector('textarea');
  const text=comment||(pick&&/^others?$/i.test(pick.textContent.trim())?reason:'');
  if(ta&&text){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,text);ta.dispatchEvent(new Event('input',{bubbles:true}));ta.dispatchEvent(new Event('change',{bubbles:true}));await nap(60);}
  const go=[...modal.querySelectorAll('button')].find(x=>x.textContent.trim().toLowerCase()==='skip task');
  if(go){go.style.outline='3px solid #10b981';go.style.outlineOffset='2px';go.focus();}
  return pick?pick.textContent.trim():'Not picked, choose it in the box';
}
async function stageSkip(manual){
  const id=curId();
  if(!id||F.staging||!inSkipModality())return;
  if(!manual&&(!S.autoSkipBox||F.staged))return;
  const say=m=>{if(manual)toast(m,true);};
  let data=null;
  try{data=JSON.parse((await navigator.clipboard.readText()).trim());}catch(e){say('Could not read the copied task. Click Copy & Log in Aura first.');return;}
  if(!data||!data.__sc3tf){say('Copy & Log this task in Aura first');return;}
  if(String(data.taskId)!==String(id)){say('Copied task '+data.taskId+' is not this task');return;}
  if(data.status!=='Skipped'){say('Aura has this task as '+data.status);return;}
  if(curId()!==id||F.staging)return;
  F.staging=true;
  try{
    const reason=String(data.skipExplanation||'').trim();
    const got=await openSkipBox(reason,String(data.comment||'').trim());
    if(curId()===id){F.id=id;F.staged=got;F.msg='';}
  }catch(e){F.msg=e.message;toast(e.message,true);}
  F.staging=false;renderDock();
}
function backOnGulp(){if(!document.hidden&&host.style.display!=='none')setTimeout(()=>stageSkip(false),200);}
window.addEventListener('focus',backOnGulp);
document.addEventListener('visibilitychange',backOnGulp);
/* ----- heartbeat timeline: V, H, R and AV jumping ----- */
function laneSvg(VD){
  const rows=[VD.M.V,VD.M.H,VD.M.R,VD.av],n=VD.n,G='#6ff0c6',Y_='#ffd166',R_='#ff7885';
  let s='<svg viewBox="0 0 100 136" preserveAspectRatio="none" style="background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(0,0,0,.32))">';
  rows.forEach((m,i)=>{
    if(!m||!m.vals.length)return;
    const base=i*34+30,fail=m.lim.fail,warn=m.lim.warn;
    const top=m.vals.reduce((a,p)=>Math.max(a,p[1]),fail)*1.05;
    const X=f=>((f-.5)/n*100).toFixed(2),Y=v=>(base-v/top*21).toFixed(2);
    const col=v=>v>=fail?R_:(warn!=null&&v>=warn?Y_:G);
    const lim=(v,c)=>'<line x1="0" x2="100" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="'+c+'" stroke-dasharray="3 3" opacity=".5" vector-effect="non-scaling-stroke"/>';
    /* rounded like the side charts: flat tangents, so every peak keeps its real height */
    const seg=(a,b)=>{const c=(((a[0]+b[0])/2-.5)/n*100).toFixed(2);return'C'+c+' '+Y(a[1])+' '+c+' '+Y(b[1])+' '+X(b[0])+' '+Y(b[1]);};
    const path={};let area='M'+X(m.vals[0][0])+' '+Y(m.vals[0][1]),worst=0;
    for(let j=1;j<m.vals.length;j++){
      const a=m.vals[j-1],b=m.vals[j],v=Math.max(a[1],b[1]),c=col(v);
      worst=Math.max(worst,v);area+=seg(a,b);
      path[c]=(path[c]||'')+'M'+X(a[0])+' '+Y(a[1])+seg(a,b);
    }
    const tint=col(worst),g='lg'+i;
    area+='L'+X(m.vals[m.vals.length-1][0])+' '+base+'L'+X(m.vals[0][0])+' '+base+'Z';
    s+='<defs><linearGradient id="'+g+'" gradientUnits="userSpaceOnUse" x1="0" y1="'+(base-21)+'" x2="0" y2="'+base+'"><stop offset="0" stop-color="'+tint+'" stop-opacity=".45"/><stop offset="1" stop-color="'+tint+'" stop-opacity="0"/></linearGradient></defs>';
    s+='<path d="'+area+'" fill="url(#'+g+')"/>'+lim(fail,'#ee8c84')+(i===3&&warn!=null?lim(warn,'#e8c53a'):'');
    /* glow = the same line drawn wide and faint, much cheaper than a blur filter */
    [[6,'.13'],[3.5,'.22'],[1.6,'1']].forEach(w=>{for(const c in path)s+='<path d="'+path[c]+'" fill="none" stroke="'+c+'" stroke-width="'+w[0]+'" opacity="'+w[1]+'" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';});
    /* peak dot: a zero-length round line stays a true circle on a stretched chart */
    const pk=m.vals.reduce((a,b)=>b[1]>a[1]?b:a),dot='M'+X(pk[0])+' '+Y(pk[1])+'h0';
    if(pk[1]>=.05)[[14,col(pk[1]),'.28'],[8,col(pk[1]),'1'],[3,'#fff','1']].forEach(d=>{s+='<path class="pkdot" d="'+dot+'" fill="none" stroke="'+d[1]+'" stroke-width="'+d[0]+'" opacity="'+d[2]+'" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';});
  });
  return s+'</svg>';
}

/* Alt+1..5 picks a reason, Alt+0 means task is OK (Alt+A already sends). Alt keeps Gulp's own keys free. */
const KEYS=MAIN_CHIPS.map(c=>c[0]);
window.addEventListener('keydown',e=>{
  if(!e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  const m=/^(?:Digit|Numpad)([0-5])$/.exec(e.code);
  if(!m||host.style.display==='none'||S.min||!host.isConnected||S.activeTab!=='main'||!flowReady()||F.staged)return;
  e.preventDefault();e.stopPropagation();
  const n=+m[1],want=n?KEYS[n-1]:null;
  F.pick=want;F.picked=true;F.edit=null;F.editing=false;F.more=false;F.sent=false;F.msg='';
  renderDock();
  const hit=$('#dock .dk-chips button.on')||$('#dock .dk-go');if(hit)hit.classList.add('pop');
},true);

/* ===== Window Controls ===== */
function setMin(m){
  if(S.min===m)return;
  S.min=m;
  clearTimeout(foldT);clearTimeout(foldT2);
  const on=reduceMotion()?0:1;
  if(m){
    /* fold in: the panel shrinks into the bubble's spot, then the bubble
       rises out of it */
    panel.classList.remove('unfold');
    panel.classList.add('fold');
    foldT=setTimeout(()=>{
      panel.style.display='none';
      panel.classList.remove('fold');
      host.style.transform='scale(1)';
      syncOrb();
      orb.style.display='flex';
      requestAnimationFrame(()=>{
        place(host.getBoundingClientRect().left,host.getBoundingClientRect().top);
        requestAnimationFrame(()=>orb.classList.add('on'));
      });
    },220*on);
  }else{
    /* fold out: the bubble sinks away while the panel grows back from
       the same spot */
    orb.classList.remove('on');
    orb.classList.add('away');
    /* the host eases from the bubble's 1:1 scale back to the panel scale */
    host.style.transition=on?'transform .34s cubic-bezier(.16,1,.3,1)':'';
    applyPanelSize();
    panel.style.display='flex';
    panel.classList.remove('fold');
    panel.classList.add('unfold');
    requestAnimationFrame(()=>{applyTab();place(host.getBoundingClientRect().left,host.getBoundingClientRect().top);});
    foldT=setTimeout(()=>{panel.classList.remove('unfold');host.style.transition='';},340*on);
    foldT2=setTimeout(()=>{orb.style.display='none';orb.classList.remove('away');},160*on);
  }
}
shadow.addEventListener('scroll',e=>{if(e.target.classList&&e.target.classList.contains('zrow')){zScroll[zKey(e.target)]=e.target.scrollLeft;syncZoneRows();}},true);
/* 3.0.1 L: the sun toggle */
$('#btnTheme').onclick=()=>{
  S.light=!S.light;persist();
  applySkin();syncThemeBtn();
  toast(S.light?'Light skin — same math, same layout':'Dark skin back');
};
$('#btnMin').onclick=()=>setMin(true);
$('#btnHide').onclick=()=>{host.style.display='none';};

function place(l,t){
  const r=host.getBoundingClientRect();
  const w=r.width||S.width,h=r.height||400;
  host.style.left=Math.max(8,Math.min(window.innerWidth-w-8,l))+'px';
  host.style.top=Math.max(8,Math.min(window.innerHeight-Math.min(h,90)-8,t))+'px';
  host.style.right='auto';
}
function savePos(){try{const r=host.getBoundingClientRect();localStorage.setItem('aura_scanner_pos',JSON.stringify({l:r.left,t:r.top}));}catch(e){}}

function drag(handle,onTap){
  handle.addEventListener('pointerdown',e=>{
    if(handle!==orb&&e.target.closest('button, input, select'))return;
    const r=host.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
    let moved=false;
    try{handle.setPointerCapture(e.pointerId);}catch(err){}
    const mv=ev=>{const dx=ev.clientX-sx,dy=ev.clientY-sy;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(moved)place(r.left+dx,r.top+dy);};
    const up=()=>{handle.removeEventListener('pointermove',mv);handle.removeEventListener('pointerup',up);if(moved)savePos();else if(onTap)onTap();};
    handle.addEventListener('pointermove',mv);
    handle.addEventListener('pointerup',up);
  });
}

let isResizing=false,rsX=0,rsW=0;
/* the corner grip changes only the width (the height follows the content).
   Widths are applied once per animation frame, and the graphs column is
   re-rendered the moment the drag crosses a tier boundary — so the panel
   tracks the pointer smoothly and never shows a missing column.           */
$('#resize').addEventListener('pointerdown',e=>{
  isResizing=true;rsX=e.clientX;
  const r=host.getBoundingClientRect();
  const scale=(+S.panelScale||100)/100;
  rsW=r.width/scale;
  host.style.left=r.left+'px';host.style.right='auto';
  try{$('#resize').setPointerCapture(e.pointerId);}catch(err){}
  e.stopPropagation();
});
$('#resize').addEventListener('pointermove',e=>{
  if(!isResizing)return;
  const scale=(+S.panelScale||100)/100;
  setWidth((rsW+(e.clientX-rsX))/scale,true);
});
$('#resize').addEventListener('pointerup',()=>{isResizing=false;persist();});
$('#resize').addEventListener('pointercancel',()=>{isResizing=false;persist();});

/* ===== Init ===== */
panel.style.width=S.width+'px';
applyPanelSize();
let savedPos=null;
try{savedPos=JSON.parse(localStorage.getItem('aura_scanner_pos')||'null');}catch(e){}
host.style.right='auto';
if(savedPos){place(savedPos.l,savedPos.t);}
else{const scale=(+S.panelScale||100)/100;place(window.innerWidth-S.width*scale-24,24);}
drag($('#hd'));
drag(orb,()=>setMin(false));
orb.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setMin(false);}});
$$('.tab-pane').forEach(pane=>{const first=pane.querySelector('.acc');if(first)first.classList.add('open');});
panel.classList.add('entering');
setTimeout(()=>panel.classList.remove('entering'),500);
ui();applySkin();syncThemeBtn();
requestAnimationFrame(()=>{applyTab();syncPanelUI();renderFrameRules();});
refreshCtx();
runAutoScan();
})();