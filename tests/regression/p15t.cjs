const H=require('../harness/harness.cjs');
const R='Lidar point shifting vertically';
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:900}});const p=h.page;
 await p.evaluate((R)=>{const mk=(i,x)=>({id:'c'+i,x:x,n:9-i,t:Date.now()-i,rs:{[R]:9-i},p:0,h:0,u:0,a:1,au:0,m:{[R]:1},o:{}});
  const c=JSON.parse(localStorage.getItem('sc3tf.config.v3')||'{}');c.usage={r:{[R]:{n:20,t:Date.now()}},c:[mk(0,'Lidar rolling over 15 cm (frame 3-96)'),mk(1,'Lidar points shift on frame 1-80'),mk(2,'Object 30cm tall at frame 5'),mk(3,'Road work visible'),{id:'c9',x:'Loose comment',n:1,t:Date.now(),rs:{},p:0,h:0,u:0,a:1,au:0,m:{},o:{}}],seeded:true,dd:true};localStorage.setItem('sc3tf.config.v3',JSON.stringify(c));},R);
 await p.reload({waitUntil:'load'});await p.waitForTimeout(2000);
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-theme','dark')});
 await p.click('#tab-guide');await p.click('[data-nh="reasons"]');await p.waitForTimeout(700);
 await p.click('.rl-navi[data-k="'+R+'"]');await p.waitForTimeout(400);
 console.log('cur',await p.evaluate(()=>document.querySelector('.rl-navi.on span').textContent),'pv',await p.evaluate(()=>[...document.querySelectorAll('.rl-pvc')].map(x=>x.textContent).join(' | ')));
 await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap,.rl-snack').forEach(e=>e.hidden=true));
 await p.evaluate(()=>document.querySelector('.rl-two').scrollIntoView());await p.waitForTimeout(200);
 await p.screenshot({path:'rl2.png'});
 // drag loose comment from pool onto another reason in nav
 const other=await p.evaluate((R)=>{const b=[...document.querySelectorAll('.rl-navi')].find(x=>x.getAttribute('data-k')!==R);return b.getAttribute('data-k')},R);
 await p.dragAndDrop('.rl-pool .rl-chip[data-id="c9"] .rl-t','.rl-navi[data-k="'+other+'"]');await p.waitForTimeout(400);
 console.log('dropped onto',other,'count now',await p.evaluate((o)=>document.querySelector('.rl-navi[data-k="'+o+'"] i').textContent,other));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
