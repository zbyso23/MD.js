'use strict';
/* BOXER LEAGUE: tables shared by the game and by the training of the network. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),{M,ORDER}=require('./moves.cjs');
const table=(n,f)=>Array.from({length:n},(_,i)=>f(i)),arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,arr2=(t,n,k,v)=>`static const ${t} ${n}[][${k}]={${v.map(r=>'{'+[...r].join(',')+'}').join(',')}};\n`;
const TICKS={jab:2,cross:3,lhook:3,rhook:3,upper:3},FILE=path.join(__dirname,'brain.json');
function rules(){
 let first=0;const list=ORDER.map(n=>{const m=M[n],o=[first,m.frames.length,TICKS[n]||m.ticks,m.loop,m.hit];first+=m.frames.length;return o;});const brain=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):table(12,()=>new Array(11).fill(0));
 return arr('s16','sine',table(1024,i=>Math.round(Math.sin(i/512*Math.PI)*16384)))+arr('u8','arc',table(65,i=>Math.round(Math.atan(i/64)/(2*Math.PI)*1024)))+`enum{${ORDER.map(n=>n.toUpperCase()).join(',')},MOVES};\nstruct move{u16 first;u8 count,ticks,loop,hit;};\nstatic const struct move moves[]={${list.map(l=>`{${l}}`).join(',')}};\n`+arr2('s8','brain',11,brain);
}
module.exports={rules,arr,arr2,table,FILE};
if(require.main===module)fs.writeFileSync(process.argv[2],rules());
