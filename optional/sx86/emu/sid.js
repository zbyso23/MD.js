/* SuperXT DREAM: copy of optional/c64/SID.js (commit 5731efd), kept inside sx86. */
/* MD.js Ultra: MOS 6581/8580 SID. Oscillators, noise and envelopes per cycle, filter as a state variable one. Original code, GPL-3.0-only. */
(function(root){'use strict';
const RATE=[9,32,63,95,149,220,267,313,392,977,1954,3126,3907,11720,19532,31251],SUSTAIN=[...Array(16)].map((_,i)=>i*17);
class SID{
 constructor({clock=985248,sampleRate=44100,model=6581,stereoTaps=false}={}){this.stereoTaps=stereoTaps;this.clock=clock;this.sampleRate=sampleRate;this.model=model;this.buffer=new Float32Array(16384);this.reset();}
 reset(){
  if(this.stereoTaps)this.taps=Array.from({length:3},()=>({low:0,band:0,sum:0,dc:0,data:new Float32Array(this.buffer.length)}));
  this.voices=[0,1,2].map(()=>({acc:0,freq:0,pw:0,ctrl:0,noise:0x7ffff8,ad:0,sr:0,state:2,rate:0,exp:0,level:0,hold:true,out:0,msb:false,rose:false}));
  this.fc=0;this.res=0;this.route=0;this.mode=0;this.low=this.band=0;this.phase=0;this.sum=0;this.count=0;this.length=0;this.dc=0;this.last=0;this.setFilter();
 }
 setFilter(){const x=this.fc/2047,hz=this.model===6581?220+Math.pow(x,2.6)*11800+x*1200:30+x*12000;this.f=2*Math.sin(Math.PI*Math.min(hz,16000)/this.clock);this.q=1/(0.707+(this.res>>4)/15*(this.model===6581?1.1:1.9));}
 write(a,v){
  if(a<21){const o=this.voices[a/7|0];switch(a%7){
   case 0:o.freq=o.freq&0xff00|v;break;case 1:o.freq=o.freq&255|v<<8;break;case 2:o.pw=o.pw&0xf00|v;break;case 3:o.pw=o.pw&255|(v&15)<<8;break;
   case 4:if(v&1&&!(o.ctrl&1)){o.state=0;o.hold=false;}else if(!(v&1)&&o.ctrl&1)o.state=2;if(v&8){o.acc=0;o.noise=0x7ffff8;}o.ctrl=v;break;case 5:o.ad=v;break;case 6:o.sr=v;break;}return;}
  if(a===21){this.fc=this.fc&0x7f8|v&7;this.setFilter();}else if(a===22){this.fc=this.fc&7|v<<3;this.setFilter();}else if(a===23){this.res=v&0xf0;this.route=v&15;this.setFilter();}else if(a===24)this.mode=v;
 }
 read(a){if(a===25||a===26)return 0xff;if(a===27)return this.wave(2)>>4;if(a===28)return this.voices[2].level;return 0;}
 wave(n){
  const o=this.voices[n],w=o.ctrl>>4;if(!w)return o.held||0;let v=0xfff;
  if(w&1){let t=o.acc;if(o.ctrl&4)t^=this.voices[(n+2)%3].acc&0x800000;v&=((t&0x800000?~o.acc:o.acc)>>11)&0xfff;}
  if(w&2){v&=o.acc>>12;if(w&1)v&=v>>1;}
  if(w&4)v&=o.ctrl&8||(o.acc>>12)>=o.pw?0xfff:0;
  if(w&8){const s=o.noise;v&=(s>>9&0x800)|(s>>8&0x400)|(s>>5&0x200)|(s>>3&0x100)|(s>>2&0x80)|(s<<1&0x40)|(s<<3&0x20)|(s<<4&0x10);}
  return o.held=v;
 }
 run(cycles){
  const V=this.voices,step=this.sampleRate/this.clock;
  while(cycles-->0){
   for(let i=0;i<3;i++){
    const o=V[i],before=o.acc;
    if(!(o.ctrl&8)){o.acc=before+o.freq&0xffffff;if(~before&o.acc&0x080000)o.noise=(o.noise<<1|(o.noise>>22^o.noise>>17)&1)&0x7fffff;}o.rose=!!(~before&o.acc&0x800000);
    const st=o.state,p=RATE[st===0?o.ad>>4:st===1?o.ad&15:o.sr&15];
    if(++o.rate&0x8000)o.rate=1;
    if(o.rate===p){
     o.rate=0;
     if(st===0){o.exp=0;o.level=o.level+1&255;if(o.level===255)o.state=1;}
     else{const l=o.level,div=l>=94?1:l>=55?2:l>=27?4:l>=15?8:l>=7?16:30;if(++o.exp>=div){o.exp=0;if(!o.hold&&(st===2||l!==SUSTAIN[o.sr>>4])){o.level=l-1&255;if(!o.level)o.hold=true;}}}
    }
   }
   for(let i=0;i<3;i++)if(V[i].ctrl&2&&V[(i+2)%3].rose)V[i].acc=0;
   // mix at a quarter of the clock, enough above hearing
   if(!(++this.phase&3)){
    let direct=0,filtered=0;const r=this.route,m=this.mode;for(let i=0;i<3;i++){if(!this.taps&&!V[i].level&&this.model!==6581)continue;const s=(this.wave(i)-(this.model===6581?0x380:0x800))*V[i].level;if(this.taps){
     // Linear decomposition of the shared filter with identical coefficients.
     const a=this.taps[i],routed=r>>i&1,f=this.f*4;
     a.low+=f*a.band;
     const hi=(routed?s:0)-a.low-this.q*a.band;
     a.band+=f*hi;
     let value=!routed&&(i<2||!(m&128))?s:0;
     if(m&16)value+=a.low;if(m&32)value+=a.band;if(m&64)value+=hi;
     a.sum+=value*(m&15);
    }
    if(r>>i&1)filtered+=s;else if(i<2||!(m&0x80))direct+=s;}
    const f=this.f*4;this.low+=f*this.band;const high=filtered-this.low-this.q*this.band;this.band+=f*high;
    let v=direct;if(m&16)v+=this.low;if(m&32)v+=this.band;if(m&64)v+=high;this.sum+=(v+(this.model===6581?400000:0))*(m&15);this.count++;
   }
   this.last+=step;if(this.last>=1){this.last-=1;
    if(this.taps)for(const a of this.taps){
     const x=this.count?a.sum/this.count/60000000:0;
     a.sum=0;a.dc+=(x-a.dc)*.0008;
     if(this.length<a.data.length)a.data[this.length]=x-a.dc;
    }
    const v=this.count?this.sum/this.count/60000000:0;this.sum=0;this.count=0;this.dc+=(v-this.dc)*0.0008;if(this.length<this.buffer.length)this.buffer[this.length++]=Math.max(-1,Math.min(1,v-this.dc));}
  }
 }
 takeTaps(){const n=this.length;this.length=0;return this.taps.map(a=>a.data.slice(0,n));}
 take(){const b=this.buffer.slice(0,this.length);this.length=0;return b;}
}
if(typeof module!=='undefined'&&module.exports)module.exports={SID};root.MDSID={SID};
})(typeof window!=='undefined'?window:globalThis);
