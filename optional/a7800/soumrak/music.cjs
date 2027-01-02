'use strict';
// Dusk — "Where the cedars breathe" and "Hundred feet". GPL-3.0-only.
const {encode,adpcm}=require('./ima.cjs');
const RATE=7159090/651,STEP=1648,WARSTEP=1264,TOTAL=STEP*256;
const hz=n=>440*2**((n-69)/12),tau=2*Math.PI;
const roots=[38,38,43,33,38,46,43,33,46,43,38,41,43,39,33,38];
const BOSSSEQ=[38,38,39,33,38,43,46,33,39,39,43,46,38,39,33,38];
// Eighth-note start, duration, pitch. Short answered calls leave space for the woods.
const FLUTE=[
 [],[[5,1,69],[6,1.8,70]],[[0,3,74],[4,1,69],[5,2,67]],[[1,4,63]],
 [[0,2,62],[3,1,67],[4,3.7,69]],[[0,1,70],[1,1,69],[3,3,65]],
 [[1,1,62],[2,2,67],[5,1,69],[6,1.8,63]],[],
 [[0,3,77],[4,1,74],[6,1.8,70]],[[0,1,69],[1,2,67],[4,3,74]],
 [[1,2,69],[4,1,63],[5,2,62]],[[3,1,65],[4,1,67],[6,2,69]],
 [[0,2,70],[3,3,67]],[[0,1,63],[1,1,67],[2,4,70]],
 [[0,2,69],[3,1,67],[4,2,63],[7,1,62]],[[0,4,62]]];
const BOSS=[[0,69,74],[3,70,69],[6,75,74],[9,79,75],[12,70,69],[14,63,62]];
const CH={},BARSEQ=roots;
const spark=[],answer=[],bass=[];
for(const war of [false,true])for(const [bar,r] of (war?BOSSSEQ:roots).entries()){
 const c=[r+12,r+19,r+24,r+31];CH[r]=[r,c];
 for(let i=0;i<16;i++){
  const silent=bar===15&&i>=9;
  const pick=war?[0,3,6,8,11,14]:FLUTE[bar].length?[2,10]:[0,2,5,9,12];
  const k=pick.indexOf(i);
  spark.push(silent||k<0?-1:c[[1,2,3,1,2,0][k]]+12);
  answer.push(silent?-1:war?(i===4?r+24:i===12?r+31:-1):
    i===7&&bar%2===0?r+31:i===14&&bar%2?r+24:-1);
  bass.push(silent?-1:i===0||war&&i===6?r:i===10?r+7:-1);
 }
}
function render(seq=roots,lead=FLUTE,war=false){
 const step=war?WARSTEP:STEP,buf=new Float64Array(256*step);
 let seed=339;
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
 function play(at,len,n,kind,gain){
  const f=hz(n),start=Math.round(at*step),N=Math.round(len*step);
  let ph=0,air=0;
  for(let i=0;i<N&&i+start<buf.length;i++){
   const t=i/RATE,u=i/N,s=Math.sin,e=Math.exp;
   air=.72*air+.28*noise();
   let v;
   if(kind==='reed'){
    ph+=tau*f/RATE*(1-.047*e(-31*t)+.0045*s(31*t)*Math.min(t*3,1)-.022*u**9);
    v=(s(ph)+.17*s(2*ph+.4)+.065*s(3*ph)+air*(.19+.55*e(-16*t)))*
      (1-e(-22*t))*(1-u**4)*(.95+.05*s(28*t));
   }else if(kind==='skin'){
    ph=tau*f*(t+.018*(1-e(-55*t)));
    v=(s(ph)+.39*s(1.48*ph)+.23*s(2.12*ph))*e(-7*t)+air*1.6*e(-75*t);
   }else{
    ph=tau*f*(t+.001*(1-e(-24*t)));
    v=(s(ph)+.43*s(2.006*ph)*e(-3*t)+.24*s(3.018*ph)*e(-6*t)+air*e(-60*t))*
       e(-(kind==='bell'?2.1:5)*t)*(1-e(-800*t));
   }
   buf[start+i]+=gain*v*Math.min(1,(N-i)/130);
  }
 }
 seq.forEach((r,b)=>{
  const t=b*16;
  if(war){
   for(const i of (b%4===3?[0,3,6,9,10,12,13,14,15]:[0,3,6,8,11,14])){
    if(b===15&&i>8)break;
    play(t+i,5,i===0||i===8?35:43+(i%3),'skin',i===0?.52:.32);
    if(i===3||i===11)play(t+i,4,r+24,'string',.24);
   }
   for(const [j,n,m] of lead)if(j===b){play(t,5,n,'reed',.24);play(t+6,7,m,'reed',.28);}
  }else{
   for(const [i,d,n] of lead[b])play(t+i*2,d*2,n,'reed',.35);
   play(t,9,r+12,'string',.38);
   play(t+.21,7,r+19,'string',.24);
   if(b!==15){play(t+6,7,r+24,'string',.22);play(t+11,5,r+19,'string',.19);}
   if(b%4===0)play(t+1,13,86,'bell',.105);
   if(b>=7&&b<15)play(t+8,6,38,'skin',.18);
  }
 });
 for(let i=0;i<buf.length;i++)buf[i]=.87*Math.tanh(buf[i]*1.3)*Math.min(1,i/32,Math.max(0,(buf.length-i-512)/1800));
 return buf;
}
const TIAW=[[6,31],[14,93],[12,6],[4,2]],tia=hz=>{let b=[0,0,1e9];for(const [c,d] of TIAW)for(let f=0;f<32;f++){const e=Math.abs(Math.log2(31399.5/d/(f+1)/hz)*1200);if(e<b[2])b=[c,f,e];}return b;};
function stream(...a){const s=render(...a),b=encode([...s]);const st={value:0,index:0};let e=0,p=0;for(let i=0;i<s.length;i++){const v=adpcm(st,b[i>>1]>>(i&1?4:0)&15)/32768;e+=(v-s[i])**2;p+=s[i]**2;}return {bytes:Buffer.from(b),samples:s,snr:10*Math.log10(p/e),end:st};}
module.exports={RATE,STEP,WARSTEP,TOTAL,hz,tia,stream,spark,answer,bass,FLUTE,CH,BARSEQ,BOSS,BOSSSEQ};
