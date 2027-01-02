/* SuperXT DREAM: copy of optional/m6502/POKEY.js (commit 5731efd), kept inside sx86. */
/* MD.js Ultra: POKEY sound, timers and random numbers, clocked at 1.79 MHz. Jumps from event to event. Original code, GPL-3.0-only. */
(function(root){'use strict';
const poly=(bits,tap)=>{const n=(1<<bits)-1,a=new Uint8Array(n);let r=n;for(let i=0;i<n;i++){a[i]=r&1;r=r>>1|((r^r>>tap)&1)<<bits-1;}return a;};
const P4=poly(4,1),P5=poly(5,2),P9=poly(9,4),P17=poly(17,5);
class POKEY{
 constructor({sampleRate=44100,clock=1789773,irq=null,keys=null,stereoTaps=false}={}){if(stereoTaps)this.taps=Array.from({length:4},()=>({buf:new Float32Array(16384),amp:0,sum:0}));this.rate=sampleRate/clock;this.setIrq=irq;this.readKeys=keys;this.buffer=new Float32Array(16384);this.reset();}
 reset(){if(this.taps)for(const t of this.taps)t.amp=t.sum=0;this.freq=new Uint8Array(4);this.ctrl=new Uint8Array(4);this.audctl=0;this.skctl=0;this.enable=0;this.status=0xff;this.time=0;this.next=[0,0,0,0].fill(Infinity);this.period=[28,28,28,28];this.out=[1,1,1,1];this.latch=[0,0];this.level=0;this.frac=0;this.sum=0;this.length=0;this.kbcode=0xff;this.line=false;this.base=0;this.update(true);}
 periods(){
  const c=this.audctl,f=this.freq,slow=c&1?114:28,p=this.period;
  p[0]=c&0x40?f[0]+4:(f[0]+1)*slow;p[1]=c&0x10?(c&0x40?(f[1]<<8|f[0])+7:((f[1]<<8|f[0])+1)*slow):(f[1]+1)*slow;
  p[2]=c&0x20?f[2]+4:(f[2]+1)*slow;p[3]=c&8?(c&0x20?(f[3]<<8|f[2])+7:((f[3]<<8|f[2])+1)*slow):(f[3]+1)*slow;
 }
 update(all){this.periods();for(let i=0;i<4;i++)if(all||this.next[i]===Infinity||this.next[i]-this.time>this.period[i])this.next[i]=this.time+this.period[i];this.mix();}
 mix(){
  let s=0;const c=this.audctl,k=this.ctrl;for(let i=0;i<4;i++){if(this.taps)this.taps[i].amp=0;const v=k[i]&15;if(!v)continue;let o=k[i]&16?1:this.out[i];if(!(k[i]&16)&&(i===0&&c&4||i===1&&c&2))o^=this.latch[i];if(o){s+=v;if(this.taps)this.taps[i].amp=v;}}
  this.level=s;
 }
 write(a,v){
  a&=15;if(a<8){if(a&1)this.ctrl[a>>1]=v;else this.freq[a>>1]=v;this.update();}
  else if(a===8){this.audctl=v;this.update();}else if(a===9){this.out.fill(1);this.latch.fill(0);this.update(true);}
  else if(a===14){this.enable=v;this.status|=~v&255;this.raise();}else if(a===15){this.skctl=v;if(!(v&3)){this.base=this.time;}}
 }
 raise(){const l=(~this.status&this.enable&0xff)!==0;if(l!==this.line){this.line=l;if(this.setIrq)this.setIrq(l);}}
 request(bit){if(this.enable&bit){this.status&=~bit;this.raise();}}
 read(a){a&=15;if(a===10){if(!(this.skctl&3))return 255;const t=this.time-this.base,p=this.audctl&128?P9:P17;let v=0,i=t%p.length;for(let b=0;b<8;b++){v|=p[i]<<b;if(++i===p.length)i=0;}return v;}
  if(a===14)return this.status;if(a===9)return this.kbcode;if(a===15)return this.readKeys?this.readKeys():0xff;if(a<8)return 228;return 0xff;}
 // advance by n cycles of 1.79 MHz
 run(n){
  const end=this.time+n,next=this.next;
  while(this.time<end){
   const at=Math.min(end,next[0],next[1],next[2],next[3]);this.integrate(at-this.time);this.time=at;let changed=false;
   for(let i=0;i<4;i++)if(next[i]===at){next[i]=at+this.period[i];changed=true;this.pulse(i);}
   if(changed)this.mix();
  }
 }
 pulse(i){
  const c=this.audctl,k=this.ctrl[i],t=this.time-i;
  if(i!==0&&i!==2||!(c&(i?8:16))){if(k&128||P5[(t%31+31)%31]){if(k&32)this.out[i]^=1;else if(k&64)this.out[i]=P4[(t%15+15)%15];else{const p=c&128?P9:P17,m=p.length;this.out[i]=p[(t%m+m)%m];}}}
  if(i===2)this.latch[0]=this.out[0];if(i===3)this.latch[1]=this.out[1];if(i!==2)this.request([1,2,0,4][i]);
 }
 integrate(n){
  while(n>0){const need=(1-this.frac)/this.rate;if(n<need){if(this.taps)for(let i=0;i<4;i++)this.taps[i].sum+=this.taps[i].amp*n;this.sum+=this.level*n;this.frac+=n*this.rate;return;}if(this.taps)for(let i=0;i<4;i++){
    const t=this.taps[i];
    if(this.length<t.buf.length)t.buf[this.length]=(t.sum+t.amp*need)*this.rate/60;
    t.sum=0;
   }
   this.sum+=this.level*need;n-=need;if(this.length<this.buffer.length)this.buffer[this.length++]=this.sum*this.rate/60;this.sum=0;this.frac=0;}
 }
 takeSplit(){const n=this.length;this.length=0;return [this.buffer.subarray(0,n),this.taps.map(t=>t.buf.subarray(0,n))];}
 take(){const b=this.buffer.slice(0,this.length);this.length=0;return b;}
}
const api={POKEY};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDPOKEY=api;
})(typeof window!=='undefined'?window:globalThis);
