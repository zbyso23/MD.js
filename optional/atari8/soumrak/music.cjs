'use strict';
/* SOUMRAK: the song. Strings, harp, pan flute and drums are played here once and packed as ADPCM; POKEY and TIA play their parts live in the game. Original tune, GPL-3.0-only. */
const {encode,adpcm}=require('../../a7800/Dream.js');
const RATE=7159090/651,STEP=1650,BARS=16,TOTAL=STEP*16*BARS;
const m={D:2,E:4,F:5,G:7,A:9,B:10,H:11,C:0,c:1};
/* bar: root of the bass, notes of the chord (MIDI) */
const CH={Dm:[38,[50,57,62,65]],Bb:[34,[46,53,58,62]],C:[36,[48,55,60,64]],F:[41,[53,57,60,65]],Gm:[43,[50,55,58,62]],A:[45,[49,52,57,64]],Am:[45,[48,52,57,64]]};
const BARSEQ=['Dm','Dm','Bb','C','Dm','F','Gm','A','Bb','C','Dm','Am','Bb','F','Gm','A'];
const N=(s)=>{const o=+s.slice(-1);return 12*(o+1)+({C:0,'C#':1,D:2,E:4,F:5,G:7,A:9,Bb:10}[s.slice(0,-1)]);};
const FLUTE=[[],[],[],[],'D5 3 E5 1 F5 2 E5 2','C5 3 A4 1 C5 4','Bb4 3 C5 1 D5 2 G5 2','E5 4 C#5 2 A4 2','F5 3 E5 1 D5 2 F5 2','G5 3 F5 1 E5 2 C5 2','D5 2 F5 2 A5 4','G5 2 E5 2 C5 2 E5 2','D5 3 F5 1 Bb5 4','A5 3 G5 1 F5 2 C5 2','D5 2 G5 2 F5 1 E5 1 D5 2','E5 3 D5 1 C#5 4'].map(b=>{if(!b.length)return [];const t=b.split(' '),o=[];let at=0;for(let i=0;i<t.length;i+=2){o.push([at,+t[i+1],N(t[i])]);at+=+t[i+1];}return o;});
/* --- TIA: the pitch of the whole song is chosen so that the bass notes come out best */
const TIAW=[[6,31],[14,93],[12,6],[4,2]],tia=hz=>{let b=[0,0,1e9];for(const [c,d] of TIAW)for(let f=0;f<32;f++){const e=Math.abs(Math.log2(31399.5/d/(f+1)/hz)*1200);if(e<b[2])b=[c,f,e];}return b;};
/* every root may move by octaves; the second pulse is an octave higher only if TIA has that tone too */
const roots=[...new Set(BARSEQ.map(c=>CH[c][0]))],pick=(a,n)=>{let b=null;for(const o of [0,12,24]){const f=a*2**((n+o-69)/12);if(f<52||f>235)continue;const t=tia(f),cost=t[2]+(f>150?6:0);if(!b||cost<b.cost)b={n:n+o,t,cost,e:t[2]};}return b;};
function tune(){let best=[440,1e9,0];for(let a=440*2**(-5/12);a<=440*2**(5/12);a*=1.0003){const e=roots.map(n=>pick(a,n).e),w=Math.max(...e)+e.reduce((x,y)=>x+y,0)/e.length*0.5;if(w<best[1])best=[a,w,Math.max(...e)];}return best;}
const [A4,,WORST]=tune(),hz=n=>A4*2**((n-69)/12),rootOf=r=>pick(A4,r).n;
/* --- the recorded part */
function render(){
 const dry=new Float32Array(TOTAL),wet=new Float32Array(TOTAL),add=(b,i,v)=>{b[((i%TOTAL)+TOTAL)%TOTAL]+=v;};let q=99;const noise=()=>{q=(q*16807)%2147483647;return q/1073741823.5-1;};const T=2*Math.PI/RATE;
 const saw=p=>{const x=p-Math.floor(p);return 2*x-1;};
 for(let b=0;b<BARS;b++){const at=b*16*STEP,len=16*STEP;
  // strings: three detuned saws a voice through a soft filter that opens and closes
  CH[BARSEQ[b]][1].forEach((n,k)=>{const f=hz(n+(k?0:0));let l1=0,l2=0;const L=len+STEP*3;for(let i=0;i<L;i++){const t=i/RATE,env=Math.min(1,t/0.5)*Math.min(1,(L-i)/(STEP*3.2)),v=(saw(f*t*1.0033+k*.3)+saw(f*t*.9968+k*.7)+saw(f*t+.5))/3,c=0.10+0.09*Math.sin(Math.PI*i/L)+(b>7?0.05:0);l1+=(v-l1)*c;l2+=(l1-l2)*c;const s=l2*env*0.17*(1+0.12*Math.sin(t*2*Math.PI*5.1+k));add(dry,at+i,s);if(!(i&1))add(wet,at+i,s*0.7);}});
  // harp: plucked strings in eighths
  const c=CH[BARSEQ[b]][1],up=[0,1,2,3,2,1,2,3];for(let e=0;e<8;e++){const n=c[up[e]]+12+(e===7&&b%2?12:0),f=hz(n),P=RATE/f,size=Math.floor(P),line=Float32Array.from({length:size},()=>noise());let y=0,ph=0,last=0;for(let i=0;i<RATE*1.5;i++){const x=line[ph],nx=(ph+1)%size;y=(x+line[nx])*0.4985;line[ph]=y;ph=nx;last+=(x-last)*0.6;const s=last*0.20*(e===0?1.25:1)*Math.min(1,(RATE*1.5-i)/2000);add(dry,at+e*2*STEP+i,s);add(wet,at+e*2*STEP+i,s*0.9);}}
  // pan flute: soft sine with odd overtone, breath and vibrato
  for(const [e,d,n] of FLUTE[b]){const f=hz(n),L=Math.floor(d*2*STEP*0.98);let ph=0,l=0,h=0;for(let i=0;i<L+700;i++){const t=i/RATE,vib=1+0.0065*Math.sin(t*2*Math.PI*5.3)*Math.min(1,Math.max(0,(t-0.18)*4)),scoop=1-0.035*Math.exp(-t*34);ph+=f*vib*scoop/RATE;const env=Math.min(1,t/0.035)*(i>L?Math.max(0,1-(i-L)/700):1)*(0.82+0.18*Math.exp(-t*7)),w=noise();l+=(w-l)*0.45;h+=(l-h)*0.16;const s=(Math.sin(ph*2*Math.PI)+0.16*Math.sin(ph*6*Math.PI)+0.07*Math.sin(ph*4*Math.PI))*0.30*env+(l-h)*(0.055+0.22*Math.exp(-t*30))*env;add(dry,at+e*2*STEP+i,s);add(wet,at+e*2*STEP+i,s*1.1);}}
  // drums: big low drum, frame drum, shaker; fuller from bar 5
  const low=(e,g,f0=62)=>{let p=0;for(let i=0;i<RATE*0.55;i++){const t=i/RATE;p+=(f0+70*Math.exp(-t*26))/RATE;const s=Math.sin(p*2*Math.PI)*Math.exp(-t*7.5)*g+(i<90?noise()*0.18*g*(1-i/90):0);add(dry,at+e*STEP+i,s);add(wet,at+e*STEP+i,s*0.3);}},rim=(e,g)=>{let l=0;for(let i=0;i<RATE*0.22;i++){const t=i/RATE,w=noise();l+=(w-l)*0.5;const s=((w-l)*0.5+Math.sin(t*2*Math.PI*215)*0.55)*Math.exp(-t*24)*g;add(dry,at+e*STEP+i,s);add(wet,at+e*STEP+i,s*0.8);}},shake=(e,g)=>{let l=0;for(let i=0;i<RATE*0.07;i++){const t=i/RATE,w=noise();l+=(w-l)*0.75;add(dry,at+e*STEP+i,(w-l)*Math.sin(Math.min(1,t/0.03)*Math.PI/2)*Math.exp(-t*38)*g);}};
  low(0,0.5);low(b%2?6:7,0.3);if(b>3){low(10,0.36);rim(4,0.28);rim(12,0.33);for(let e=2;e<16;e+=2)shake(e,e%4===2?0.16:0.09);if(b%4===3){low(13,0.3,80);low(14,0.34,72);low(15,0.4,64);}}else if(b===3)for(let e=8;e<16;e++)low(e,0.10+e*0.02,60+e*2);
 }
 // a hall: four combs and two all-passes, run twice round so that the loop has its own tail
 const out=new Float32Array(TOTAL),comb=[1187,1291,1409,1523].map(n=>({b:new Float32Array(n),i:0,l:0})),ap=[241,83].map(n=>({b:new Float32Array(n),i:0}));for(let k=0;k<2;k++)for(let i=0;i<TOTAL;i++){let s=0;for(const c of comb){const y=c.b[c.i];c.l+=(y-c.l)*0.62;c.b[c.i]=wet[i]*0.25+c.l*0.80;c.i=(c.i+1)%c.b.length;s+=y;}for(const a of ap){const y=a.b[a.i],v=s+y*0.55;a.b[a.i]=v;s=y-v*0.55;a.i=(a.i+1)%a.b.length;}if(k)out[i]=dry[i]+s*0.55;}
 let dc=0,peak=0;for(let k=0;k<2;k++)for(let i=0;i<TOTAL;i++){dc+=(out[i]-dc)*0.002;if(k)out[i]-=dc;}for(const v of out)peak=Math.max(peak,Math.abs(v));
 const g=1.45/peak;for(let i=0;i<TOTAL;i++)out[i]=Math.tanh(out[i]*g)*0.97; // gentle limiter
 for(let i=0;i<40;i++){out[i]*=i/40;out[TOTAL-61-i]*=i/40;}out.fill(0,TOTAL-60); /* the decoder comes back to its first state */ return out;}
function stream(){const s=render(),b=encode([...s]);const st={value:0,index:0};let e=0,p=0;for(let i=0;i<s.length;i++){const v=adpcm(st,b[i>>1]>>(i&1?4:0)&15)/32768;e+=(v-s[i])**2;p+=s[i]**2;}return {bytes:Buffer.from(b),samples:s,snr:10*Math.log10(p/e),end:st};}
/* --- live parts, one entry per sixteenth: POKEY runs through the chord, TIA plays the bass */
const spark=[],bass=[];for(let b=0;b<BARS;b++){const [r,c]=CH[BARSEQ[b]];const run=[0,2,1,3,2,4,3,5,4,3,5,2,3,1,2,0],bl=[0,-1,-1,0,-1,-1,1,-1,0,-1,0,-1,-1,1,0,-1];for(let e=0;e<16;e++){const k=run[e];spark.push(c[k%4]+24+(k>3?12:0));{const n=rootOf(r),up=tia(hz(n+12))[2]<22?12:0;bass.push(b<2&&e?-1:bl[e]<0?-1:n+bl[e]*up);}}}
module.exports={RATE,STEP,TOTAL,BARS,A4,WORST,hz,tia,stream,spark,bass,FLUTE,CH,BARSEQ,TIAW};
if(require.main===module){const t=Date.now(),s=stream();console.log('A4',A4.toFixed(1),'worst bass',WORST.toFixed(0)+' cents','bytes',s.bytes.length,'SNR',s.snr.toFixed(1)+' dB','end',JSON.stringify(s.end),Date.now()-t+'ms');const w=Buffer.alloc(44+s.samples.length*2);w.write('RIFF',0);w.writeUInt32LE(w.length-8,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(10997,24);w.writeUInt32LE(21994,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(s.samples.length*2,40);s.samples.forEach((v,i)=>w.writeInt16LE(Math.round(v*32000),44+i*2));require('fs').writeFileSync('/tmp/soumrak.wav',w);
 for(let b=0;b<16;b++){let e=0;for(let i=0;i<STEP*16;i++)e+=s.samples[b*STEP*16+i]**2;process.stdout.write(BARSEQ[b]+' '+Math.sqrt(e/STEP/16).toFixed(2)+'  ');}console.log();}
