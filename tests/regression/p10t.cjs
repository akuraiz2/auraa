const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-theme','dark');document.getElementById('tab-shop').hidden=false;
   const tz=x=>tzDateKey(x);const now=Date.now();
   for(let d=0;d<9;d++){const t=now-d*864e5;const day=tz(t);const n=d===2?0:16;for(let i=0;i<n;i++)state.logEntries.push({entryId:'s'+d+'_'+i,status:'Submitted',currentDate:day,loggedAtISO:new Date(t).toISOString(),syncStatus:'Synced'});}
 });
 await p.click('#tab-shop');await p.waitForTimeout(600);await p.click('[data-cat="ach"]');await p.waitForTimeout(300);
 console.log('menu',await p.evaluate(()=>document.querySelector('[data-cat="ach"] i').textContent),'streak',await p.textContent('.ac-streak b'),await p.textContent('.ac-shield b'));
 const b0=await p.textContent('.hc-bal > b');
 await p.click('[data-ach="t100"]');await p.waitForTimeout(800);
 console.log('bal',b0,'->',await p.textContent('.hc-bal > b'),'claimed?',await p.evaluate(()=>!!document.querySelector('.ac-card.claimed')),'doc',await p.evaluate(()=>JSON.stringify((window.__fake.getDoc('users/'+state.user.email.toLowerCase())||{}).auraAch)));
 await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove()));
 await p.screenshot({path:'ach.png'});
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
