const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 const run=(col,theme)=>p.evaluate(async([col,theme])=>{
   document.documentElement.setAttribute('data-theme',theme);
   const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#1a1f2b';x.fillRect(0,0,64,64);x.fillStyle=col;x.fillRect(0,20,64,30);
   const img=new Image();img.className='pgimg';img.setAttribute('data-ref','t-'+col);await new Promise(r=>{img.onload=r;img.src=c.toDataURL()});
   const L=document.getElementById('pgbg');L.hidden=false;L.setAttribute('data-t','t'+col);L.innerHTML='';L.appendChild(img);
   AuraBgMatch.read();
   return getComputedStyle(document.documentElement).getPropertyValue('--accent');
 },[col,theme]);
 console.log('teal dark',await run('#1fb3a6','dark'));
 console.log('red light',await run('#d8433b','light'));
 console.log('purple dark',await run('#7b4fd6','dark'));
 // CSS theme fallback
 console.log('css theme',await p.evaluate(()=>{const L=document.getElementById('pgbg');L.hidden=false;L.setAttribute('data-t','csst');L.innerHTML='<div style="position:absolute;inset:0;background:linear-gradient(#0b1020, rgb(230,120,40))"></div>';AuraBgMatch.read();return getComputedStyle(document.documentElement).getPropertyValue('--accent')}));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
