'use strict';
// Dusk 04b • one 16K cartridge bank. Words are big-endian for the 68000.
const M=require('./music.cjs'),{encode}=require('./ima.cjs');
const bank=Buffer.alloc(16384);
const sid=n=>Math.round(M.hz(n)*16777216/985248);
const pokey=n=>n<0?0:Math.round(1789773/2/M.hz(n))-7;
const lead=new Int16Array(512);
function phrase(at,n,len){
 lead[at]=n;
 if(at+len<512)lead[at+len]=-1;
}
M.FLUTE.forEach((bar,b)=>bar.forEach(([i,d,n])=>phrase(b*16+i*2,n,Math.round(d*2))));
for(const [b,n,m] of M.BOSS){phrase(256+b*16,n,5);phrase(262+b*16,m,7);}
for(let k=0;k<512;k++){
 const w=k>=256,b=(k>>4)&15,t=k&15,r=(w?M.BOSSSEQ:M.BARSEQ)[b],a=k*16;
 const end=b===15&&t>=9;
 const drum=w?(b%4===3?[0,3,6,9,10,12,13,14,15]:[0,3,6,8,11,14]).includes(t):b>=7&&b<15&&t===8;
 const fx=end?0:drum?(t===0||t===8?1:2):lead[k]>0?3:!w&&b%4===0&&t===1?4:!w&&t===0?5:0;
 const row=[pokey(M.spark[k]),pokey(M.bass[k]),pokey(M.answer[k]),
 lead[k]>0?sid(lead[k]):lead[k]<0?1:0,
 t===0?sid(r+12):t===10?sid(r+19):t===15||end?1:0,
 end?1:t===0?sid(r+19):t===6?sid(r+24):t===11?sid(r+19):t===14?1:0,
 lead[k]>0?pokey(lead[k]):lead[k]<0?1:0];
 row.forEach((v,i)=>bank.writeUInt16BE(v,a+i*2));bank[a+14]=fx;
}
// One-shot transients. The tonal portion of the old flute is now SID 1.
let seed=339;
for(let id=1;id<=5;id++){
 const pcm=new Float32Array(1024);
 let air=0;
 for(let j=0;j<1024;j++){
  const t=j/M.RATE,u=j/1024,s=Math.sin,e=Math.exp,p=Math.PI*2*t;
  const noise=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
  air=.72*air+.28*noise;
  const f=(id===1?61:104)*Math.PI*2*(t+.018*(1-e(-55*t)));
  const v=id<3?.56*((s(f)+.38*s(1.48*f)+.2*s(2.12*f))*e(-12*t)+air*1.6*e(-75*t)):
   id===3?.6*(noise-air)*e(-34*t):id===4?.23*(s(p*1175)+.46*s(p*1760)+.2*s(p*2733))*e(-16*t):
   .26*(air*2+s(p*294))*e(-49*t);
  pcm[j]=Math.tanh(v)*Math.min(1,j/12,Math.max(0,(1-u)*5-.1));
 }
 bank.set(encode(Array.from(pcm)),8192+512*(id-1));
}
module.exports=bank;
