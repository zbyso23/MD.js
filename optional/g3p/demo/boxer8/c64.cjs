'use strict';
/* BOXER LEAGUE for the C64: one PRG. The first part lies where the picture and variables will be. GPL-3.0-only. */
const fs=require('fs'),path=require('path');
module.exports=B=>{
 const t=B.tables('c64'),d=B.temp(),W=f=>path.join(d,f),{arr}=B,A=require('./parts.cjs')(B),freq=n=>n?Math.min(65535,Math.round(16.3516*2**((n-1)/12)*16777216/985248)):0;
 const lead=B.LEAD.map(freq),bass=B.BASS.map(freq);fs.writeFileSync(W('tables.h'),t.g);fs.writeFileSync(W('load.h'),t.l);fs.writeFileSync(W('machine.h'),t.defines+'#define PROBE ((u8*)0x02f0)\n');
 fs.writeFileSync(W('extra.c'),'#include "eight.h"\n'+arr('u8','tune',lead.map(v=>v&255))+arr('u8','tunehi',lead.map(v=>v>>8))+arr('u8','deep',bass.map(v=>v&255))+arr('u8','deephi',bass.map(v=>v>>8)));
 fs.writeFileSync(W('machine.inc'),'STATUS=$de00\nDATA=$de01\nCONTROL=$de02\nBORDER=$d020\nRING=$ce00\nMAKE_TABLES=1\n');
 const cc=(f,...o)=>{const n=W(path.basename(f));B.run(d,'cc65','-t','none','-Or','-Cl',...(process.env.PROFILE?['-g']:[]),'-I',d,'-I',B.here('.'),...o,'-o',n+'.s',f.startsWith('/')?f:B.here(f));B.run(d,'ca65',...(process.env.PROFILE?['-g']:[]),'-I',d,'-o',n+'.o',n+'.s');return n+'.o';},as=n=>{fs.writeFileSync(W(n+'.s'),A[n]);B.run(d,'ca65','-I',d,'-o',W(n+'.o'),W(n+'.s'));return W(n+'.o');};
 const objects=[cc('game.c'),cc(W('extra.c')),cc('load.c','--code-name','FIRSTCODE','--rodata-name','FIRSTA','--bss-name','FIRSTBSS'),as('fast65'),as('c64')];
 /* memory: $0801 start, $0a00 tables, $1200 orders of bones, $2000 the first part (later the picture), $4000 the game, behind it points and triangles (later variables), $e000 poses */
 const cfg=at=>`MEMORY{ZP:start=$02,size=$fd,type=rw;HEAD:start=$0801,size=$1ff,file="m0801";TAB:start=$0a00,size=$800,type=rw;LOW:start=$1200,size=$e00,file="m1200";FIRST:start=$2000,size=$2000,file="m2000";MAIN:start=$4000,size=$8e00,file="m4000";HIGH:start=$e000,size=$1ff0,file="me000";VARS:start=$cf00,size=$20,type=rw;OVER:start=${at},size=$ce00-${at},type=rw;}
SEGMENTS{ZEROPAGE:load=ZP,type=zp;STARTUP:load=HEAD,type=ro;TABLES:load=TAB,type=bss,align=256;LOWDATA:load=LOW,type=ro;FIRSTCODE:load=FIRST,type=ro;FIRSTA:load=FIRST,type=ro;FIRSTC:load=HIGH,type=ro;CODE:load=MAIN,type=ro;RODATA:load=MAIN,type=ro;DATA:load=MAIN,type=ro;FIRSTB:load=MAIN,type=ro,define=yes;FIRSTBSS:load=VARS,type=bss;BSS:load=OVER,type=bss,define=yes;}
SYMBOLS{__STACKTOP__:type=export,value=$d000;}
`;
 const link=at=>{fs.writeFileSync(W('l.cfg'),cfg(at));B.run(d,'ld65','-C','l.cfg','-o','out','-m','map','-Ln','labels',...objects,'none.lib');return new Map(fs.readFileSync(W('labels'),'utf8').trim().split('\n').map(l=>{const [,a,n]=l.split(' ');return [n.slice(1),parseInt(a,16)];}));};
 let L=link('$b000');L=link('$'+L.get('__FIRSTB_LOAD__').toString(16));let end=0;const all=new Uint8Array(65536);for(const f of ['0801','1200','2000','4000','e000']){const q=fs.readFileSync(W('m'+f)),at=parseInt(f,16);all.set(q,at);end=at+q.length;console.log('  $'+f,q.length);}
 const {packed,room}=require('./crunch.cjs')([...all.slice(0x801,end)]),PAGES=Math.ceil(packed.length/256),START=65536-PAGES*256;if(room(START+packed.length-0x801)<0)throw new Error('C64: rozbalování by se přepsalo');
 fs.writeFileSync(W('first.s'),`PAGES=${PAGES}\nSTART=${START}\nFROM=$0801\nENTRY=$0801\n`+fs.readFileSync(B.here('c64first.s'),'utf8'));B.run(d,'ca65','-o','first.o','first.s');fs.writeFileSync(W('f.cfg'),'MEMORY{A:start=$07ff,size=$800,file=%O;}\nSEGMENTS{ADDR:load=A,type=ro;STUB:load=A,type=ro;}\n');B.run(d,'ld65','-C','f.cfg','-o','first','first.o');const out=[...fs.readFileSync(W('first')),...packed];if(out.length>0xc7ff)throw new Error('C64: moc dlouhé');
 if(process.env.KEEP)fs.cpSync(d,process.env.KEEP,{recursive:true});fs.rmSync(d,{recursive:true});const z=B.write('G3P-Boxer-C64.js','MDG3PBoxerC64',out);
 console.log('C64',out.length,'hra do',L.get('__FIRSTB_LOAD__').toString(16),'proměnné',L.get('__BSS_SIZE__'),'karta',t.pool,'gz',z);return L;
};
