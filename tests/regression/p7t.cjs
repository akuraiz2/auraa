const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 const clean=()=>p.evaluate(()=>document.querySelectorAll('.tour-ov,.qg,.toast,.toast-wrap').forEach(e=>e.remove()));
 await p.evaluate(()=>{document.documentElement.setAttribute('data-theme','dark');document.documentElement.setAttribute('data-perf','full')});await clean();
 await p.click('#settings-btn');await p.waitForTimeout(500);await p.click('[data-settings-tab="appearance"]');await p.click('.style-tile[data-style="hud"]');await p.waitForTimeout(400);await clean();
 await p.screenshot({path:'s1.png'});
 await p.click('[data-settings-tab="profile"]');await p.waitForTimeout(300);await clean();await p.screenshot({path:'s2.png'});
 await p.click('[data-hud-close]');await p.waitForTimeout(400);
 console.log('closed',await p.evaluate(()=>!document.getElementById('settings-drawer').classList.contains('open')));
 await p.evaluate(()=>{document.getElementById('tab-shop').hidden=false});await p.click('#tab-shop');await p.waitForTimeout(800);await p.click('[data-cat="ring"]');await p.waitForTimeout(400);await clean();
 await p.screenshot({path:'s3.png'});
 await p.click('.hc-card:nth-child(4) .hc-name');await p.waitForTimeout(300);
 console.log('sel',await p.evaluate(()=>document.querySelector('.hc-sh b').textContent));
 await p.click('[data-cat="chat"]');await p.waitForTimeout(300);await clean();await p.screenshot({path:'s4.png'});
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 console.log('esc->capture',await p.evaluate(()=>document.getElementById('view-capture').classList.contains('active')));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
