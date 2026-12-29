'use strict';
/* Loading pictures of the Spectrum: they appear in white on black and only then get their colours, every game in its own order. Makes tapes too; run alone it makes the tape LoadingGames with the pictures of all games. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),table=(n,f)=>Array.from({length:n},(_,i)=>f(i)),STEPS=48,bytes=v=>table(Math.ceil(v.length/16),i=>'        .db '+[...v.slice(i*16,i*16+16)].join(',')).join('\n')+'\n';
/* a way over the screen: any number for a cell (column, line), smaller ones come first */
const ring=(c,r)=>Math.hypot((c-15.5)*.75,r-11.5),angle=(c,r,x=15.5,y=11.5)=>(Math.atan2(c-x,y-r)/Math.PI/2+1)%1;
const WAYS={
 out:ring,in:(c,r)=>-ring(c,r),
 lamp:(c,r)=>Math.hypot(c-8.5,r-8),                                               /* from the lamp of STINY */
 doors:(c,r)=>-Math.abs(c-15.5)+Math.sin(r*1.7)*.8,                               /* colours close from both sides */
 snake:(c,r)=>(r>>1)*32+(r&2?31-c:c),back:(c,r)=>-((r>>1)*32+(r&2?31-c:c)),       /* a road with hairpins and the way home */
 loop:(c,r)=>angle(c,r,13,9),spiral:(c,r)=>-Math.floor(ring(c,r)/4)*1.0-angle(c,r)*-.9,
 ropes:(c,r)=>(r%6)*32+(Math.floor(r/6)&1?31-c:c)};
const GAMES={SUB87:['out','in',2,8],BOXER:['ropes','in',2,5],SERPENTINA:['snake','back',2,4],DELUXE:['loop','spiral',2,4],STINY:['lamp','doors',3,6]};
function build(B,d,name,at=0x8000,look=250){
 const Q=require('./pictures.cjs')[name](),[one,two,slow1,slow2]=GAMES[name],W=f=>path.join(d,f),order=way=>{const v=table(768,i=>WAYS[way](i&31,i>>5)),a=[...v].sort((x,y)=>x-y);return v.map(q=>Math.floor(a.indexOf(q)/768*STEPS));};
 const own=v=>W('intro-'+name.toLowerCase()+v);fs.writeFileSync(own('.s'),`STEPS = ${STEPS}\nSLOW1 = ${slow1}\nSLOW2 = ${slow2}\nLOOK = ${look}\n`+fs.readFileSync(path.join(__dirname,'intro.s'),'utf8')+'first:\n'+bytes(order(one))+'second:\n'+bytes(order(two))+'picture:\n'+bytes(Q.screen)+'colours:\n'+bytes(Q.attr));
 B.run(d,'sdasz80','-o',own('.rel'),own('.s'));B.run(d,'sdldz80','-m','-i',own('.ihx'),'-b','_CODE='+at,own('.rel'));const mem=new Uint8Array(65536);let a=65535,b=0;for(const l of fs.readFileSync(own('.ihx'),'utf8').split('\n')){const m=/^:(..)(....)00(.*)..$/.exec(l.trim());if(!m)continue;const n=parseInt(m[1],16),p=parseInt(m[2],16);for(let i=0;i<n;i++)mem[p+i]=parseInt(m[3].substr(i*2,2),16);if(n){a=Math.min(a,p);b=Math.max(b,p+n);}}return {from:a,code:mem.slice(a,b)};}
/* blocks: [name, address, bytes, is it a picture]; every one is loaded and called. After a picture nothing is printed any more. after: more tokens of BASIC for the end */
function tape(name,clear,blocks,after=[]){
 const block=(flag,q)=>{const b=[flag,...q];b.push(b.reduce((a,v)=>a^v,0));return [b.length&255,b.length>>8,...b];},num=n=>[0xb0,34,...[...String(n)].map(c=>c.charCodeAt(0)),34],line=[0xfd,...num(clear)];let quiet=0;
 for(const [,at,,picture] of blocks){line.push(58,0xef,34,34,0xaf,58,0xf9,0xc0,...num(at));if(picture&&!quiet++)line.push(58,0xf4,...num(23739),44,...num(111));}line.push(...after,13);const basic=[0,10,line.length&255,line.length>>8,...line];
 const head=(type,n,len,p1,p2)=>block(0,[type,...[...n.slice(0,10).padEnd(10)].map(c=>c.charCodeAt(0)),len&255,len>>8,p1&255,p1>>8,p2&255,p2>>8]);
 return [...head(0,name,basic.length,10,basic.length),...block(255,basic),...blocks.flatMap(([n,at,code])=>[...head(3,n,code.length,at,32768),...block(255,code)])];
}
module.exports={build,tape,GAMES};
if(require.main===module){const B=require('../sub8/build.cjs'),d=B.temp(),order=['STINY','SERPENTINA','DELUXE','BOXER','SUB87'],blocks=order.map(n=>{const q=build(B,d,n,0x8000,n==='SUB87'?600:250);return [n,q.from,q.code,1];});fs.rmSync(d,{recursive:true});
 /* at the end: printing works again, the ink is white and two lines say goodbye */
 const say=s=>[...s].map(c=>c.charCodeAt(0)),n=v=>[0xb0,34,...say(String(v)),34],end=[58,0xf4,...n(23739),44,...n(244),58,0xda,...n(0),58,0xd9,...n(7),58,0xfb,58,0xf5,0xac,...n(10),44,...n(8),59,34,...say('THAT WAS THE TAPE'),34,59,0xac,...n(12),44,...n(3),59,34,...say('ALL GAMES RUN WITH THE G3P'),34,58,0xf2,...n(0)];
 const t=tape('LoadGames',0x7fff,blocks,end);B.write('G3P-LoadingGames-ZX.js','MDG3PLoadingGamesZX',t);console.log('kazeta',t.length,'bajtů');}
