const H=require('../harness/harness.cjs');const O=__dirname+'/../output/';
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:820}});const p=h.page;
 await p.evaluate((me)=>{ADMIN_EMAILS.push(me);document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-theme','dark');document.documentElement.setAttribute('data-hud','');document.getElementById('tab-admin').hidden=false;
   window.__fake.setDoc('users/ann@digitaldividedata.com',{aura:300000,auraSpent:120000,auraOwned:['halo'],displayName:'Ann'});},H.ME);
 const clean=()=>p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap,.tour-ov,.qg').forEach(e=>e.remove()));
 await p.evaluate(()=>{document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-admin'))});
 await p.click('[data-admin-tab="control"]');await p.waitForTimeout(500);await clean();
 await p.screenshot({path:O+'18-cc-features.png'});
 await p.click('[data-set="feat.spin"][data-v="off"]');await p.click('[data-cct="eco"]');await p.waitForTimeout(200);
 await p.fill('[data-num="eco.paid.0"]','30000');await p.waitForTimeout(100);await clean();await p.screenshot({path:O+'19-cc-economy.png'});
 await p.click('[data-cct="health"]');await p.fill('[data-txt="health.banner.text"]','Shift starts at 8:00. Log every task.');await p.check('[data-chk="health.banner.on"]');await clean();await p.screenshot({path:O+'20-cc-health.png'});
 await p.click('[data-cc="preview"]');await p.waitForTimeout(400);
 console.log('preview banner',await p.evaluate(()=>!!document.getElementById('cc-banner')),'spin feat',await p.evaluate(()=>AuraApp.feat('spin')));
 await p.click('[data-cc="publish"]');await p.waitForTimeout(300);
 for(const b of await p.$$('button')){if((await b.textContent()).trim()==='Publish'){await b.click();break;}}
 await p.waitForTimeout(800);
 console.log('config/app',await p.evaluate(()=>{const d=window.__fake.getDoc('config/app');return d?[d.feat.spin,d.eco.paid[0],d.health.banner.on]:null}),'hist',await p.evaluate(()=>window.__fake.docs('config').filter(d=>(d.data||d).kind==='apphist'||String(d.id||'').startsWith('apph_')).length));
 await p.click('[data-cct="people"]');await p.waitForTimeout(800);await p.click('[data-urow="ann@digitaldividedata.com"]');await p.waitForTimeout(200);
 await p.fill('#cc-amt','50000');await p.fill('#cc-why','Great week');await p.click('[data-cc="aura"]');await p.waitForTimeout(800);
 console.log('ann',await p.evaluate(()=>JSON.stringify(window.__fake.getDoc('users/ann@digitaldividedata.com').aura)));
 await p.click('[data-urow="ann@digitaldividedata.com"]');await p.waitForTimeout(300);await clean();await p.screenshot({path:O+'21-cc-people.png'});
 await p.click('[data-cct="hist"]');await p.waitForTimeout(600);await clean();await p.screenshot({path:O+'22-cc-history.png'});
 await p.click('#tab-shop').catch(()=>{});await p.evaluate(()=>{document.getElementById('tab-shop').hidden=false});await p.click('#tab-shop');await p.waitForTimeout(600);
 console.log('shop menu',await p.evaluate(()=>[...document.querySelectorAll('.hc-menu .hc-mi span')].map(x=>x.textContent).join(', ')),'banner',await p.evaluate(()=>(document.getElementById('cc-banner')||{}).textContent));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
