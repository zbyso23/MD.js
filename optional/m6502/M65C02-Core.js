/* MD.js Ultra: 65C02 as in the enhanced Apple IIe (no Rockwell bit instructions): new instructions and addressing, corrected
 * decimal flags and indirect jump, other dummy cycles. Built on M6502-Core.js. Original code, GPL-3.0-only. */
(function(root){'use strict';
const {M6502,OPS}=typeof module!=='undefined'&&module.exports?require('./M6502-Core.js'):root.MDM6502;
const V=64,D=8,I=4,Z=2,C=1,N=128,B=16;
const OPS_C02=OPS.map(([n,m],i)=>{ // what the NMOS chip had undocumented is a one cycle NOP, unless replaced below
 if('jam slo rla sre rra sax sha dcp isc anc alr arr ane lxa sbx lax las tas shy shx'.split(' ').includes(n)||i===0xeb)return ['nop1','imp'];return [n,m];});
const put=(op,n,m)=>{OPS_C02[op]=[n,m];};
for(const [h,n] of [[1,'ora'],[3,'and'],[5,'eor'],[7,'adc'],[9,'sta'],[11,'lda'],[13,'cmp'],[15,'sbc']])put(h<<4|2,n,'izp');
put(0x04,'tsb','zp');put(0x0c,'tsb','abs');put(0x14,'trb','zp');put(0x1c,'trb','abs');put(0x1a,'inc','acc');put(0x3a,'dec','acc');put(0x34,'bit','zpx');put(0x3c,'bit','abx');put(0x89,'biti','imm');put(0x80,'bra','rel');
put(0x5a,'phy','imp');put(0x7a,'ply','imp');put(0xda,'phx','imp');put(0xfa,'plx','imp');put(0x64,'stz','zp');put(0x74,'stz','zpx');put(0x9c,'stz','abs');put(0x9e,'stz','abx');put(0x7c,'jmp','iax');
for(const o of [0x02,0x22,0x42,0x62,0x82,0xc2,0xe2])put(o,'nop','imm');put(0x44,'nop','zp');for(const o of [0x54,0xd4,0xf4])put(o,'nop','zpx');for(const o of [0x5c,0xdc,0xfc])put(o,'nop3','rel');put(0xcb,'nop','imp');put(0xdb,'nop','zpx');
for(let h=0;h<16;h++){put(h<<4|7,'nop',h&1?'zpx':'zp');put(h<<4|15,'nop3',h&1?'rel':'abs');}put(0xea,'nop','imp');
const WRITE=new Set(['sta','stx','sty','stz']),MODIFY=new Set(['asl','lsr','rol','ror','inc','dec','tsb','trb']),SHIFT=new Set(['asl','lsr','rol','ror']);
class M65C02 extends M6502{
 constructor(bus){
  super(bus);
  this.table=OPS_C02.map(([name,mode])=>{
   if(name==='nop1')return ()=>{};const f=this['i_'+name];if(f)return ()=>f.call(this,mode);
   if(WRITE.has(name)){const g=this['w_'+name],m=this['m_'+mode];return ()=>g.call(this,m.call(this,true));}
   if(MODIFY.has(name)){const g=this['r_'+name];if(mode==='acc')return ()=>{this.read(this.pc);this.a=g.call(this,this.a);};const m=this['m_'+mode],long=!SHIFT.has(name);return ()=>{const a=m.call(this,long),v=this.read(a);this.read(a);this.write(a,g.call(this,v));};}
   const g=this['o_'+name],bcd=name==='adc'||name==='sbc';if(mode==='imm')return bcd?()=>{g.call(this,this.fetch());if(this.p&D)this.read(name==='adc'?0x56:0);}:()=>g.call(this,this.fetch());
   if(mode==='imp')return ()=>{this.read(this.pc);g.call(this);};const m=this['m_'+mode];return bcd?()=>{const a=m.call(this,false);g.call(this,this.read(a));if(this.p&D)this.read(a);}:()=>g.call(this,this.read(m.call(this,false)));
  });
 }
 interrupt(brk){super.interrupt(brk);this.p&=~D;}
 reset(){super.reset();this.p&=~D;}
 // a page crossing reads the last byte of the instruction again
 indexed(base,i,always){const a=base+i&0xffff;if(always||(base^a)&0xff00)this.read(this.pc-1&0xffff);return a;}
 m_abx(w){const b=this.fetch()|this.fetch()<<8;return this.indexed(b,this.x,w);}
 m_izp(){const z=this.fetch();return this.read(z)|this.read(z+1&255)<<8;}
 w_stz(a){this.write(a,0);}r_tsb(v){this.p=this.p&~Z|(this.a&v?0:Z);return v|this.a;}r_trb(v){this.p=this.p&~Z|(this.a&v?0:Z);return v&~this.a;}
 o_biti(v){this.p=this.p&~Z|(this.a&v?0:Z);}
 o_adc(v){if(!(this.p&D))return super.o_adc(v);const c=this.p&C,a=this.a;let l=(a&15)+(v&15)+c,h=(a&0xf0)+(v&0xf0);if(l>9)l+=6;const t=h+(l>15?16:0)+(l&15);let o=~(a^v)&(a^t)&128?V:0;h=t&0x1f0;if(h>0x90)h+=0x60;this.p=this.p&~(V|C)|o|(h>0xff?C:0);this.a=this.nz(h&0xf0|l&15);}
 o_sbc(v){if(!(this.p&D))return super.o_sbc(v);const c=this.p&C?0:1,a=this.a,r=a-v-c,l=(a&15)-(v&15)-c;let d=r;if(d<0)d-=0x60;if(l<0)d-=6;this.p=this.p&~(V|C)|(r>=0?C:0)|((a^v)&(a^r)&128?V:0);this.a=this.nz(d&255);}
 i_bra(){this.branch(true);}
 i_phx(){this.read(this.pc);this.push(this.x);}i_phy(){this.read(this.pc);this.push(this.y);}i_plx(){this.read(this.pc);this.read(0x100|this.s);this.x=this.nz(this.pull());}i_ply(){this.read(this.pc);this.read(0x100|this.s);this.y=this.nz(this.pull());}
 i_jmp(mode){const l=this.fetch(),h=this.fetch(),a=l|h<<8;if(mode==='abs'){this.pc=a;return;}if(mode==='iax'){this.read(this.pc-2&0xffff);const p=a+this.x&0xffff;this.pc=this.read(p)|this.read(p+1&0xffff)<<8;return;}const x=this.read(a);this.read(a&0xff00|a+1&255);this.pc=x|this.read(a+1&0xffff)<<8;}
 i_nop3(mode){this.fetch();this.fetch();if(mode==='rel')this.read(this.pc-1&0xffff);}
}
const api={M65C02,OPS_C02};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDM65C02=api;
})(typeof window!=='undefined'?window:globalThis);
