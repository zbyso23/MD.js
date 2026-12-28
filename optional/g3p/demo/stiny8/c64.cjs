'use strict';
/* STINY for the C64: one PRG. The first part lies where the picture and variables will be. GPL-3.0-only. */
const fs=require('fs'),path=require('path');
module.exports=B=>{
 const t=B.tables('c64'),d=B.temp(),W=f=>path.join(d,f),{D}=B,rooms=t.rooms;
 /* colour of the place: the most frequent surface of a cell. Low half: the investigator, light blue */
 const COLOUR=[{wall:4,floor:9,wood:9,red:4,pale:12,fire:7,lamp:7,night:6,black:0,water:6},{wall:11,floor:6,wood:9,red:4,pale:12,fire:7,lamp:7,night:6,black:0,water:6}];
 const cells=rooms.map((q,n)=>{const o=[];for(let r=0;r<25;r++)for(let c=0;c<40;c++){if(r>=18){o.push(0x1e);continue;}const v={};for(let y=0;y<4;y++)for(let x=0;x<4;x++){const i=(r*4+y)*160+c*4+x;if(i<72*160)v[q.kinds[i]]=(v[q.kinds[i]]||0)+(q.kinds[i]==='black'||q.pic[i]===0?.2:q.kinds[i]==='lamp'||q.kinds[i]==='fire'?3:1);}const k=Object.entries(v).filter(e=>e[0]!=='black').sort((a,b)=>b[1]-a[1])[0];o.push((k?COLOUR[n/3|0][k[0]]:0)<<4|14);}return D.rle(o);});cells.push(D.rle(Array.from({length:1000},(_,i)=>i>=720?0x1e:0x9e)));
 const freq=n=>n?Math.min(65535,Math.round(16.3516*2**((n-1)/12)*16777216/985248)):0,{BOX,LOW}=B.Snd,arr=(t,n,v)=>`const ${t} ${n}[]={${[...v]}};\n`;
 const extra=cells.map((c,i)=>arr('u8','cells'+i,c)).join('')+`const u8 *const colour_at[7]={${cells.map((_,i)=>'cells'+i)}};\n`+arr('u8','tune',BOX.map(n=>freq(n)&255))+arr('u8','tunehi',BOX.map(n=>freq(n)>>8))+arr('u8','deep',LOW.map(n=>freq(n)&255))+arr('u8','deephi',LOW.map(n=>freq(n)>>8));
 fs.writeFileSync(W('tables.h'),t.g);fs.writeFileSync(W('load.h'),t.l);fs.writeFileSync(W('extra.c'),'#include "stiny.h"\n'+extra+t.pics);fs.writeFileSync(W('machine.h'),t.defines+'#define PROBE ((u8*)0x02f0)\n');
 fs.writeFileSync(W('machine.inc'),'STATUS=$de00\nDATA=$de01\nCONTROL=$de02\nBORDER=$d020\nRING=$ce00\n');
 /* memory: $0801 start and tables, $2000 the first part (later the picture), $4000 the game, behind it poses of the first part (later variables) */
 const cc=(f,...o)=>{B.run(d,'cc65','-t','none','-Oirs','-Cl',...(process.env.PROFILE?['-g']:[]),'-I',d,'-I',B.here('.'),...o,'-o',W(path.basename(f)+'.s'),f.startsWith('/')?f:B.here(f));B.run(d,'ca65',...(process.env.PROFILE?['-g']:[]),'-I',d,'-o',W(path.basename(f)+'.o'),W(path.basename(f)+'.s'));return W(path.basename(f)+'.o');};
 const as=f=>{B.run(d,'ca65','-I',d,'-o',W(f+'.o'),B.here(f));return W(f+'.o');};
 const objects=[cc('game.c'),cc(W('extra.c')),cc('load.c','--code-name','FIRSTCODE','--rodata-name','FIRSTA','--bss-name','FIRSTBSS'),as('fast65.s'),as('c64.s')];
 const cfg=at=>`MEMORY{ZP:start=$02,size=$fd,type=rw;HEAD:start=$07ff,size=$1801,file=%O,fill=yes;FIRST:start=$2000,size=$2000,file=%O,fill=yes;MAIN:start=$4000,size=$8e00,file=%O;VARS:start=$cf00,size=$20,type=rw;OVER:start=${at},size=$ce00-${at},type=rw;}
SEGMENTS{ZEROPAGE:load=ZP,type=zp;ADDR:load=HEAD,type=ro;STUB:load=HEAD,type=ro;STARTUP:load=HEAD,type=ro;TABLES:load=HEAD,type=ro,align=256;LOWDATA:load=HEAD,type=ro;FIRSTCODE:load=FIRST,type=ro;FIRSTA:load=FIRST,type=ro;CODE:load=MAIN,type=ro;RODATA:load=MAIN,type=ro;DATA:load=MAIN,type=ro;FIRSTB:load=MAIN,type=ro,define=yes;FIRSTBSS:load=VARS,type=bss;BSS:load=OVER,type=bss,define=yes;}
SYMBOLS{__STACKTOP__:type=export,value=$d000;}
`;
 const link=at=>{fs.writeFileSync(W('l.cfg'),cfg(at));B.run(d,'ld65','-C','l.cfg','-o','out','-m','map','-Ln','labels',...objects,'none.lib');return new Map(fs.readFileSync(W('labels'),'utf8').trim().split('\n').map(l=>{const [,a,n]=l.split(' ');return [n.slice(1),parseInt(a,16)];}));};
 let L=link('$c000');L=link('$'+L.get('__FIRSTB_LOAD__').toString(16));const out=fs.readFileSync(W('out'));if(process.env.KEEP)fs.cpSync(d,process.env.KEEP,{recursive:true});fs.rmSync(d,{recursive:true});B.write('G3P-Stiny-C64.js','MDG3PStinyC64',out);
 console.log('C64',out.length,'konec',(0x7ff+out.length).toString(16),'proměnné',L.get('__BSS_RUN__').toString(16),L.get('__BSS_SIZE__'),'karta',t.pool);return L;
};
