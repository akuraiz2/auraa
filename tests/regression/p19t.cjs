const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.getElementById('tab-shop').hidden=false;const now=Date.now();for(let d=0;d<14;d++){const t=now-d*864e5;for(let i=0;i<(d<7?12+d:9);i++)state.logEntries.push({entryId:'w'+d+'_'+i,status:'Submitted',currentDate:tzDateKey(t),loggedAtISO:new Date(t).toISOString(),syncStatus:'Synced'});}});
 await p.click('#settings-btn');await p.waitForTimeout(300);await p.click('[data-settings-tab="appearance"]');await p.click('[data-aptab="layout"]');await p.check('#cx-hc');await p.waitForTimeout(3600);
 console.log('prefs doc',await p.evaluate(()=>JSON.stringify((window.__fake.getDoc('users/'+state.user.email.toLowerCase())||{}).auraPrefs||null).slice(0,160)));
 await p.click('[data-hud-close]');await p.waitForTimeout(300);
 await p.click('#tab-shop');await p.waitForTimeout(600);await p.click('[data-cat="ach"]');await p.waitForTimeout(300);
 await p.evaluate(()=>{document.documentElement.setAttribute('data-theme','dark');document.documentElement.setAttribute('data-hud','');document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove())});await p.waitForTimeout(300);await p.screenshot({path:__dirname+'/../output/17-achievements-weekly-recap.png'});console.log('week',await p.evaluate(()=>document.querySelector('.ac-week').textContent));
 // pull from another PC (newer)
 await p.evaluate(()=>AuraPrefs.pull({_at:Date.now()+1000,aura_cx_zoom:'1.1',aura_accent:'#ff3366'}));
 console.log('pulled',await p.evaluate(()=>[localStorage.getItem('aura.cx.zoom'),localStorage.getItem('aura.accent')]));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
