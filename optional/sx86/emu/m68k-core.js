/* SuperXT DREAM: copy of optional/m68k/M68K-Core.js (commit 5731efd), kept inside sx86. */
/* MD.js Ultra: Motorola 68000 core shared by 68000 machines. Original code, GPL-3.0-only.
 * Two-word prefetch, bus access order and T-states follow the real chip; address errors build the full 14-byte frame.
 * bus: read8(a,fc) read16(a,fc) write8(a,v,fc) write16(a,v,fc), addresses are 24-bit. Optional: resetLine(), ack(level), aline(op) returns true for a handled M68000-D instruction.
 */
(function(root){'use strict';
const C=1,V=2,Z=4,N=8,X=16;
class AddressError{constructor(){this.address=0;this.read=true;this.fc=0;this.program=false;}}
const ADDRESS=new AddressError(),TRAPPED={trapped:true};
class M68000{
 constructor(bus){
  this.bus=bus;this.d=new Int32Array(8);this.a=new Int32Array(8);this.usp=0;this.ssp=0;
  this.s=true;this.t=false;this.mask=7;this.ccr=0;this.pc=0;this.ir=0;this.irc=0;this.op=0;
  this.cycles=0;this.stopped=false;this.halted=false;this.irq=0;this.nmiSeen=false;this.ea=0;this.fault=false;
 }
 get sr(){return (this.t?0x8000:0)|(this.s?0x2000:0)|this.mask<<8|this.ccr;}
 set sr(v){this.setS(!!(v&0x2000));this.t=!!(v&0x8000);this.mask=v>>8&7;this.ccr=v&31;}
 setS(on){if(on===this.s)return;if(this.s){this.ssp=this.a[7];this.a[7]=this.usp;}else{this.usp=this.a[7];this.a[7]=this.ssp;}this.s=on;}
 // --- bus
 fcData(){return this.s?5:1;}
 bad(a,read,fc){ADDRESS.address=a|0;ADDRESS.read=read;ADDRESS.fc=fc;throw ADDRESS;}
 r8(a){this.cycles+=4;return this.bus.read8(a&0xffffff,this.s?5:1)&255;}
 r16(a){if(a&1)this.bad(a,true,this.s?5:1);this.cycles+=4;return this.bus.read16(a&0xfffffe,this.s?5:1)&0xffff;}
 r32(a){const h=this.r16(a);return h<<16|this.r16(a+2);}
 w8(a,v){this.cycles+=4;this.bus.write8(a&0xffffff,v&255,this.s?5:1);}
 w16(a,v){if(a&1)this.bad(a,false,this.s?5:1);this.cycles+=4;this.bus.write16(a&0xfffffe,v&0xffff,this.s?5:1);}
 w32(a,v){this.w16(a,v>>>16);this.w16(a+2,v);}
 w32low(a,v){if(a&1)this.bad(a+2,false,this.s?5:1);this.w16(a+2,v);this.w16(a,v>>>16);} // low word first
 fetch(a){if(a&1)this.bad(a,true,this.s?6:2);this.cycles+=4;return this.bus.read16(a&0xfffffe,this.s?6:2)&0xffff;}
 // ir = word at pc, irc = word at pc+2
 ext(){const v=this.irc;this.pc=this.pc+2|0;this.irc=this.fetch(this.pc+2);return v;}
 ext32(){const h=this.ext();return h<<16|this.ext();}
 next(){this.ir=this.irc;this.pc=this.pc+2|0;this.irc=this.fetch(this.pc+2);}
 jump(a,idle=0){
  if(a&1){this.pc=a-4|0;this.flow=true;this.bad(a,true,this.s?6:2);} // the frame holds target-4
  this.pc=a|0;this.ir=this.fetch(a);this.cycles+=idle;this.irc=this.fetch(a+2);}
 push16(v){this.a[7]-=2;this.w16(this.a[7],v);}
 push32(v){this.a[7]-=4;this.w32low(this.a[7],v);}
 // --- exceptions
 vector(n){const a=this.r32(n*4);this.jump(a,2);}
 exception(n,pc=this.pc,idle=4){
  const sr=this.sr;this.cycles+=idle;this.setS(true);this.t=false;this.a[7]-=6;const sp=this.a[7];
  this.w16(sp+4,pc);this.w16(sp,sr);this.w16(sp+2,pc>>>16);this.vector(n);
 }
 addressError(e,vector=3){
  const {address,read,fc}=e,sr=this.sr,op=this.op;this.fault=true;this.cycles+=4;this.setS(true);this.t=false;
  this.a[7]-=14;const sp=this.a[7],pc=this.pc;
  this.w16(sp+12,pc);this.w16(sp+8,sr);this.w16(sp+10,pc>>>16);this.w16(sp+6,op);this.w16(sp+4,address);
  this.w16(sp,(op&0xffe0)|(read?16:0)|(this.flow?8:0)|fc);this.w16(sp+2,address>>>16);this.vector(vector);this.fault=false;
 }
 busError(address,read,fc){ADDRESS.address=address;ADDRESS.read=read;ADDRESS.fc=fc;ADDRESS.bus=true;throw ADDRESS;}
 trap(n,pc,idle){this.exception(n,pc,idle);throw TRAPPED;}
 illegal(n=4){this.trap(n,this.pc);}
 privileged(){if(!this.s)this.trap(8,this.pc);}
 reset(){
  this.s=true;this.t=false;this.mask=7;this.stopped=this.halted=false;this.nmiSeen=false;
  this.a[7]=this.r32(0);this.jump(this.r32(4));
 }
 interrupt(level){
  const sr=this.sr;this.stopped=false;this.cycles+=6;this.setS(true);this.t=false;this.mask=level;this.a[7]-=6;const sp=this.a[7];
  this.w16(sp+4,this.pc);this.cycles+=4;const n=this.bus.ack?this.bus.ack(level):24+level;this.cycles+=4;
  this.w16(sp,sr);this.w16(sp+2,this.pc>>>16);this.vector(n);
 }
 step(){
  const before=this.cycles;
  if(this.halted){this.cycles+=4;return 4;}
  try{
   if(this.irq>this.mask||(this.irq===7&&!this.nmiSeen)){this.nmiSeen=this.irq===7;this.flow=false;this.interrupt(this.irq);return this.cycles-before;}
   if(this.irq!==7)this.nmiSeen=false;
   if(this.stopped){this.cycles+=4;return 4;}
   const trace=this.t;this.op=this.ir;this.flow=false;this.execute(this.op);
   if(trace)this.exception(9);
  }catch(e){
   if(e===ADDRESS){
    const bus=ADDRESS.bus;ADDRESS.bus=false;
    if(this.fault){this.halted=true;this.fault=false;return this.cycles-before;}
    try{this.addressError(e,bus?2:3);}catch(e2){if(e2!==ADDRESS)throw e2;ADDRESS.bus=false;this.fault=false;this.halted=true;}
   }else if(e!==TRAPPED)throw e;
  }
  return this.cycles-before;
 }
 // --- effective addresses; size 1, 2, 4
 index(base){const w=this.ext(),r=w>>12&7,x=w&0x8000?this.a[r]:this.d[r];return base+(w<<24>>24)+(w&0x800?x:x<<16>>16)|0;}
 address(mode,reg,size){
  const a=this.a;
  switch(mode){
   case 2:return a[reg];
   case 3:{const v=a[reg];return v;}
   case 4:this.cycles+=2;return a[reg]-this.inc(reg,size)|0;
   case 5:{const b=a[reg];return b+(this.ext()<<16>>16)|0;}
   case 6:this.cycles+=2;return this.index(a[reg]);
   case 7:switch(reg){
    case 0:return this.ext()<<16>>16;
    case 1:return this.ext32();
    case 2:{const b=this.pc+2|0;return b+(this.ext()<<16>>16)|0;}
    case 3:{this.cycles+=2;const b=this.pc+2|0;return this.index(b);}
   }
  }
  this.illegal();
 }
 /* M68000-D: MULS.L, MULU.L, DIVS.L, DIVU.L in the form of the 68020, results of 32 bits */
 long32(op,mode,reg){
  const w=this.ext(),q=w>>12&7,rem=w&7,signed=!!(w&0x800),d=this.d;if(w&0x8400)this.illegal();
  const v=this.read(mode,reg,4);let res;
  if(!(op&0x40)){const a=signed?d[q]:d[q]>>>0,b=signed?v|0:v>>>0;res=Math.imul(a,b);const exact=Number(BigInt(a)*BigInt(b));this.ccr=this.ccr&X|this.nz(res,4)|((signed?exact!==res:exact!==res>>>0)?V:0);d[q]=res;this.cycles+=36;}
  else{if(!(v|0))this.trap(5,this.pc+2|0);const a=signed?d[q]:d[q]>>>0,b=signed?v|0:v>>>0,quot=Math.trunc(a/b),over=signed&&quot>0x7fffffff;this.cycles+=76;
   if(over)this.ccr=this.ccr&X|V;else{const left=a-quot*b;if(rem!==q)d[rem]=left|0;d[q]=quot|0;this.ccr=this.ccr&X|this.nz(quot|0,4);}}
  this.next();
 }
 inc(reg,size){return size===1&&reg===7?2:size;}
 commit(mode,reg,size){if(mode===3)this.a[reg]+=this.inc(reg,size);else if(mode===4)this.a[reg]-=this.inc(reg,size);}
 // Read an operand; its address stays in this.ea for a later write.
 read(mode,reg,size){
  if(mode===0)return size===1?this.d[reg]&255:size===2?this.d[reg]&0xffff:this.d[reg];
  if(mode===1)return size===2?this.a[reg]&0xffff:this.a[reg];
  if(mode===7&&reg===4)return size===4?this.ext32():size===1?this.ext()&255:this.ext();
  const ea=this.ea=this.address(mode,reg,size);
  if(mode===7&&(reg===2||reg===3))return this.readProgram(ea,size);
  this.commit(mode,reg,size);
  const v=size===1?this.r8(ea):size===2?this.r16(ea):this.r32(ea);
  return v;
 }
 readProgram(a,size){
  if(size===1){this.cycles+=4;return this.bus.read8(a&0xffffff,this.s?6:2)&255;}
  const h=this.fetch(a);return size===2?h:h<<16|this.fetch(a+2);
 }
 store(mode,reg,size,v){ // back to the place the operand came from
  if(mode===0)this.setD(reg,size,v);else if(size===1)this.w8(this.ea,v);else if(size===2)this.w16(this.ea,v);else this.w32low(this.ea,v);
 }
 setD(r,size,v){const d=this.d;d[r]=size===4?v:size===2?d[r]&~0xffff|v&0xffff:d[r]&~255|v&255;}
 // --- flags
 nz(v,size){const s=size===1?v<<24:size===2?v<<16:v|0;return (s<0?N:0)|(s===0?Z:0);}
 logic(v,size){this.ccr=this.ccr&X|this.nz(v,size);return v;}
 add(d,s,size,x=0,keepZ=false){
  const sh=32-size*8,r=(d+s+x)|0,dd=d<<sh,ss=s<<sh,rr=r<<sh,carry=(dd&ss|(dd|ss)&~rr)<0,over=((dd^rr)&(ss^rr))<0;
  this.ccr=(carry?C|X:0)|(over?V:0)|(rr<0?N:0)|(rr===0?(keepZ?this.ccr&Z:Z):0);return r;
 }
 sub(d,s,size,x=0,keepZ=false){
  const r=this.compare(d,s,size,x);const f=this.ccr;this.ccr=f&(N|V|C)|(f&C?X:0)|(f&Z?(keepZ?this.oldZ:Z):0);return r;
 }
 compare(d,s,size,x=0){
  const sh=32-size*8,r=(d-s-x)|0,dd=d<<sh,ss=s<<sh,rr=r<<sh,carry=(ss&rr|(ss|rr)&~dd)<0,over=((dd^ss)&(dd^rr))<0;
  this.oldZ=this.ccr&Z;this.ccr=this.ccr&X|(carry?C:0)|(over?V:0)|(rr<0?N:0)|(rr===0?Z:0);return r;
 }
 test(c){
  const f=this.ccr;
  switch(c){
   case 0:return true;case 1:return false;case 2:return !(f&(C|Z));case 3:return !!(f&(C|Z));
   case 4:return !(f&C);case 5:return !!(f&C);case 6:return !(f&Z);case 7:return !!(f&Z);
   case 8:return !(f&V);case 9:return !!(f&V);case 10:return !(f&N);case 11:return !!(f&N);
   case 12:return !(f&N)===!(f&V);case 13:return !(f&N)!==!(f&V);
   case 14:return !(f&Z)&&!(f&N)===!(f&V);default:return !!(f&Z)||!(f&N)!==!(f&V);
  }
 }
 // Allowed addressing modes: a = data alterable etc. m is a bit set of 0..11 (7.0-7.4 are 7..11).
 allow(mode,reg,set){const k=mode<7?mode:7+reg;if(k>11||!(set>>k&1))this.illegal();}
 // --- instructions
 execute(op){
  const mode=op>>3&7,reg=op&7,rx=op>>9&7;
  switch(op>>12){
   case 0:return this.immediate(op,mode,reg,rx);
   case 1:return this.move(op,1);case 2:return this.move(op,4);case 3:return this.move(op,2);
   case 4:if((op&0xff80)===0x4c00&&mode!==1)return this.long32(op,mode,reg);return this.misc(op,mode,reg,rx);
   case 5:return this.quick(op,mode,reg,rx);
   case 6:return this.branch(op);
   case 7:if(op&0x100)this.illegal();this.d[rx]=op<<24>>24;this.logic(this.d[rx],4);return this.next();
   case 8:return this.or(op,mode,reg,rx);
   case 9:return this.arith(op,mode,reg,rx,false);
   case 10:if(this.bus.aline&&this.bus.aline(op))return this.next();return this.illegal(10);
   case 11:return this.cmpEor(op,mode,reg,rx);
   case 12:return this.and(op,mode,reg,rx);
   case 13:return this.arith(op,mode,reg,rx,true);
   case 14:return this.shift(op,mode,reg,rx);
   default:return this.illegal(11);
  }
 }
 immediate(op,mode,reg,rx){
  if(op&0x100||rx===4){
   if((op&0x138)===0x108)return this.movep(op,reg,rx);
   return this.bit(op,mode,reg,rx);
  }
  const k=op>>6&3,size=1<<k;if(k===3||rx===7)this.illegal();
  if(op===0x003c||op===0x007c||op===0x023c||op===0x027c||op===0x0a3c||op===0x0a7c){
   const sr=k===1;if(sr)this.privileged();
   const v=this.ext();this.cycles+=8;const cur=sr?this.sr:this.ccr,r=rx===0?cur|v:rx===1?cur&v:cur^v;
   if(sr)this.sr=r&0xa71f;else this.ccr=r&31;
   this.irc=this.fetch(this.pc+2);return this.next();
  }
  this.allow(mode,reg,rx===6?0x1fd:0x1fd);
  const imm=size===4?this.ext32():size===1?this.ext()&255:this.ext(),d=this.read(mode,reg,size);
  if(rx===6){this.compare(d,imm,size);this.next();if(size===4&&mode===0)this.cycles+=2;return;}
  let r;
  if(rx===0)r=this.logic(d|imm,size);else if(rx===1)r=this.logic(d&imm,size);else if(rx===5)r=this.logic(d^imm,size);
  else r=rx===2?this.sub(d,imm,size):this.add(d,imm,size);
  this.next();if(mode===0&&size===4)this.cycles+=4;this.store(mode,reg,size,r);
 }
 bit(op,mode,reg,rx){
  const kind=op>>6&3,dynamic=op&0x100;
  this.allow(mode,reg,kind?0x1fd:dynamic?0xffd:0x7fd);
  let n=dynamic?this.d[rx]:this.ext();
  if(mode===0){
   n&=31;const m=1<<n,v=this.d[reg];this.ccr=this.ccr&~Z|(v&m?0:Z);this.next();
   if(kind===0){this.cycles+=2;return;}
   this.cycles+=(n>15?4:2)+(kind===2?2:0);this.d[reg]=kind===1?v^m:kind===2?v&~m:v|m;return;
  }
  n&=7;const v=this.read(mode,reg,1),m=1<<n;this.ccr=this.ccr&~Z|(v&m?0:Z);this.next();
  if(kind===0){if(mode===7&&reg===4)this.cycles+=2;return;}
  this.store(mode,reg,1,kind===1?v^m:kind===2?v&~m:v|m);
 }
 movep(op,reg,rx){
  const kind=op>>6&3,a=this.a[reg]+(this.ext()<<16>>16)|0,n=kind&1?4:2;
  if(kind<2){let v=0;for(let i=0;i<n;i++)v=v<<8|this.r8(a+i*2);this.setD(rx,n,v);}
  else for(let i=0;i<n;i++)this.w8(a+i*2,this.d[rx]>>>(n-1-i)*8);
  this.next();
 }
 move(op,size){
  const sm=op>>3&7,sr=op&7,dm=op>>6&7,dr=op>>9&7;
  if(size===1&&(sm===1||dm===1))this.illegal();
  if(sm===7&&sr>4)this.illegal();if(dm===7&&dr>1)this.illegal();
  const v=this.read(sm,sr,size),memory=sm>1&&!(sm===7&&sr===4);
  if(dm===1){this.a[dr]=size===2?v<<16>>16:v;return this.next();}
  if(dm===0){this.setD(dr,size,v);this.logic(v,size);return this.next();}
  if(dm===4){
   const a=this.a[dr]-this.inc(dr,size)|0;this.logic(v,size);this.next();
   this.a[dr]=size===4&&a&1?a+2:a;if(size===1)this.w8(a,v);else if(size===2)this.w16(a,v);else this.w32low(a,v);return;
  }
  let a,late=false;
  if(dm===7&&dr===1&&memory){const h=this.ext();a=h<<16|this.irc;late=true;}
  else a=dm===3?this.a[dr]:this.address(dm,dr,size);
  this.logic(v,size);
  if(size===1)this.w8(a,v);else if(size===2)this.w16(a,v);else this.w32(a,v);
  if(dm===3)this.a[dr]+=this.inc(dr,size);
  if(late)this.ext();
  this.next();
 }
 misc(op,mode,reg,rx){
  const k=op>>6&3,size=1<<k;
  if(op&0x100){
   if(k===3){ // LEA
    this.allow(mode,reg,0x7e4);const a=this.control(mode,reg);this.a[rx]=a;if(mode===6||mode===7&&reg===3)this.cycles+=2;return this.next();
   }
   if(k===2){ // CHK
    this.allow(mode,reg,0xffd);const s=this.read(mode,reg,2)<<16>>16,d=this.d[rx]<<16>>16;this.next();
    const n=this.ccr&N;this.ccr=this.ccr&X|(d===0?Z:0);
    if(d<0||d>s){this.ccr|=d<0?N:0;this.trap(6,this.pc,d>s?4:6);}
    this.ccr|=n;this.cycles+=6;return;
   }
   this.illegal();
  }
  switch(rx){
   case 0:case 1:case 2:case 3:{
    if(k===3){
     if(rx===0){this.allow(mode,reg,0x1fd);if(mode===0){this.setD(reg,2,this.sr);this.next();this.cycles+=2;}else{this.read(mode,reg,2);this.next();this.store(mode,reg,2,this.sr);}return;}
     if(rx===1)this.illegal();
     if(rx===3)this.privileged();
     this.allow(mode,reg,0xffd);const v=this.read(mode,reg,2);this.cycles+=4;
     if(rx===2)this.ccr=v&31;else this.sr=v&0xa71f;
     this.irc=this.fetch(this.pc+2);return this.next();
    }
    this.allow(mode,reg,0x1fd);const v=this.read(mode,reg,size);let r;
    if(rx===0)r=this.sub(0,v,size,this.ccr>>4&1,true);
    else if(rx===1){r=0;this.ccr=this.ccr&X|Z;}
    else if(rx===2)r=this.sub(0,v,size);
    else r=this.logic(~v,size);
    this.next();if(mode===0&&size===4)this.cycles+=2;return this.store(mode,reg,size,r);
   }
   case 4:{
    if(k===0){ // NBCD
     this.allow(mode,reg,0x1fd);const v=this.read(mode,reg,1),r=this.sbcd(0,v);this.next();if(mode===0)this.cycles+=2;return this.store(mode,reg,1,r);
    }
    if(k===1){
     if(mode===0){const v=this.d[reg];this.d[reg]=v<<16|v>>>16;this.logic(this.d[reg],4);return this.next();}
     this.allow(mode,reg,0x7e4);const a=this.control(mode,reg);if(mode===6||mode===7&&reg===3)this.cycles+=2;
     if(mode===7&&reg<2){this.a[7]-=4;this.w32(this.a[7],a);return this.next();}
     this.next();this.a[7]-=4;this.w32(this.a[7],a);return;
    }
    if(mode===0){const v=k===2?this.d[reg]<<24>>24:this.d[reg]<<16>>16;this.setD(reg,k===2?2:4,v);this.logic(v,k===2?2:4);return this.next();}
    return this.movem(op,mode,reg,k===3?4:2,false);
   }
   case 5:{
    if(k===3){
     if(op===0x4afc)this.illegal();
     this.allow(mode,reg,0x1fd);const v=this.read(mode,reg,1);this.logic(v,1);if(mode===0){this.setD(reg,1,v|128);return this.next();}
     this.cycles+=2;this.w8(this.ea,v|128);return this.next();
    }
    this.allow(mode,reg,0x1fd);this.logic(this.read(mode,reg,size),size);return this.next();
   }
   case 6:if(k<2)this.illegal();return this.movem(op,mode,reg,k===3?4:2,true);
   default:return this.control7(op,mode,reg,k);
  }
 }
 control(mode,reg){return this.address(mode,reg,4);}
 movem(op,mode,reg,size,load){
  this.allow(mode,reg,load?0x7ec:0x1f4);
  let list=this.ext();const get=i=>i<8?this.d[i]:this.a[i-8];
  if(mode===4){
   let a=this.a[reg];const start=a;
   for(let i=0;i<16;i++)if(list>>i&1){const r=15-i,v=r===8+reg?start:get(r);
    if(size===2){a=a-2|0;this.w16(a,v);}else{a=a-4|0;this.w32low(a,v);}}
   this.a[reg]=a;return this.next();
  }
  let a=mode===3?this.a[reg]:this.address(mode,reg,size);const program=mode===7&&reg>1;
  const rd=program?x=>this.fetch(x):x=>this.r16(x);
  if(load&&mode===3&&a&1)this.a[reg]+=2;
  for(let i=0;i<16;i++)if(list>>i&1){
   if(load){let v=rd(a);if(size===4)v=v<<16|rd(a+2|0);else v=v<<16>>16;if(i<8)this.d[i]=v;else this.a[i-8]=v;}
   else if(size===2)this.w16(a,get(i));else this.w32(a,get(i));
   a=a+size|0;
  }
  if(load){rd(a);if(mode===3)this.a[reg]=a;}
  this.next();
 }
 control7(op,mode,reg,k){
  if(k===2||k===3){ // JSR, JMP
   this.allow(mode,reg,0x7e4);let a;
   if(mode===2)a=this.a[reg];
   else if(mode===7&&reg===1)a=this.ext()<<16|this.irc;
   else{ // the extension word is already in irc, nothing more is fetched
    this.cycles+=mode===6||mode===7&&reg===3?6:2;const w=this.irc;
    if(mode===5)a=this.a[reg]+(w<<16>>16);else if(mode===7&&reg===0)a=w<<16>>16;else if(mode===7&&reg===2)a=this.pc+2+(w<<16>>16);
    else{const r=w>>12&7,x=w&0x8000?this.a[r]:this.d[r];a=(mode===6?this.a[reg]:this.pc+2)+(w<<24>>24)+(w&0x800?x:x<<16>>16);}
   }
   a|=0;const back=this.pc+(mode===2?2:4);
   if(k===3)return this.jump(a);
   if(a&1)this.jump(a);this.pc=back|0; // JSR reads the first target word before pushing
   const first=this.fetch(a);this.a[7]-=4;this.w32(this.a[7],back);this.pc=a;this.ir=first;this.irc=this.fetch(a+2);return;
  }
  if(k!==1)this.illegal();
  switch(mode){
   case 0:case 1:this.trap(32+(op&15),this.pc+2);break;
   case 2:{const w=this.ext();this.a[7]-=4;const sp=this.a[7],v=reg===7?sp:this.a[reg];this.w32(sp,v);this.a[reg]=sp;this.a[7]+=w<<16>>16;return this.next();}
   case 3:{const sp=this.a[reg];const v=this.r32(sp);this.a[7]=sp+4;this.a[reg]=v;return this.next();}
   case 4:this.privileged();this.usp=this.a[reg];return this.next();
   case 5:this.privileged();this.a[reg]=this.usp;return this.next();
   case 6:switch(reg){
    case 0:this.privileged();this.cycles+=128;if(this.bus.resetLine)this.bus.resetLine();return this.next();
    case 1:return this.next();
    case 2:this.privileged();this.sr=this.irc&0xa71f;this.pc=this.pc+2|0;this.ir=this.irc;this.jump(this.pc+2|0);this.cycles-=4;this.stopped=true;return;
    case 3:{this.privileged();const sp=this.a[7],h=this.r16(sp+2),sr=this.r16(sp),pc=h<<16|this.r16(sp+4);this.a[7]+=6;this.sr=sr&0xa71f;return this.jump(pc);}
    case 5:{const pc=this.r32(this.a[7]);this.a[7]+=4;return this.jump(pc);}
    case 6:if(this.ccr&V)this.trap(7,this.pc+2);return this.next();
    case 7:{const sp=this.a[7],h=this.r16(sp+2),f=this.r16(sp),pc=h<<16|this.r16(sp+4);this.a[7]+=6;this.ccr=f&31;return this.jump(pc);}
   }
  }
  this.illegal();
 }
 quick(op,mode,reg,rx){
  const k=op>>6&3,size=1<<k;
  if(k===3){
   const ok=this.test(op>>8&15);
   if(mode===1){
    this.cycles+=2;const base=this.pc+2|0;
    if(ok){this.cycles+=2;this.ext();return this.next();}
    const n=this.d[reg]-1&0xffff;
    if(n!==0xffff){const a=base+(this.irc<<16>>16)|0;this.setD(reg,2,n);return this.jump(a);}
    this.setD(reg,2,n);this.fetch(base+(this.irc<<16>>16)|0);this.ext();return this.next();
   }
   this.allow(mode,reg,0x1fd);
   if(mode===0){this.setD(reg,1,ok?255:0);this.next();if(ok)this.cycles+=2;return;}
   this.read(mode,reg,1);this.next();return this.store(mode,reg,1,ok?255:0);
  }
  const n=rx||8;
  if(mode===1){if(k===0)this.illegal();this.a[reg]+=op&0x100?-n:n;this.next();this.cycles+=size===4?2:4;return;}
  this.allow(mode,reg,0x1fd);const d=this.read(mode,reg,size),r=op&0x100?this.sub(d,n,size):this.add(d,n,size);
  this.next();if(mode===0&&size===4)this.cycles+=4;this.store(mode,reg,size,r);
 }
 branch(op){
  const c=op>>8&15,base=this.pc+2|0,small=op<<24>>24;
  if(c===1){
   this.cycles+=2;const back=small?base:base+2|0;this.a[7]-=4;this.w32(this.a[7],back);
   return this.jump(base+(small||this.irc<<16>>16)|0);
  }
  if(this.test(c)){this.cycles+=2;return this.jump(base+(small||this.irc<<16>>16)|0);}
  this.cycles+=4;if(!small)this.ext();this.next();
 }
 or(op,mode,reg,rx){
  const k=op>>6&3;
  if(k===3)return this.divide(op,mode,reg,rx,!!(op&0x100));
  if(op&0x100&&k===0&&mode<2)return this.bcd(mode,reg,rx,false);
  if(op&0x100)return this.toMemory(mode,reg,rx,1<<k,(d,s,z)=>this.logic(d|s,z));
  this.allow(mode,reg,0xffd);this.toRegister(mode,reg,rx,1<<k,(d,s,z)=>this.logic(d|s,z));
 }
 and(op,mode,reg,rx){
  const k=op>>6&3;
  if(k===3){
   this.allow(mode,reg,0xffd);const s=this.read(mode,reg,2);let r,n=0;
   if(op&0x100){r=Math.imul(s<<16>>16,this.d[rx]<<16>>16);for(let b=(s<<1^s)&0xffff;b;b&=b-1)n++;}
   else{r=Math.imul(s,this.d[rx]&0xffff);for(let b=s;b;b&=b-1)n++;}
   this.next();this.cycles+=34+2*n;this.d[rx]=r;this.logic(r,4);return;
  }
  if(op&0x100){
   if(mode<2){
    if(k===0)return this.bcd(mode,reg,rx,true);
    const {d,a}=this;let t;
    if(k===1&&mode===0){t=d[rx];d[rx]=d[reg];d[reg]=t;}else if(k===1){t=a[rx];a[rx]=a[reg];a[reg]=t;}
    else if(mode===1){t=d[rx];d[rx]=a[reg];a[reg]=t;}else this.illegal();
    this.next();this.cycles+=2;return;
   }
   return this.toMemory(mode,reg,rx,1<<k,(d,s,z)=>this.logic(d&s,z));
  }
  this.allow(mode,reg,0xffd);this.toRegister(mode,reg,rx,1<<k,(d,s,z)=>this.logic(d&s,z));
 }
 toRegister(mode,reg,rx,size,f){
  const s=this.read(mode,reg,size),r=f(this.d[rx],s,size);this.next();
  if(size===4)this.cycles+=mode<2||mode===7&&reg===4?4:2;this.setD(rx,size,r);
 }
 toMemory(mode,reg,rx,size,f){
  this.allow(mode,reg,0x1fc);const d=this.read(mode,reg,size),r=f(d,this.d[rx],size);this.next();this.store(mode,reg,size,r);
 }
 arith(op,mode,reg,rx,plus){
  const k=op>>6&3;
  if(k===3){
   const size=op&0x100?4:2;this.allow(mode,reg,0xfff);let s=this.read(mode,reg,size);if(size===2)s=s<<16>>16;
   this.next();this.cycles+=size===2||mode<2||mode===7&&reg===4?4:2;this.a[rx]+=plus?s:-s;return;
  }
  const size=1<<k,f=plus?(d,s,z)=>this.add(d,s,z):(d,s,z)=>this.sub(d,s,z);
  if(!(op&0x100)){this.allow(mode,reg,size===1?0xffd:0xfff);return this.toRegister(mode,reg,rx,size,f);}
  if(mode>1)return this.toMemory(mode,reg,rx,size,f);
  const x=this.ccr>>4&1,g=plus?(d,s)=>this.add(d,s,size,x,true):(d,s)=>this.sub(d,s,size,x,true);
  if(mode===0){const r=g(this.d[rx],this.d[reg]);this.next();if(size===4)this.cycles+=4;return this.setD(rx,size,r);}
  this.cycles+=2;
  const s=this.predec(reg,size),d=this.predec(rx,size),a=this.a[rx],r=g(d,s);
  if(size===4){this.w16(a+2,r);this.next();this.w16(a,r>>>16);}
  else{this.next();if(size===1)this.w8(a,r);else this.w16(a,r);}
 }
 predec(r,size){
  if(size!==4){this.a[r]-=this.inc(r,size);return size===1?this.r8(this.a[r]):this.r16(this.a[r]);}
  this.a[r]-=2;const l=this.r16(this.a[r]);this.a[r]-=2;return this.r16(this.a[r])<<16|l;
 }
 bcd(mode,reg,rx,plus){
  if(mode===0){const r=plus?this.abcd(this.d[rx]&255,this.d[reg]&255):this.sbcd(this.d[rx]&255,this.d[reg]&255);this.next();this.cycles+=2;return this.setD(rx,1,r);}
  this.cycles+=2;const s=this.predec(reg,1),d=this.predec(rx,1),r=plus?this.abcd(d,s):this.sbcd(d,s);this.next();this.w8(this.a[rx],r);
 }
 abcd(d,s){
  const x=this.ccr>>4&1,raw=d+s+x,half=(d&15)+(s&15)+x>9?6:0;let r=raw+half;const carry=r>0x9f||raw>0x9f;if(carry)r+=0x60;
  this.ccr=(carry?C|X:0)|(~raw&r&128?V:0)|(r&128?N:0)|(r&255?0:this.ccr&Z);return r&255;
 }
 sbcd(d,s){
  const x=this.ccr>>4&1,raw=d-s-x,half=(d&15)-(s&15)-x<0?6:0;let r=raw-half;const borrow=raw<0;if(borrow)r-=0x60;
  const carry=borrow||raw-half<0;
  this.ccr=(carry?C|X:0)|(raw&~r&128?V:0)|(r&128?N:0)|(r&255?0:this.ccr&Z);return r&255;
 }
 cmpEor(op,mode,reg,rx){
  const k=op>>6&3;
  if(k===3){
   const size=op&0x100?4:2;this.allow(mode,reg,0xfff);let s=this.read(mode,reg,size);if(size===2)s=s<<16>>16;
   this.next();this.cycles+=2;this.compare(this.a[rx],s,4);return;
  }
  const size=1<<k;
  if(!(op&0x100)){this.allow(mode,reg,size===1?0xffd:0xfff);const s=this.read(mode,reg,size);this.next();if(size===4)this.cycles+=2;this.compare(this.d[rx],s,size);return;}
  if(mode===1){const s=this.read(3,reg,size),d=this.read(3,rx,size);this.compare(d,s,size);return this.next();}
  this.allow(mode,reg,0x1fd);const r=this.logic(this.read(mode,reg,size)^this.d[rx],size);this.next();
  if(mode===0&&size===4)this.cycles+=4;this.store(mode,reg,size,r);
 }
 divide(op,mode,reg,rx,signed){
  this.allow(mode,reg,0xffd);const s=this.read(mode,reg,2),n=this.d[rx];
  if(s===0){this.ccr&=X;this.cycles+=4;this.trap(5,this.pc+2,4);}
  if(!signed){
   const u=n>>>0;
   if((u>>>16)>=s){this.ccr=this.ccr&~C|V;this.cycles+=6;return this.next();}
   const q=Math.floor(u/s),r=u-q*s;let t=38,h=u;const ds=s*65536;
   for(let i=0;i<15;i++){const top=h>=0x80000000;h=h*2%4294967296;if(top)h=(h-ds)%4294967296;else{t+=2;if(h>=ds){h-=ds;t--;}}if(h<0)h+=4294967296;}
   this.cycles+=t*2-4;this.d[rx]=r<<16|q;this.ccr=this.ccr&X|this.nz(q,2);this.cycles+=0;return this.next();
  }
  const ss=s<<16>>16,an=Math.abs(n),as=Math.abs(ss);let t=6;if(n<0)t++;
  if(Math.floor(an/65536)>=as){this.ccr=this.ccr&~C|V;this.cycles+=(t+2)*2-4;return this.next();}
  const aq=Math.floor(an/as);t+=55;if(ss>=0)t+=n>=0?-1:1;
  for(let i=0,b=aq;i<15;i++){if(!(b&0x8000))t++;b=b<<1&0xffff;}
  this.cycles+=t*2-4;const q=(n<0)!==(ss<0)?-aq:aq,r=n%ss;
  if(q>32767||q<-32768){this.ccr=this.ccr&~C|V;return this.next();}
  this.d[rx]=(r&0xffff)<<16|q&0xffff;this.ccr=this.ccr&X|this.nz(q,2);this.next();
 }
 shift(op,mode,reg,rx){
  const k=op>>6&3,left=!!(op&0x100);
  if(k===3){
   if(op&0x800)this.illegal();this.allow(mode,reg,0x1fc);
   const r=this.shifted(rx&3,left,this.read(mode,reg,2),1,2);this.next();return this.store(mode,reg,2,r);
  }
  const size=1<<k,n=op&0x20?this.d[rx]&63:rx||8,v=size===4?this.d[reg]:this.d[reg]&(size===1?255:0xffff);
  const r=this.shifted(op>>3&3,left,v,n,size);this.next();this.cycles+=(size===4?4:2)+2*n;this.setD(reg,size,r);
 }
 shifted(kind,left,v,n,size){
  const bits=size*8,top=bits-1,m=size===4?-1:(1<<bits)-1;let x=this.ccr>>4&1,c=0,over=0;v&=m;
  if(kind===2&&n===0)c=x;
  for(let i=0;i<n;i++){
   if(left){c=v>>>top&1;const old=v;v=v<<1;if(kind===2){v|=x;x=c;}else if(kind===3)v|=c;else{x=c;if(kind===0&&(old^v)>>>top&1)over=V;}v&=m;}
   else{c=v&1;const sign=v>>>top&1;v=v>>>1;if(kind===0){if(sign)v|=1<<top;x=c;}else if(kind===1)x=c;else if(kind===2){if(x)v|=1<<top;x=c;}else if(c)v|=1<<top;}
  }
  this.ccr=(x?X:0)|(c?C:0)|over|this.nz(v,size);return v;
 }
}
const api={M68000,flags:{C,V,Z,N,X}};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDM68K=api;
})(typeof window!=='undefined'?window:globalThis);
