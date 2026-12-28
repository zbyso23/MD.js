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
 a7800:[S('hrac','160A',[0x0f,0x98,0x94],SHIP),S('hvezda','160A',[0x0f,0x1d,0x18],STAR)]};
SPRITES.dream=[...SPRITES.a7800,S('jiskra','160A',[0x4a,0x4d,0x0f],['0110','1221','2332','2332','1221','0110'])];
const ALL=[['zx','zx.z80'],['c64','c64.a65'],['atari8','atari8.a65'],['a7800','a7800.a65'],['dream','dream.a65','dream.c']],out={};
for(const [t,a,c] of ALL)out[t]=[{title:'Chytej hvězdy',project:{format:'mdjs-studio8-project',version:1,target:t,name:'HVEZDY',asm:source(a),c:c?read(c):'',sprites:SPRITES[t],breaks:[],breaksC:[]}}];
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
`,dream:source('dream.a65')},EMPTY_C=`/* prázdný program pro 68000 v Atari 7800 Dream */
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
for(const t in out)out[t].push({title:'Prázdný program',project:{format:'mdjs-studio8-project',version:1,target:t,name:'PROGRAM',asm:EMPTY[t],c:t==='dream'?EMPTY_C:'',sprites:[],breaks:[],breaksC:[]}});
fs.writeFileSync(path.join(__dirname,'../Examples.js'),`/* The same example for every machine of the studio, GPL-3.0-only. Source: examples/ */\n(function(r){r.MDStudioExamples=${JSON.stringify(out)};if(typeof module!=='undefined'&&module.exports)module.exports=r.MDStudioExamples;})(typeof window!=='undefined'?window:globalThis);\n`);console.log('examples',Object.keys(out).join());
