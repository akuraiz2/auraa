// v5.50 cloud sync: two PCs on one account share the queue and the log through Realtime Database.
const H=require('../harness/harness.cjs');
(async()=>{
 const h=await H.launch({dir:__dirname+'/../../dist',viewport:{width:1366,height:900}});const A=h.page;
 const clean=(p)=>p.evaluate(()=>document.querySelectorAll('.tour-ov,.qg').forEach(e=>e.remove()));
 const add=async(p,n)=>{await p.fill('#url-input','https://labeling.robot.car/#/tasks/do/x/id/'+n+'/queue/q');await p.click('#add-task');await p.waitForTimeout(350);};
 const ids=(p)=>p.evaluate(()=>state.queue.map(t=>t.taskId).join(','));
 const cloudIds=()=>{const t=(((h.rtdb.root.u||{})['fake-uid']||{}).q||{}).t||{};return Object.values(t).sort((a,b)=>a.o-b.o).map(x=>x.taskId).join(',');};
 const wait=(p,ms)=>p.waitForTimeout(ms||1200);
 await clean(A);await wait(A,800);
 console.log('A status',JSON.stringify(await A.evaluate(()=>AuraSync.status())),'pill',await A.evaluate(()=>document.getElementById('storage-status-text').textContent));
 for(const n of [1001,1002,1003])await add(A,n);await wait(A);
 console.log('A queue',await ids(A),'| cloud',cloudIds());
 // PC B: fresh browser profile, same account
 const pb=await h.peer();const B=pb.page;await clean(B);await wait(B,1500);
 console.log('B opens',await ids(B));
 await add(A,1004);await wait(B);console.log('live: B after A adds 1004',await ids(B));
 // B removes 1002 the way the app does
 await B.evaluate(()=>{state.queue=state.queue.filter(t=>t.taskId!=='1002');recalcTimes();persistDrafts();renderQueue();});
 await wait(A);console.log('A after B removed 1002',await ids(A),'| cloud',cloudIds());
 // B goes offline: edits a comment and adds a task; A adds one meanwhile
 await B.evaluate(()=>window.__rtdbNet(false));
 await B.evaluate(()=>{const t=state.queue.find(t=>t.taskId==='1001');t.comment='edited offline on B';persistDrafts();});
 await add(B,1005);await add(A,1006);await wait(B,800);
 console.log('offline: B',await ids(B),'| A',await ids(A),'| pill B',await B.evaluate(()=>document.getElementById('storage-status-text').textContent));
 // reload B while still offline: its unsent writes are gone from memory; base must resend them
 await B.reload({waitUntil:'load'});await B.waitForSelector('#chat-fab:not([hidden])');await clean(B);await wait(B,2500);
 console.log('B after offline reload',await ids(B),'| comment',await B.evaluate(()=>(state.queue.find(t=>t.taskId==='1001')||{}).comment));
 await wait(A);console.log('A sees',await ids(A),'| comment',await A.evaluate(()=>(state.queue.find(t=>t.taskId==='1001')||{}).comment),'| 1002 back?',(await ids(A)).includes('1002'));
 // log: A logs 1003
 console.log('log result',await A.evaluate(async()=>{const t=state.queue.find(t=>t.taskId==='1003');t.project=PROJECTS[0];t.projectUnknown=false;t.frames=FRAMES[1];t.objects='3';t.status='Submitted';const r=await markLogged(t.id);return [r,JSON.stringify(t.errors||{})];}));await wait(A,1500);await wait(B,800);
 console.log('after A logs 1003: A',await ids(A),'| B',await ids(B),'| B log has it',await B.evaluate(()=>state.logEntries.some(e=>e.taskId==='1003'&&e.syncStatus!=='Voided')),'| cloud log days',Object.keys((((h.rtdb.root.u||{})['fake-uid']||{}).l)||{}).length);
 // typing on A defers remote changes until A leaves the field
 await A.evaluate(()=>{const i=[...document.querySelectorAll('#preview-slot input.text-input, #queue input.text-input, #queue textarea')].find(x=>x.offsetParent);if(i)i.focus();});
 const typing=await A.evaluate(()=>!!document.activeElement&&document.getElementById('queue').contains(document.activeElement));
 await add(B,1007);await wait(A);
 const during=await ids(A);await A.evaluate(()=>document.activeElement&&document.activeElement.blur());await wait(A,600);
 console.log('typing',typing,'| A while typing',during,'| A after blur',await ids(A));
 // PC C: brand new, nothing local -> gets queue and recent log
 const pc=await h.peer();const C=pc.page;await clean(C);await wait(C,2500);
 console.log('C opens',await ids(C),'| C log has 1003',await C.evaluate(()=>state.logEntries.some(e=>e.taskId==='1003')));
 // all three agree
 const qa=await ids(A),qb=await ids(B),qc=await ids(C);console.log('agree',qa===qb&&qb===qc,qa);
 // both PCs edit the same task at the same moment: they must agree and stop writing
 const w0=h.rtdb.writes;
 await Promise.all([A.evaluate(()=>{const t=state.queue.find(t=>t.taskId==='1004');t.comment='from A';persistDrafts();}),B.evaluate(()=>{const t=state.queue.find(t=>t.taskId==='1004');t.comment='from B';persistDrafts();})]);
 await wait(A,2500);
 const ca=await A.evaluate(()=>state.queue.find(t=>t.taskId==='1004').comment),cb=await B.evaluate(()=>state.queue.find(t=>t.taskId==='1004').comment);
 const w1=h.rtdb.writes;await wait(A,2000);
 console.log('conflict: A',ca,'| B',cb,'| same',ca===cb,'| writes during',w1-w0,'| writes after settle',h.rtdb.writes-w1);
 // kill switch
 await A.evaluate(()=>window.__fake.setDoc('config/app',{feat:{cloudq:'off'}}));await wait(A);
 console.log('kill switch: A on?',await A.evaluate(()=>AuraSync.status().on),'pill',await A.evaluate(()=>document.getElementById('storage-status-text').textContent));
 console.log('rtdb writes',h.rtdb.writes);
 console.log('ERR',JSON.stringify(h.errors.filter(e=>!/qr.png|404/.test(e))));
 console.log('ERR2',JSON.stringify(pb.errors.concat(pc.errors).filter(e=>!/qr.png|404/.test(e))));
 await A.screenshot({path:'sync-a.png'});
 process.exit(0);})();
