'use strict';
/* STINY: everything the player hears is computed here, 8 bit samples for Paula. GPL-3.0-only. */
const RATE=8000,CLOCK=3546895;let s=1;const noise=()=>{s=s*16807%2147483647;return s/1073741823.5-1;},make=(sec,f)=>{const n=Math.round(sec*RATE)&~1,o=[];let p=0;for(let i=0;i<n;i++){const v=f(i/RATE,i/n);p=v;o.push(Math.max(-127,Math.min(127,Math.round(v*127))));}o[0]=o[1]=0;return o;},low=k=>{let a=0;return v=>a+=(v-a)*k;};
const SFX=(()=>{let f=low(.3),g=low(.12),h=low(.5),ph=0,a=low(.25),b=low(.1);return {
 swing:make(.2,(t,x)=>{const n=noise(),v=f(n)-g(n);return v*2.2*Math.sin(Math.PI*x)**1.5*.7;}),
 hit:make(.24,(t,x)=>{ph+=(52+210*Math.exp(-t*45))/RATE;return (Math.sin(ph*2*Math.PI)*.95+h(noise())*1.1*Math.exp(-t*55))*(1-x)**1.6;}),
 block:make(.16,(t,x)=>(Math.sin(t*2*Math.PI*310)*.35+Math.sin(t*2*Math.PI*515)*.25+a(noise())*.8)*Math.exp(-t*30)),
 step:make(.07,(t,x)=>b(noise())*2.4*Math.exp(-t*48)),
 fall:make(.5,(t,x)=>{const k=t>.16?Math.exp(-(t-.16)*16)*.6:0;return (Math.sin(2*Math.PI*(44*t+3*(1-Math.exp(-t*25))))*(Math.exp(-t*11)+k)+b(noise())*1.5*(Math.exp(-t*20)+k))*.8;}),
 growl:make(.62,(t,x)=>{const w=70+26*Math.sin(t*9)+12*Math.sin(t*61),q=((t*w)%1)*2-1,e=Math.sin(Math.PI*x)**.7;return a(q*.7+noise()*.35)*1.5*e*(.7+.3*Math.sin(t*2*Math.PI*31));}),
 groan:make(.4,(t,x)=>{const w=150-55*x,q=((t*w)%1)*2-1;return a(a(q)*1.2+noise()*.1)*1.7*Math.sin(Math.PI*Math.min(1,x*1.2))*(1-x*.5);}),
 creak:make(1.1,(t,x)=>{const w=95+60*Math.sin(t*3.1)+240*x*x+18*noise(),q=(t*w)%1;return (q<.12?.8:-.06)*a(1)*(.35+.4*Math.sin(Math.PI*x))*(Math.sin(t*23)>-.6?1:.15);})
};})();
const wave=f=>Array.from({length:32},(_,i)=>Math.max(-127,Math.min(127,Math.round(f(i/32*2*Math.PI)*100)))),WAVES=[wave(x=>Math.sin(x)*.8+Math.sin(x*4)*.28+Math.sin(x*7)*.1),wave(x=>Math.sin(x)*.75+Math.sin(x*2)*.4+Math.sin(x*3)*.22)];
const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11},note=q=>q==='-'?0:N[q[0]]+(q[1]==='#'?1:0)+12*(+q[q.length-1])+1,tune=t=>t.trim().split(/\s+/).map(note);
/* a slow music box over two low voices, 128 steps */
const BOX=tune('A4 - E5 - C5 - B4 -  A4 - E5 - D#5 - - -  A4 - F5 - E5 - C5 -  B4 - G#4 - - - - -  A4 - E5 - C5 - B4 -  A4 - D5 - C#5 - - -  F4 - A4 - D5 - C5 -  B4 - G#4 - E4 - - - A4 - C5 - E5 - A5 -  G#5 - E5 - D#5 - - -  F5 - D5 - A4 - F4 -  E5 - C5 - A4 - - -  D5 - F5 - E5 - D5 -  C5 - B4 - A#4 - - -  B4 - D5 - G#4 - B4 -  A4 - - - - - - -');
const LOW=tune('A1 A1 F1 E1 A1 A#1 D2 E1 A1 F1 D2 A1 D2 C2 E1 A1');if(BOX.length!==128)throw new Error('hudba '+BOX.length);
const period=n=>n?Math.round(CLOCK/32/(16.3516*2**((n-1)/12))):0;
module.exports={RATE,CLOCK,SFX,WAVES,BOX,LOW,period,rate:Math.round(CLOCK/RATE)};
