const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:820}});const p=h.page;
 const clean=()=>p.evaluate(()=>document.querySelectorAll('.tour-ov,.qg,.toast,.toast-wrap').forEach(e=>e.remove()));
 await p.evaluate(()=>{document.documentElement.setAttribute('data-theme','dark');document.documentElement.setAttribute('data-perf','full')});await clean();
 await p.click('#settings-btn');await p.waitForTimeout(500);
 await p.click('[data-settings-tab="appearance"]');await p.waitForTimeout(300);await clean();
 await p.screenshot({path:'h1.png'});
 await p.click('.style-tile[data-style="hud"]');await p.waitForTimeout(400);await clean();
 console.log('hud attr',await p.evaluate(()=>[document.documentElement.hasAttribute('data-hud'),document.documentElement.getAttribute('data-style'),getComputedStyle(document.documentElement).getPropertyValue('--accent')]));
 await p.screenshot({path:'h2.png'});
 await p.keyboard.press('Escape');await p.click('#settings-close').catch(()=>{});await p.waitForTimeout(400);await clean();
 await p.screenshot({path:'h3.png'});
 await p.evaluate(()=>{document.getElementById('tab-shop').hidden=false});await p.click('#tab-shop');await p.waitForTimeout(800);await p.click('[data-cat="ring"]');await p.waitForTimeout(400);await clean();
 await p.screenshot({path:'h4.png'});
 await p.reload({waitUntil:'load'});await p.waitForTimeout(1500);
 console.log('after reload hud',await p.evaluate(()=>document.documentElement.hasAttribute('data-hud')));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
