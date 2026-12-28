'use strict';
/* Spustí jednu zachycenou instrukci a porovná registry, příznaky a paměť. GPL-3.0-only.
 * Test: [název, bajty, vstupní registry, vstupní RAM, změněné registry, změněná RAM, výjimka|null]
 * Pořadí registrů: ax bx cx dx cs ss ds es sp bp si di ip flags. */
const {resolve}=require('node:path');
const NAMES=['ax','bx','cx','dx','cs','ss','ds','es','sp','bp','si','di','ip','flags'];
const GPR={0:0,1:3,2:1,3:2,8:4,9:5,10:6,11:7},SEG={4:1,5:2,6:3,7:0};
function create(corePath,kind){
 const at=kind==='286',{PC16CPU}=require(resolve(corePath));
 const mem=new Uint8Array(1<<24),known=new Uint8Array(1<<24);let touched=[];
 const bus={waitingForKey:false,fpu:{enabled:false},busAddress:a=>at?a&0xffffff:a&0xfffff,
  read8(a){a=this.busAddress(a);return known[a]?mem[a]:0xf4;}, // mimo test leží HLT
  write8(a,v){a=this.busAddress(a);if(!known[a]){known[a]=1;touched.push(a);}mem[a]=v&255;},
  read16Physical(a){return this.read8(a)|this.read8(a+1)<<8;},write16Physical(a,v){this.write8(a,v);this.write8(a+1,v>>>8);},
  in8:()=>255,in16:()=>65535,out8(){},out16(){}};
 const cpu=new PC16CPU(bus,at?'at':'xt');
 function run([,,regs,ram,wantRegs,wantRam,exc],mask=65535){
  for(const a of touched)known[a]=0;touched=[];cpu.reset();
  for(const [a,v] of ram)bus.write8(a,v);
  for(const k in GPR)cpu.r[GPR[k]]=regs[k];
  for(const k in SEG){cpu.s[SEG[k]]=regs[k];cpu.base[SEG[k]]=regs[k]*16;}
  cpu.ip=regs[12];cpu.flags=regs[13];
  try{
   if(at){for(let i=0;!cpu.halted;i++){if(i>3000)return 'nedojde k HLT';cpu.step();}}
   else cpu.step();
  }catch(e){return e.name+': '+e.message;}
  const want={...regs,...wantRegs},diff=[],defined=0x0fd5&mask;
  for(let k=0;k<14;k++){
   let got=k===12?cpu.ip:k===13?cpu.flags&defined:k in GPR?cpu.r[GPR[k]]:cpu.s[SEG[k]];
   const w=k===13?want[13]&defined:want[k];
   if(got!==w)diff.push(`${NAMES[k]}=${got.toString(16)} má být ${w.toString(16)}`);
  }
  // Uložené FLAGS mohou obsahovat nedefinované bity.
  const skip=new Set();
  if(exc){skip.add(exc[1]);skip.add(exc[1]+1);}
  else if(!at&&want[8]===((regs[8]-6)&65535)){const a=(regs[5]*16+((regs[8]-2)&65535))&0xfffff;skip.add(a);skip.add((a+1)&0xfffff);}
  for(const [a,v] of wantRam)if(!skip.has(a)&&mem[bus.busAddress(a)]!==v){diff.push(`mem[${a.toString(16)}]`);break;}
  return diff.join(', ')||null;
 }
 return {run};
}
module.exports={create};
