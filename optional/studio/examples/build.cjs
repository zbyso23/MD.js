'use strict';
/* Puts the example of every machine into ../Examples.js. node build.cjs. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),core=read('core.a65'),vars=read('vars.a65'),source=f=>read(f).replace(';VARS\n',vars).replace(';CORE\n',core);
const SHIP=['0000000330000000','0000003223000000','0000032222300000','0000032112300000','0000321111230000','0000321111230000','0003222222223000','0032222222222300','0322232222322230','3222322222232223','3223222222223223','3230322222230323','3300032222300033','3000003113000003','0000001111000000','0000000110000000'];
const STAR=['0000000330000000','0000000330000000','0000003223000000','0000003223000000','0000032222300000','3333332222333333','0322222112222230','0032221111222300','0003221111223000','0003222112223000','0032222222222300','0032222332222300','0322233003322230','0322300000032230','3233000000003323','3300000000000033'];
const pad=(rows,w)=>rows.map(r=>r.slice(0,w).padEnd(w,'0')),one=(rows,f)=>rows.map(r=>[...r].map(c=>f(+c)?'1':'0').join('')),half=rows=>rows.map(r=>[0,2,4,6,8,10,12,14].map(i=>String(Math.max(+r[i],+r[i+1]))).join('')),S=(name,mode,colors,rows)=>({name,w:rows[0].length,h:rows.length,mode,colors,rows});
// narrow machines get the same shapes redrawn to their pixels
const star8=['00011000','00011000','00111100','00111100','11111111','11111111','01111110','01111110','00111100','00111100','01111110','01111110','01100110','11100111','11000011','10000001'];
const hollow=one(SHIP,c=>c>1);
const SPRITES={zx:[S('hrac','1bit',[5],hollow),S('hvezda','1bit',[6],one(STAR,c=>c>0))],c64:[S('hrac','multi',[6,14,1],pad(half(SHIP).map(r=>'00'+r),12)),S('hvezda','hires',[7],pad(one(STAR,c=>c>0).map(r=>'0000'+r),24))],atari8:[S('hrac','player',[0x9c],hollow),S('hvezda','player',[0x1e],star8)],
 apple2:[S('hrac','hgr',[5],['00000011000000', '00000111100000', '00000100100000', '00001100110000', '00001100110000', '00011111111000', '00111111111100', '00110111101100', '01110111101110', '11100111100111', '11000111100011', '10000111100001', '10001100110001', '00001100110000', '00000111100000', '00000011000000']),S('hvezda','hgr',[4],['00000011000000', '00000011000000', '00000111100000', '00000111100000', '00001111110000', '11111111111111', '01111111111110', '00111111111100', '00011111111000', '00011111111000', '00111111111100', '00111100111100', '01111000011110', '01110000001110', '11000000000011', '10000000000001'])],
 a7800:[S('hrac','160A',[0x0f,0x98,0x94],SHIP),S('hvezda','160A',[0x0f,0x1d,0x18],STAR)]};
SPRITES.dream=[...SPRITES.a7800,S('jiskra','160A',[0x4a,0x4d,0x0f],['0110','1221','2332','2332','1221','0110'])];
// 32x32 in sixteen colours: the small shapes smoothed to twice the size and shaded
const twice=rows=>{const g=(x,y)=>(rows[y]||'')[x]||'0',o=[];for(let y=0;y<rows.length;y++){let a='',b='';for(let x=0;x<rows[0].length;x++){const p=g(x,y),A=g(x,y-1),B=g(x+1,y),C=g(x-1,y),D=g(x,y+1);a+=(C===A&&C!==D&&A!==B?A:p)+(A===B&&A!==C&&B!==D?B:p);b+=(D===C&&D!==B&&C!==A?C:p)+(B===D&&B!==A&&D!==C?D:p);}o.push(a,b);}return o;},shade=(rows,f)=>twice(rows).map((r,y)=>[...r].map((c,x)=>c==='0'?'0':f(+c,x,y).toString(16)).join(''));
const BIG=[S('hrac','bob',[],shade(SHIP,(c,x,y)=>c===1?(y>25?(y&1?7:13):y<12?1:2):c===3?6:Math.max(2,Math.min(5,2+Math.round(y/12+Math.abs(x-15.5)/9))))),S('hvezda','bob',[],shade(STAR,(c,x,y)=>{const d=Math.hypot(x-15.5,y-15.5);return c===3?12:c===1&&d<4?1:Math.max(8,Math.min(11,8+Math.round(d/5+(y-15)/14)));}))];
SPRITES.st=SPRITES.amiga=BIG;const PALETTE=[0x000,0xfff,0xacf,0x7af,0x48e,0x25b,0x137,0xfd4,0xffa,0xfe5,0xfc2,0xe90,0x850,0xf50,0xf9d,0xfff];
const ALL=[['zx','zx.z80'],['c64','c64.a65'],['atari8','atari8.a65'],['apple2','apple2.a65'],['a7800','a7800.a65'],['dream','dream.a65','dream.c'],['st','st.s','big.c'],['amiga','amiga.s','big.c']],out={};
for(const [t,a,c] of ALL)out[t]=[{title:'Chytej hvězdy',project:{format:'mdjs-studio8-project',version:1,target:t,name:'HVEZDY',asm:source(a),c:c?read(c).replace('/*RULES*/\n',read('rules.c')):'',sprites:SPRITES[t],...(t==='st'||t==='amiga'?{palette:PALETTE}:{}),breaks:[],breaksC:[]}}];
const EMPTY={
zx:`; prázdný program pro ZX Spectrum: mění barvu okraje
        org 32768
start:  halt                    ; počkat na další obraz
        ld hl,color
        inc (hl)
        ld a,(hl)
        and 7
        out (254),a
        jr start
color:  db 0
`,c64:`; prázdný program pro Commodore 64: mění barvu okraje
*= $0810
start:  lda $d012               ; počkat na konec obrazu
        cmp #250
        bne start
        inc $d020
@wait:  cmp $d012
        beq @wait
        jmp start
`,atari8:`; prázdný program pro Atari 130XE: mění barvu pozadí
*= $2000
start:  lda 20                  ; hodiny systému
@wait:  cmp 20
        beq @wait
        inc $02c8
        jmp start
`,apple2:`; prázdný program pro Apple IIe: běhá znakem po obrazovce
*= $6000
start:  bit $c019               ; počkat na konec viditelné části
        bmi start
        inc $0400
@wait:  bit $c019               ; a na začátek dalšího obrazu
        bpl @wait
        jmp start
`,a7800:`; prázdný program pro Atari 7800: mění barvu pozadí
color   = $80
*= $c000
start:  sei
        cld
        ldx #$ff
        txs
        lda #7
        sta $01
loop:   bit $28                 ; konec zatemnění
        bmi loop
@vbl:   bit $28                 ; a začátek dalšího
        bpl @vbl
        inc color
        lda color
        sta $20
        jmp loop
nmi:
irq:    rti
`,dream:source('dream.a65'),st:'',amiga:''},EMPTY_BIG=`/* prázdný program v C pro ST a Amigu; assembler v první záložce může zůstat prázdný */
int main(void) {
  int x = 0;
  cls(0);
  while (!key()) {
    box(x, 100, 16, 16, 0);
    x = x + 2 & 255;
    box(x, 100, 16, 16, 3);
    print(8, 8, "AHOJ", 1);
    vsync();
  }
  return 0;
}
`,CLEAN={st:`; čistý assembler pro Atari ST: bez céčka, program je na všechno sám a po klávese skončí
start:  clr.l   -(sp)           ; GEMDOS Super: přístup k čipům
        move.w  #32,-(sp)
        trap    #1
        addq.l  #6,sp
        move.l  d0,stack
@loop:  move.w  #37,-(sp)       ; XBIOS Vsync: počkat na další obraz
        trap    #14
        addq.l  #2,sp
        addq.w  #1,color
        move.w  color(pc),$ffff8240.w
        move.w  #11,-(sp)       ; GEMDOS Cconis: je stisknutá klávesa?
        trap    #1
        addq.l  #2,sp
        tst.w   d0
        beq.s   @loop
        move.w  #$fff,$ffff8240.w
        move.l  stack(pc),-(sp)
        move.w  #32,-(sp)
        trap    #1
        addq.l  #6,sp
        clr.w   -(sp)           ; Pterm0: zpátky na plochu
        trap    #1
stack:  dc.l    0
color:  dc.w    0
`,amiga:`; čistý assembler pro Amigu: bez céčka, systém je vypnutý a procesor patří jen nám
CUSTOM  equ $dff000
start:  lea     CUSTOM,a5
        lea     copper(pc),a0
        move.l  a0,$80(a5)      ; vlastní seznam pro copper
        move.w  d0,$88(a5)
        move.w  #$8280,$96(a5)  ; pustit DMA copperu
@loop:  move.l  $4(a5),d0       ; řádek paprsku
        lsr.l   #8,d0
        and.w   #$1ff,d0
        cmp.w   #300,d0
        bne.s   @loop
        addq.w  #1,color+2
@next:  move.l  $4(a5),d0       ; ať to neuděláme na jednom řádku dvakrát
        lsr.l   #8,d0
        and.w   #$1ff,d0
        cmp.w   #300,d0
        beq.s   @next
        bra.s   @loop
copper: dc.w    $100,$200       ; žádné roviny, jen barva pozadí
color:  dc.w    $180,0
        dc.w    $9001,$fffe,$180,$00f ; od řádku 144 modrá
        dc.w    $ffff,$fffe
`};
const EMPTY_C=`/* prázdný program pro 68000 v Atari 7800 Dream */
int main(void) {
  int x = 0;
  color(1, 15); color(2, 15); color(3, 15);
  while (1) {
    print(x & 127, 100, "AHOJ", 0);
    x++;
    vsync();
  }
}
`;
for(const t in out)out[t].push({title:'Prázdný program',project:{format:'mdjs-studio8-project',version:1,target:t,name:'PROGRAM',asm:EMPTY[t],c:t==='dream'?EMPTY_C:CLEAN[t]?EMPTY_BIG:'',sprites:[],...(CLEAN[t]?{palette:PALETTE}:{}),breaks:[],breaksC:[]}});
for(const t in CLEAN)out[t].push({title:'Čistý assembler',project:{format:'mdjs-studio8-project',version:1,target:t,name:'PROGRAM',asm:CLEAN[t],c:'',sprites:[],palette:PALETTE,breaks:[],breaksC:[]}});
out.apple2.push({title:'HONZA Z BEROUNA (celá hra)',project:{format:'mdjs-studio8-project',version:1,target:'apple2',name:'HONZA',asm:require('../../apple2/honza/build.cjs').game,c:'',sprites:[],breaks:[],breaksC:[]}});
fs.writeFileSync(path.join(__dirname,'../Examples.js'),`/* The same example for every machine of the studio, GPL-3.0-only. Source: examples/ */\n(function(r){r.MDStudioExamples=${JSON.stringify(out)};if(typeof module!=='undefined'&&module.exports)module.exports=r.MDStudioExamples;})(typeof window!=='undefined'?window:globalThis);\n`);console.log('examples',Object.keys(out).join());
