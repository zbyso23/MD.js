/* SuperXT DREAM: Yamaha YM3812 (OPL2): 9 channels of two operators, rhythm mode, vibrato, tremolo, timers. Integer
 * arithmetic with the chip's log-sine and exponential tables, 49716 samples a second, resampled to the asked rate.
 * Written from the register-level behaviour of the chip, not checked against a real one. GPL-3.0-only. */
(function(root){'use strict';
const NATIVE=49716;
const LOGSIN=new Uint16Array(256),EXP=new Uint16Array(256);
for(let i=0;i<256;i++){LOGSIN[i]=Math.round(-Math.log2(Math.sin((i+.5)*Math.PI/512))*256);EXP[i]=Math.round((Math.pow(2,(255-i)/256)-1)*1024);}
const MULT=[1,2,4,6,8,10,12,14,16,18,20,20,24,24,30,30],KSL=[0,32,40,45,48,51,53,55,56,58,59,60,61,62,63,64],KSLSHIFT=[8,1,2,0];
const STEPS=[[0,1,0,1,0,1,0,1],[0,1,0,1,1,1,0,1],[0,1,1,1,0,1,1,1],[0,1,1,1,1,1,1,1]];
const ATTACK=1,DECAY=2,SUSTAIN=3,RELEASE=4;
/* register offset of an operator -> channel*2 + (0 modulator, 1 carrier) */
const SLOT=new Int8Array(32).fill(-1);for(let ch=0;ch<9;ch++){const o=(ch/3|0)*8+ch%3;SLOT[o]=ch*2;SLOT[o+3]=ch*2+1;}
class OPL2{
 constructor(sampleRate=48000){this.rate=sampleRate;this.reset();}
 reset(){
  this.reg=new Uint8Array(256);this.addr=0;this.time=0;this.noise=1;this.used=false;this.phase=0;this.last=0;this.now=0;
  this.op=Array.from({length:18},()=>({phase:0,env:511,state:RELEASE,key:0,out:0,prev:0}));
  this.flags=0;this.started=[0,0];
 }
 /* ---- ports; the time in seconds runs the two timers */
 timers(t){for(let i=0;i<2;i++){if(!(this.reg[4]&1<<i))continue;const period=(256-this.reg[2+i])*(i?.00032:.00008);if(t-this.started[i]>=period){if(!(this.reg[4]&0x40>>i))this.flags|=0x40>>i;this.started[i]=t;}}}
 status(t){this.timers(t);return this.flags?this.flags|0x80:0;}
 address(v){this.addr=v&255;}
 write(v,t=0){
  const a=this.addr;v&=255;this.used=true;
  if(a===4){if(v&0x80){this.flags=0;return;}for(let i=0;i<2;i++)if(v&1<<i&&!(this.reg[4]&1<<i))this.started[i]=t;}
  this.reg[a]=v;
  if(a>=0xb0&&a<=0xb8){const ch=a-0xb0;for(let k=0;k<2;k++)this.key(ch*2+k,1,v&32);}
  else if(a===0xbd){const on=v&32;for(const [slot,bit] of [[12,16],[13,16],[14,1],[15,8],[16,4],[17,2]])this.key(slot,2,on&&v&bit);}
 }
 /* source 1: the channel, 2: the drum */
 key(n,source,on){
  const o=this.op[n],before=o.key;o.key=on?before|source:before&~source;
  if(!before&&o.key){o.state=ATTACK;o.phase=0;}else if(before&&!o.key)o.state=RELEASE;
 }
 /* one operator: the envelope and phase move, returns its phase before the move */
 step(n){
  const o=this.op[n],r=this.reg,ch=n>>1,off=(ch/3|0)*8+ch%3+(n&1)*3,flags=r[0x20+off],block=r[0xb0+ch]>>2&7;
  let fnum=r[0xa0+ch]|(r[0xb0+ch]&3)<<8;
  const scale=block<<1|fnum>>(r[8]&0x40?8:9)&1,ksr=flags&16?scale:scale>>2;
  let R;
  if(o.state===ATTACK){if(o.env===0){o.state=DECAY;R=r[0x60+off]&15;}else R=r[0x60+off]>>4;}
  else if(o.state===DECAY){let sl=r[0x80+off]>>4;if(sl===15)sl=31;if(o.env>=sl<<4){o.state=SUSTAIN;R=flags&32?0:r[0x80+off]&15;}else R=r[0x60+off]&15;}
  else if(o.state===SUSTAIN)R=flags&32?0:r[0x80+off]&15;
  else R=r[0x80+off]&15;
  if(R){
   const rate=Math.min(63,R*4+ksr),high=rate>>2,low=rate&3;let inc=0;
   if(o.state===ATTACK&&high===15)o.env=0;
   else{
    if(high<12){const shift=12-high;if(!(this.time&(1<<shift)-1))inc=STEPS[low][this.time>>shift&7];}
    else inc=high===15?8:(1+STEPS[low][this.time&7])<<(high-12);
    if(inc){if(o.state===ATTACK)o.env=Math.max(0,o.env+(~o.env*inc>>3));else o.env=Math.min(511,o.env+inc);}
   }
  }
  if(flags&64){const pos=this.time>>10&7;let range=fnum>>7&7;if(!(pos&3))range=0;else if(pos&1)range>>=1;if(!(r[0xbd]&64))range>>=1;fnum+=pos&4?-range:range;}
  const p=o.phase>>9&1023;o.phase=(o.phase+((((fnum<<block)>>1)*MULT[flags&15])>>1))&0x7ffff;return p;
 }
 /* the sample of operator n at phase p (10 bits) */
 wave(n,p){
  const o=this.op[n],r=this.reg,ch=n>>1,off=(ch/3|0)*8+ch%3+(n&1)*3,block=r[0xb0+ch]>>2&7,fnum=r[0xa0+ch]|(r[0xb0+ch]&3)<<8;
  let att=o.env+((r[0x40+off]&63)<<2)+(Math.max(0,(KSL[fnum>>6]<<2)-((8-block)<<5))>>KSLSHIFT[r[0x40+off]>>6]);
  if(r[0x20+off]&128){const pos=(this.time>>6)%210;att+=(pos<105?pos:210-pos)>>(r[0xbd]&128?2:4);}
  const form=r[1]&32?r[0xe0+off]&3:0;p&=1023;let negate=false;
  if(p&512){if(form===0)negate=true;else if(form===1)att=511;}
  if(form===3&&p&256)att=511;
  const level=LOGSIN[p&256?~p&255:p&255]+(Math.min(511,att)<<3),v=(EXP[level&255]+1024)<<1>>Math.min(31,level>>8);
  return negate?-v:v;
 }
 sample(){
  const r=this.reg,op=this.op,rhythm=r[0xbd]&32;let sum=0;
  const phases=[];for(let n=0;n<18;n++)phases[n]=this.step(n);
  for(let ch=0;ch<9;ch++){
   if(rhythm&&ch>6)break;
   const m=ch*2,c=m+1,mod=op[m],connection=r[0xc0+ch]&1,feedback=r[0xc0+ch]>>1&7;
   const a=this.wave(m,phases[m]+(feedback?(mod.out+mod.prev)>>(9-feedback):0));mod.prev=mod.out;mod.out=a;
   const drum=rhythm&&ch===6,b=this.wave(c,phases[c]+(connection?0:a));
   sum+=drum?b*2:connection?a+b:b;
  }
  if(rhythm){
   for(const m of [7,8]){op[m*2].prev=op[m*2].out=0;}
   const hh=phases[14],tc=phases[17],noise=this.noise&1,rm=((hh>>2^hh>>7)|(hh>>3^tc>>5)|(tc>>3^tc>>5))&1;
   sum+=2*(this.wave(14,rm<<9|(rm^noise?0xd0:0x34))                 /* hi-hat */
    +this.wave(15,(hh>>8&1)<<9|((hh>>8^noise)&1)<<8)                /* snare */
    +this.wave(16,phases[16])+this.wave(17,rm<<9|0x80));            /* tom, cymbal */
  }
  this.noise=this.noise>>1|((this.noise>>14^this.noise)&1)<<22;this.time=(this.time+1)&0x3ffffff;
  return Math.max(-32768,Math.min(32767,sum));
 }
 /* fills out with samples of the asked rate, -1..1 */
 render(out){
  if(!this.used){out.fill(0);return out;}
  const step=NATIVE/this.rate;
  for(let i=0;i<out.length;i++){this.phase+=step;while(this.phase>=1){this.phase-=1;this.last=this.now;this.now=this.sample();}out[i]=(this.last+(this.now-this.last)*this.phase)/32768;}
  return out;
 }
}
const api={OPL2,NATIVE};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86OPL2=api;
})(typeof globalThis!=='undefined'?globalThis:this);
