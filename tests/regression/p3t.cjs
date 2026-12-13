const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:900}});const p=h.page;
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-perf','full')});
 const alpha=()=>p.evaluate(()=>{const e=document.querySelector('.panel.glass');return getComputedStyle(e).backgroundColor});
 console.log('default panel',await alpha());
 await p.click('#settings-btn');await p.waitForTimeout(500);
 await p.click('[data-settings-tab="appearance"]');await p.waitForTimeout(300);
 await p.evaluate(()=>{const i=document.getElementById('pn-a');i.value=60;i.dispatchEvent(new Event('input',{bubbles:true}));const b=document.getElementById('pn-b');b.value=20;b.dispatchEvent(new Event('input',{bubbles:true}))});
 console.log('60% panel',await alpha(),'vars',await p.evaluate(()=>[getComputedStyle(document.documentElement).getPropertyValue('--panel-a'),getComputedStyle(document.documentElement).getPropertyValue('--pg-soft')]));
 await p.evaluate(()=>document.getElementById('grp-panels').scrollIntoView());await p.waitForTimeout(300);
 await p.screenshot({path:'pn.png'});
 await p.reload({waitUntil:'load'});await p.waitForTimeout(1500);
 console.log('after reload a=',await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--panel-a')));
 console.log('palette tiles',await p.evaluate(()=>[...document.querySelectorAll('.palette-tile .pt-name')].map(e=>e.textContent).join(',')));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
