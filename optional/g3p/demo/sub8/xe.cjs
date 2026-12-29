'use strict';
/* RACE SUB-87 for the Atari XL and XE: an XEX of three parts. The first fills the card while the program loads, the second goes under the system, the third is the game. GPL-3.0-only. */
const fs=require('fs'),path=require('path');
module.exports=B=>{
 const {table,L}=B,t=B.tables('xe'),d=B.temp(),W=f=>path.join(d,f),{b,lines}=t,w=v=>[v&255,v>>8&255];
 fs.writeFileSync(W('tables.h'),t.h);fs.writeFileSync(W('tables.c'),t.c);fs.writeFileSync(W('load.h'),t.l);fs.writeFileSync(W('machine.h'),'#define PROBE ((u8*)0x0600)\n#define tell(i,v) (PROBE[i]=(v))\n');fs.writeFileSync(W('ids.inc'),t.ids);
 fs.writeFileSync(W('machine.inc'),'STATUS=$d500\nDATA=$d501\nCONTROL=$d502\nBORDER=$d01a\nMAKE_TABLES=1\n.ifdef FIRST\nRING=$9e00\n.else\nRING=$0500\n.endif\n');
 /* 48 bands of four lines: water, then metal and rock; eleven looks as on the C64 */
 const looks=table(11,m=>{const q=L.xe[m===10?0:m%5],dark=m>4&&m<10,wt=L.bands(m===10?0:m%5);return [...table(48,i=>i>43||dark?0:wt[i]),...table(48,i=>i>43?0x0a:dark?0x04:L.row(q,i>>1))];}),fires=table(11,m=>L.xe[m===10?0:m%5].fire);
 /* a rainbow: hues one after another, light goes up and down */
 const rain=table(256,i=>{const k=i>>3;return ((k&15)||1)<<4|[0,2,4,6,8,6,4,2][i&7];});
 const lead=table(108,n=>n?Math.max(0,Math.min(65535,Math.round(1773447/2/B.freq(n)-7))):0),bass=table(108,n=>{if(!n)return 0;const want=63337/15/B.freq(n);let e=9,q=40;for(let k=8;k<256;k++)if(k%3&&k%5){const c=Math.abs(Math.log2(k/want)%1),v=Math.min(c,1-c)+(Math.abs(Math.log2(k/want))>.5?.02:0)+(k>90||k<16?.5:0);if(v<e){e=v;q=k;}}return q-1;});
 fs.writeFileSync(W('data.s'),'        .segment "HIGH"\n        .export _look_lo,_look_hi,_fires,_rain,_boats,_leadl,_leadh,_bassn\n'+looks.map((l,i)=>`lk${i}:\n`+b(l)).join('')+'_look_lo: .byte '+looks.map((_,i)=>'<lk'+i)+'\n_look_hi: .byte '+looks.map((_,i)=>'>lk'+i)+'\n'+lines('fires',fires)+lines('leadl',lead.map(v=>v&255))+lines('leadh',lead.map(v=>v>>8))+lines('bassn',bass)+t.tune+'        .segment "MID"\n'+lines('rain',rain)+lines('boats',B.playersXE()));
 for(const [n,s] of [['card65',B.card65()+B.own('card65.s')],['first65',B.card65()],['xe',B.own('xe.s')]])fs.writeFileSync(W(n+'.s'),s);fs.writeFileSync(W('tune65.s'),B.own('tune65.s'));
 fs.writeFileSync(W('xefirst.s'),B.src('xefirst.s').replace('; STINY','; RACE SUB-87').replace('lda #7\n        sta $d503','lda #4\n        sta $d503').replace(/nocard: \.byte .*/,'nocard: .byte 52,40,41,51,0,39,33,45,37,0,46,37,37,36,51,0,52,40,37,0,39,19,48,0,54,17,255'));
 /* the part under the system: loaded low, then copied with the system switched off */
 fs.writeFileSync(W('move.s'),`        .segment "STARTUP"
move:   sei
        lda $d40e
        pha
        lda #0
        sta $d40e
        lda $d301
        pha
        and #$fe
        sta $d301
        lda #<$2100
        sta $80
        lda #>$2100
        sta $81
        lda #<$c000
        sta $82
        lda #>$c000
        sta $83
        ldy #0
@l:     lda ($80),y
        sta ($82),y
        iny
        bne @l
        inc $81
        inc $83
        lda $83
        cmp #$d0
        bne @n
        lda #$d8
        sta $83
@n:     lda $83
        bne @l
        pla
        sta $d301
        lda #$40
        sta $d40e
        pla
        cli
        rts
`);
 const cc=(f,...o)=>{const n=W(path.basename(f));B.run(d,'cc65','-t','none','-Or','-Cl','-DSPRITES_ZP','-DATARI',...(process.env.PROFILE?['-g']:[]),'-I',d,'-I',B.here('.'),...o,'-o',n+'.s',f.startsWith('/')?f:B.here(f));B.run(d,'ca65',...(process.env.PROFILE?['-g']:[]),'-I',d,'-o',n+'.o',n+'.s');return n+'.o';},as=(f,...o)=>{const n=W(f+(o.length?'1':''));B.run(d,'ca65',...o,'-I',d,'-o',n+'.o',W(f+'.s'));return n+'.o';};
 const link=(name,cfg,objects)=>{fs.writeFileSync(W(name+'.cfg'),cfg);B.run(d,'ld65','-C',name+'.cfg','-o',name+'.out','-m',name+'.map','-Ln',name+'.labels',...objects,'none.lib');return {out:fs.existsSync(W(name+'.out'))?fs.readFileSync(W(name+'.out')):0,L:new Map(fs.readFileSync(W(name+'.labels'),'utf8').trim().split('\n').filter(Boolean).map(l=>{const [,a,n]=l.split(' ');return [n.slice(1),parseInt(a,16)];}))};};
 const one=link('first',`MEMORY{ZP:start=$80,size=$7f,type=rw;MAIN:start=$2000,size=$7500,file=%O;TAB:start=$9500,size=$900,type=rw;}\nSEGMENTS{ZEROPAGE:load=ZP,type=zp;STARTUP:load=MAIN,type=ro;CODE:load=MAIN,type=ro;RODATA:load=MAIN,type=ro;DATA:load=MAIN,type=ro;TABLES:load=TAB,type=bss,align=256;BSS:load=TAB,type=bss,define=yes;}\nSYMBOLS{__STACKTOP__:type=export,value=$a000;}\n`,[as('xefirst'),cc('load.c'),as('first65','-D','FIRST=1')]);
 const move=link('move','MEMORY{MAIN:start=$2000,size=$100,file=%O,fill=yes;}\nSEGMENTS{STARTUP:load=MAIN,type=ro;}\n',[as('move')]).out;
 const two=link('game',`MEMORY{ZP:start=$10,size=$ee,type=rw;DL:start=$0700,size=$100,file="dl.out";TAB:start=$0800,size=$800,type=rw;VARS:start=$1000,size=$980,type=rw;MAIN:start=$2000,size=$8000,file=%O;MID:start=$c000,size=$1000,file="mid.out",fill=yes;HIGH:start=$d800,size=$27fa,file="high.out",fill=yes;}
SEGMENTS{ZEROPAGE:load=ZP,type=zp;DLIST:load=DL,type=ro;STARTUP:load=MAIN,type=ro;CODE:load=MAIN,type=ro;RODATA:load=MAIN,type=ro;DATA:load=MAIN,type=ro;MID:load=MID,type=ro;HIGH:load=HIGH,type=ro;TABLES:load=TAB,type=bss,align=256;BSS:load=VARS,type=bss,define=yes;}
SYMBOLS{__STACKTOP__:type=export,value=$1b00;}
`,[as('xe'),cc('game.c','--rodata-name','HIGH'),cc(W('tables.c'),'--rodata-name','HIGH'),as('card65'),as('data')]);fs.copyFileSync(W('game.labels'),W('glabels'));
 const mid=fs.readFileSync(W('mid.out')),high=fs.readFileSync(W('high.out')),dl=fs.readFileSync(W('dl.out')),seg=(o,at=0x2000)=>[...w(at),...w(at+o.length-1),...o],init=[...w(0x2e2),...w(0x2e3),0,0x20];
 const z=(process.env.KEEP&&fs.cpSync(d,process.env.KEEP,{recursive:true}),fs.rmSync(d,{recursive:true}),B.write('G3P-Sub87-XE.js','MDG3PSub87XE',[255,255,...seg(one.out),...init,...seg([...move,...mid,...high,...new Array(6).fill(0)]),...init,...seg(dl,0x700),...seg(two.out),...w(0x2e0),...w(0x2e1),0,0x20]));
 console.log('XE první část',one.out.length,'hra',two.out.length,'z 32768, proměnné',two.L.get('__BSS_SIZE__'),'karta',t.pool,'gz',z);return two.L;
};
