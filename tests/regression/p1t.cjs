const H=require('../harness/harness.cjs');
const R='Lidar point shifting vertically';
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:900}});const p=h.page;
 const seed=async()=>{await p.evaluate((R)=>{const mk=(i,x)=>({id:'c'+i,x:x,n:9-i,t:Date.now()-i,rs:{[R]:9-i},p:0,h:0,u:0,a:1,au:0,m:{[R]:1},o:{}});
  const c=JSON.parse(localStorage.getItem('sc3tf.config.v3')||'{}');c.usage={r:{[R]:{n:20,t:Date.now()}},c:[mk(0,'Lidar rolling over 15 cm (frame 3-96)'),mk(1,'Lidar points shift on frame 1-80'),mk(2,'Object 30cm tall at frame 5')],seeded:true,dd:false};localStorage.setItem('sc3tf.config.v3',JSON.stringify(c));},R);};
 await seed(); await p.reload({waitUntil:'load'});await p.waitForTimeout(2000);
 await p.evaluate(()=>document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove()));
 await p.click('#tab-guide');await p.click('[data-nh="reasons"]');await p.waitForTimeout(800);
 // open the card
 await p.evaluate((R)=>{const b=document.querySelector('.rl-card[data-k="'+R+'"] .rl-tg');if(b&&!b.closest('.rl-card').classList.contains('open'))b.click()},R);await p.waitForTimeout(400);
 const txt=()=>p.evaluate((R)=>[...document.querySelectorAll('.rl-card[data-k="'+R+'"] .rl-chip .rl-t')].map(e=>e.textContent),R);
 console.log('texts',JSON.stringify(await txt()));
 await p.click('.rl-card[data-k="'+R+'"] .rl-chip:nth-child(1) [data-rl="down"]');await p.waitForTimeout(300);
 console.log('after down',JSON.stringify(await txt()));
 await p.click('.rl-card[data-k="'+R+'"] .rl-chip:nth-child(3) [data-rl="up"]');await p.waitForTimeout(300);
 const o1=await txt();console.log('after up',JSON.stringify(o1));
 for(const t of ['Camera is blurry','Road work visible']){await p.fill('.rl-card[data-k="'+R+'"] .rl-add input',t);await p.press('.rl-card[data-k="'+R+'"] .rl-add input','Enter');await p.waitForTimeout(200);}
 await p.evaluate(()=>{const b=document.querySelector('[data-rl="dedupe"]');if(b)b.click()});await p.waitForTimeout(300);
 console.log('after merge',JSON.stringify(await txt()),'cut=',await p.evaluate(()=>document.querySelectorAll('.rl-cut').length));
 await p.evaluate(()=>document.querySelector('.rl-card.open').scrollIntoView());await p.screenshot({path:'rl.png'});
 await p.reload({waitUntil:'load'});await p.waitForTimeout(1800);await p.evaluate(()=>document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove()));
 await p.click('#tab-guide');await p.click('[data-nh="reasons"]');await p.waitForTimeout(600);
 await p.evaluate((R)=>{const b=document.querySelector('.rl-card[data-k="'+R+'"] .rl-tg');if(b&&!b.closest('.rl-card').classList.contains('open'))b.click()},R);await p.waitForTimeout(300);
 console.log('after reload',JSON.stringify(await txt()));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
