'use strict';
/* RACE SUB-87 for the C64: one PRG with two packed programs. The first fills the card, then the second is unpacked over it. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),crunch=require('../boxer8/crunch.cjs');
module.exports=B=>{
 const {table,L}=B,t=B.tables('c64'),d=B.temp(),W=f=>path.join(d,f),{b,lines}=t,asm={};
 fs.writeFileSync(W('tables.h'),t.h);fs.writeFileSync(W('tables.c'),t.c);fs.writeFileSync(W('load.h'),t.l);fs.writeFileSync(W('machine.h'),'#define PROBE ((u8*)0x02f0)\n#define tell(i,v) (PROBE[i]=(v))\n');fs.writeFileSync(W('ids.inc'),t.ids);
 fs.writeFileSync(W('machine.inc'),'STATUS=$de00\nDATA=$de01\nCONTROL=$de02\nBORDER=$d020\nMAKE_TABLES=1\n.ifdef FIRST\nRING=$7d00\n.else\nRING=$1700\n.endif\n');
 /* the water: where a line has another colour than the line before; the ways for eleven looks: missions, missions without light, the title */
 const dark=m=>table(200,()=>0),looks=[0,1,2,3,4].map(L.lines).concat([0,1,2,3,4].map(dark),[L.lines(0)]),pairs=l=>{const o=[];l.forEach((c,y)=>{if(!y||c!==l[y-1])o.push(51+y,c);});return o.concat([0]);},rows=(m,f)=>table(25,r=>f(L.c64[m%5],r,m)),two=(q,r,m)=>r>=22?0x1f:0x10|(m>4&&m<10?11:L.row(q,r)),three=(q,r,m)=>r>=22?10:m>4&&m<10?7:r>=19||r<(q.high||6)&&m%5?q.edge:q.fire;
 asm.data='        .segment "HIGH"\n        .export _split_lo,_split_hi,_cells2,_cells3,_freql,_freqh\n'+looks.map((l,i)=>`sp${i}:\n`+b(pairs(l))).join('')+'_split_lo: .byte '+looks.map((_,i)=>'<sp'+i)+'\n_split_hi: .byte '+looks.map((_,i)=>'>sp'+i)+'\n'+lines('cells2',looks.flatMap((_,m)=>rows(m===10?0:m,two)))+lines('cells3',looks.flatMap((_,m)=>rows(m===10?0:m,three)))+(()=>{const f=table(108,n=>n?Math.min(65535,Math.round(B.freq(n)*16777216/985248)):0);return lines('freql',f.map(v=>v&255))+lines('freqh',f.map(v=>v>>8));})()+t.tune+B.sprites64+'';
 fs.writeFileSync(W('rain.inc'),b(pairs(L.lines(0)).filter((v,i,a)=>{const k=i&~1;return a[k]===0||a[k]>102;})));
 for(const [n,s] of [['card65',B.card65()+B.own('card65.s').replace('; RACE','; RACE')],['first65',B.card65()],['c64',B.own('c64.s')],['data',asm.data]])fs.writeFileSync(W(n+'.s'),s);fs.writeFileSync(W('tune65.s'),B.own('tune65.s'));
 fs.writeFileSync(W('start.s'),`        .include "machine.inc"
        .import _load,tables_init,__STACKTOP__
        .importzp sp
        .segment "STARTUP"
        lda #<__STACKTOP__
        sta sp
        lda #>__STACKTOP__
        sta sp+1
        jsr tables_init
        lda #1
        sta CONTROL
        lda #5
        sta $de03
        lda #$88
        sta CONTROL
        jsr _load
        ldx #0                  ; the second program is unpacked by a routine in the page of the stack
@m:     lda unpack2,x
        sta $0100,x
        inx
        cpx #unpack2_end-unpack2
        bne @m
        ldx #$ff
        txs
        lda #$34
        sta $01
        lda #<SECOND
        sta $fb
        lda #>SECOND
        sta $fc
        lda #$00
        sta $fd
        lda #$08
        sta $fe
        ldy #0
        jmp $0100
`+B.unpack('unpack2','$4000'));
 const cc=(f,...o)=>{o.push('-DSPRITES_ZP');const n=W(path.basename(f));B.run(d,'cc65','-t','none','-Or','-Cl',...(process.env.PROFILE?['-g']:[]),'-I',d,'-I',B.here('.'),...o,'-o',n+'.s',f.startsWith('/')?f:B.here(f));B.run(d,'ca65',...(process.env.PROFILE?['-g']:[]),'-I',d,'-o',n+'.o',n+'.s');return n+'.o';},as=(n,...o)=>{const q=W(n+(o.length?'1':'')+'.o');B.run(d,'ca65',...o,'-I',d,'-o',q,W(n+'.s'));return q;};
 const labels=()=>new Map(fs.readFileSync(W('labels'),'utf8').trim().split('\n').map(l=>{const [,a,n]=l.split(' ');return [n.slice(1),parseInt(a,16)];}));
 /* the game: $0800 sprites, $1000 tables, $1800 variables, $2000 the picture, $4000 the program, $e000 data */
 const second=[as('c64'),cc('game.c'),cc(W('tables.c'),'--rodata-name','HIGH'),as('card65'),as('data')];fs.writeFileSync(W('g.cfg'),`MEMORY{ZP:start=$02,size=$f8,type=rw;SPR:start=$0800,size=$800,file="m0800",fill=yes;TAB:start=$1000,size=$800,type=rw;VARS:start=$1800,size=$800,type=rw;MAIN:start=$4000,size=$8f00,file="m4000";HIGH:start=$e000,size=$1ff0,file="me000";}
SEGMENTS{ZEROPAGE:load=ZP,type=zp;SPRITES:load=SPR,type=ro;STARTUP:load=MAIN,type=ro;CODE:load=MAIN,type=ro;RODATA:load=MAIN,type=ro;DATA:load=MAIN,type=ro;RAIN:load=MAIN,type=ro;MORE:load=MAIN,type=ro,optional=yes;HIGH:load=HIGH,type=ro;TABLES:load=TAB,type=bss,align=256;BSS:load=VARS,type=bss,define=yes;}
SYMBOLS{__STACKTOP__:type=export,value=$d000;}
`);
 try{B.run(d,'ld65','-C','g.cfg','-o','out','-m','map','-Ln','labels',...second,'none.lib');}catch(e){console.log(String(e.stderr||e));throw new Error('C64: sestavení');}fs.copyFileSync(W("labels"),W("glabels"));const G=labels(),all=new Uint8Array(65536);let end=0;for(const f of ['0800','4000','e000']){const q=fs.readFileSync(W('m'+f)),at=parseInt(f,16);all.set(q,at);end=at+q.length;console.log('  $'+f,q.length);}
 const P2=crunch([...all.slice(0x800,end)]);
 /* the program that fills the card */
 const one=at=>{fs.writeFileSync(W('second.inc'),'');fs.writeFileSync(W('f.cfg'),`MEMORY{ZP:start=$02,size=$f8,type=rw;MAIN:start=$0801,size=$b000,file="first.out";TAB:start=$7000,size=$d00,type=rw;}
SEGMENTS{ZEROPAGE:load=ZP,type=zp;STARTUP:load=MAIN,type=ro;CODE:load=MAIN,type=ro;RODATA:load=MAIN,type=ro;DATA:load=MAIN,type=ro;TABLES:load=TAB,type=bss,align=256;BSS:load=TAB,type=bss,define=yes;}
SYMBOLS{__STACKTOP__:type=export,value=$8000;}
`);B.run(d,'ca65','-D','SECOND='+at,'-I',d,'-o','start.o','start.s');B.run(d,'ld65','-C','f.cfg','-o','first.out','-Ln','labels',W('start.o'),cc('load.c'),as('first65','-D','FIRST=1'),'none.lib');return [...fs.readFileSync(W('first.out'))];};
 let P1=crunch(one(0x8000)),from=0,S2=0x9000,plain=0;const pages=()=>Math.ceil((P1.packed.length+P2.packed.length)/256)*256;for(let i=0;;i++){from=65536-pages();if(S2===from+P1.packed.length&&i)break;S2=from+P1.packed.length;plain=one(S2);P1=crunch(plain);if(i>20)throw new Error('C64: neustálí se');}
 if(P1.room(from+P1.packed.length-0x801)<0||0x801+plain.length>0x7000||S2<0x8000)throw new Error('C64: první část se přepíše '+(0x801+plain.length).toString(16)+' '+S2.toString(16));if(P2.room(S2+P2.packed.length-0x800)<0)throw new Error('C64: druhá část se přepíše o '+P2.room(S2+P2.packed.length-0x800));
 fs.writeFileSync(W('s.s'),`PAGES=${pages()/256}\nSTART=${from}\nFROM=$0801\nENTRY=$0801\n`+B.own('../boxer8/c64first.s'));B.run(d,'ca65','-o','s.o','s.s');fs.writeFileSync(W('s.cfg'),'MEMORY{A:start=$07ff,size=$800,file=%O;}\nSEGMENTS{ADDR:load=A,type=ro;STUB:load=A,type=ro;}\n');B.run(d,'ld65','-C','s.cfg','-o','stub','s.o');const out=[...fs.readFileSync(W('stub')),...P1.packed,...P2.packed];
 if(process.env.KEEP)fs.cpSync(d,process.env.KEEP,{recursive:true});fs.rmSync(d,{recursive:true});const z=B.write('G3P-Sub87-C64.js','MDG3PSub87C64',out);console.log('C64',out.length,'první',plain.length,'proměnné',G.get('__BSS_SIZE__'),'karta',t.pool,'gz',z);return G;
};
