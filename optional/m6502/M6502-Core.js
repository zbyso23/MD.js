/* MD.js Ultra: 6502 / 6510 / 6502C core shared by the 8-bit machines (C64, Atari XE, Atari 7800). Original code, GPL-3.0-only.
 * Every bus access is one cycle, dummy reads and writes included, so the machine can step its chips from read() and write().
 * NMOS behaviour with the undocumented instructions; `magic` is the chip dependent constant of ANE and LXA. */
(function(root){'use strict';
const N=128,V=64,B=16,D=8,I=4,Z=2,C=1;
const OPS=('brk imp,ora izx,jam imp,slo izx,nop zp,ora zp,asl zp,slo zp,php imp,ora imm,asl acc,anc imm,nop abs,ora abs,asl abs,slo abs,'+
'bpl rel,ora izy,jam imp,slo izy,nop zpx,ora zpx,asl zpx,slo zpx,clc imp,ora aby,nop imp,slo aby,nop abx,ora abx,asl abx,slo abx,'+
'jsr abs,and izx,jam imp,rla izx,bit zp,and zp,rol zp,rla zp,plp imp,and imm,rol acc,anc imm,bit abs,and abs,rol abs,rla abs,'+
'bmi rel,and izy,jam imp,rla izy,nop zpx,and zpx,rol zpx,rla zpx,sec imp,and aby,nop imp,rla aby,nop abx,and abx,rol abx,rla abx,'+
'rti imp,eor izx,jam imp,sre izx,nop zp,eor zp,lsr zp,sre zp,pha imp,eor imm,lsr acc,alr imm,jmp abs,eor abs,lsr abs,sre abs,'+
'bvc rel,eor izy,jam imp,sre izy,nop zpx,eor zpx,lsr zpx,sre zpx,cli imp,eor aby,nop imp,sre aby,nop abx,eor abx,lsr abx,sre abx,'+
'rts imp,adc izx,jam imp,rra izx,nop zp,adc zp,ror zp,rra zp,pla imp,adc imm,ror acc,arr imm,jmp ind,adc abs,ror abs,rra abs,'+
'bvs rel,adc izy,jam imp,rra izy,nop zpx,adc zpx,ror zpx,rra zpx,sei imp,adc aby,nop imp,rra aby,nop abx,adc abx,ror abx,rra abx,'+
'nop imm,sta izx,nop imm,sax izx,sty zp,sta zp,stx zp,sax zp,dey imp,nop imm,txa imp,ane imm,sty abs,sta abs,stx abs,sax abs,'+
'bcc rel,sta izy,jam imp,sha izy,sty zpx,sta zpx,stx zpy,sax zpy,tya imp,sta aby,txs imp,tas aby,shy abx,sta abx,shx aby,sha aby,'+
'ldy imm,lda izx,ldx imm,lax izx,ldy zp,lda zp,ldx zp,lax zp,tay imp,lda imm,tax imp,lxa imm,ldy abs,lda abs,ldx abs,lax abs,'+
'bcs rel,lda izy,jam imp,lax izy,ldy zpx,lda zpx,ldx zpy,lax zpy,clv imp,lda aby,tsx imp,las aby,ldy abx,lda abx,ldx aby,lax aby,'+
'cpy imm,cmp izx,nop imm,dcp izx,cpy zp,cmp zp,dec zp,dcp zp,iny imp,cmp imm,dex imp,sbx imm,cpy abs,cmp abs,dec abs,dcp abs,'+
'bne rel,cmp izy,jam imp,dcp izy,nop zpx,cmp zpx,dec zpx,dcp zpx,cld imp,cmp aby,nop imp,dcp aby,nop abx,cmp abx,dec abx,dcp abx,'+
'cpx imm,sbc izx,nop imm,isc izx,cpx zp,sbc zp,inc zp,isc zp,inx imp,sbc imm,nop imp,sbc imm,cpx abs,sbc abs,inc abs,isc abs,'+
'beq rel,sbc izy,jam imp,isc izy,nop zpx,sbc zpx,inc zpx,isc zpx,sed imp,sbc aby,nop imp,isc aby,nop abx,sbc abx,inc abx,isc abx').split(',').map(s=>s.split(' '));
const WRITE=new Set(['sta','stx','sty','sax','sha','shx','shy','tas']),MODIFY=new Set(['asl','lsr','rol','ror','inc','dec','slo','rla','sre','rra','dcp','isc']);
class M6502{
 constructor(bus,{magic=0xee,decimal=true}={}){
  this.bus=bus;this.magic=magic;this.decimal=decimal;this.a=this.x=this.y=0;this.s=0xfd;this.p=I|32;this.pc=0;this.irq=false;this.nmi=false;this.nmiEdge=false;this.jammed=false;this.pollIrq=false;this.pollNmi=false;
  this.table=OPS.map(([name,mode])=>{const f=this['i_'+name];if(f)return ()=>f.call(this,mode);if(WRITE.has(name)){const g=this['w_'+name],m=this['m_'+mode];return ()=>g.call(this,m.call(this,true));}if(MODIFY.has(name)){const g=this['r_'+name];if(mode==='acc')return ()=>{this.read(this.pc);this.a=g.call(this,this.a);};const m=this['m_'+mode];return ()=>{const a=m.call(this,true),v=this.read(a);this.write(a,v);this.write(a,g.call(this,v));};}
   const g=this['o_'+name];if(mode==='imm')return ()=>g.call(this,this.fetch());if(mode==='imp')return ()=>{this.read(this.pc&0xffff);g.call(this);};const m=this['m_'+mode];return ()=>g.call(this,this.read(m.call(this,false)));});
 }
 get halted(){return this.jammed;}
 // Interrupt lines are sampled at the end of the cycle before the last one, so the value from one access back is kept.
 poll(){this.lastIrq=this.pollIrq;this.lastNmi=this.pollNmi;this.pollIrq=this.irq&&!(this.p&I);this.pollNmi=this.nmiEdge;}
 read(a){const v=this.bus.read(a&0xffff)&255;this.poll();return v;}
 write(a,v){this.bus.write(a&0xffff,v&255);this.poll();}
 setNmi(level){if(level&&!this.nmi)this.nmiEdge=true;this.nmi=level;}
 fetch(){const v=this.read(this.pc);this.pc=this.pc+1&0xffff;return v;}
 push(v){this.write(0x100|this.s,v);this.s=this.s-1&255;}
 pull(){this.s=this.s+1&255;return this.read(0x100|this.s);}
 nz(v){this.p=this.p&~(N|Z)|v&N|(v?0:Z);return v;}
 reset(){this.jammed=false;this.nmiEdge=false;this.read(this.pc);this.read(this.pc);for(let i=0;i<3;i++){this.read(0x100|this.s);this.s=this.s-1&255;}this.p|=I;this.pc=this.read(0xfffc)|this.read(0xfffd)<<8;this.lastIrq=this.lastNmi=false;}
 interrupt(brk){
  this.push(this.pc>>8);this.push(this.pc&255);const nmi=this.nmiEdge;this.push(this.p&~B|32|(brk?B:0));if(nmi)this.nmiEdge=false;this.p|=I;const v=nmi?0xfffa:0xfffe;this.pc=this.read(v)|this.read(v+1)<<8;this.lastIrq=this.lastNmi=false;
 }
 step(){
  if(this.jammed){this.read(0xffff);return;}
  if(this.lastNmi||this.lastIrq){this.read(this.pc);this.read(this.pc);return this.interrupt(false);}
  this.table[this.fetch()]();
 }
 // --- addressing, with the dummy accesses of the real chip
 m_zp(){return this.fetch();}
 m_zpx(){const a=this.fetch();this.read(a);return a+this.x&255;}
 m_zpy(){const a=this.fetch();this.read(a);return a+this.y&255;}
 m_abs(){return this.fetch()|this.fetch()<<8;}
 indexed(base,i,always){const a=base+i&0xffff,wrong=base&0xff00|a&255;this.high=base>>8;this.crossed=wrong!==a;if(always||this.crossed)this.read(wrong);return a;}
 m_abx(w){return this.indexed(this.fetch()|this.fetch()<<8,this.x,w);}
 m_aby(w){return this.indexed(this.fetch()|this.fetch()<<8,this.y,w);}
 m_izx(){const z=this.fetch();this.read(z);const p=z+this.x&255;return this.read(p)|this.read(p+1&255)<<8;}
 m_izy(w){const z=this.fetch();return this.indexed(this.read(z)|this.read(z+1&255)<<8,this.y,w);}
 // --- loads and logic
 o_lda(v){this.a=this.nz(v);}o_ldx(v){this.x=this.nz(v);}o_ldy(v){this.y=this.nz(v);}o_ora(v){this.a=this.nz(this.a|v);}o_and(v){this.a=this.nz(this.a&v);}o_eor(v){this.a=this.nz(this.a^v);}
 o_bit(v){this.p=this.p&~(N|V|Z)|v&(N|V)|(this.a&v?0:Z);}o_nop(){}
 compare(r,v){this.p=this.p&~C|(r>=v?C:0);this.nz(r-v&255);}o_cmp(v){this.compare(this.a,v);}o_cpx(v){this.compare(this.x,v);}o_cpy(v){this.compare(this.y,v);}
 o_adc(v){
  const c=this.p&C,a=this.a;let r=a+v+c;
  if(this.p&D&&this.decimal){let l=(a&15)+(v&15)+c,h=(a&0xf0)+(v&0xf0);if(l>9)l+=6;const t=h+(l>15?16:0)+(l&15);this.p=this.p&~(N|V|Z|C)|(r&255?0:Z)|t&N|(~(a^v)&(a^t)&128?V:0);h=t&0x1f0;if(h>0x90)h+=0x60;if(h>0xff)this.p|=C;this.a=h&0xf0|l&15;return;}
  this.p=this.p&~(V|C)|(r>255?C:0)|(~(a^v)&(a^r)&128?V:0);this.a=this.nz(r&255);
 }
 o_sbc(v){
  const c=this.p&C?0:1,a=this.a,r=a-v-c;let d=r&255;if(this.p&D&&this.decimal){let l=(a&15)-(v&15)-c,h=(a>>4)-(v>>4);if(l<0){l-=6;h--;}if(h<0)h-=6;d=(h<<4|l&15)&255;}
  this.p=this.p&~(V|C)|(r>=0?C:0)|((a^v)&(a^r)&128?V:0);this.nz(r&255);this.a=d;
 }
 o_anc(v){this.o_and(v);this.p=this.p&~C|this.a>>7;}o_alr(v){this.a=this.r_lsr(this.a&v);}
 o_arr(v){
  const t=this.a&v,r=t>>1|(this.p&C)<<7;this.nz(r);
  if(this.p&D&&this.decimal){this.p=this.p&~V|(t^r)&V;let q=r;if((t&15)+(t&1)>5)q=q&0xf0|q+6&15;if((t&0xf0)+(t&0x10)>0x50){q=q+0x60&255;this.p|=C;}else this.p&=~C;this.a=q;}
  else{this.a=r;this.p=this.p&~(V|C)|r>>6&C|((r>>6^r>>5)&1?V:0);}
 }
 o_ane(v){this.a=this.nz((this.a|this.magic)&this.x&v);}o_lxa(v){this.a=this.x=this.nz((this.a|this.magic)&v);}o_sbx(v){const t=(this.a&this.x)-v;this.p=this.p&~C|(t>=0?C:0);this.x=this.nz(t&255);}
 o_lax(v){this.a=this.x=this.nz(v);}o_las(v){this.a=this.x=this.s=this.nz(v&this.s);}
 o_clc(){this.p&=~C;}o_sec(){this.p|=C;}o_cli(){this.p&=~I;}o_sei(){this.p|=I;}o_cld(){this.p&=~D;}o_sed(){this.p|=D;}o_clv(){this.p&=~V;}
 o_tax(){this.x=this.nz(this.a);}o_tay(){this.y=this.nz(this.a);}o_txa(){this.a=this.nz(this.x);}o_tya(){this.a=this.nz(this.y);}o_tsx(){this.x=this.nz(this.s);}o_txs(){this.s=this.x;}
 o_inx(){this.x=this.nz(this.x+1&255);}o_iny(){this.y=this.nz(this.y+1&255);}o_dex(){this.x=this.nz(this.x-1&255);}o_dey(){this.y=this.nz(this.y-1&255);}
 // --- read, modify, write
 r_asl(v){this.p=this.p&~C|v>>7;return this.nz(v<<1&255);}r_lsr(v){this.p=this.p&~C|v&1;return this.nz(v>>1);}
 r_rol(v){const c=this.p&C;this.p=this.p&~C|v>>7;return this.nz(v<<1&255|c);}r_ror(v){const c=this.p&C;this.p=this.p&~C|v&1;return this.nz(v>>1|c<<7);}
 r_inc(v){return this.nz(v+1&255);}r_dec(v){return this.nz(v-1&255);}
 r_slo(v){v=this.r_asl(v);this.o_ora(v);return v;}r_rla(v){v=this.r_rol(v);this.o_and(v);return v;}r_sre(v){v=this.r_lsr(v);this.o_eor(v);return v;}r_rra(v){v=this.r_ror(v);this.o_adc(v);return v;}r_dcp(v){v=v-1&255;this.o_cmp(v);return v;}r_isc(v){v=v+1&255;this.o_sbc(v);return v;}
 // --- stores
 w_sta(a){this.write(a,this.a);}w_stx(a){this.write(a,this.x);}w_sty(a){this.write(a,this.y);}w_sax(a){this.write(a,this.a&this.x);}
 unstable(a,v){v&=this.high+1;this.write(this.crossed?v<<8|a&255:a,v);} // the value replaces the high address byte on a page crossing
 w_sha(a){this.unstable(a,this.a&this.x);}w_shx(a){this.unstable(a,this.x);}w_shy(a){this.unstable(a,this.y);}w_tas(a){this.s=this.a&this.x;this.unstable(a,this.s);}
 // --- flow
 branch(take){const d=this.fetch();if(!take)return;const i=this.lastIrq,n=this.lastNmi;this.read(this.pc);const t=this.pc+(d<<24>>24)&0xffff;if((t^this.pc)&0xff00)this.read(this.pc&0xff00|t&255);else{this.lastIrq=i;this.lastNmi=n;}this.pc=t;}
 i_bpl(){this.branch(!(this.p&N));}i_bmi(){this.branch(this.p&N);}i_bvc(){this.branch(!(this.p&V));}i_bvs(){this.branch(this.p&V);}i_bcc(){this.branch(!(this.p&C));}i_bcs(){this.branch(this.p&C);}i_bne(){this.branch(!(this.p&Z));}i_beq(){this.branch(this.p&Z);}
 i_brk(){this.fetch();this.interrupt(true);}
 i_jsr(){const l=this.fetch();this.read(0x100|this.s);this.push(this.pc>>8);this.push(this.pc&255);this.pc=l|this.read(this.pc)<<8;}
 i_rts(){this.read(this.pc);this.read(0x100|this.s);this.pc=this.pull()|this.pull()<<8;this.fetch();}
 i_rti(){this.read(this.pc);this.read(0x100|this.s);this.p=this.pull()&~B|32;this.pc=this.pull()|this.pull()<<8;}
 i_jmp(mode){const a=this.fetch()|this.fetch()<<8;this.pc=mode==='abs'?a:this.read(a)|this.read(a&0xff00|a+1&255)<<8;}
 i_pha(){this.read(this.pc);this.push(this.a);}i_php(){this.read(this.pc);this.push(this.p|B|32);}i_pla(){this.read(this.pc);this.read(0x100|this.s);this.a=this.nz(this.pull());}i_plp(){this.read(this.pc);this.read(0x100|this.s);this.p=this.pull()&~B|32;}
 i_jam(){this.read(this.pc);this.read(0xffff);this.read(0xfffe);this.read(0xfffe);for(let i=0;i<6;i++)this.read(0xffff);this.jammed=true;}
}
const api={M6502,OPS};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDM6502=api;
})(typeof window!=='undefined'?window:globalThis);
