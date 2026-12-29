'use strict';
/* SERPENTINE DELUXE for the C64: one PRG. The first part lies where the picture and variables will be. GPL-3.0-only. */
const fs=require('fs'),path=require('path');
module.exports=B=>{
 const t=B.tables('c64'),d=B.temp(),W=f=>path.join(d,f),freq=n=>n?Math.min(65535,Math.round(16.3516*2**((n-1)/12)*16777216/985248)):0,{arr}=B;
 /* colours of the road, of the sky and of the ground: meadow, canyon, night */
 fs.writeFileSync(W('tables.h'),t.g);fs.writeFileSync(W('load.h'),t.l);t.tr.forEach((q,i)=>fs.writeFileSync(W('track'+i+'.c'),'#include "race.h"\n'+(i?'':'#pragma rodata-name("LOWDATA")\n')+arr('u8','track'+i,q.data)));fs.writeFileSync(W('extra.c'),'#include "race.h"\n'+arr('u8','theme_back',[0,0,0])+arr('u8','theme_sky',[0x51,0x81,0x61])+arr('u8','theme_ground',[0x51,0x81,0x61])+arr('u8','tune',B.TUNE.map(n=>freq(n)&255))+arr('u8','tunehi',B.TUNE.map(n=>freq(n)>>8))+arr('u8','deep',B.BASS.map(n=>freq(n)&255))+arr('u8','deephi',B.BASS.map(n=>freq(n)>>8)));fs.writeFileSync(W('machine.h'),t.defines+'#define PROBE ((u8*)0x02f0)\n');
 fs.writeFileSync(W('machine.inc'),'STATUS=$de00\nDATA=$de01\nCONTROL=$de02\nBORDER=$d020\nRING=$ce00\n');
 /* memory: $0801 start and tables, $2000 the first part (later the picture), $4000 the game, behind it skies of the first part (later variables) */
 const cc=(f,...o)=>{B.run(d,'cc65','-t','none','-Oirs','-Cl',...(process.env.PROFILE?['-g']:[]),'-I',d,'-I',B.here('.'),...o,'-o',W(path.basename(f)+'.s'),f.startsWith('/')?f:B.here(f));B.run(d,'ca65',...(process.env.PROFILE?['-g']:[]),'-I',d,'-o',W(path.basename(f)+'.o'),W(path.basename(f)+'.s'));return W(path.basename(f)+'.o');};
 const as=f=>{fs.writeFileSync(W('_'+f),B.source(f));B.run(d,'ca65','-I',d,'-o',W(f+'.o'),W('_'+f));return W(f+'.o');};
 const objects=[cc('game.c'),cc(W('extra.c')),...[0,1,2].map(i=>cc(W('track'+i+'.c'))),cc('load.c','--code-name','FIRSTCODE','--rodata-name','FIRSTA','--bss-name','FIRSTBSS'),as('fast65.s'),as('piece65.s'),as('fastdx65.s'),as('c64.s')];
 const cfg=at=>`MEMORY{ZP:start=$02,size=$fd,type=rw;HEAD:start=$07ff,size=$1801,file=%O,fill=yes;FIRST:start=$2000,size=$2000,file=%O,fill=yes;MAIN:start=$4000,size=$8e00,file=%O;VARS:start=$cf00,size=$20,type=rw;OVER:start=${at},size=$ce00-${at},type=rw;}
SEGMENTS{ZEROPAGE:load=ZP,type=zp;ADDR:load=HEAD,type=ro;STUB:load=HEAD,type=ro;STARTUP:load=HEAD,type=ro;TABLES:load=HEAD,type=ro,align=256;LOWDATA:load=HEAD,type=ro;FIRSTCODE:load=FIRST,type=ro;FIRSTA:load=FIRST,type=ro;CODE:load=MAIN,type=ro;RODATA:load=MAIN,type=ro;DATA:load=MAIN,type=ro;FIRSTB:load=MAIN,type=ro,define=yes;FIRSTBSS:load=VARS,type=bss;BSS:load=OVER,type=bss,define=yes;}
SYMBOLS{__STACKTOP__:type=export,value=$d000;}
`;
 const link=at=>{fs.writeFileSync(W('l.cfg'),cfg(at));B.run(d,'ld65','-C','l.cfg','-o','out','-m','map','-Ln','labels',...objects,'none.lib');return new Map(fs.readFileSync(W('labels'),'utf8').trim().split('\n').map(l=>{const [,a,n]=l.split(' ');return [n.slice(1),parseInt(a,16)];}));};
 let L=link('$bd00');L=link('$'+L.get('__FIRSTB_LOAD__').toString(16));const out=fs.readFileSync(W('out'));if(process.env.KEEP)fs.cpSync(d,process.env.KEEP,{recursive:true});fs.rmSync(d,{recursive:true});B.write('G3P-Deluxe-C64.js','MDG3PDeluxeC64',out);
 console.log('C64',out.length,'konec',(0x7ff+out.length).toString(16),'proměnné',L.get('__BSS_RUN__').toString(16),L.get('__BSS_SIZE__'),'karta',t.pool);return L;
};
