const H = require('../harness/harness.cjs');
const fs = require('fs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768},user:{me:'reaksa.heng@digitaldividedata.com',name:'Raid Admin',firstName:'Raid'}}); const p=h.page;
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());});
 await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="raid"]'); await p.waitForTimeout(500);
 if(!(await p.$('.raid-page'))) throw new Error('raid shop preview missing');
 fs.mkdirSync(__dirname+'/../output/p70',{recursive:true}); await p.screenshot({path:__dirname+'/../output/p70/01-raid-desktop.png',fullPage:true});
 const desktopText=await p.textContent('.raid-page');
 await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(300); await p.screenshot({path:__dirname+'/../output/p70/02-raid-phone.png',fullPage:true});
 await p.setViewportSize({width:1366,height:768}); await p.click('#tab-admin'); await p.waitForTimeout(600); const nav=await p.$('[data-admin-tab="raid-preview"]'); if(!nav) throw new Error('raid admin tab missing'); await nav.click(); await p.waitForTimeout(300);
 if(!(await p.$('#admin-panel-raid-preview .raid-page'))) throw new Error('raid admin preview missing');
 await p.screenshot({path:__dirname+'/../output/p70/03-admin-raid.png',fullPage:true});
 const counts=await p.evaluate(()=>({cards:document.querySelectorAll('.raid-boss-card').length,states:document.querySelectorAll('.raid-state-grid>div').length,overlays:document.querySelectorAll('.raid-overlay').length,svgs:document.querySelectorAll('.raid-boss-art svg').length}));
 console.log(JSON.stringify({counts,desktopText:desktopText.slice(0,120),errors:h.errors.filter(e=>!/qr\.png|404/.test(e))})); await h.close();
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
