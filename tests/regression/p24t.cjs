const H=require('../harness/harness.cjs');const O=__dirname+'/../output/';
(async()=>{const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
await p.emulateMedia({reducedMotion:'no-preference'});
await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-perf','full');document.getElementById('tab-shop').hidden=false;});
for(const i of [0,1,2]){await p.evaluate((i)=>AuraSys.preview(i),i);await p.waitForTimeout(i==2?3200:2600);await p.screenshot({path:O+'11-od'+i+'.png'});
 console.log('od',i,await p.evaluate(()=>{const e=document.getElementById('aura-fx');return e?[e.className,e.querySelector('.od-num b').textContent,e.querySelectorAll('.od-segs i.on').length,!!e.querySelector('canvas.afx-fire')]:null}));
 await p.evaluate(()=>{const e=document.getElementById('aura-fx');e&&e.click();});await p.waitForTimeout(500);}
console.log('closed',await p.evaluate(()=>!document.getElementById('aura-fx')));
await p.setViewportSize({width:390,height:844});await p.evaluate(()=>AuraSys.preview(1));await p.waitForTimeout(2600);await p.screenshot({path:O+'12-od-mobile.png'});
console.log('mobile overflow',await p.evaluate(()=>{const t=document.querySelector('#aura-fx .od-title');return t?[t.scrollWidth,t.clientWidth]:null}));
await p.evaluate(()=>{const e=document.getElementById('aura-fx');e&&e.remove();});await p.setViewportSize({width:1366,height:768});
await p.evaluate(()=>{document.documentElement.setAttribute('data-perf','off');AuraSys.preview(2)});await p.waitForTimeout(300);
console.log('perf off',await p.evaluate(()=>{const e=document.getElementById('aura-fx');return [e.className,e.querySelector('.od-num b').textContent]}));
await p.evaluate(()=>{const e=document.getElementById('aura-fx');e&&e.remove();document.documentElement.setAttribute('data-perf','full')});
// reason match settings
await p.evaluate(()=>window.__fake.setDoc('config/app',{eco:{game:{secs:90,pairs:4,plays:5,hint:true,easy:true},gameMult:[1,0.5,0.25]}}));await p.waitForTimeout(800);
await p.click('#tab-shop');await p.waitForTimeout(600);await p.click('[data-cat="game"]');await p.waitForTimeout(600);
console.log('intro',await p.evaluate(()=>document.querySelector('.rm').textContent.replace(/\s+/g,' ').slice(0,420)));
await p.click('[data-rmgo]');await p.waitForTimeout(400);
console.log('easy preview',await p.evaluate(()=>[document.querySelectorAll('.rm-card').length,document.querySelectorAll('.rm-card.up').length,!!document.querySelector('[data-rmpeek]')]));
await p.screenshot({path:O+'13-rm-easy.png'});
await p.waitForTimeout(3000);console.log('after 3s up',await p.evaluate(()=>document.querySelectorAll('.rm-card.up').length),'time',await p.evaluate(()=>document.querySelector('.rm-head b').textContent));
await p.click('[data-rmpeek]');await p.waitForTimeout(200);console.log('peek up',await p.evaluate(()=>[document.querySelectorAll('.rm-card.up').length,!!document.querySelector('[data-rmpeek]')]));
await p.waitForTimeout(1600);console.log('peek over',await p.evaluate(()=>document.querySelectorAll('.rm-card.up').length));
// solve
const cards=await p.evaluate(()=>[...document.querySelectorAll('.rm-card')].map(b=>b.getAttribute('data-rmc')));
const txt=await p.evaluate(()=>window.__rmCards?null:null);
// cheat: read rm via labels by peeking? just flip pairs by brute force
for(let a=0;a<cards.length;a++){for(let b=a+1;b<cards.length;b++){const done=await p.evaluate(([a,b])=>{const A=document.querySelector('[data-rmc="'+a+'"]'),B=document.querySelector('[data-rmc="'+b+'"]');if(!A||!B||A.disabled||B.disabled)return 'skip';A.click();const B2=document.querySelector('[data-rmc="'+b+'"]');if(B2.disabled){return 'try'}B2.click();return 'try'},[a,b]);if(done==='try')await p.waitForTimeout(1400);if(await p.evaluate(()=>!!document.querySelector('.rm-res')))break;}if(await p.evaluate(()=>!!document.querySelector('.rm-res')))break;}
console.log('result',await p.evaluate(()=>(document.querySelector('.rm-res')||{}).textContent));
await p.screenshot({path:O+'14-rm-done.png'});
// CC rows
await p.evaluate(()=>ADMIN_EMAILS.push(H_ME=state.user.email));
console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));process.exit(0)})();
