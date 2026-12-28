'use strict';
/* Porovná jednu instrukci Z80 včetně počtu taktů. GPL-3.0-only. */
const fs=require('node:fs'),vm=require('node:vm');
const FLAGS='CNPXHYZS';
const unpack=b=>Object.fromEntries([...FLAGS].map((n,i)=>[n,b>>i&1])),pack=o=>[...FLAGS].reduce((b,n,i)=>b|(o[n]?1<<i:0),0);
function loadZ80(file){const ctx=vm.createContext({window:{},console,Uint8Array});vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});return vm.runInContext('Z80',ctx);}
function create(file){
 const Z80=loadZ80(file),mem=new Uint8Array(65536);let ports=[];
 const cpu=new Z80({mem_read:a=>mem[a&65535],mem_write:(a,v)=>{mem[a&65535]=v&255;},io_write(){},
  io_read:p=>{const hit=ports.find(x=>x[0]===(p&65535)&&x[2]==='r');return hit?hit[1]:255;}});
 const REGS=['a','b','c','d','e','h','l','i','r','ix','iy','sp','pc'];
 // t: {name,initial,final,ports,cycles}; documentedOnly vynechá bity X/Y
 function run(t){
  const i=t.initial,w=t.final;mem.fill(0);for(const [a,v] of i.ram)mem[a]=v;ports=t.ports||[];
  const s=cpu.getState();for(const r of REGS)s[r]=i[r];
  Object.assign(s,{imode:i.im,iff1:i.iff1,iff2:i.iff2,halted:false,do_delayed_di:false,do_delayed_ei:false,flags:unpack(i.f),
   a_prime:i.af_>>8,flags_prime:unpack(i.af_&255),b_prime:i.bc_>>8,c_prime:i.bc_&255,d_prime:i.de_>>8,e_prime:i.de_&255,h_prime:i.hl_>>8,l_prime:i.hl_&255});
  cpu.setState(s);let cycles=cpu.run_instruction();
  // Prefix DD/FD bez účinku je v jádru samostatná instrukce.
  const first=mem[i.pc];if((first===0xdd||first===0xfd)&&t.cycles>4&&cpu.getState().pc===((i.pc+1)&65535))cycles+=cpu.run_instruction();
  const g=cpu.getState(),diff=REGS.filter(r=>g[r]!==w[r]);
  if((g.a_prime<<8|pack(g.flags_prime))!==w.af_||(g.b_prime<<8|g.c_prime)!==w.bc_||(g.d_prime<<8|g.e_prime)!==w.de_||(g.h_prime<<8|g.l_prime)!==w.hl_)diff.push('shadow');
  const f=(pack(g.flags)^w.f)&0xd7;if(f)diff.push('flags^'+f.toString(16));
  if(g.imode!==w.im)diff.push('im');if(cycles!==t.cycles)diff.push('T='+cycles+'/'+t.cycles);
  if(w.ram.some(([a,v])=>mem[a]!==v))diff.push('mem');
  return diff.join(',')||null;
 }
 return {run};
}
module.exports={create,loadZ80};
