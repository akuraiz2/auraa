const H=require('../harness/harness.cjs');const O=__dirname+'/../output/';
(async()=>{const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1440,height:900}});const p=h.page;
await p.emulateMedia({reducedMotion:'no-preference'});
await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-perf','full');});
const D=await p.evaluate(()=>tzDateKey(Date.now()));
await p.evaluate((D)=>{const F=window.__fake;F.setDoc('chatPresence/sovan.dy@digitaldividedata.com',{ts:Date.now(),name:'Sovan Dy',d:D,n:180,md:0,mdd:D});F.setDoc('chatPresence/chenda.sok@digitaldividedata.com',{ts:Date.now()-20*60000,name:'Chenda Sok',d:D,n:150,md:1,mdd:D});F.setDoc('chatPresence/dara.lim@digitaldividedata.com',{ts:Date.now(),name:'Dara Lim',d:D,n:40});
 F.setDoc('profiles/sovan.dy@digitaldividedata.com',{name:'Sovan Dy',pic:'',favs:[{id:'aurora',note:'The colours!'},{id:'n_gold',note:'Classic'}],good:['Lidar questions','Reason library'],stk:{kindness:2},love:['chenda.sok@digitaldividedata.com']});},D);
await p.waitForTimeout(3500);
await p.click('#tab-guide');await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove()));
console.log('mounted',await p.evaluate(()=>[!!document.querySelector('#tg-sky .tg-moon'),!!document.querySelector('#tg-side .tg-card'),document.querySelectorAll('.tf-kinds .nh-kind').length,AuraTeam.stars()]));
console.log('sky',await p.evaluate(()=>document.querySelector('.tg-sky-t').textContent));
// someone thanks me + a drop moment + hello
const bal0=await p.evaluate(()=>document.querySelector('#aura-life b')?document.querySelector('#aura-life b').textContent:'');
await p.evaluate(()=>{const F=window.__fake,now=Date.now();
 F.setDoc('board/t1',{email:'chenda.sok@digitaldividedata.com',name:'Chenda Sok',kind:'thanks',to:'smoke.tester@digitaldividedata.com',toName:'Smoke',why:'help',text:'You explained the bridge scans so clearly. Got it right on the next 12.',replies:[],createdAt:{toMillis:()=>now-600000},mt:['dara.lim@digitaldividedata.com','sovan.dy@digitaldividedata.com']});
 F.setDoc('board/m1',{email:'sovan.dy@digitaldividedata.com',name:'Sovan Dy',kind:'moment',sub:'drop',tier:'leg',item:'Starfield',text:'drop',replies:[],createdAt:{toMillis:()=>now-300000},rx:{cheer:['dara.lim@digitaldividedata.com']}});
 F.setDoc('board/m2',{email:'dara.lim@digitaldividedata.com',name:'Dara Lim',kind:'moment',sub:'hello',text:'joined the team.',replies:[],createdAt:{toMillis:()=>now-200000}});
 F.setDoc('board/m3',{email:'chenda.sok@digitaldividedata.com',name:'Chenda Sok',kind:'moment',sub:'best',text:'beat their own record: 48 tasks in a day.',replies:[],createdAt:{toMillis:()=>now-100000}});
 F.setDoc('board/q1',{email:'smoke.tester@digitaldividedata.com',name:'Smoke',kind:'question',text:'Point cloud doubles near a bridge: lidar rolling or point shifting?',replies:[{email:'sovan.dy@digitaldividedata.com',name:'Sovan Dy',text:'Point shifting vertically. Add the frame range to the note.',at:now-50000,thanks:['dara.lim@digitaldividedata.com']}],createdAt:{toMillis:()=>now-1200000}});
});
await p.waitForTimeout(2500);
console.log('toasts',await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent.trim()).slice(0,5)));
console.log('cards',await p.evaluate(()=>[...document.querySelectorAll('.tg-post')].map(a=>a.className.replace('nh-q tg-post ','')+': '+a.textContent.replace(/\s+/g,' ').slice(0,90))));
console.log('paid',await p.evaluate(()=>{const u=window.__fake.getDoc?window.__fake.getDoc('users/smoke.tester@digitaldividedata.com'):null;return u?[u.aura,Object.keys(u.teamPaid||{})]:'?'}));
// best answer
await p.click('[data-qid="q1"] .tf-cm-t');await p.waitForTimeout(300);
await p.click('[data-qid="q1"] [data-act="best"]');await p.waitForTimeout(600);
console.log('best',await p.evaluate(()=>{const b=document.querySelector('[data-qid="q1"] .tg-best');return b?b.textContent.replace(/\s+/g,' '):null}));
await p.click('[data-qid="q1"] [data-act="savelib"]');await p.waitForTimeout(300);
// me too + mood + handover
await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove()));
await p.click('[data-tg="mood"][data-v="0"]');await p.waitForTimeout(300);
await p.fill('#tg-hoin','Bridge batch half done, continue from frame 220');await p.press('#tg-hoin','Enter');await p.waitForTimeout(600);
console.log('handover',await p.evaluate(()=>document.querySelector('.tg-ho').textContent));
await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(200);await p.screenshot({path:O+'20-feed.png'});await p.evaluate(()=>document.querySelector('.tg-mo').scrollIntoView({block:'center'}));await p.screenshot({path:O+'20d-moments.png'});
await p.screenshot({path:O+'20b-feed-full.png',fullPage:true});
// Say thanks via composer
await p.click('.nh-kind[data-kind="thanks"]');await p.waitForTimeout(300);
console.log('extra',await p.evaluate(()=>document.getElementById('tg-extra').textContent.replace(/\s+/g,' ')));
await p.selectOption('#tg-to','sovan.dy@digitaldividedata.com');await p.click('.tg-why [data-v="tip"]');
await p.fill('#nh-q','Your reason library cleanup is a life saver.');await p.click('#nh-ask-btn');await p.waitForTimeout(900);
console.log('posted thanks',await p.evaluate(()=>{const a=[...document.querySelectorAll('.tg-thx')].map(x=>x.textContent.replace(/\s+/g,' ').slice(0,80));return a}));
await p.screenshot({path:O+'21-thanks-posted.png'});
// profile of Sovan
await p.click('[data-prof="sovan.dy@digitaldividedata.com"]');await p.waitForTimeout(800);
console.log('prof',await p.evaluate(()=>{const e=document.getElementById('tg-prof');return e?e.textContent.replace(/\s+/g,' ').slice(0,300):null}));
await p.screenshot({path:O+'22-profile.png'});
await p.click('[data-tp="love"]');await p.waitForTimeout(500);
console.log('love',await p.evaluate(()=>document.querySelector('[data-tp="love"]').textContent));
await p.click('[data-tp="close"]');
// own profile + edit
await p.evaluate(()=>AuraTeam.prof(state.user.email));await p.waitForTimeout(700);await p.screenshot({path:O+'23-own-profile.png'});
await p.click('[data-tp="edit"]');await p.waitForTimeout(300);await p.screenshot({path:O+'24-edit-profile.png'});
await p.fill('#tp-good','Night shifts, Helping new people');await p.click('[data-tp="save"]');await p.waitForTimeout(900);
console.log('saved prof',await p.evaluate(()=>JSON.stringify(window.__fake.getDoc?window.__fake.getDoc('profiles/smoke.tester@digitaldividedata.com'):null).slice(0,300)));
await p.evaluate(()=>{const e=document.getElementById('tg-prof');e&&e.remove()});
// full moon -> chest
await p.evaluate((D)=>window.__fake.setDoc('chatPresence/dara.lim@digitaldividedata.com',{ts:Date.now(),name:'Dara Lim',d:D,n:300}),D);await p.waitForTimeout(1600);
console.log('chest',await p.evaluate(()=>!!document.getElementById('tg-chest')));await p.waitForTimeout(2400);await p.screenshot({path:O+'25-chest.png'});
console.log('paid2',await p.evaluate(()=>{const u=window.__fake.getDoc?window.__fake.getDoc('users/smoke.tester@digitaldividedata.com'):null;return u?[u.aura,Object.keys(u.teamPaid||{})]:'?'}));
console.log('pres write',await p.evaluate(()=>JSON.stringify(window.__fake.getDoc?window.__fake.getDoc('chatPresence/smoke.tester@digitaldividedata.com'):null)));
console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));process.exit(0)})();
