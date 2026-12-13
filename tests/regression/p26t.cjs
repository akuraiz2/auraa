const H=require('../harness/harness.cjs');const fs=require('fs');const O=__dirname+'/../output/';
(async()=>{const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1440,height:900}});const p=h.page;
let cdn=0,gi=[];
await p.route('https://cdn.jsdelivr.net/**',r=>{cdn++;const f=__dirname+'/../fixtures/nsfwjs/'+r.request().url().split('/dist/')[1];r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':'application/javascript','access-control-allow-origin':'*'}});});
await p.route('https://api.giphy.com/**',r=>{const u=r.request().url();gi.push(u.match(/api_key=([^&]+)/)[1]);if(u.includes('api_key=k1')) return r.fulfill({status:429,body:'{}'});r.fulfill({status:200,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:JSON.stringify({data:[{images:{fixed_width:{url:'https://media.giphy.com/media/abc/200w.gif',width:'200',height:'150'},fixed_width_small:{url:'https://media.giphy.com/media/abc/100w.gif'}}}]})});});
await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());Store.set('sc3tf.mediaOk',true);});
await p.waitForTimeout(3000);await p.click('#tab-guide');await p.waitForTimeout(1000);
// 1) clean photo
await p.setInputFiles('#tf-file',__dirname+'/../fixtures/road.png');await p.waitForTimeout(800);
console.log('prev',await p.evaluate(()=>[document.getElementById('tf-prev').hidden,document.getElementById('tf-prev').textContent]),'toasts',await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent.trim())));await p.fill('#nh-q','Road batch view from the bridge');const t0=Date.now();await p.click('#nh-ask-btn');
await p.waitForFunction(()=>!document.getElementById('nh-ask-btn').disabled,null,{timeout:90000});
console.log('scan+post ms',Date.now()-t0,'cdn reqs',cdn);console.log('t2',await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent.trim())),await p.evaluate(()=>[AuraMedia.allowed(60),!!window.AuraTeam&&!!AuraTeam.scan, typeof AuraMedia.cfg]));
const b=await p.evaluate(()=>{const d=window.__fake;const c=d.docs?d.docs('board'):null;return c});
console.log('posted',await p.evaluate(()=>{const a=[...document.querySelectorAll('.tf-post')][0];return a?a.textContent.replace(/\s+/g,' ').slice(0,90):null}));
console.log('probs',await p.evaluate(async()=>{const m=await window.nsfwjs.load();const i=document.querySelector('.tf-img');const r=await m.classify(i);return r.map(x=>x.className+':'+x.probability.toFixed(3)).join(' ')}));
// 2) hold every photo
await p.evaluate(()=>window.__fake.setDoc('config/app',{team:{hold:true}}));await p.waitForTimeout(800);
await p.setInputFiles('#tf-file',__dirname+'/../fixtures/road.png');await p.waitForTimeout(600);
await p.fill('#nh-q','Second photo');await p.click('#nh-ask-btn');await p.waitForFunction(()=>!document.getElementById('nh-ask-btn').disabled,null,{timeout:60000});await p.waitForTimeout(500);
console.log('held chip',await p.evaluate(()=>[...document.querySelectorAll('.tf-k[data-k="held"]')].length),'toast',await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent.trim()).filter(t=>/check/.test(t))));
// 3) report someone else's post
const rid=await p.evaluate(()=>{const a=[...document.querySelectorAll('.tf-post')].find(x=>x.querySelector('[data-act="report"]'));return a?a.getAttribute('data-qid'):null});
console.log('report target',rid);
if(rid){await p.evaluate((id)=>{const a=document.querySelector('[data-qid="'+id+'"]');a.querySelector('[data-act="menu"]').click();},rid);await p.waitForTimeout(200);await p.click('[data-qid="'+rid+'"] [data-act="report"]');await p.waitForTimeout(300);
 const ok=await p.$('.cf-ok, [data-cf="ok"], .confirm-ok, .aura-confirm .btn.primary, .ac-ok');console.log('confirm btn',!!ok);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Report'&&!x.closest('.tf-menu'));b&&b.click();});await p.waitForTimeout(800);
 console.log('reported',await p.evaluate((id)=>JSON.stringify((window.__fake.getDoc('board/'+id)||{}).hid),rid),'reports',await p.evaluate(()=>{const d=window.__fake.docs?window.__fake.docs('reports'):null;return d?Object.keys(d).length:'?'}));
 console.log('admin sees it',await p.evaluate(()=>[...document.querySelectorAll('.tf-k[data-k="hid"]')].length));}
// 4) Control Center Team tab
await p.evaluate(()=>{ADMIN_EMAILS.push(state.user.email);});
await p.evaluate(()=>{const b=document.querySelector('[data-admin-tab="control"]');if(b)b.click();else if(window.openAdmin)openAdmin();});
await p.evaluate(()=>{const t=document.getElementById('tab-admin');if(t){t.hidden=false;t.click();}});await p.waitForTimeout(800);
await p.evaluate(()=>{const b=document.querySelector('[data-admin-tab="control"]');if(b)b.click();});await p.waitForTimeout(800);
await p.evaluate(()=>{const b=document.querySelector('[data-cct="team"]');if(b)b.click();});await p.waitForTimeout(1200);
console.log('cc team',await p.evaluate(()=>{const r=document.getElementById('cc-root');return r?r.textContent.replace(/\s+/g,' ').slice(0,700):null}));
await p.screenshot({path:O+'30-cc-team.png',fullPage:false});
await p.evaluate(()=>{const e=document.querySelector('#cc-root .cc-sec:last-child');e&&e.scrollIntoView()});await p.screenshot({path:O+'31-cc-queue.png'});
// 5) GIPHY rotation
await p.evaluate(()=>window.__fake.setDoc('config/media',{enabled:true,gifEnabled:true,giphyKey:'k1aaaaaa,k2bbbbbb,k3cccccc',maxKB:180,ttlDays:7,perUserPerDay:20,stopAtMB:700}));await p.waitForTimeout(800);
console.log('gifs',await p.evaluate(async()=>{try{const r=await AuraMedia.gifs('cat');return r.length}catch(e){return 'ERR '+e.message}}),'keys used',gi.map(k=>k.slice(0,2)).join(','),'cool',await p.evaluate(()=>localStorage.getItem('aura.giphy.cool')));
console.log('gifs2',await p.evaluate(async()=>{try{const r=await AuraMedia.gifs('dog');return r.length}catch(e){return 'ERR '+e.message}}),'keys used',gi.map(k=>k.slice(0,2)).join(','));
console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));process.exit(0)})();
