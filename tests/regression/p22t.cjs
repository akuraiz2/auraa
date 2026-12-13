const H=require('../harness/harness.cjs');
(async()=>{const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
await p.emulateMedia({reducedMotion:'no-preference'});
await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-perf','full');document.getElementById('tab-shop').hidden=false;state.logEntries.push({entryId:'e1',status:'Submitted',loggedAtISO:new Date().toISOString(),startISO:new Date().toISOString(),syncStatus:'Synced'});});
await p.click('#tab-shop');await p.waitForTimeout(600);
console.log('fx-enter on tab',await p.evaluate(()=>!!document.querySelector('.hc-main.fx-enter')));
await p.click('[data-cat="spin"]');await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove()));
await p.evaluate(()=>{window.__r=Math.random;Math.random=()=>0.9993;});
await p.click('[data-spin]');await p.waitForTimeout(300);
await p.evaluate(()=>{Math.random=window.__r;});
console.log('spinning class',await p.evaluate(()=>!!document.querySelector('.wh.spinning')));
await p.screenshot({path:'fx/a-spinning.png'});
await p.waitForTimeout(5000);
console.log('reveal',await p.evaluate(()=>{const r=document.querySelector('.fx-rev');return r?[r.className,r.textContent]:null}),'particles',await p.evaluate(()=>document.querySelectorAll('.fx-p').length));
await p.waitForTimeout(700);await p.screenshot({path:'fx/b-reveal.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(500);
console.log('closed',await p.evaluate(()=>!document.querySelector('.fx-rev')),'res',await p.evaluate(()=>(document.querySelector('.wh-res')||{}).className));
// achievements
await p.click('[data-cat="ach"]');await p.waitForTimeout(700);
const b0=await p.textContent('.hc-bal > b');
await p.click('[data-ach]');await p.waitForTimeout(250);
await p.screenshot({path:'fx/c-claim.png'});
console.log('claim particles',await p.evaluate(()=>document.querySelectorAll('.fx-p').length),'plus',await p.evaluate(()=>(document.querySelector('.fx-plus')||{}).textContent),'stamp',await p.evaluate(()=>!!document.querySelector('.fx-stamp')),'rev',await p.evaluate(()=>!!document.querySelector('.fx-rev')));
await p.waitForTimeout(1500);console.log('bal',b0,'->',await p.textContent('.hc-bal > b'),'leftover nodes',await p.evaluate(()=>document.querySelectorAll('.fx-p,.fx-plus').length));
await p.evaluate(()=>AuraFX.close(true));
// goal
await p.evaluate(()=>AuraFX.goal());console.log('goal fx',await p.evaluate(()=>[document.getElementById('goal-bar').classList.contains('fx-done'),document.querySelectorAll('.fx-p').length]));
// perf off
await p.evaluate(()=>{document.documentElement.setAttribute('data-perf','off');AuraFX.reveal({tier:'myt',label:'Mythic',name:'Test'});AuraFX.burst(document.body,20)});
console.log('off: rev static',await p.evaluate(()=>[!!document.querySelector('.fx-rays'),(function(c){return c?getComputedStyle(c).animationName:'no card'})(document.querySelector('.fxd-card,.fxh-card')),document.querySelectorAll('.fx-p').length]));
await p.evaluate(()=>AuraFX.close(true));
console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));process.exit(0);})();
