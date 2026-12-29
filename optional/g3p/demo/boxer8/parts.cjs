'use strict';
/* BOXER LEAGUE for 8 bits: the assembler of ../stiny8 with changes: a part of a body has a place and a size, a list of bones may end anywhere, own sounds, colours of the shirts and flashes. GPL-3.0-only. */
module.exports=B=>{const {asm,change}=B,cut=(s,a,b,n)=>{const i=s.indexOf(a),j=b?s.indexOf(b,i):s.length;if(i<0||j<0)throw new Error('chybí '+a);return s.slice(0,i)+n+s.slice(j);};
 const fast65=change(asm('fast65.s'),['        lsr\n        lsr\n        lsr\n        lsr\n        jsr bone\n','        lsr\n        lsr\n        lsr\n        lsr\n        cmp #15\n        beq @end\n        jsr bone\n'],
  ['        txa\n        asl\n        tay\n        lda (_bones_part),y\n        sta DATA\n        sta r0\n        iny\n        lda (_bones_part),y\n        sta DATA\n        sta r1\n','        txa\n        asl\n        asl\n        tay\n        lda (_bones_part),y\n        sta DATA\n        iny\n        lda (_bones_part),y\n        sta DATA\n'],
  ['        lda (_bones_part),y\n        sec\n        sbc r0\n        sta DATA\n        iny\n        lda (_bones_part),y\n        sbc r1\n        sta DATA\n','        lda (_bones_part),y\n        sta DATA\n        iny\n        lda (_bones_part),y\n        sta DATA\n']);
 const fastz80=change(asm('fastz80.s'),['        and #15\n        push hl\n        call bone\n        pop hl\n        ld a,(hl)\n','        and #15\n        cp #15\n        jr z,sb2\n        push hl\n        call bone\n        pop hl\n        ld a,(hl)\n'],
  ['        ld hl,(_bones_part)\n        add hl,de\n','        ld hl,(_bones_part)\n        add hl,de\n        add hl,de\n'],
  ['        ld a,(hl)\n        sub e\n        out (DATA),a\n        inc hl\n        ld a,(hl)\n        sbc a,d\n        out (DATA),a\n        ret\nby26','        ld a,(hl)\n        out (DATA),a\n        inc hl\n        ld a,(hl)\n        out (DATA),a\n        ret\nby26']);
 /* the rope of the gym: a leaf of the door is not needed */
 const own=s=>s.replace(/^; STINY/,'; BOXER LEAGUE, from ../stiny8'),drop65=s=>own(cut(s.replace(',_door_turn',',_send_call\n        .exportzp _call_at,_call_n').replace('zsrc:   .res 2\n','_call_at: .res 2\n_call_n: .res 2\nzsrc:   .res 2\n'),'; the leaf of the door',null,`_send_call:                     ; A: the list
        ldx #$26
        stx DATA
        ldx #5
        stx DATA
        sta DATA
        lda _call_at
        sta DATA
        lda _call_at+1
        sta DATA
        lda _call_n
        sta DATA
        lda _call_n+1
        sta DATA
        rts
`)),dropz=s=>own(cut(s.replace(',_door_turn',',_send_call,_call_at,_call_n').replace('zsrc:   .ds 2\n','_call_at: .ds 2\n_call_n: .ds 2\nzsrc:   .ds 2\n'),'; the leaf of the door','\n; the library of sdcc',`_send_call: ld a,#0x26           ; L: the list
        out (DATA),a
        ld a,#5
        out (DATA),a
        ld a,l
        out (DATA),a
        ld hl,(_call_at)
        ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ld hl,(_call_n)
        ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ret
`));
 const title='; 0 miss 1 light 2 heavy 3 block 4 fall 5 bell 6 tick 7 cheer\n';
 const c64=own(cut(cut(change(cut(asm('c64.s'),'        .segment "ADDR"','start:  sei','        .segment "STARTUP"\n'),['_shown_camera\n','_shown_camera,_glow\n        .exportzp _ink2,_ink3\n'],['.import _game,_load,tables_init,_colour_data,_colour_at,_tune','.import _game,_load,tables_init,_tune'],['_shown_camera: .res 1\n','_shown_camera: .res 1\n_glow:  .res 1\n_ink2:  .res 1\n_ink3:  .res 1\n'],['        lda STATUS\n        and #8\n','        lda _glow\n        beq @dark\n        lda #12\n@dark:  sta $d021\n        lda STATUS\n        and #8\n']),'; colours of the cells','; ---- sound',`; white and the colours of the two boxers, after the last picture is on
_colours:
        lda _pending
        bne _colours
        lda _ink2
        ora #$10
        ldx #0
@s:     sta SCREEN,x
        sta SCREEN+$100,x
        sta SCREEN+$200,x
        sta SCREEN+$300,x
        inx
        bne @s
        lda _ink3
@g:     sta $d800,x
        sta $d900,x
        sta $da00,x
        sta $db00,x
        inx
        bne @g
        rts
`),';            swing hit','        .bss',title+`rank:   .byte 1,   2,   4,    2,   5,   6,    0,    4
waves:  .byte $81, $81, $81,  $41, $81, $11,  $41,  $81
adsr:   .byte $25, $07, $09,  $06, $0b, $0b,  $04,  $8c
sustain: .byte 0,  0,   0,    0,   0,   0,    0,    $a9
starthi: .byte $30,$22, $16,  $12, $10, $4a,  $20,  $1c
startlo: .byte 0,  0,   0,    0,   0,   0,    0,    0
glidehi: .byte 2,  3,   1,    1,   0,   0,    0,    0
glidelo: .byte 0,  $80, $80,  $40, $68, 0,    0,    $08
length: .byte 9,   8,   13,   7,   30,  48,   3,    90
`)).replace(',_deep,_tunehi',',_deep,_tunehi').replace('_ticks: .res 2\n_pending','_ticks: .res 2\n_pending');
 const xe=own(cut(cut(change(asm('xe.s'),['_shown_camera\n','_shown_camera,_glow\n        .exportzp _ink2,_ink3\n'],['tables_init,_rows,_tune','tables_init,_tune'],['_shown_camera: .res 1\n','_shown_camera: .res 1\n_glow:  .res 1\n_ink2:  .res 1\n_ink3:  .res 1\n'],['vbi:    lda STATUS','vbi:    lda _glow               ; a camera flashes\n        beq @dark\n        lda #6\n@dark:  sta $d01a\n        lda STATUS'],
  ['@same:  lda pal\n        sta $d016\n        lda #$9a\n        sta $d017\n        lda #$ca\n        sta $d018\n','@same:  lda pal\n        sta $d016\n        lda pal2+24\n        sta $d017\n        lda pal2+25\n        sta $d018\n'],['pal2:   .res 24','pal2:   .res 26'],['        ldx #23\n@c:','        ldx #23\n@c:']),'_colours:\n','; ---- sound',`_colours:                       ; white, warmer in the hall, and the colours of the two boxers
        ldx #23
@l:     lda white,x
        sta pal2,x
        dex
        bpl @l
@w:     lda _pending
        bne @w
        lda _ink2
        sta pal2+24
        lda _ink3
        sta pal2+25
        lda #1
        sta newpal
        rts
white:  .byte 14,14,12,12,12,12,12,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14
`),';            swing hit','        .rodata',title+`rank:   .byte 1,   2,   4,    2,   5,   6,    0,    4
kinds:  .byte $80, $80, $80,  $c0, $80, $a0,  $a0,  $80
pitches: .byte 8,  14,  34,   90,  40,  30,   60,   9
slides: .byte 1,   4,   5,    6,   3,   0,    0,    0
louds:  .byte $60, $b0, $f0,  $a0, $f0, $e0,  $60,  $70
fades:  .byte 7,   20,  16,   20,  7,   4,    30,   1
length: .byte 9,   8,   14,   7,   32,  52,   3,    100
`));
 const zx=own(cut(change(asm('zx.s'),['_shown_camera\n','_shown_camera,_glow,_ink2,_ink3\n'],['_shown_camera: .ds 1\n','_shown_camera: .ds 1\n_glow:  .ds 1\n_ink2:  .ds 1\n_ink3:  .ds 1\n'],['i1:     ld hl,(_ticks)','i1:     ld a,(_glow)            ; a camera flashes: the border\n        or a\n        jr z,i2\n        ld a,#7\ni2:     out (0xfe),a\n        ld hl,(_ticks)']),'sounds: .db','        .area _DATA',`sounds: .db 1,9,0x40,0,16,0xa0,16,0x1c, 2,8,0x80,1,40,0xd0,24,0x18, 4,14,0,3,60,0xf0,17,0x18, 2,7,0,4,70,0xc0,26,0x38
        .db 5,30,0,4,40,0xf0,7,0x18, 6,52,0x54,0,0,0xf0,4,0x38, 0,3,0xe0,0,0,0xa0,40,0x38, 4,100,0,1,1,0x90,1,0x1c
`));
 return {fast65:drop65(fast65),fastz80:dropz(fastz80),c64,xe,zx,xefirst:own(asm('xefirst.s')),zxfirst:own(change(asm('zxfirst.s'),['no:     ld hl,#text\n','no:     ld a,#0xf4               ; words on the screen again\n        ld (23739),a\n        ld a,#2\n        call 0x1601\n        ld hl,#text\n'],['KARTA G3P V KONEKTORU CHYBI','THE G3P CARD IS MISSING']))};
};
