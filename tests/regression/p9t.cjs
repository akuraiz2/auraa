const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-theme','dark');document.getElementById('tab-shop').hidden=false});
 await p.click('#tab-shop');await p.waitForTimeout(600);await p.click('[data-cat="game"]');await p.waitForTimeout(300);
 const b0=await p.textContent('.hc-bal > b');
 await p.click('[data-rmgo]');await p.waitForTimeout(200);
 const known={};const done=new Set();
 const txt=i=>p.evaluate(i=>{const c=document.querySelector('[data-rmc="'+i+'"]');return c.textContent},i);
 const flip=async i=>{await p.click('[data-rmc="'+i+'"]');await p.waitForTimeout(60);return txt(i)};
 for(let i=0;i<12;i++){
   if(done.has(i))continue;
   const t=await flip(i);
   const m=Object.keys(known).find(k=>known[k]===t&&+k!==i&&!done.has(+k));
   if(m!==undefined){await flip(+m);done.add(i);done.add(+m);await p.waitForTimeout(80);continue;}
   known[i]=t;
   // flip next unknown
   let j=i+1;while(j<12&&(done.has(j)||known[j]!==undefined))j++;
   if(j>=12)break;
   const t2=await flip(j);known[j]=t2;
   if(t2===t){done.add(i);done.add(j);} else await p.waitForTimeout(750);
 }
 // finish remaining known pairs
 for(const a of Object.keys(known)){for(const b of Object.keys(known)){if(a<b&&known[a]===known[b]&&!done.has(+a)&&!done.has(+b)){await flip(+a);await flip(+b);done.add(+a);done.add(+b);}}}
 await p.waitForTimeout(800);
 console.log('res',await p.evaluate(()=>(document.querySelector('.rm-res')||{}).textContent),'bal',b0,'->',await p.textContent('.hc-bal > b'),'menu',await p.evaluate(()=>document.querySelector('[data-cat="game"] i').textContent));
 await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove()));
 await p.screenshot({path:'rm.png'});
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
