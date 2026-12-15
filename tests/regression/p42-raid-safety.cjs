const fs=require('fs'),vm=require('vm'); const c={window:{},document:{documentElement:{hasAttribute:()=>false},},matchMedia:()=>({matches:false})}; vm.createContext(c); vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../../src/js/aura/raid/raid-safety.js'),'utf8'),c); const R=c.window.AuraRaidSafety;
if(R.config({durationMs:1,dailyCap:-1}).durationMs!==60000) throw Error('duration clamp');
if(R.config({minPlayers:99}).minPlayers!==20) throw Error('player clamp');
if(R.payout({winChest:90000,maxPayout:30000,dailyCap:100000}).win!==30000) throw Error('payout cap');
const a=R.seed(77),b=R.seed(77); for(let i=0;i<10;i++) if(a()!==b()) throw Error('seed mismatch');
if(!R.canPay({practice:false,state:'won',hits:{u:{n:10}}},'u',{})) throw Error('pay gate');
if(R.canPay({practice:true,state:'won',hits:{u:{n:10}}},'u',{})) throw Error('practice paid');
console.log('raid safety ok');
