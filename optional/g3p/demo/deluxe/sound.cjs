'use strict';
/* SERPENTINA DELUXE: computed effects, 8 bits at 8 kHz: low and high lamp, crash, tyres, bump, landing. GPL-3.0-only. */
const RATE=8000;let s=7;const noise=()=>{s=s*16807%2147483647;return s/1073741823.5-1;},low=k=>{let a=0;return v=>a+=(v-a)*k;},make=(sec,f)=>{const n=Math.round(sec*RATE)&~3,o=[];for(let i=0;i<n;i++)o.push(Math.max(-127,Math.min(127,Math.round(f(i/RATE,i/n)*127))));o[0]=o[1]=0;return o;};
const a=low(.25),b=low(.1),c=low(.5),lamp=(h,t)=>make(t,(q,x)=>(Math.sin(q*h*6.2832)*.6+Math.sin(q*h*12.566)*.25)*Math.min(1,(1-x)*6)*Math.min(1,x*40));
const SFX=[lamp(440,.18),lamp(880,.4),make(.85,(t,x)=>(a(noise())*1.7*Math.exp(-t*4)+Math.sin(2*Math.PI*(70*t+9*(1-Math.exp(-t*14))))*.8*Math.exp(-t*5)+(noise()>.985-x*.02?noise()*.8*(1-x):0))),make(.22,(t,x)=>(Math.sin(t*2*Math.PI*(760+90*Math.sin(t*190)))*.35+Math.sin(t*2*Math.PI*1130)*.2+c(noise())*.25)*Math.sin(Math.PI*x)),make(.12,(t,x)=>(b(noise())*2.2+Math.sin(t*2*Math.PI*95)*.5)*Math.exp(-t*22)),make(.32,(t,x)=>(Math.sin(2*Math.PI*(48*t+4*(1-Math.exp(-t*30))))*.95+a(noise())*.9*Math.exp(-t*22))*Math.exp(-t*9))];
/* the engine for Paula: a rough wave of 32 samples */
const ENGINE=Array.from({length:32},(_,i)=>Math.round(((i%16)/8-1)*62+Math.sin(i/32*6.2832)*46));
module.exports={RATE,SFX,ENGINE};
