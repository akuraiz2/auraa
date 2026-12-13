const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 await p.waitForTimeout(1500);
 console.log('admin?',await p.evaluate(()=>AuraApp.admin()));
 await p.evaluate(()=>window.__fake.setDoc('config/app',{health:{maint:{on:true,msg:'Updating, back at 9:00.'}},look:{theme:'dark',style:'hud',lock:true},content:{reasons:['Camera Blurry Issue','Lidar point shifting vertically','Road work'],goal:20,interval:9,lock:true}}));
 await p.waitForTimeout(1500);
 console.log('maint',await p.evaluate(()=>(document.getElementById('cc-maint')||{}).textContent),'theme',await p.evaluate(()=>[document.documentElement.getAttribute('data-theme'),document.documentElement.hasAttribute('data-hud')]),'reasons',await p.evaluate(()=>SKIP_REASONS.length),'goal',await p.evaluate(()=>[state.config.dailyGoal,state.config.intervalMinutes]));
console.log('lock inputs',await p.evaluate(()=>[document.getElementById('cfg-goal').disabled,document.getElementById('cfg-goal').value,document.getElementById('cfg-interval').disabled]));
 await p.evaluate(()=>window.__fake.setDoc('config/app',{health:{maint:{on:false},reloadAt:Date.now()+5}}));
 await p.waitForTimeout(800);
 console.log('reload toast',await p.evaluate(()=>[...document.querySelectorAll('.toast')].some(t=>/new version/i.test(t.textContent))));await p.evaluate(()=>window.__marker=1);await p.waitForTimeout(11000);console.log('reloaded',await p.evaluate(()=>window.__marker!==1));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
