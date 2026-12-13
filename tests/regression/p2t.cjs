const H=require('../harness/harness.cjs');const fs=require('fs');
const src=fs.readFileSync(__dirname+'/../../dist/index.html','utf8').replace(/\r\n/g,'\n');
const a=src.indexOf('      function refundPlan'), b=src.indexOf('      // resolves true when');
const code=src.slice(a,b);
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist'});const p=h.page;
 const r=await p.evaluate(async(code)=>{
  const set=(id,d)=>window.__fake.setDoc('users/'+id,d);
  set('a@x',{aura:1000000,auraSpent:500000,auraOwned:['i1','i2'],auraPaid:{i1:300000,i2:200000},auraEq:{bub:'i1',nm:'i2'},auraRing:'i1'});
  set('b@x',{aura:900000,auraSpent:300000,auraOwned:['i1']}); // legacy, no auraPaid
  set('c@x',{aura:10,auraSpent:0,auraOwned:[]});
  const fmt=n=>String(n);const sent=[];const AuraNotify={send:(e,o)=>sent.push(e+':'+o.text)};
  const f=new Function('db','firebase','fmt','AuraNotify','window',code+';return {refundPlan,refundRun}');
  const R=f(db,firebase,fmt,AuraNotify,{AuraNotify});
  const items=[{id:'i1',name:'Gold Ring',price:250000}];
  const plan=await R.refundPlan(items);
  const out={n:plan.n,total:plan.total,est:plan.est};
  await R.refundRun(plan);
  out.a=window.__fake.getDoc('users/a@x');out.b=window.__fake.getDoc('users/b@x');out.led=window.__fake.docs('refunds').length;out.sent=sent;
  const again=await R.refundPlan(items);out.again=again.n;
  return out;},code);
 console.log(JSON.stringify(r,null,1).slice(0,1400));
 await h.close();})();
