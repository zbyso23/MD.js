/* MD.js ZX Ultra: AY-3-8912 / YM2149 sound, wired like the Melodik add-on for the 48K Spectrum. GPL-3.0-only.
 * OUT FFFDh selects a register, OUT BFFDh writes it, IN FFFDh reads it back. Three tones, noise, envelope.
 */
(function(root){'use strict';
const CLOCK=1773400,FRAME_T=69888;
const MASKS=[255,15,255,15,255,15,31,255,31,31,31,255,255,15,255,255];
const LEVEL=Array.from({length:16},(_,i)=>i?Math.pow(2,(i-15)/2):0); // about 3 dB per step
class ZXAY {
 constructor(sampleRate=44100,clock=CLOCK){this.rate=sampleRate;this.chipClock=clock;this.reset();}
 reset(){this.reg=new Uint8Array(16);this.reg[7]=255;this.selected=0;this.count=[0,0,0];this.out=[1,1,1];
  this.noiseCount=0;this.rng=1;this.envCount=0;this.envStep=0;this.envHold=false;this.envUp=false;this.clock=0;}
 select(n){this.selected=n&15;}
 read(){return this.reg[this.selected];}
 write(v){const r=this.selected;this.reg[r]=v&MASKS[r];if(r===13){this.envStep=0;this.envCount=0;this.envHold=false;this.envUp=!!(v&4);}}
 envelope(){return this.envUp?this.envStep:15-this.envStep;}
 stepEnvelope(){
  if(this.envHold)return;
  if(++this.envStep<16)return;
  const shape=this.reg[13],cont=shape&8,alt=shape&2,hold=shape&1;
  if(!cont){this.envUp=true;this.envStep=0;this.envHold=true;return;} // shapes 0-7 end silent
  if(hold){this.envHold=true;this.envStep=15;if(alt){this.envUp=!this.envUp;}return;}
  this.envStep=0;if(alt)this.envUp=!this.envUp;
 }
 // One tick is 8 AY clocks: tone flips every TP ticks, noise and envelope run at half that rate.
 tick(){
  const r=this.reg;
  for(let c=0;c<3;c++){const p=(r[2*c]|r[2*c+1]<<8)||1;if(++this.count[c]>=p){this.count[c]=0;this.out[c]^=1;}}
  if(++this.noiseCount>=2*(r[6]||1)){this.noiseCount=0;this.rng=(this.rng>>1)|(((this.rng^this.rng>>3)&1)<<16);}
  if(++this.envCount>=2*((r[11]|r[12]<<8)||1)){this.envCount=0;this.stepEnvelope();}
  let mix=0;const env=this.envelope();
  for(let c=0;c<3;c++){
   const tone=this.out[c]|(r[7]>>c&1),noise=(this.rng&1)|(r[7]>>(c+3)&1),v=r[8+c];
   if(tone&noise)mix+=LEVEL[v&16?env:v&15];
  }
  return mix/3;
 }
 render(samples){
  const pcm=new Float32Array(samples),step=this.chipClock/8/this.rate;
  for(let i=0;i<samples;i++){this.clock+=step;let n=0,sum=0;while(this.clock>=1){this.clock-=1;sum+=this.tick();n++;}pcm[i]=n?sum/n:0;}
  return pcm;
 }
 get audible(){return (this.reg[8]|this.reg[9]|this.reg[10])!==0;}
 state(){return {v:1,reg:[...this.reg],selected:this.selected};}
 restore(s){this.reset();if(!s||s.v!==1||!Array.isArray(s.reg)||s.reg.length!==16||s.reg.some(n=>!Number.isInteger(n)||n<0||n>255))return;this.reg.set(s.reg);this.selected=s.selected&15;}
}
function attach(machine){
 const ctx=machine._sound&&machine._sound.ctx||null,ay=new ZXAY(ctx?ctx.sampleRate:44100);
 const input=machine._io_read.bind(machine),output=machine._io_write.bind(machine),interrupt=machine.cpu.interrupt,reset=machine.reset.bind(machine);
 let gain=null,next=0,done=0,parts=[];
 const perFrame=ay.rate/(3500000/FRAME_T);let owed=0;
 if(ctx&&ctx.createGain){gain=ctx.createGain();gain.gain.value=0.5;gain.connect(ctx.destination);}
 const renderTo=fraction=>{const n=Math.floor(owed*Math.min(1,fraction))-done;if(n>0){parts.push(ay.render(n));done+=n;}};
 machine._io_read=port=>(port&0xc002)===0xc000?ay.read():input(port);
 machine._io_write=(port,val)=>{
  if((port&0xc002)===0xc000)ay.select(val);
  else if((port&0xc002)===0x8000){renderTo(machine._cyclecount/FRAME_T);ay.write(val);}
  output(port,val);
 };
 machine.reset=()=>{reset();ay.reset();};
 // MinZX raises the interrupt exactly once at the end of every emulated frame.
 machine.cpu.interrupt=(nmi,data)=>{if(!nmi)endFrame();return interrupt(nmi,data);};
 function endFrame(){
  renderTo(1);const blocks=parts;parts=[];owed=owed-done+perFrame;done=0;
  if(machine._ayListener)machine._ayListener(blocks);
  if(!gain||ctx.state!=='running'||!blocks.length)return;
  if(!ay.audible&&blocks.every(b=>b.every(v=>v===0))){next=0;return;}
  if(next<ctx.currentTime)next=ctx.currentTime+0.06;
  if(next>ctx.currentTime+0.3)return; // never build up a long delay
  const total=blocks.reduce((n,b)=>n+b.length,0),buffer=ctx.createBuffer(1,total,ay.rate),data=buffer.getChannelData(0);
  let at=0;for(const b of blocks){data.set(b,at);at+=b.length;}
  const source=ctx.createBufferSource();source.buffer=buffer;source.connect(gain);source.start(next);next+=total/ay.rate;
 }
 machine._ay=ay;return ay;
}
const api={ZXAY,attach};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.ZXAY=api;
})(typeof window!=='undefined'?window:globalThis);
