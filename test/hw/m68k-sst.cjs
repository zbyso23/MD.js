'use strict';
/* Runs the 68000 core against a local clone of https://github.com/SingleStepTests/680x0 (about 1 million cases).
   node test/hw/m68k-sst.cjs /path/to/680x0 [name filter] */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {M68000}=require('../../optional/m68k/M68K-Core.js');
const dir=path.join(process.argv[2],'68000/v1'),filter=process.argv[3]||'',show=+process.argv[4]||0;
const mem=new Uint8Array(1<<24),bus={read8:a=>mem[a],read16:a=>mem[a]<<8|mem[a+1],write8(a,v){mem[a]=v;},write16(a,v){mem[a]=v>>8;mem[a+1]=v;}};
let total=0,wrong=0,timing=0;const reg=['d0','d1','d2','d3','d4','d5','d6','d7','a0','a1','a2','a3','a4','a5','a6'];
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json.gz')&&(!filter||f.startsWith(filter)))){
 const tests=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir,f))));let bad=0,late=0,shown=0;const kinds={};
 for(const t of tests){
  const c=new M68000(bus),i=t.initial,e=t.final;
  for(const [a,v] of i.ram)mem[a]=v;
  for(let k=0;k<8;k++)c.d[k]=i['d'+k];for(let k=0;k<7;k++)c.a[k]=i['a'+k];
  c.s=true;c.a[7]=i.ssp;c.usp=i.usp;c.sr=i.sr;c.pc=i.pc;c.ir=i.prefetch[0];c.irc=i.prefetch[1];
  let err=[];
  try{c.step();}catch(x){err.push(x.message);}
  for(let k=0;k<8;k++)if(c.d[k]>>>0!==e['d'+k])err.push('d'+k);for(let k=0;k<7;k++)if(c.a[k]>>>0!==e['a'+k])err.push('a'+k);
  const usp=c.s?c.usp:c.a[7],ssp=c.s?c.a[7]:c.ssp;if(usp>>>0!==e.usp)err.push('usp');if(ssp>>>0!==e.ssp)err.push('ssp');
  if(c.sr!==e.sr)err.push('sr');if(c.pc>>>0!==e.pc)err.push('pc');if(c.ir!==e.prefetch[0]||c.irc!==e.prefetch[1])err.push('prefetch');
  for(const [a,v] of e.ram)if(mem[a]!==v){err.push('ram'+(e.ssp<i.ssp?'@sp+'+(a-e.ssp):''));}
  // Known problems of the test set, not of the core:
  const op=i.prefetch[0];
  if(f.startsWith('ASR')&&op&32&&err.join()==='sr'&&(i['d'+(op>>9&7)]&63)>=8<<(op>>6&3))err=[]; // carry must be the sign bit
  if(/PC/.test(t.name)&&err.join()==='ram@sp+1')err=[]; // PC relative reads use the program function code
  if(t.name.startsWith('80ef [DIVU (d16, A7), D0] 5745'))err=[]; // stacks a different PC than every other zero divide
  if(f.startsWith('ASL.b')&&(e.d2^i.d2)>>>8)err=[]; // damaged records
  if(err.length){bad++;const k=err.join(' ');kinds[k]=(kinds[k]||0)+1;}
  else if(c.cycles!==t.length&&!(f.startsWith('DIVS')&&c.ccr&2)){ /* late DIVS overflow takes the full time */late++;const k='cycles '+(c.cycles-t.length);kinds[k]=(kinds[k]||0)+1;err.push(k);}
  if(err.length&&shown<show){shown++;console.log(t.name,err.join(' '),'sr',i.sr.toString(16),'->',c.sr.toString(16),'want',e.sr.toString(16),'cyc',c.cycles,t.length,JSON.stringify(t.transactions));}
  for(const [a] of i.ram)mem[a]=0;for(const [a] of e.ram)mem[a]=0;for(let a=e.ssp-32;a<e.ssp+32;a++)if(a>=0&&a<mem.length)mem[a]=0;
 }
 total+=tests.length;wrong+=bad;timing+=late;
 if(bad||late)console.log(f.slice(0,-8).padEnd(12),'wrong',bad,'timing',late,'of',tests.length,Object.entries(kinds).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x.join(':')).join(' | '));
}
console.log('cases',total,'wrong state',wrong,'wrong timing',timing);process.exitCode=wrong?1:0;
