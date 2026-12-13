const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:768}});const p=h.page;
 const ring3=`<svg viewBox="0 0 100 100"><defs><radialGradient id="g"><stop offset="0" stop-color="#ffd27a"/><stop offset=".6" stop-color="#e0a23a"/><stop offset="1" stop-color="#7a3cff" stop-opacity="0"/></radialGradient><filter id="f"><feGaussianBlur stdDeviation="2"/></filter><path id="orb" d="M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92"/></defs><circle cx="50" cy="50" r="44" fill="none" stroke="url(#g)" stroke-width="3" class="outer glowy" filter="url(#f)"/><g class="petals"><circle r="3" fill="#ffd27a"><animateMotion dur="6s" repeatCount="indefinite"><mpath href="#orb"/></animateMotion></circle><circle r="2" fill="#fff"><animate attributeName="opacity" values="0;1;0" dur="1.6s" begin="0.4s" repeatCount="indefinite"/><animateMotion dur="6s" begin="-3s" repeatCount="indefinite"><mpath href="#orb"/></animateMotion></circle></g><text x="50" y="98" text-anchor="middle" font-size="6" fill="#ffd27a">AURA</text><use href="#orb" fill="none" stroke="#fff" stroke-opacity=".2"/></svg>`;
 const pack={aura_pack:1,id:'engine-three',name:'Engine Three',items:[{id:'x_sun_crown',slot:'ring',name:'Sun Crown',desc:'Orbiting embers.',price:900000,svg:ring3,svg2:ring3,svg3:ring3,css:'& .ring-art .outer { animation: k_spin 9s linear infinite } & .ring-art .petals .k { opacity: 1 } @keyframes k_spin { to { transform: rotate(360deg) } }'},
  {id:'x_flame_badge',slot:'bd',name:'Flame Badge',desc:'Flicker.',price:150000,svg:'<svg viewBox="0 0 96 96"><path class="flame core-a" d="M48 8c10 20 30 30 30 52a30 30 0 0 1-60 0c0-18 14-24 30-52z" fill="#ff7a3c"><animate attributeName="fill" values="#ff7a3c;#ffd27a;#ff7a3c" dur="2s" repeatCount="indefinite"/></path></svg>',css:'& svg .flame { animation: k_f 1.2s ease-in-out infinite } @keyframes k_f { 50% { transform: scale(1.08) } }'}]};
 const bad=[
  ['script','<svg viewBox="0 0 24 24"><script>alert(1)</script></svg>'],
  ['onload','<svg viewBox="0 0 24 24" onload="alert(1)"><circle r="2"/></svg>'],
  ['ext href','<svg viewBox="0 0 24 24"><use href="https://evil/x.svg#a"/></svg>'],
  ['anim href','<svg viewBox="0 0 24 24"><a/><set attributeName="href" to="javascript:alert(1)"/></svg>'],
  ['set href2','<svg viewBox="0 0 24 24"><circle r="2"><set attributeName="onclick" to="x"/></circle></svg>'],
  ['values url','<svg viewBox="0 0 24 24"><circle r="2"><animate attributeName="fill" values="url(http://x);red" dur="2s"/></circle></svg>'],
  ['image','<svg viewBox="0 0 24 24"><image href="#a"/></svg>'],
  ['set href','<svg viewBox="0 0 24 24"><circle r="2"><set attributeName="href" to="x"/></circle></svg>'],['fast','<svg viewBox="0 0 24 24"><circle r="2"><animate attributeName="r" values="1;2" dur="0.1s"/></circle></svg>']];
 const r=await p.evaluate(([pack,bad])=>{
   const ok0=AuraShop.pkCheck(JSON.stringify(pack));const ok=ok0.R;
   const R2=Object.keys(ok);const res={keys:R2,okErrors:ok0.errors,items:ok.items&&ok.items.length,cssHasK:/k-petals|k-outer/.test(ok.css||''),artHasK:JSON.stringify(ok.items&&ok.items[0]&&ok.items[0].art||'').includes('k-outer')};
   res.bad=bad.map(([n,svg])=>{const t=AuraShop.pkCheck(JSON.stringify({aura_pack:1,id:"bad-pack",name:"Bad",items:[{id:"x_bad_one",slot:"bd",name:"Bad",desc:"x",price:10000,svg:svg}]}));return n+":"+(t.errors.length?"REJECTED "+t.errors[0].slice(0,60):"passed")});
   return res;},[pack,bad]);
 console.log(JSON.stringify(r,null,1));
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await p.evaluate(()=>{document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());document.documentElement.setAttribute('data-perf','full');document.documentElement.setAttribute('data-theme','dark');document.getElementById('tab-shop').hidden=false});
 await p.click('#tab-shop');await p.waitForTimeout(700);
 const st=await p.evaluate(()=>{const a=window.__ringArt['x_sun_crown'];if(!a)return false;const d=document.createElement('div');d.id='artv';d.style.cssText='position:fixed;left:400px;top:340px;width:320px;height:320px;background:#111;z-index:99999;display:flex;gap:10px';d.innerHTML='<div style="width:300px;height:300px">'+a[3].replace('<svg','<svg width="300" height="300"')+'</div>';document.body.appendChild(d);return true});console.log('in shop',st);
 if(st){await p.waitForTimeout(1500);await p.screenshot({path:'eng3.png',clip:{x:370,y:330,width:980,height:430}});}
 console.log('ERR2',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
