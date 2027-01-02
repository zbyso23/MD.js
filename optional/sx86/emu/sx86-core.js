/* SuperXT DREAM: SX86 processor: 8086, the instructions of the 80186 and a door (0Fh) for its own ones. Real mode only. GPL-3.0-only.
 * Memory: a Uint8Array of 1 MiB; addresses from `device` up go through bus.read8/write8. bus.in8/out8(port, v),
 * bus.extended(cpu, code) returns true for a handled 0Fh instruction. Timing is a rough count, the specification has none.
 * chip8086 behaves as the real 8086 where the 80186 differs (shift counts, IDIV of -128): for the tests against the chip. */
(function(root){'use strict';
const P=typeof module!=='undefined'&&module.exports?require('./packed.js'):root.SX86Packed;
const CF=1,PF=4,AF=16,ZF=64,SF=128,TF=256,IF=512,DF=1024,OF=2048;
const PARITY=new Uint8Array(256);for(let i=0;i<256;i++){let p=i;p^=p>>4;p^=p>>2;p^=p>>1;PARITY[i]=p&1?0:PF;}
/* CPU clocks of n bytes in one direction: bursts of 16 words, the first word 3 bus clocks, every other 1; bus = clock/2 */
const burst=n=>{const words=(n+1)>>1;return 2*(words+2*Math.ceil(words/16));};
class SX86{
 constructor(memory,bus={},{device=0xa0000,chip8086=false}={}){this.mem=memory;this.bus=bus;this.device=device;this.chip8086=chip8086;
  this.r=new Uint16Array(8);this.rh=new Uint16Array(8);this.s=new Uint16Array(4);this.base=new Int32Array(4);this.reset();}
 reset(){this.r.fill(0);this.rh.fill(0);this.o32=false;this.s.fill(0);this.base.fill(0);this.setSeg(1,0xffff);this.ip=0;this.flags=2;this.halted=false;this.cycles=0;this.over=-1;this.rep=0;this.irq=-1;this.hold=false;}
 setSeg(i,v){this.s[i]=v;this.base[i]=(v&0xffff)<<4;}
 /* ---- memory: segment base and 16-bit offset */
 rb(b,o){const a=(b+(o&0xffff))&0xfffff;this.cycles+=4;return a<this.device?this.mem[a]:this.bus.read8(a)&255;}
 wb(b,o,v){const a=(b+(o&0xffff))&0xfffff;this.cycles+=4;if(a<this.device)this.mem[a]=v;else this.bus.write8(a,v&255);}
 rw(b,o){return this.rb(b,o)|this.rb(b,o+1)<<8;}
 ww(b,o,v){this.wb(b,o,v&255);this.wb(b,o+1,v>>8&255);}
 rd(w,b,o){return w?this.rw(b,o):this.rb(b,o);}
 wr(w,b,o,v){if(w)this.ww(b,o,v);else this.wb(b,o,v&255);}
 fetch(){const a=(this.base[1]+this.ip)&0xfffff;this.ip=(this.ip+1)&0xffff;return a<this.device?this.mem[a]:this.bus.read8(a)&255;}
 fetch16(){const l=this.fetch();return l|this.fetch()<<8;}
 fetchS(){return this.fetch()<<24>>24;}
 push(v){const sp=(this.r[4]-2)&0xffff;this.r[4]=sp;this.ww(this.base[2],sp,v);}
 pop(){const sp=this.r[4],v=this.rw(this.base[2],sp);this.r[4]=sp+2;return v;}
 /* ---- registers: w 0 byte (al cl dl bl ah ch dh bh), 1 word */
 get(w,i){return w?this.r[i]:i<4?this.r[i]&255:this.r[i-4]>>8;}
 set(w,i,v){if(w)this.r[i]=v;else if(i<4)this.r[i]=this.r[i]&0xff00|v&255;else this.r[i-4]=this.r[i-4]&255|(v&255)<<8;}
 /* ---- mod r/m: sets reg, and either rm (a register) or ea/seg */
 modrm(){
  const m=this.fetch(),mod=m>>6,rm=m&7,r=this.r;this.reg=m>>3&7;this.group=this.reg;
  if(mod===3){this.mreg=rm;return;}
  this.mreg=-1;let o,seg=3;
  switch(rm){case 0:o=r[3]+r[6];break;case 1:o=r[3]+r[7];break;case 2:o=r[5]+r[6];seg=2;break;case 3:o=r[5]+r[7];seg=2;break;
   case 4:o=r[6];break;case 5:o=r[7];break;case 6:if(mod===0)o=this.fetch16();else{o=r[5];seg=2;}break;default:o=r[3];}
  if(mod===1)o+=this.fetchS();else if(mod===2)o+=this.fetch16();
  this.ea=o&0xffff;this.seg=this.base[this.over<0?seg:this.over];this.cycles+=3;
 }
 load(w){return this.mreg>=0?this.get(w,this.mreg):this.rd(w,this.seg,this.ea);}
 save(w,v){if(this.mreg>=0)this.set(w,this.mreg,v);else this.wr(w,this.seg,this.ea,v);}
 /* ---- flags */
 szp(w,v){this.flags=this.flags&~(ZF|SF|PF)|(v&(w?0xffff:255)?0:ZF)|(v&(w?0x8000:0x80)?SF:0)|PARITY[v&255];}
 /* 0 add 1 or 2 adc 3 sbb 4 and 5 sub 6 xor 7 cmp */
 alu(op,w,a,b){
  const mask=w?0xffff:255,sign=w?0x8000:0x80;let v,f=this.flags&~(CF|AF|OF|ZF|SF|PF);
  if(op===0||op===2){const t=a+b+(op===2?this.flags&CF:0);v=t&mask;f|=(t>mask?CF:0)|(~(a^b)&(a^v)&sign?OF:0)|((a^b^v)&AF);}
  else if(op===3||op===5||op===7){const t=a-b-(op===3?this.flags&CF:0);v=t&mask;f|=(t<0?CF:0)|((a^b)&(a^v)&sign?OF:0)|((a^b^v)&AF);}
  else v=op===1?a|b:op===4?a&b:a^b;
  this.flags=f|(v?0:ZF)|(v&sign?SF:0)|PARITY[v&255];return v;
 }
 inc(w,v,d){const c=this.flags&CF;v=this.alu(d>0?0:5,w,v,1);this.flags=this.flags&~CF|c;return v;}
 /* 0 rol 1 ror 2 rcl 3 rcr 4 shl 5 shr 6 setmo (undocumented) 7 sar */
 shift(op,w,v,n){
  if(!this.chip8086)n&=31;if(!n)return v;
  const bits=w?16:8,mask=w?0xffff:255,top=bits-1;let c=this.flags&CF,o=0;this.cycles+=n;
  for(let i=0;i<n;i++){const was=v;
   switch(op){case 0:c=v>>top&1;v=(v<<1|c)&mask;break;case 1:c=v&1;v=v>>1|c<<top;break;
    case 2:{const t=v>>top&1;v=(v<<1|c)&mask;c=t;break;}case 3:{const t=v&1;v=v>>1|c<<top;c=t;break;}
    case 4:c=v>>top&1;v=v<<1&mask;break;case 5:c=v&1;v>>=1;break;case 7:c=v&1;v=v>>1|v&1<<top;break;default:v=mask;c=0;}
   o=op===1||op===3||op===5||op===7?(v>>top^v>>(top-1))&1:v>>top^c;if(op===5)o=was>>top&1&(i===0?1:0);if(op===7||op===6)o=0;}
  this.flags=this.flags&~(CF|OF)|c|(o?OF:0);if(op>=4){this.szp(w,v);this.flags&=~AF;}
  return v;
 }
 interrupt(n){
  this.push(this.flags);this.flags&=~(IF|TF);this.push(this.s[1]);this.push(this.ip);
  this.ip=this.rw(0,n*4);this.setSeg(1,this.rw(0,n*4+2));this.halted=false;this.cycles+=20;
 }
 muldiv(g,w){
  const v=this.load(w),r=this.r,bits=w?16:8,mod=w?0x10000:256,half=mod/2,s=x=>x>=half?x-mod:x;
  if(g===4||g===5){const p=g===4?(w?r[0]:r[0]&255)*v:s(w?r[0]:r[0]&255)*s(v),low=p&(mod-1),high=Math.floor(p/mod)&(mod-1);
   if(w){r[0]=low;r[2]=high;}else r[0]=high<<8|low;
   const big=g===4?high!==0:high!==(low>=half?mod-1:0);this.flags=this.flags&~(CF|OF|ZF)|(big?CF|OF:0);this.cycles+=70;return;}
  let n=w?r[2]*65536+r[0]:r[0],d=v;
  if(g===7){n=w?n|0:n<<16>>16;d=s(d);}
  const q=Math.trunc(n/d),rest=n-q*d;this.cycles+=80;
  if(!d||(g===6?q>=mod:q>=half||q<(this.chip8086?1-half:-half))){this.interrupt(0);return;}
  /* the 8086 turns the quotient of IDIV behind a REP prefix */
  const out=g===7&&this.rep&&this.chip8086?-q:q;if(w){r[0]=out;r[2]=rest;}else r[0]=(rest&255)<<8|out&255;
 }
 string(op){
  const w=op&1,step=(this.flags&DF?-1:1)*(w+1),r=this.r,src=this.base[this.over<0?3:this.over],es=this.base[0],kind=op&0xfe;
  if(this.rep&&!r[1])return;
  if(this.rep&&(kind===0xa4||kind===0xaa)){const n=r[1]*(w+1),t=this.cycles;this.strings(w,kind,step,src,es);this.cycles=t+burst(n)*(kind===0xa4?2:1);return;}
  this.strings(w,kind,step,src,es);
 }
 strings(w,kind,step,src,es){
  const r=this.r;
  do{
   switch(kind){
    case 0xa4:this.wr(w,es,r[7],this.rd(w,src,r[6]));r[6]+=step;r[7]+=step;break;
    case 0xa6:{const a=this.rd(w,src,r[6]);this.alu(7,w,a,this.rd(w,es,r[7]));r[6]+=step;r[7]+=step;break;}
    case 0xaa:this.wr(w,es,r[7],w?r[0]:r[0]&255);r[7]+=step;break;
    case 0xac:this.set(w,0,this.rd(w,src,r[6]));r[6]+=step;break;
    case 0xae:this.alu(7,w,w?r[0]:r[0]&255,this.rd(w,es,r[7]));r[7]+=step;break;
    case 0x6c:this.wr(w,es,r[7],this.input(w,r[2]));r[7]+=step;break;
    default:this.output(w,r[2],this.rd(w,src,r[6]));r[6]+=step;
   }
   if(!this.rep)return;r[1]--;
   if((kind===0xa6||kind===0xae)&&!!(this.flags&ZF)!==(this.rep===0xf3))return;
  }while(r[1]);
 }
 input(w,port){const a=this.bus.in8?this.bus.in8(port)&255:255;return w?a|(this.bus.in8?this.bus.in8(port+1&0xffff)&255:255)<<8:a;}
 output(w,port,v){if(!this.bus.out8)return;this.bus.out8(port,v&255);if(w)this.bus.out8(port+1&0xffff,v>>8);}
 condition(c){const f=this.flags;let v;
  switch(c>>1){case 0:v=f&OF;break;case 1:v=f&CF;break;case 2:v=f&ZF;break;case 3:v=f&(CF|ZF);break;case 4:v=f&SF;break;case 5:v=f&PF;break;
   case 6:v=!(f&SF)!==!(f&OF);break;default:v=f&ZF||!(f&SF)!==!(f&OF);}
  return c&1?!v:!!v;}
 jumpShort(take){const d=this.fetchS();if(take){this.ip=(this.ip+d)&0xffff;this.cycles+=8;}}
 setFlags(v){this.flags=v&0x0fd5|2;}
 step(){
  if(this.irq>=0&&this.flags&IF&&!this.hold){const n=this.irq;this.irq=-1;this.interrupt(n);return;}
  this.hold=false;if(this.halted){this.cycles+=4;return;}
  const trap=this.flags&TF;this.over=-1;this.rep=0;this.o32=false;
  let op=this.fetch();
  for(;;){if((op&0xe7)===0x26)this.over=op>>3&3;else if(op===0xf2||op===0xf3)this.rep=op;else if(op===0x66)this.o32=true;else if(op!==0xf0&&op!==0xf1)break;this.cycles+=2;op=this.fetch();}
  this.execute(op);
  if(trap&&!this.hold)this.interrupt(1);
 }
 execute(op){
  const r=this.r;this.cycles+=2;
  if(this.o32)return this.execute32(op);
  if(op===0x0f)return this.two(this.fetch());
  if(op<0x40){
   const low=op&7,g=op>>3;
   if(low<6){const w=op&1;let v;
    if(low<2){this.modrm();v=this.alu(g,w,this.load(w),this.get(w,this.reg));if(g!==7)this.save(w,v);}
    else if(low<4){this.modrm();v=this.alu(g,w,this.get(w,this.reg),this.load(w));if(g!==7)this.set(w,this.reg,v);}
    else{v=this.alu(g,w,this.get(w,0),w?this.fetch16():this.fetch());if(g!==7)this.set(w,0,v);}
    return;}
   if(op<0x20){if(low===6)this.push(this.s[g]);else{this.setSeg(g,this.pop());this.hold=true;}return;}
   return this.decimal(op);
  }
  if(op<0x60){const i=op&7;
   if(op<0x48)r[i]=this.inc(1,r[i],1);else if(op<0x50)r[i]=this.inc(1,r[i],-1);
   else if(op<0x58){if(i===4){r[4]-=2;this.ww(this.base[2],r[4],r[4]);}else this.push(r[i]);}
   else{const v=this.pop();r[i]=v;}
   return;}
  if(op>=0x70&&op<0x80)return this.jumpShort(this.condition(op&15));
  if(op>=0xb0&&op<0xc0){const w=op>>3&1;this.set(w,op&7,w?this.fetch16():this.fetch());return;}
  if(op>=0x90&&op<0x98){const i=op&7,v=r[0];r[0]=r[i];r[i]=v;return;}
  if(op>=0xd8&&op<0xe0){this.modrm();if(this.mreg<0)this.load(1);return;} /* ESC: the coprocessor is not here yet */
  const w=op&1;
  switch(op){
   case 0x60:{const sp=r[4];for(let i=0;i<8;i++)this.push(i===4?sp:r[i]);return;}
   case 0x61:for(let i=7;i>=0;i--){const v=this.pop();if(i!==4)r[i]=v;}return;
   case 0x62:{this.modrm();const s=x=>x<<16>>16,v=s(r[this.reg]);if(v<s(this.rw(this.seg,this.ea))||v>s(this.rw(this.seg,this.ea+2)))this.interrupt(5);return;}
   case 0x68:return this.push(this.fetch16());
   case 0x6a:return this.push(this.fetchS()&0xffff);
   case 0x69:case 0x6b:{this.modrm();const a=this.load(1)<<16>>16,b=op===0x69?this.fetch16()<<16>>16:this.fetchS(),p=a*b;r[this.reg]=p;this.flags=this.flags&~(CF|OF)|(p<-32768||p>32767?CF|OF:0);this.cycles+=20;return;}
   case 0x6c:case 0x6d:case 0x6e:case 0x6f:return this.string(op);
   case 0x80:case 0x81:case 0x82:case 0x83:{this.modrm();const g=this.group,a=this.load(w),b=op===0x81?this.fetch16():op===0x83?this.fetchS()&0xffff:this.fetch(),v=this.alu(g,w,a,b);if(g!==7)this.save(w,v);return;}
   case 0x84:case 0x85:this.modrm();this.alu(4,w,this.load(w),this.get(w,this.reg));return;
   case 0x86:case 0x87:{this.modrm();const a=this.load(w),b=this.get(w,this.reg);this.save(w,b);this.set(w,this.reg,a);return;}
   case 0x88:case 0x89:this.modrm();this.save(w,this.get(w,this.reg));return;
   case 0x8a:case 0x8b:this.modrm();this.set(w,this.reg,this.load(w));return;
   case 0x8c:this.modrm();this.save(1,this.s[this.reg&3]);return;
   case 0x8d:this.modrm();r[this.reg]=this.ea;return;
   case 0x8e:this.modrm();this.setSeg(this.reg&3,this.load(1));this.hold=true;return;
   case 0x8f:{const v=this.pop();this.modrm();this.save(1,v);return;}
   case 0x98:r[0]=r[0]<<24>>24;return;
   case 0x99:r[2]=r[0]&0x8000?0xffff:0;return;
   case 0x9a:case 0xea:{const ip=this.fetch16(),cs=this.fetch16();if(op===0x9a){this.push(this.s[1]);this.push(this.ip);}this.ip=ip;this.setSeg(1,cs);return;}
   case 0x9b:return;
   case 0x9c:return this.push(this.chip8086?this.flags|0xf002:this.flags);
   case 0x9d:return this.setFlags(this.pop());
   case 0x9e:this.flags=this.flags&~0xd5|r[0]>>8&0xd5;return;
   case 0x9f:r[0]=r[0]&255|(this.flags&0xd5|2)<<8;return;
   case 0xa0:case 0xa1:{const o=this.fetch16();this.set(w,0,this.rd(w,this.base[this.over<0?3:this.over],o));return;}
   case 0xa2:case 0xa3:{const o=this.fetch16();this.wr(w,this.base[this.over<0?3:this.over],o,this.get(w,0));return;}
   case 0xa4:case 0xa5:case 0xa6:case 0xa7:case 0xaa:case 0xab:case 0xac:case 0xad:case 0xae:case 0xaf:return this.string(op);
   case 0xa8:case 0xa9:this.alu(4,w,this.get(w,0),w?this.fetch16():this.fetch());return;
   case 0xc0:case 0xc1:{this.modrm();const v=this.load(w);this.save(w,this.shift(this.group,w,v,this.fetch()));return;}
   case 0xc2:case 0xc3:{const n=op===0xc2?this.fetch16():0;this.ip=this.pop();r[4]+=n;return;}
   case 0xc4:case 0xc5:this.modrm();r[this.reg]=this.rw(this.seg,this.ea);this.setSeg(op===0xc4?0:3,this.rw(this.seg,this.ea+2));return;
   case 0xc6:case 0xc7:this.modrm();this.save(w,w?this.fetch16():this.fetch());return;
   case 0xc8:{const size=this.fetch16(),level=this.fetch()&31;this.push(r[5]);const frame=r[4];
    if(level){for(let i=1;i<level;i++){r[5]-=2;this.push(this.rw(this.base[2],r[5]));}this.push(frame);}r[5]=frame;r[4]-=size;return;}
   case 0xc9:r[4]=r[5];r[5]=this.pop();return;
   case 0xca:case 0xcb:{const n=op===0xca?this.fetch16():0;this.ip=this.pop();this.setSeg(1,this.pop());r[4]+=n;return;}
   case 0xcc:return this.interrupt(3);
   case 0xcd:return this.interrupt(this.fetch());
   case 0xce:if(this.flags&OF)this.interrupt(4);return;
   case 0xcf:this.ip=this.pop();this.setSeg(1,this.pop());this.setFlags(this.pop());return;
   case 0xd0:case 0xd1:case 0xd2:case 0xd3:this.modrm();this.save(w,this.shift(this.group,w,this.load(w),op<0xd2?1:r[1]&255));return;
   case 0xd4:{const b=this.fetch();if(!b){this.szp(0,0);return this.interrupt(0);}const al=r[0]&255;r[0]=(al/b|0)<<8|al%b;this.szp(0,r[0]);return;}
   case 0xd5:{const b=this.fetch(),v=((r[0]>>8)*b+(r[0]&255))&255;r[0]=v;this.szp(0,v);return;}
   case 0xd6:this.set(0,0,this.flags&CF?255:0);return;
   case 0xd7:this.set(0,0,this.rb(this.base[this.over<0?3:this.over],r[3]+(r[0]&255)));return;
   case 0xe0:case 0xe1:case 0xe2:{r[1]--;return this.jumpShort(r[1]!==0&&(op===0xe2||!!(this.flags&ZF)===(op===0xe1)));}
   case 0xe3:return this.jumpShort(r[1]===0);
   case 0xe4:case 0xe5:this.set(w,0,this.input(w,this.fetch()));return;
   case 0xe6:case 0xe7:this.output(w,this.fetch(),r[0]);return;
   case 0xec:case 0xed:this.set(w,0,this.input(w,r[2]));return;
   case 0xee:case 0xef:this.output(w,r[2],r[0]);return;
   case 0xe8:{const d=this.fetch16();this.push(this.ip);this.ip=(this.ip+d)&0xffff;return;}
   case 0xe9:{const d=this.fetch16();this.ip=(this.ip+d)&0xffff;return;}
   case 0xeb:return this.jumpShort(true);
   case 0xf4:this.halted=true;return;
   case 0xf5:this.flags^=CF;return;
   case 0xf8:case 0xf9:this.flags=this.flags&~CF|(op&1);return;
   case 0xfa:this.flags&=~IF;return;
   case 0xfb:this.flags|=IF;this.hold=true;return;
   case 0xfc:this.flags&=~DF;return;
   case 0xfd:this.flags|=DF;return;
   case 0xf6:case 0xf7:{this.modrm();const g=this.group;
    if(g<2)this.alu(4,w,this.load(w),w?this.fetch16():this.fetch());
    else if(g===2)this.save(w,~this.load(w)&(w?0xffff:255));
    else if(g===3)this.save(w,this.alu(5,w,0,this.load(w)));
    else this.muldiv(g,w);return;}
   case 0xfe:case 0xff:{this.modrm();const g=this.group;
    if(g<2)return this.save(w,this.inc(w,this.load(w),g?-1:1));
    if(!w)return this.interrupt(6);
    if(g===2||g===4){const v=this.load(1);if(g===2)this.push(this.ip);this.ip=v;return;}
    if(g===3||g===5){const ip=this.rw(this.seg,this.ea),cs=this.rw(this.seg,this.ea+2);if(g===3){this.push(this.s[1]);this.push(this.ip);}this.ip=ip;this.setSeg(1,cs);return;}
    if(this.mreg===4){r[4]-=2;this.ww(this.base[2],r[4],r[4]);return;}
    return this.push(this.load(1));}
   default:return this.interrupt(6);
  }
 }
 /* ---- 32 bits behind the prefix 66h: EAX..EDI are rh (high) and r (low); addresses stay 16-bit */
 g32(i){return (this.rh[i]*65536+this.r[i])>>>0;}
 s32r(i,v){this.r[i]=v;this.rh[i]=v>>>16;}
 rd32(){return this.mreg>=0?this.g32(this.mreg):(this.rw(this.seg,this.ea)+this.rw(this.seg,this.ea+2)*65536)>>>0;}
 wr32(v){if(this.mreg>=0)this.s32r(this.mreg,v);else{this.ww(this.seg,this.ea,v&0xffff);this.ww(this.seg,this.ea+2,v>>>16);}}
 fetch32(){const l=this.fetch16();return (l+this.fetch16()*65536)>>>0;}
 push32(v){this.push(v>>>16);this.push(v&0xffff);}
 pop32(){const l=this.pop();return (l+this.pop()*65536)>>>0;}
 alu32(op,a,b){
  let v,f=this.flags&~(CF|AF|OF|ZF|SF|PF);
  if(op===0||op===2){const t=a+b+(op===2?this.flags&CF:0);v=t>>>0;f|=(t>0xffffffff?CF:0)|((~(a^b)&(a^v))<0?OF:0)|((a^b^v)&AF);}
  else if(op===3||op===5||op===7){const t=a-b-(op===3?this.flags&CF:0);v=t>>>0;f|=(t<0?CF:0)|(((a^b)&(a^v))<0?OF:0)|((a^b^v)&AF);}
  else v=(op===1?a|b:op===4?a&b:a^b)>>>0;
  this.flags=f|(v?0:ZF)|(v>>>31?SF:0)|PARITY[v&255];return v;
 }
 inc32(v,d){const c=this.flags&CF;v=this.alu32(d>0?0:5,v,1);this.flags=this.flags&~CF|c;return v;}
 shift32(op,v,n){
  n&=31;if(!n)return v;let c=this.flags&CF,o=0;this.cycles+=2;
  for(let i=0;i<n;i++){
   switch(op){case 0:c=v>>>31;v=(v<<1|c)>>>0;break;case 1:c=v&1;v=(v>>>1|c<<31)>>>0;break;case 2:{const t=v>>>31;v=(v<<1|c)>>>0;c=t;break;}case 3:{const t=v&1;v=(v>>>1|c<<31)>>>0;c=t;break;}
    case 5:c=v&1;v>>>=1;break;case 7:c=v&1;v=(v>>1)>>>0;break;default:c=v>>>31;v=v<<1>>>0;}}
  o=op===1||op===3?(v>>>31^v>>>30)&1:op===5?(v>>>30)&1:op===7?0:v>>>31^c;
  this.flags=this.flags&~(CF|OF)|c|(o?OF:0);if(op>=4)this.flags=this.flags&~(ZF|SF|PF|AF)|(v?0:ZF)|(v>>>31?SF:0)|PARITY[v&255];
  return v;
 }
 muldiv32(g){
  const v=this.rd32();
  if(g===4||g===5){let a=this.g32(0),b=v,al=a&0xffff,bl=b&0xffff,ah=g===5?a>>16:a>>>16,bh=g===5?b>>16:b>>>16;
   const hi=(ah*bh+Math.floor((Math.floor(al*bl/65536)+ah*bl+al*bh)/65536))>>>0,lo=Math.imul(a,b)>>>0;this.s32r(0,lo);this.s32r(2,hi);
   const big=g===4?hi!==0:hi!==(lo>>>31?0xffffffff:0);this.flags=this.flags&~(CF|OF)|(big?CF|OF:0);this.cycles+=40;return;}
  this.cycles+=80;if(!v){this.interrupt(0);return;}
  let n=(BigInt(this.g32(2))<<32n)|BigInt(this.g32(0)),d=BigInt(v);if(g===7){n=BigInt.asIntN(64,n);d=BigInt.asIntN(32,d);}
  const q=n/d;if(g===6?q>0xffffffffn:q>0x7fffffffn||q<-0x80000000n){this.interrupt(0);return;}
  this.s32r(0,Number(BigInt.asUintN(32,q)));this.s32r(2,Number(BigInt.asUintN(32,n%d)));
 }
 imul(a,b){ /* two operands: the low part, CF and OF when it does not fit */
  if(this.o32){const p=(a|0)*(b|0);this.flags=this.flags&~(CF|OF)|(p<-2147483648||p>2147483647?CF|OF:0);return Math.imul(a,b)>>>0;}
  const p=(a<<16>>16)*(b<<16>>16);this.flags=this.flags&~(CF|OF)|(p<-32768||p>32767?CF|OF:0);return p&0xffff;
 }
 execute32(op){
  const r=this.r;
  if(op<0x40&&(op&7)<6&&op&1){const g=op>>3,low=op&7;let v;
   if(low===1){this.modrm();v=this.alu32(g,this.rd32(),this.g32(this.reg));if(g!==7)this.wr32(v);}
   else if(low===3){this.modrm();v=this.alu32(g,this.g32(this.reg),this.rd32());if(g!==7)this.s32r(this.reg,v);}
   else{v=this.alu32(g,this.g32(0),this.fetch32());if(g!==7)this.s32r(0,v);}
   return;}
  if(op>=0x40&&op<0x60){const i=op&7;if(op<0x50)this.s32r(i,this.inc32(this.g32(i),op<0x48?1:-1));else if(op<0x58)this.push32(this.g32(i));else this.s32r(i,this.pop32());return;}
  if(op>=0xb8&&op<0xc0)return this.s32r(op&7,this.fetch32());
  if(op>=0x90&&op<0x98){const i=op&7,v=this.g32(0);this.s32r(0,this.g32(i));this.s32r(i,v);return;}
  switch(op){
   case 0x0f:return this.two(this.fetch());
   case 0x60:{const sp=r[4];for(let i=0;i<8;i++)this.push32(i===4?sp:this.g32(i));return;}
   case 0x61:for(let i=7;i>=0;i--){const v=this.pop32();if(i!==4)this.s32r(i,v);}return;
   case 0x68:return this.push32(this.fetch32());
   case 0x6a:return this.push32(this.fetchS()>>>0);
   case 0x69:case 0x6b:{this.modrm();const a=this.rd32(),b=op===0x69?this.fetch32():this.fetchS()>>>0;return this.s32r(this.reg,this.imul(a,b));}
   case 0x81:case 0x83:{this.modrm();const g=this.group,a=this.rd32(),b=op===0x81?this.fetch32():this.fetchS()>>>0,v=this.alu32(g,a,b);if(g!==7)this.wr32(v);return;}
   case 0x85:this.modrm();this.alu32(4,this.rd32(),this.g32(this.reg));return;
   case 0x87:{this.modrm();const a=this.rd32(),b=this.g32(this.reg);this.wr32(b);this.s32r(this.reg,a);return;}
   case 0x89:this.modrm();return this.wr32(this.g32(this.reg));
   case 0x8b:this.modrm();return this.s32r(this.reg,this.rd32());
   case 0x8f:{const v=this.pop32();this.modrm();return this.wr32(v);}
   case 0x98:return this.s32r(0,(r[0]<<16>>16)>>>0);
   case 0x99:return this.s32r(2,this.rh[0]&0x8000?0xffffffff:0);
   case 0x9c:return this.push32(this.flags);
   case 0x9d:return this.setFlags(this.pop32());
   case 0xa1:{const o=this.fetch16();this.mreg=-1;this.seg=this.base[this.over<0?3:this.over];this.ea=o;return this.s32r(0,this.rd32());}
   case 0xa3:{const o=this.fetch16();this.mreg=-1;this.seg=this.base[this.over<0?3:this.over];this.ea=o;return this.wr32(this.g32(0));}
   case 0xa5:case 0xa7:case 0xab:case 0xad:case 0xaf:return this.string32(op);
   case 0xa9:this.alu32(4,this.g32(0),this.fetch32());return;
   case 0xc1:case 0xd1:case 0xd3:{this.modrm();const v=this.rd32(),n=op===0xc1?this.fetch():op===0xd1?1:r[1]&255;return this.wr32(this.shift32(this.group,v,n));}
   case 0xc7:this.modrm();return this.wr32(this.fetch32());
   case 0xf7:{this.modrm();const g=this.group;if(g<2)this.alu32(4,this.rd32(),this.fetch32());else if(g===2)this.wr32(~this.rd32()>>>0);else if(g===3)this.wr32(this.alu32(5,0,this.rd32()));else this.muldiv32(g);return;}
   case 0xff:{this.modrm();const g=this.group;if(g<2)return this.wr32(this.inc32(this.rd32(),g?-1:1));if(g===6)return this.push32(this.rd32());return this.interrupt(6);}
   default:return this.interrupt(6);
  }
 }
 string32(op){
  const step=this.flags&DF?-4:4,r=this.r,src=this.base[this.over<0?3:this.over],es=this.base[0],get=(b,o)=>(this.rw(b,o)+this.rw(b,o+2)*65536)>>>0,put=(b,o,v)=>{this.ww(b,o,v&0xffff);this.ww(b,o+2,v>>>16);};
  if(this.rep&&!r[1])return;
  const t=this.cycles,n=r[1]*4,fast=this.rep&&(op===0xa5||op===0xab);
  do{
   if(op===0xa5){put(es,r[7],get(src,r[6]));r[6]+=step;r[7]+=step;}
   else if(op===0xab){put(es,r[7],this.g32(0));r[7]+=step;}
   else if(op===0xad){this.s32r(0,get(src,r[6]));r[6]+=step;}
   else if(op===0xa7){const a=get(src,r[6]);this.alu32(7,a,get(es,r[7]));r[6]+=step;r[7]+=step;}
   else{this.alu32(7,this.g32(0),get(es,r[7]));r[7]+=step;}
   if(!this.rep)return;r[1]--;
   if((op===0xa7||op===0xaf)&&!!(this.flags&ZF)!==(this.rep===0xf3))return;
  }while(r[1]);
  if(fast)this.cycles=t+burst(n)*(op===0xa5?2:1);
 }
 /* ---- 0Fh: the instructions of the 80386 that are here, then the own ones */
 two(code){
  const o32=this.o32,get=()=>o32?this.rd32():this.load(1),put=v=>o32?this.wr32(v):this.save(1,v),reg=()=>o32?this.g32(this.reg):this.r[this.reg],set=v=>{if(o32)this.s32r(this.reg,v);else this.r[this.reg]=v;},bits=o32?32:16;
  if(code>=0x80&&code<0x90){const d=o32?this.fetch32():this.fetch16();if(this.condition(code&15))this.ip=(this.ip+d)&0xffff;return;}
  switch(code){
   /* block instructions: DS:SI to ES:DI, CX bytes (AL for xfill), forward; xmovr may overlap either way */
   case 0x00:case 0x01:case 0x02:case 0x03:{const src=this.base[this.over<0?3:this.over],es=this.base[0],n=this.r[1],si=this.r[6],di=this.r[7],t=this.cycles;
    const back=code===1&&((es+di-src-si)&0xfffff)<n;
    for(let k=0;k<n;k++){const i=back?n-1-k:k;this.wb(es,di+i,code<2?this.rb(src,si+i):code===2?this.r[0]&255:0);}
    if(code<2)this.r[6]+=n;this.r[7]+=n;this.r[1]=0;this.cycles=t+burst(n)*(code<2?2:1);return;}
   case 0xa3:case 0xab:case 0xb3:case 0xbb:{this.modrm();this.bit(code===0xa3?0:code===0xab?1:code===0xb3?2:3,reg()|0,bits,true);return;}
   case 0xba:{this.modrm();const g=this.group,n=this.fetch();if(g<4)return this.interrupt(6);this.bit(g-4,n&(bits-1),bits,false);return;}
   case 0xa4:case 0xa5:case 0xac:case 0xad:{this.modrm();const n=(code&1?this.r[1]&255:this.fetch())&31;let d=get(),s=reg(),c=0;if(!n)return;
    const left=code<0xa8,top=bits-1;for(let i=0;i<n;i++){if(left){c=d>>>top&1;d=(d<<1|s>>>top&1);s=s<<1;}else{c=d&1;d=d>>>1|(s&1)<<top;s=s>>>1;}if(!o32){d&=0xffff;s&=0xffff;}}
    d>>>=0;put(d);this.flags=this.flags&~(CF|ZF|SF|PF)|c|(d?0:ZF)|(d>>>top&1?SF:0)|PARITY[d&255];return;}
   case 0xaf:this.modrm();set(this.imul(reg(),get()));return;
   case 0xb6:case 0xbe:{this.modrm();const v=this.load(0);set(code===0xb6?v:((v<<24>>24)>>>0)&(o32?0xffffffff:0xffff));return;}
   case 0xb7:case 0xbf:{this.modrm();const v=this.load(1);set(code===0xb7?v:(v<<16>>16)>>>0);return;}
   case 0xbc:case 0xbd:{this.modrm();const v=get()>>>0;this.flags=this.flags&~ZF|(v?0:ZF);if(v)set(code===0xbc?31-Math.clz32(v&-v):31-Math.clz32(v));return;}
   case 0x50:this.s32r(2,P.dot4(this.g32(2),this.g32(0),this.g32(3)));return;                 /* EDX += EAX . EBX */
   case 0x51:this.s32r(0,P.addus4(this.g32(0),this.g32(3)));return;
   case 0x52:this.s32r(0,P.subus4(this.g32(0),this.g32(3)));return;
   case 0x53:this.s32r(0,P.lerp4(this.g32(0),this.g32(3),this.r[1]));return;                  /* EAX to EBX by CL */
   case 0x54:this.s32r(0,P.relu4(this.g32(0)));return;
   case 0x55:this.r[0]=P.manh(this.r[0],this.r[2],this.r[3],this.r[1]);return;                 /* AX = |AX-BX| + |DX-CX| */
   case 0x56:{const src=this.base[this.over<0?3:this.over];let acc=this.g32(2)|0;            /* EDX += DS:SI . ES:DI, CX bytes */
    for(;this.r[1];this.r[1]--){acc=acc+(this.rb(src,this.r[6])<<24>>24)*(this.rb(this.base[0],this.r[7])<<24>>24)|0;this.r[6]++;this.r[7]++;}this.s32r(2,acc>>>0);return;}
   case 0x57:{const src=this.base[this.over<0?3:this.over];let best=-129,at=0;                 /* AX = index of the largest of CX signed bytes at DS:SI, DX its value */
    for(let i=0;i<this.r[1];i++){const v=this.rb(src,this.r[6]+i)<<24>>24;if(v>best){best=v;at=i;}}this.r[0]=at;this.r[2]=best;return;}
   default:if(!(this.bus.extended&&this.bus.extended(this,code)))this.interrupt(6);
  }
 }
 /* 0 bt 1 bts 2 btr 3 btc; a bit number in a register reaches outside the operand in memory */
 bit(kind,n,bits,far){
  let v,ea=this.ea;const mem=this.mreg<0;
  if(mem&&far)ea=(ea+(Math.floor(n/bits)*(bits>>3)))&0xffff;
  n&=bits-1;this.ea=ea;v=bits===32?this.rd32():this.load(1);
  this.flags=this.flags&~CF|(v>>>n&1);if(!kind)return;
  v=(kind===1?v|1<<n:kind===2?v&~(1<<n):v^1<<n)>>>0;if(bits===32)this.wr32(v);else this.save(1,v&0xffff);
 }
 decimal(op){
  let al=this.r[0]&255,ah=this.r[0]>>8,f=this.flags;const cf=f&CF,af=f&AF;
  if(op===0x27||op===0x2f){const d=op===0x27?1:-1,old=al;let c=0,a=0;
   if((old&15)>9||af){al=(al+6*d)&255;a=AF;}
   if(old>(af?0x9f:0x99)||cf){al=(al+0x60*d)&255;c=CF;}
   this.flags=f&~(CF|AF)|c|a;this.szp(0,al);}
  else{const d=op===0x37?1:-1;
   if((al&15)>9||af){al=al+6*d&255;ah=ah+d&255;f|=CF|AF;}else f&=~(CF|AF);
   al&=15;this.flags=f;}
  this.r[0]=ah<<8|al;
 }
}
const api={SX86,flags:{CF,PF,AF,ZF,SF,TF,IF,DF,OF}};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86CPU=api;
})(typeof globalThis!=='undefined'?globalThis:this);
