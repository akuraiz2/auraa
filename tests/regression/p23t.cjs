const H=require('../harness/harness.cjs');const O=process.env.SS||__dirname+'/../output/';
(async()=>{const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
await p.emulateMedia({reducedMotion:'no-preference'});
await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-perf','full');document.getElementById('tab-shop').hidden=false;});
await p.screenshot({path:O+'00-intro.png'});
await p.click('#tab-shop');await p.waitForTimeout(600);
await p.click('[data-cat="spin"]');await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove()));
console.log('neon',await p.evaluate(()=>[!!document.querySelector('.wh.wn .wn-disc'),document.querySelectorAll('.wn-static line').length,document.querySelectorAll('.wh-myths .wm-row').length,(document.querySelector('.wn-top')||{}).textContent]));
await p.screenshot({path:O+'01-wheel.png'});
await p.evaluate(()=>{window.__r=Math.random;Math.random=()=>0.9993;});
await p.click('[data-spin]');await p.waitForTimeout(300);
await p.evaluate(()=>{Math.random=window.__r;});
console.log('spinning',await p.evaluate(()=>!!document.querySelector('.wh.spinning')));
await p.waitForTimeout(5600);
console.log('holo',await p.evaluate(()=>{const r=document.querySelector('.fx-rev');return r?[!!r.querySelector('.fxh-card'),r.textContent.replace(/\s+/g,' ').slice(0,160)]:null}));
await p.waitForTimeout(1200);await p.screenshot({path:O+'02-holo.png'});
const act=await p.$('.fx-rev .fxb:not(.fx-ok)');console.log('act btn',!!act);
if(act){await act.click();await p.waitForTimeout(400);}
console.log('after act',await p.evaluate(()=>[localStorage.getItem('aura.cur'),localStorage.getItem('aura.comet.own'),(state.shop||{}).owned]));
await p.evaluate(()=>AuraFX.close&&AuraFX.close(true));await p.waitForTimeout(300);
// reel
await p.click('[data-wmode="reel"]');await p.waitForTimeout(500);
console.log('reel',await p.evaluate(()=>[!!document.querySelector('.wh.is-reel .wr-strip'),document.querySelectorAll('.wr-card').length,localStorage.getItem('aura.spinview')]));
await p.screenshot({path:O+'03-reel.png'});
await p.click('[data-spin]');await p.waitForTimeout(1500);await p.screenshot({path:O+'04-reel-go.png'});
await p.waitForTimeout(4600);await p.evaluate(()=>AuraFX.close&&AuraFX.close(true));await p.screenshot({path:O+'06-reel-done.png'});await p.click('[data-wmode="wheel"]');await p.waitForTimeout(400);await p.evaluate(()=>{window.__r=Math.random;Math.random=()=>0.995;});await p.click('[data-spin]');await p.waitForTimeout(300);await p.evaluate(()=>{Math.random=window.__r;});await p.waitForTimeout(5800);
console.log('decrypt',await p.evaluate(()=>{const r=document.querySelector('.fx-rev');return r?[!!r.querySelector('.fxd-card'),r.textContent.replace(/\s+/g,' ').slice(0,160)]:null}));
await p.waitForTimeout(900);await p.screenshot({path:O+'05-decrypt.png'});
await p.evaluate(()=>AuraFX.close(true));await p.waitForTimeout(400);await p.screenshot({path:O+'06b-wheel-won.png'});
// mythic list + try
await p.evaluate(()=>{const e=document.querySelector('.wh-myths');e&&e.scrollIntoView()});
console.log('myths',await p.evaluate(()=>[...document.querySelectorAll('.wm-row')].map(r=>r.textContent.replace(/\s+/g,' ').trim())));
const t=await p.$('[data-comet-try="x_glitch"]');if(t){await t.click();await p.waitForTimeout(200);}
await p.mouse.move(400,400);await p.mouse.move(700,420,{steps:8});await p.mouse.down();await p.mouse.up();await p.waitForTimeout(120);
await p.screenshot({path:O+'07-glitch.png'});
console.log('canvas',await p.evaluate(()=>{const c=document.querySelector('canvas.aura-comet,#aura-comet,canvas[data-comet]');return c?[c.id,c.className,getComputedStyle(c).display]:'none'}));
const tv=await p.$('[data-comet-try="x_void"]');if(tv){await tv.click();await p.waitForTimeout(200);}
await p.mouse.move(500,300);await p.mouse.move(800,350,{steps:8});await p.mouse.down();await p.mouse.up();await p.waitForTimeout(250);
await p.screenshot({path:O+'08-void.png'});
// perf off fallback
await p.evaluate(()=>{document.documentElement.setAttribute('data-perf','off');AuraFX.reveal({tier:'myt',label:'Mythic',name:'Test'});});
console.log('off rev',await p.evaluate(()=>!!document.querySelector('.fx-rev')));
await p.evaluate(()=>AuraFX.close(true));
console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));process.exit(0);})();
