const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-theme','dark');document.getElementById('tab-shop').hidden=false;
  const t=Date.now();state.logEntries.push({entryId:'L1',taskId:'1465',taskLink:'https://labeling.robot.car/#/tasks/do/x/id/1465/queue/q',frames:100,objects:3,status:'Submitted',currentDate:tzDateKey(t),startISO:new Date(t-480000).toISOString(),endISO:new Date(t).toISOString(),loggedAtISO:new Date(t).toISOString(),syncStatus:'Synced'});});
 await p.context().grantPermissions(['clipboard-read','clipboard-write']);
 await p.keyboard.press('Alt+KeyR');await p.waitForTimeout(400);
 console.log('recopy toast',await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|')));
 await p.keyboard.press('Control+KeyK');await p.waitForTimeout(300);await p.keyboard.type('loadouts');await p.waitForTimeout(200);await p.keyboard.press('Enter');await p.waitForTimeout(900);
 console.log('palette->tab',await p.evaluate(()=>document.querySelector('.hc-m .hud-title h2')&&document.querySelector('.hc-m .hud-title h2').textContent));
 await p.click('[data-losave="0"]');await p.waitForTimeout(300);
 // equip a different bubble then wear Work back
 await p.click('[data-cat="ring"]');await p.waitForTimeout(300);
 const eqb=await p.$('.hc-card [data-eq]');if(eqb){await eqb.click();await p.waitForTimeout(300);}
 await p.click('[data-cat="load"]');await p.waitForTimeout(300);
 console.log('wear btn',!!await p.$('[data-lowear="0"]'));
 await p.click('[data-lowear="0"]');await p.waitForTimeout(400);
 console.log('wearing tag',await p.evaluate(()=>!!document.querySelector('.lo-card.on')),'doc load',await p.evaluate(()=>JSON.stringify((window.__fake.getDoc('users/'+state.user.email.toLowerCase())||{}).auraLoad)));
 await p.evaluate(()=>document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove()));
 await p.screenshot({path:'lo.png'});
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
