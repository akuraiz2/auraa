const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 const doc=()=>p.evaluate(()=>{const d=window.__fake.getDoc('users/'+state.user.email.toLowerCase())||{};return [d.aura,JSON.stringify(d.auraGift||null)]});
 await p.waitForTimeout(4800);console.log('after gift',await doc());
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.getElementById('tab-shop').hidden=false});
 await p.reload({waitUntil:'load'});await p.waitForTimeout(5000);console.log('after reload (no second gift)',await doc());
 await p.evaluate((me)=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());ADMIN_EMAILS.push(me);document.getElementById('tab-shop').hidden=false},H.ME);
 await p.click('#tab-shop');await p.waitForTimeout(600);
 console.log('menu',await p.evaluate(()=>[...document.querySelectorAll('.hc-menu .hc-mi span')].map(x=>x.textContent).join(', ')));
 for(const t of ['capture','dashboard','guide']){await p.click('#tab-'+t);await p.waitForTimeout(400);}
 console.log('admin tabs',await p.evaluate(()=>{const b=document.getElementById('shop-admin');return b?[...b.querySelectorAll('[data-sat]')].map(x=>x.textContent).join(','):'n/a'}));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
