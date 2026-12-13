const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 console.log(await p.evaluate(()=>{const m=document.getElementById('grp-motion');const lp=document.querySelector('[data-appage="layout"]');return 'motion parent='+m.parentElement.getAttribute('data-appage')+' layout parent='+lp.parentElement.className+' palette in look='+document.getElementById('grp-palette').parentElement.getAttribute('data-appage')+' catalog panel ok='+!!document.querySelector('[data-settings-panel="catalog"]').parentElement.classList.contains('settings-main')}));
 await p.evaluate(()=>document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove()));
 await p.click('#settings-btn');await p.waitForTimeout(400);await p.click('[data-settings-tab="appearance"]');await p.click('[data-aptab="layout"]');await p.waitForTimeout(200);
 await p.check('input[name="cx-zoom"][value="1.1"]');await p.check('#cx-hc');await p.uncheck('#cx-sticky');
 console.log('zoom',await p.evaluate(()=>[document.documentElement.style.zoom,document.documentElement.hasAttribute('data-hc'),document.documentElement.hasAttribute('data-nosticky')]));
 await p.screenshot({path:'cx.png'});
 await p.click('[data-aptab="look"]');await p.evaluate(()=>{const i=document.getElementById('cx-acc');i.value='#3cb4ff';i.dispatchEvent(new Event('input',{bubbles:true}))});
 console.log('accent',await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--accent')));
 await p.reload({waitUntil:'load'});await p.waitForTimeout(1200);
 console.log('after reload',await p.evaluate(()=>[document.documentElement.style.zoom,getComputedStyle(document.documentElement).getPropertyValue('--accent'),document.documentElement.hasAttribute('data-hc')]));
 await p.click('#settings-btn');await p.waitForTimeout(300);await p.click('[data-settings-tab="appearance"]');await p.click('[data-aptab="effects"]');await p.waitForTimeout(200);
 console.log('comet disabled',await p.evaluate(()=>document.getElementById('cx-comet').disabled));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
