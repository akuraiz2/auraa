javascript (async () = {
   =====================================================================
     GULP SKIP STAGER + SC3 TASKFLOW - COMPLETE BOOKMARKLET
     ---------------------------------------------------------------------
     This is the FULL bookmarklet your original automation (untouched)
     plus the new Letterbox Briefing HUD replacing the old
     1080p edgecenter progress HUD.

     HOW TO INSTALL replace your entire existing bookmarklet URL with
     the complete contents of this file. Nothing to merge, nothing to
     edit. Works fully offline (no Google Fonts CDN - system fonts).

     Safety behavior is identical to your original bookmarklet
       - task ID from URL must match payload task ID
       - __sc3tf marker + status Skipped required
       - final Skip button is focused + highlighted only,
         NEVER auto-clicked (you confirm manually)
     ===================================================================== 

  const sleep = (ms) = new Promise((r) = setTimeout(r, ms));

  function fireMouse(el) {
    if (!el) return;
    [mousedown, mouseup, click].forEach((type) = {
      el.dispatchEvent(
        new MouseEvent(type, {
          bubbles true,
          cancelable true,
          view window,
          button 0,
        })
      );
    });
  }

   --- Letterbox Briefing HUD (same contract setProgressteardownabortNow) ---
  function createSkipStageOverlay() {
    use strict;

     ---------------------------------------------------------------
       0. namespace, checkpoint map, run state
    --------------------------------------------------------------- 
    var NS    = sc3tfLb;
    var STEPS = [
      ESTABLISHING TASK CONNECTION,    - checkpoint  8 
      READING CLIPBOARD PAYLOAD,       - checkpoint 24 
      VALIDATING TASK MATCH,           - checkpoint 42 
      OPENING SKIP DIALOG,             - checkpoint 64 
      SELECTING SKIP REASON,           - checkpoint 80 
      COMPOSING SKIP COMMENT,          - checkpoint 92 
      PREPARING FINAL ACTION           - checkpoint 100 
    ];
    var CUTS = [8, 24, 42, 64, 80, 92, 100];

    var progress = 0;       last real target received          
    var shownPct = 0;       number currently displayed         
    var failed   = false;
    var staged   = false;
    var finaleOn = false;
    var dead     = false;
    var failScheduled = false;
    var holdMs   = 2800;    how long the red state is held     

    var timers = [];
    var numTween = 0, lockRaf = 0;
    var root, styleNode, fill, pctNum, heading, label, statusEl, stepEl;
    var items = [];

     ---------------------------------------------------------------
       small helpers
    --------------------------------------------------------------- 
    function later(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }
    function clearTimers() {
      for (var i = 0; i  timers.length; i++) clearTimeout(timers[i]);
      timers.length = 0;
    }
    function h(tag, cls, txt) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (txt != null) n.textContent = txt;
      return n;
    }
    function pad(n) { return (n  10  0  ) + n; }

     ---------------------------------------------------------------
       1. repeat-run safety kill any previous instance first
          (also purges leftovers from the OLD edgecenter HUD)
    --------------------------------------------------------------- 
    (function removePrevious() {
      var oldIds = [sc3tfLbRoot, sc3tfLbStyle, gulp-edge-frame,
                    gulp-center-progress, gulp-stage-style, gulp-stage-fonts];
      for (var g = 0; g  oldIds.length; g++) {
        var n = document.getElementById(oldIds[g]);
        if (n && n.parentNode) n.parentNode.removeChild(n);
      }
      if (window.__sc3tfLbShim && window.alert === window.__sc3tfLbShim &&
          window.__sc3tfLbKeep) {
        window.alert = window.__sc3tfLbKeep;    undo a stale alert shim 
      }
      window.__sc3tfLbShim = null;
    })();

     ---------------------------------------------------------------
       2. alert relay - shows the REAL abort reason inside the HUD
          (the automation calls abortNow() then alert(reason);
           the relay reads that reason, displays it, and still lets
           the native alert appear untouched)
    --------------------------------------------------------------- 
    var keepAlert = window.__sc3tfLbKeep  window.alert;
    window.__sc3tfLbKeep = keepAlert;

    function shimAlert(msg) {
      var reason = (msg == null)    String(msg).replace(s+g,  ).trim();
      if (!dead && !staged) {
        if (!failed) {
          failNow(reason);
        } else if (reason) {
          statusEl.textContent = reason;
        }
      }
      var out = keepAlert.call(window, msg);    native alert fires as before 
       JS resumes here only after the user dismisses the alert   
      if (!dead && failed) scheduleFailureTeardown(holdMs);
      return out;
    }
    window.alert = shimAlert;
    window.__sc3tfLbShim = shimAlert;

     ---------------------------------------------------------------
       3. styles (single namespaced sheet, removed on cleanup)
    --------------------------------------------------------------- 
    var CSS = [
      '#sc3tfLbRoot,#sc3tfLbRoot {box-sizingborder-box;margin0;padding0;pointer-eventsnone}',
      '#sc3tfLbRoot{positionfixed;top0;left0;width100vw;height100vh;z-index2147483640;overflowhidden;',
      '  --uiPlus Jakarta Sans,Segoe UI Variable Text,Segoe UI,Inter,system-ui,-apple-system,Arial,sans-serif;',
      '  --monoJetBrains Mono,Cascadia Code,Cascadia Mono,Consolas,Roboto Mono,Menlo,monospace;',
      '  --acc#4fc9ff;--deep#2a9df4;--glowrgba(79,201,255,.5);--linergba(79,201,255,.26);',
      '  --ink#e9f3ff;--dim#7c90a7;--faintrgba(124,144,167,.42);',
      '  --haloDlinear-gradient(180deg,rgba(42,157,244,.15),rgba(42,157,244,0));',
      '  --haloUlinear-gradient(0deg,rgba(42,157,244,.15),rgba(42,157,244,0));',
      '  font-familyvar(--ui);colorvar(--ink);user-selectnone}',
      '#sc3tfLbRoot.finale{--acc#3ce08f;--deep#18b877;--glowrgba(60,224,143,.5);--linergba(60,224,143,.32);',
      '  --haloDlinear-gradient(180deg,rgba(24,184,119,.15),rgba(24,184,119,0));',
      '  --haloUlinear-gradient(0deg,rgba(24,184,119,.15),rgba(24,184,119,0))}',
      '#sc3tfLbRoot.failed{--acc#ff5464;--deep#c22636;--glowrgba(255,84,100,.42);--linergba(255,84,100,.32);',
      '  --haloDlinear-gradient(180deg,rgba(255,84,100,.10),rgba(255,84,100,0));',
      '  --haloUlinear-gradient(0deg,rgba(255,84,100,.10),rgba(255,84,100,0))}',

       page darkening 
      '#sc3tfLbRoot .sc3tf-lb-dim{positionabsolute;top0;left0;width100%;height100%;',
      '  backgroundrgba(4,8,17,.55);opacity0;transitionopacity .55s ease}',
      '#sc3tfLbRoot.on .sc3tf-lb-dim{opacity1}',
      '#sc3tfLbRoot.out .sc3tf-lb-dim{opacity0;transition-duration.65s}',

       letterbox bars top descends, bottom rises, synchronized 
      '#sc3tfLbRoot .sc3tf-lb-bar{positionabsolute;left0;width100%;',
      '  backgroundlinear-gradient(180deg,rgba(7,12,24,.985),rgba(7,12,24,.94));',
      '  -webkit-backdrop-filterblur(6px);backdrop-filterblur(6px);will-changetransform;',
      '  transitiontransform .62s cubic-bezier(.22,.9,.3,1),opacity .62s ease,border-color .35s ease}',
      '#sc3tfLbRoot .sc3tf-lb-barTop{top0;heightclamp(108px,15.5vh,170px);',
      '  transformtranslateY(-102%);border-bottom1px solid var(--line)}',
      '#sc3tfLbRoot .sc3tf-lb-barBottom{bottom0;heightclamp(206px,27.5vh,272px);',
      '  transformtranslateY(102%);border-top1px solid var(--line)}',
      '#sc3tfLbRoot.on .sc3tf-lb-bar{transformtranslateY(0)}',
      '#sc3tfLbRoot.out .sc3tf-lb-barTop{transformtranslateY(-102%)}',
      '#sc3tfLbRoot.out .sc3tf-lb-barBottom{transformtranslateY(102%)}',
      '#sc3tfLbRoot.on .sc3tf-lb-bar{box-shadow0 0 70px rgba(8,40,80,.35)}',

       soft ambient edge glow emanating from each bar into the page 
      '#sc3tfLbRoot .sc3tf-lb-barTopafter{content;positionabsolute;left0;right0;bottom-120px;height120px;',
      '  backgroundvar(--haloD);opacity0;transitionopacity .9s ease .2s}',
      '#sc3tfLbRoot .sc3tf-lb-barBottomafter{content;positionabsolute;left0;right0;top-120px;height120px;',
      '  backgroundvar(--haloU);opacity0;transitionopacity .9s ease .2s}',
      '#sc3tfLbRoot.on .sc3tf-lb-barafter{opacity1}',

       top bar briefing head 
      '#sc3tfLbRoot .sc3tf-lb-inner{height100%}',
      '#sc3tfLbRoot .sc3tf-lb-barTop .sc3tf-lb-inner{displayflex;align-itemscenter;',
      '  justify-contentspace-between;gap24px;padding0 clamp(22px,4.5vw,64px)}',
      '#sc3tfLbRoot .sc3tf-lb-headL{min-width0}',
      '#sc3tfLbRoot .sc3tf-lb-label{font-familyvar(--mono);font-weight600;font-size10px;line-height1;',
      '  letter-spacing.42em;colorvar(--acc);text-transformuppercase;margin-bottom9px;transitioncolor .3s}',
      '#sc3tfLbRoot .sc3tf-lb-heading{font-familyvar(--ui);font-weight800;',
      '  font-sizeclamp(18px,2.7vh,26px);line-height1.12;letter-spacing.015em;colorvar(--ink)}',
      '#sc3tfLbRoot.failed .sc3tf-lb-heading{color#ff5464;animationsc3tfLbFail 1.6s ease-in-out infinite}',
      '#sc3tfLbRoot .sc3tf-lb-status{margin-top8px;font-familyvar(--ui);font-sizeclamp(12px,1.5vh,13.5px);',
      '  line-height1.45;colorvar(--dim);max-width64ch;overflowhidden;',
      '  text-overflowellipsis;white-spacenowrap}',
      '#sc3tfLbRoot.failed .sc3tf-lb-status{color#ff97a0}',
      '#sc3tfLbRoot .sc3tf-lb-pct{font-familyvar(--mono);font-weight700;font-sizeclamp(22px,3.2vh,32px);',
      '  line-height1;colorvar(--acc);font-variant-numerictabular-nums;text-alignright;',
      '  min-width4.6ch;flexnone;transitioncolor .3s}',
      '#sc3tfLbRoot .sc3tf-lb-sym{font-size.55em;font-weight600;colorvar(--dim);margin-left3px}',

       progress track on the bottom edge of the top bar + sweep 
      '#sc3tfLbRoot .sc3tf-lb-track{positionabsolute;left0;right0;bottom0;height2px;',
      '  backgroundrgba(70,100,140,.18)}',
      '#sc3tfLbRoot .sc3tf-lb-fill{positionabsolute;top0;left0;width100%;height100%;',
      '  transform-origin0 50%;transformscaleX(0);',
      '  backgroundlinear-gradient(90deg,var(--deep),var(--acc));',
      '  box-shadow0 0 12px var(--glow);transitiontransform .5s cubic-bezier(.25,.8,.3,1)}',
      '#sc3tfLbRoot .sc3tf-lb-sweep{positionabsolute;top-1px;left0;width130px;height4px;',
      '  backgroundlinear-gradient(90deg,rgba(140,228,255,0),rgba(140,228,255,.8),rgba(140,228,255,0));',
      '  transformtranslateX(-140px);animationsc3tfLbSweep 2.8s linear infinite;opacity0}',
      '#sc3tfLbRoot.on .sc3tf-lb-sweep{opacity.9}',
      '#sc3tfLbRoot.failed .sc3tf-lb-sweep{animation-play-statepaused;opacity.15}',
      '#sc3tfLbRoot.finale .sc3tf-lb-sweep{opacity.55}',
      '@keyframes sc3tfLbSweep{from{transformtranslateX(-140px)}to{transformtranslateX(calc(100vw + 140px))}}',

       bottom bar the operation log 
      '#sc3tfLbRoot .sc3tf-lb-barBottom .sc3tf-lb-inner{displayflex;flex-directioncolumn;',
      '  justify-contentcenter;padding10px clamp(22px,4.5vw,64px)}',
      '#sc3tfLbRoot .sc3tf-lb-logHead{displayflex;justify-contentspace-between;align-itemsbaseline;',
      '  font-familyvar(--mono);font-weight600;font-size9.5px;letter-spacing.36em;color#41546b;',
      '  text-transformuppercase;padding-bottom9px;margin-bottom10px;',
      '  border-bottom1px solid rgba(80,105,135,.15)}',
      '#sc3tfLbRoot .sc3tf-lb-step{letter-spacing.22em;color#4f657e;transitioncolor .3s}',
      '#sc3tfLbRoot.finale .sc3tf-lb-step{color#3ce08f}',
      '#sc3tfLbRoot .sc3tf-lb-log{list-stylenone}',
      '#sc3tfLbRoot .sc3tf-lb-item{displayflex;align-itemscenter;gapclamp(10px,1.4vw,18px);',
      '  padding3px 0;colorvar(--faint);opacity0;transformtranslateY(7px);',
      '  transitionopacity .45s ease,transform .45s ease,color .3s ease}',
      '#sc3tfLbRoot.on .sc3tf-lb-item{opacity1;transformtranslateY(0)}',
      '#sc3tfLbRoot .sc3tf-lb-mk{width6px;height6px;border1px solid var(--acc);flexnone;',
      '  opacity0;transformscale(.4);transitionopacity .25s,transform .25s,border-color .3s}',
      '#sc3tfLbRoot .sc3tf-lb-item.active .sc3tf-lb-mk{opacity1;transformscale(1);',
      '  animationsc3tfLbMk 1.7s ease-in-out infinite}',
      '#sc3tfLbRoot .sc3tf-lb-num{font-familyvar(--mono);font-weight600;',
      '  font-sizeclamp(10px,1.2vh,11.5px);letter-spacing.1em;colorvar(--faint);flexnone;',
      '  transitioncolor .25s}',
      '#sc3tfLbRoot .sc3tf-lb-txt{font-familyvar(--mono);font-weight500;',
      '  font-sizeclamp(11px,1.35vh,12.5px);line-height1.55;letter-spacing.13em;',
      '  text-transformuppercase;transitioncolor .25s}',
      '#sc3tfLbRoot .sc3tf-lb-item.active{colorvar(--acc)}',
      '#sc3tfLbRoot .sc3tf-lb-item.active .sc3tf-lb-num{colorvar(--acc)}',
      '#sc3tfLbRoot .sc3tf-lb-item.active .sc3tf-lb-txt{text-shadow0 0 14px var(--glow)}',
      '#sc3tfLbRoot .sc3tf-lb-item.done{color#96abc2}',
      '#sc3tfLbRoot .sc3tf-lb-item.done .sc3tf-lb-num{color#3f6079}',
      '#sc3tfLbRoot.finale .sc3tf-lb-item.done{color#7fd9ab}',
      '#sc3tfLbRoot.finale .sc3tf-lb-item.done .sc3tf-lb-num{color#2c7a54}',
      '#sc3tfLbRoot.failed .sc3tf-lb-item.active{color#ff5464}',
      '#sc3tfLbRoot.failed .sc3tf-lb-item.active .sc3tf-lb-num{color#ff5464}',
      '#sc3tfLbRoot.failed .sc3tf-lb-item.active .sc3tf-lb-txt{text-shadow0 0 14px rgba(255,84,100,.45)}',
      '#sc3tfLbRoot.failed .sc3tf-lb-item.active .sc3tf-lb-mk{border-color#ff5464;opacity1;',
      '  transformscale(1);animationnone}',
      '@keyframes sc3tfLbMk{0%,100%{opacity1}50%{opacity.4}}',
      '@keyframes sc3tfLbFail{0%,100%{opacity1}50%{opacity.72}}',

       target-lock finale (emerald corner brackets on the Skip button) 
      '#sc3tfLbRoot .sc3tf-lb-lock{positionfixed;transitionopacity .55s ease}',
      '#sc3tfLbRoot .sc3tf-lb-lock.off{opacity0}',
      '#sc3tfLbRoot .sc3tf-lb-brk{positionabsolute;border2px solid #3ce08f;opacity0;',
      '  filterdrop-shadow(0 0 6px rgba(60,224,143,.55));',
      '  transitiontransform .55s cubic-bezier(.2,.85,.25,1),opacity .35s ease}',
      '#sc3tfLbRoot .sc3tf-lb-brk.show{opacity1}',
      '#sc3tfLbRoot .sc3tf-lb-brk-tl{left0;top0;border-right0;border-bottom0}',
      '#sc3tfLbRoot .sc3tf-lb-brk-tr{right0;top0;border-left0;border-bottom0}',
      '#sc3tfLbRoot .sc3tf-lb-brk-bl{left0;bottom0;border-right0;border-top0}',
      '#sc3tfLbRoot .sc3tf-lb-brk-br{right0;bottom0;border-left0;border-top0}',
      '#sc3tfLbRoot .sc3tf-lb-lock.live{animationsc3tfLbPulse 1.4s ease-in-out infinite}',
      '#sc3tfLbRoot .sc3tf-lb-tag{positionabsolute;left50%;transformtranslateX(-50%);',
      '  topcalc(100% + 13px);font-familyvar(--mono);font-weight600;font-size10px;',
      '  letter-spacing.32em;text-transformuppercase;color#3ce08f;',
      '  backgroundrgba(5,18,12,.85);border1px solid rgba(60,224,143,.45);',
      '  padding6px 13px 5px 16px;white-spacenowrap;opacity0;transitionopacity .45s ease .1s}',
      '#sc3tfLbRoot .sc3tf-lb-tag.show{opacity1}',
      '@keyframes sc3tfLbPulse{0%,100%{opacity1}50%{opacity.84}}',

       accessibility honor reduced-motion 
      '@media (prefers-reduced-motionreduce){',
      '  #sc3tfLbRoot .sc3tf-lb-sweep{animationnone;opacity.4}',
      '  #sc3tfLbRoot .sc3tf-lb-item.active .sc3tf-lb-mk{animationnone}',
      '  #sc3tfLbRoot.failed .sc3tf-lb-heading{animationnone}',
      '  #sc3tfLbRoot .sc3tf-lb-lock.live{animationnone}',
      '  #sc3tfLbRoot .sc3tf-lb-bar,#sc3tfLbRoot .sc3tf-lb-item{transition-duration.18s}}'
    ].join(n);

     ---------------------------------------------------------------
       4. build the DOM
    --------------------------------------------------------------- 
    styleNode = document.createElement(style);
    styleNode.id = NS + Style;
    styleNode.textContent = CSS;
    (document.head  document.documentElement).appendChild(styleNode);

    root = h(div, sc3tf-lb-root);
    root.id = NS + Root;

    var dim = h(div, sc3tf-lb-dim);

     top letterbox bar the briefing head 
    var barT = h(div, sc3tf-lb-bar sc3tf-lb-barTop);
    var innerT = h(div, sc3tf-lb-inner);
    var headL = h(div, sc3tf-lb-headL);
    label = h(div, sc3tf-lb-label, SC3 TASKFLOW SYSTEM);
    heading = h(div, sc3tf-lb-heading, INITIALIZING OPERATION);
    statusEl = h(div, sc3tf-lb-status, Establishing operation channel);
    headL.appendChild(label);
    headL.appendChild(heading);
    headL.appendChild(statusEl);
    var pct = h(div, sc3tf-lb-pct);
    pctNum = h(span, sc3tf-lb-n, 0);
    var sym = h(span, sc3tf-lb-sym, %);
    pct.appendChild(pctNum);
    pct.appendChild(sym);
    innerT.appendChild(headL);
    innerT.appendChild(pct);
    var track = h(div, sc3tf-lb-track);
    fill = h(div, sc3tf-lb-fill);
    var sweep = h(div, sc3tf-lb-sweep);
    track.appendChild(fill);
    track.appendChild(sweep);
    barT.appendChild(innerT);
    barT.appendChild(track);

     bottom letterbox bar the operation log 
    var barB = h(div, sc3tf-lb-bar sc3tf-lb-barBottom);
    var innerB = h(div, sc3tf-lb-inner);
    var logHead = h(div, sc3tf-lb-logHead);
    logHead.appendChild(h(span, null, OPERATION LOG));
    stepEl = h(span, sc3tf-lb-step, STEP 0107);
    logHead.appendChild(stepEl);
    var list = h(ol, sc3tf-lb-log);
    for (var i = 0; i  STEPS.length; i++) {
      var it = h(li, sc3tf-lb-item);
      it.appendChild(h(span, sc3tf-lb-mk));
      it.appendChild(h(span, sc3tf-lb-num, pad(i + 1)));
      it.appendChild(h(span, sc3tf-lb-txt, STEPS[i]));
      list.appendChild(it);
      items.push(it);
    }
    innerB.appendChild(logHead);
    innerB.appendChild(list);
    barB.appendChild(innerB);

    root.appendChild(dim);
    root.appendChild(barT);
    root.appendChild(barB);
    (document.body  document.documentElement).appendChild(root);

     staggered log entrance, then clear the delays for live updates 
    for (var j = 0; j  items.length; j++) {
      var d = (170 + j  80);
      items[j].style.transitionDelay = d + ms, + d + ms,0ms;
    }
    void root.offsetHeight;              force reflow so transitions run 
    root.classList.add(on);            bars slide in, dim fades in    
    syncLog();
    later(function () {
      for (var k = 0; k  items.length; k++) {
        items[k].style.transitionDelay = 0ms,0ms,0ms;
      }
    }, 1250);

     ---------------------------------------------------------------
       5. log bookkeeping (driven ONLY by real checkpoints)
    --------------------------------------------------------------- 
    function syncLog() {
      if (failed) return;                log freezes on failure 
      var activeIdx = -1, m;
      for (m = 0; m  CUTS.length; m++) {
        if (progress  CUTS[m]) { activeIdx = m; break; }
      }
      for (m = 0; m  items.length; m++) {
        var c = sc3tf-lb-item;
        if (progress = CUTS[m]) c +=  done;
        else if (m === activeIdx) c +=  active;
        items[m].className = c;
      }
      stepEl.textContent = staged  COMPLETE
         STEP  + pad(activeIdx  0  7  activeIdx + 1) + 07;
    }

     ---------------------------------------------------------------
       6. setProgress(target, message, done)
    --------------------------------------------------------------- 
    function setProgressFn(target, message, done) {
      if (dead  failed) return;
      var t = Math.round(Number(target)  0);
      if (t  0) t = 0;
      if (t  100) t = 100;
      if (t  progress) progress = t;
      if (typeof message === string && message.length) {
        statusEl.textContent = message;
      }
      fill.style.transform = scaleX( + (progress  100) + );
      syncLog();
      tweenPct(progress);
      if (!staged && (done === true  progress = 100)) beginFinale(message);
    }

     the percentage number eases to the REAL target only 
    function tweenPct(to) {
      if (numTween) cancelAnimationFrame(numTween);
      var from = shownPct, t0 = 0, dur = 420;
      if (from === to) { pctNum.textContent = String(to); return; }
      numTween = requestAnimationFrame(function step(ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0)  dur);
        var e = 1 - Math.pow(1 - k, 3);
        shownPct = Math.round(from + (to - from)  e);
        pctNum.textContent = String(shownPct);
        if (k  1) numTween = requestAnimationFrame(step);
        else numTween = 0;
      });
    }

     ---------------------------------------------------------------
       7. the finale emerald shift, bars retract, target lock
    --------------------------------------------------------------- 
    function beginFinale(msg) {
      staged = true;
      finaleOn = true;
      root.classList.add(finale);
      heading.textContent = OPERATION STAGED;
      label.textContent = READY FOR FINAL REVIEW;
      statusEl.textContent = (typeof msg === string && msg.length)
         msg
         Skip control armed - review the highlighted button, then confirm manually.;
      syncLog();
      later(retractBars, 800);       bars out, page revealed 
      later(acquireTarget, 1150);    lock brackets onto the button 
      later(destroyAll, 5600);       full cleanup after the hold 
    }

    function retractBars() {
      if (dead) return;
      root.classList.remove(on);
      root.classList.add(out);
    }

    function acquireTarget() {
      if (dead) return;
      var tries = 0, btn = null;
      (function attempt() {
        if (dead) return;
        btn = findTarget();
        if (!btn && tries  6) { tries++; later(attempt, 110); return; }
        if (btn) lockOn(btn);
      })();
    }

     the automation focuses + highlights the Skip button before
       setProgress(100, ..., true) find it without touching it 
    function findTarget() {
      var a = document.activeElement;
      if (isTargetEl(a)) return a;

      var cand = document.querySelectorAll(button,[role='button']);
      var best = null, i, b, r;
      for (i = 0; i  cand.length; i++) {
        b = cand[i];
        if (root.contains(b)) continue;
        r = b.getBoundingClientRect();
        if (r.width  20  r.height  14) continue;
        if (r.bottom  0  r.right  0  r.top  window.innerHeight 
            r.left  window.innerWidth) continue;
        var cs = window.getComputedStyle(b);
        if (cs.display === none  cs.visibility === hidden 
            parseFloat(cs.opacity  1)  0.15) continue;
        var inline = b.getAttribute(style)  ;
        if (!best && outlinebox-shadowi.test(inline)) best = b;
      }
      if (best) return best;
      for (i = 0; i  cand.length; i++) {
        b = cand[i];
        if (root.contains(b)) continue;
        r = b.getBoundingClientRect();
        if (r.width  20  r.height  14) continue;
        if (skipi.test((b.textContent  ).replace(s+g,  ))) {
          best = b;
          break;
        }
      }
      return best;
    }
    function isTargetEl(a) {
      if (!a  a === document.body  a === document.documentElement) return false;
      if (root.contains(a)) return false;
      var tag = (a.tagName  ).toLowerCase();
      if (tag !== button && !(a.getAttribute && a.getAttribute(role) === button)) {
        return false;
      }
      var r = a.getBoundingClientRect();
      return r.width  20 && r.height  14;
    }

     four corner brackets start slightly outside the button,
       snap inward to its exact rect, glow emerald, hold, fade 
    function lockOn(btn) {
      var lock = h(div, sc3tf-lb-lock);
      var tag = h(div, sc3tf-lb-tag, CONFIRM SKIP);
      var corners = [tl, tr, bl, br];
      var brks = [];
      var pos = { l -1, t -1, w -1, h -1 };
      var i;

      function place() {
        var r = btn.getBoundingClientRect();
        pos = { l r.left, t r.top, w r.width, h r.height };
        lock.style.left = r.left + px;
        lock.style.top = r.top + px;
        lock.style.width = r.width + px;
        lock.style.height = r.height + px;
        var s = Math.max(14, Math.min(26, Math.round(Math.min(r.width, r.height)  0.6)));
        var off = Math.round(s  1.2 + 14);
        var t = {
          tl translate( + (-off) + px, + (-off) + px) scale(1.35),
          tr translate( + off + px, + (-off) + px) scale(1.35),
          bl translate( + (-off) + px, + off + px) scale(1.35),
          br translate( + off + px, + off + px) scale(1.35)
        };
        for (i = 0; i  4; i++) {
          var b = brks[i];
          b.style.width = s + px;
          b.style.height = s + px;
          b.style.transform = t[corners[i]];
        }
        tag.style.top = (r.bottom + 46 = window.innerHeight)
           calc(100% + 13px)
           -34px;
      }

      for (i = 0; i  4; i++) {
        brks.push(h(div, sc3tf-lb-brk sc3tf-lb-brk- + corners[i]));
        lock.appendChild(brks[i]);
      }
      lock.appendChild(tag);
      place();
      root.appendChild(lock);

      later(function () {
        for (var q = 0; q  4; q++) brks[q].classList.add(show);
      }, 40);
      later(function () {                  snap inward 
        for (var q = 0; q  4; q++) {
          brks[q].style.transform = translate(0,0) scale(1);
        }
      }, 330);
      later(function () {                  emerald pulse + confirm tag 
        lock.classList.add(live);
        tag.classList.add(show);
      }, 950);
      later(function () {                  release 
        lock.classList.add(off);
        tag.classList.remove(show);
      }, 4750);

       keep the brackets glued to the button if it moves 
      (function track() {
        if (dead) return;
        var r = btn.getBoundingClientRect();
        if (Math.abs(r.left - pos.l)  .5  Math.abs(r.top - pos.t)  .5 
            Math.abs(r.width - pos.w)  .5  Math.abs(r.height - pos.h)  .5) {
          pos.l = r.left; pos.t = r.top; pos.w = r.width; pos.h = r.height;
          lock.style.left = r.left + px;
          lock.style.top = r.top + px;
          lock.style.width = r.width + px;
          lock.style.height = r.height + px;
        }
        lockRaf = requestAnimationFrame(track);
      })();
    }

     ---------------------------------------------------------------
       8. failure path
    --------------------------------------------------------------- 
    function failNow(reason) {
      failed = true;
      root.classList.add(failed);
      heading.textContent = OPERATION ABORTED;
      statusEl.textContent = reason && reason.length
         reason
         Operation halted - awaiting abort detail.;
      fill.style.transition = transform .75s cubic-bezier(.4,0,.2,1) .18s;
      fill.style.transform = scaleX(0);        graceful retraction 
    }

    function scheduleFailureTeardown(ms) {
      if (failScheduled  dead) return;
      failScheduled = true;
      var hold = Math.max(900, ms);
      later(retractBars, hold);
      later(destroyAll, hold + 850);
    }

     ---------------------------------------------------------------
       9. teardown(delay)  abortNow(delay)  destroy
    --------------------------------------------------------------- 
    function teardownFn(delay) {
      if (dead) return;
      var ms = (typeof delay === number && delay  0)  delay  0;
      if (finaleOn) {
         the finale owns its own timeline let the lock finish,
           just make sure the bars are away 
        later(retractBars, Math.max(ms, 850));
        return;
      }
      later(retractBars, ms);
      later(destroyAll, ms + 750);
    }

    function abortNowFn(delay) {
      if (dead) return;
      holdMs = (typeof delay === number && delay  0)  delay  2800;
      if (staged) { later(destroyAll, 600); return; }
      if (!failed) failNow();
       if an alert follows, the alert relay schedules the teardown
         right after the user dismisses it (failScheduled guard);
         this timer is only the safety net for the no-alert case
         (e.g. clipboard prompt cancelled) retract after holdMs 
      later(function () {
        if (failScheduled  dead) return;
        failScheduled = true;
        retractBars();
        later(destroyAll, 850);
      }, holdMs);
    }

    function destroyAll() {
      if (dead) return;
      dead = true;
      clearTimers();
      if (numTween) cancelAnimationFrame(numTween);
      if (lockRaf) cancelAnimationFrame(lockRaf);
      if (root && root.parentNode) root.parentNode.removeChild(root);
      if (styleNode && styleNode.parentNode) {
        styleNode.parentNode.removeChild(styleNode);
      }
      if (window.alert === shimAlert) window.alert = keepAlert;
      if (window.__sc3tfLbShim === shimAlert) window.__sc3tfLbShim = null;
    }

     ---------------------------------------------------------------
       10. public contract - identical to the original HUD
    --------------------------------------------------------------- 
    return {
      setProgress setProgressFn,
      teardown    teardownFn,
      abortNow    abortNowFn
    };
  }

  const hud = createSkipStageOverlay();
  await hud.setProgress(8, Verifying active Gulp task...);

  const activeMatch =
    location.hash.match(id(d+))  location.href.match(id(d+));
  if (!activeMatch) {
    hud.abortNow();
    alert(Not on an active Gulp task.);
    return;
  }
  const activeTaskId = activeMatch[1];

  await hud.setProgress(24, `Task #${activeTaskId} active. Reading SC3 payload...`);

  let raw = ;
  try {
    raw = await navigator.clipboard.readText();
  } catch (e) {}

  if (!raw  raw.indexOf(__sc3tf) === -1) {
    raw = prompt(Clipboard blocked. Paste the SC3 TaskFlow payload);
  }
  if (!raw) {
    hud.abortNow();
    return;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    hud.abortNow();
    alert(Invalid SC3 payload.);
    return;
  }

  if (!data  !data.__sc3tf) {
    hud.abortNow();
    alert(Clipboard does not contain SC3 TaskFlow data.);
    return;
  }

  if (String(data.taskId) !== String(activeTaskId)) {
    hud.abortNow();
    alert(
      `SAFETY LOCK Task ID mismatch!nnPayload ${data.taskId}nGulp current ${activeTaskId}nnAborting.`
    );
    return;
  }

  if (data.status !== Skipped) {
    hud.abortNow();
    alert(`Task is marked as ${data.status} in SC3, not Skipped.`);
    return;
  }

  await hud.setProgress(42, Payload verified. Opening Skip modal...);

  const origReason = (data.skipExplanation  ).trim();
  let commentTarget = (data.comment  ).trim();

  const getOpenModal = () = {
    const el = document.querySelector(.ReactModal__Content--after-open);
    return el && el.textContent.includes(Skip this task)  el  null;
  };

  let modal = getOpenModal();
  if (!modal) {
    const saveBtn =
      document.querySelector('button[class=SaveButton]') 
      Array.from(document.querySelectorAll(button)).find(
        (b) = b.textContent.trim().toLowerCase() === save
      );

    if (!saveBtn  !saveBtn.previousElementSibling) {
      hud.abortNow();
      alert(Could not locate Save or 3-dots button.);
      return;
    }

    const threeDotsBtn =
      saveBtn.previousElementSibling.tagName === BUTTON
         saveBtn.previousElementSibling
         saveBtn.previousElementSibling.querySelector(button);

    if (!threeDotsBtn) {
      hud.abortNow();
      alert(Could not find the 3-dots button directly before Save.);
      return;
    }

    threeDotsBtn.click();
    await sleep(250);

    const allItems = Array.from(
      document.querySelectorAll(div, li, button, span, a)
    );
    const skipMenuItem =
      allItems.find(
        (el) =
          el.textContent.trim().toLowerCase() === skip task &&
          (el.children.length === 0 
            el.tagName === BUTTON 
            el.getAttribute(role) === menuitem)
      ) 
      allItems.find((el) = el.textContent.trim().toLowerCase() === skip task);

    if (!skipMenuItem) {
      hud.abortNow();
      alert(Could not find 'Skip task' inside the 3-dots menu.);
      return;
    }

    skipMenuItem.click();
    await sleep(350);
    modal = getOpenModal();
  }

  if (!modal) {
    hud.abortNow();
    alert(Skip modal did not open.);
    return;
  }

  await hud.setProgress(64, Loading skip reason options...);

  const control = modal.querySelector('.select__control, [class=select__control]');
  const input = modal.querySelector(
    '.select__control input, input[id^=react-select]'
  );

  if (!control) {
    hud.abortNow();
    alert(Could not find React-Select control.);
    return;
  }

  fireMouse(control);
  if (input) {
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent(keydown, {
        key ArrowDown,
        code ArrowDown,
        keyCode 40,
        which 40,
        bubbles true,
      })
    );
  }

  let options = [];
  for (let i = 0; i  15; i++) {
    await sleep(100);
    options = Array.from(
      document.querySelectorAll(
        '.select__option, [class=select__option], div[id=-option-]'
      )
    );
    if (options.length  0) break;
  }

  if (!options.length) {
    hud.abortNow();
    alert(React-Select options did not mount.);
    return;
  }

  await hud.setProgress(80, Selecting matching skip reason...);

  let picked = null;
  const oLower = origReason.toLowerCase();
  if (oLower.includes(camera) && oLower.includes(project)) {
    picked = options.find((el) = el.textContent.toLowerCase().includes(camera));
  } else if (oLower.includes(vertic)) {
    picked = options.find((el) = el.textContent.toLowerCase().includes(vertic));
  } else if (oLower.includes(freeway)) {
    picked = options.find((el) = el.textContent.toLowerCase().includes(freeway));
  } else if (oLower.includes(degraded)  oLower.includes(return)) {
    picked = options.find((el) = el.textContent.toLowerCase().includes(degraded));
  } else if (oLower.includes(horizont)) {
    picked = options.find((el) = el.textContent.toLowerCase().includes(horizont));
  }

  if (!picked) {
    picked = options.find((el) = {
      const t = el.textContent.trim().toLowerCase();
      return t === other  t === others;
    });
  }

  if (picked) {
    fireMouse(picked);
    await sleep(150);
  }

  await hud.setProgress(92, Filling comment field...);

  const textarea = modal.querySelector(textarea);
  if (textarea && commentTarget) {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      value
    ).set;
    nativeSetter.call(textarea, commentTarget);
    textarea.dispatchEvent(new Event(input, { bubbles true }));
    textarea.dispatchEvent(new Event(change, { bubbles true }));
    await sleep(100);
  }

  const submitBtn = Array.from(modal.querySelectorAll(button)).find(
    (b) = b.textContent.trim().toLowerCase() === skip task
  );

  if (submitBtn) {
    submitBtn.style.outline = 3px solid #10b981;
    submitBtn.style.outlineOffset = 2px;
    submitBtn.style.boxShadow = 0 0 15px rgba(16, 185, 129, 0.6);
    submitBtn.focus();

    const reasonLabel = picked  picked.textContent.trim()  Other;
    await hud.setProgress(
      100,
      `100% Ready — Task #${activeTaskId} (${reasonLabel})`,
      true
    );
    hud.teardown(1050);
    console.log(`[Gulp Stager] Staged task ${activeTaskId} ${reasonLabel}`);
  } else {
    await hud.setProgress(100, 100% Staged (Submit button not found), true);
    hud.teardown(1050);
    console.warn(Could not find 'Skip task' modal button to focus.);
  }
})();