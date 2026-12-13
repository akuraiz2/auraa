const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:900}});const p=h.page;
 await p.evaluate((me)=>{ADMIN_EMAILS.push(me);document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove());},H.ME);
 await p.click('#tab-admin').catch(()=>{});await p.waitForTimeout(800);
 // go to Shop admin: click any button with text Shop in admin nav
 const ok=await p.evaluate(()=>{const b=[...document.querySelectorAll('#view-admin button, #view-admin [role=tab]')].find(x=>/^\s*Shop\s*$/i.test(x.textContent));if(b){b.click();return true}return false});
 await p.waitForTimeout(600);
 await p.evaluate(()=>{const b=document.querySelector('[data-sat="pack"]');if(b)b.click()});await p.waitForTimeout(600);
 console.log('shop admin',ok,!!await p.$('#bg-file'));
 // make a 3 s animated webm
 const b64=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');const st=c.captureStream(30);const rec=new MediaRecorder(st,{mimeType:'video/webm'});const ch=[];rec.ondataavailable=e=>ch.push(e.data);rec.start();const t0=performance.now();
   await new Promise(r=>{function f(){const t=(performance.now()-t0)/1000;const g=x.createLinearGradient(0,0,640,360);g.addColorStop(0,'#0b1030');g.addColorStop(1,'#1fb3a6');x.fillStyle=g;x.fillRect(0,0,640,360);for(let i=0;i<14;i++){x.fillStyle='rgba(255,'+(150+i*7)+',80,.85)';x.beginPath();x.arc(320+Math.cos(t*1.5+i)*200,180+Math.sin(t*1.1+i*.7)*120,12+i,0,7);x.fill();}if(t<3)requestAnimationFrame(f);else r();}f();});
   rec.stop();await new Promise(r=>rec.onstop=r);const blob=new Blob(ch,{type:'video/webm'});const ab=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<ab.length;i+=32768)s+=String.fromCharCode.apply(null,ab.subarray(i,i+32768));return btoa(s);});
 await p.setInputFiles('#bg-file',{name:'test-orbs.webm',mimeType:'video/webm',buffer:Buffer.from(b64,'base64')});
 await p.waitForTimeout(9000);
 console.log('fields',await p.evaluate(()=>[document.getElementById('bg-name')&&document.getElementById('bg-name').value,document.getElementById('bg-price')&&document.getElementById('bg-price').value,document.getElementById('bg-desc')&&document.getElementById('bg-desc').value,(document.querySelector('.ap')||{}).textContent]));
 await p.evaluate(()=>{document.documentElement.setAttribute('data-theme','dark');document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-admin'));document.querySelectorAll('.toast,.toast-wrap').forEach(e=>e.remove());});await p.waitForTimeout(300);await p.evaluate(()=>{const a=document.querySelector('.ap');if(a)a.scrollIntoView({block:'start'});window.scrollBy(0,-120)});await p.waitForTimeout(300);
 await p.screenshot({path:__dirname+'/../output/16-admin-appraiser.png'});
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 await h.close();})();
