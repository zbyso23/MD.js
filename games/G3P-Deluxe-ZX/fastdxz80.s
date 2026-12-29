SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
; SERPENTINE DELUXE: axes, places and views, Z80 (sdcc). GPL-3.0-only.
        .module dx
        .globl _mq,_mix9,_sendm,_sendv,_carpos,_eyepos,_decode,_advance,_bk,_bn,_bf,_MIX,_O,_pb,_pe,_frac,_frat,_frau,_runs
        .globl mul,smul,high,ab,_AX0,_piece_count,_EYE,_PXL,_PYL,_PZL,_ORDER,_POS,_F,_V,_X,_WANT,_K,_LAP
        .area _CODE
DATA    = 0x7f
; a word and a byte / 128, both signed
_mq:    pop hl
        pop de                  ; the word
        pop bc                  ; c: the byte
        push bc
        push de
        push hl
        ld a,c
        jr mq
mq:     ld b,a                  ; de x A / 128 in hl
        xor d
        push af                 ; sign of the result
        bit 7,d
        jr z,mq1
        ld hl,#0
        or a
        sbc hl,de
        ex de,hl
mq1:    ld a,b
        or a
        jp p,mq2
        neg
mq2:    ld b,a
        push bc
        push de
        call mul                ; low half
        pop hl
        pop bc
        push de
        ld a,h
        or a
        jr z,mq4
        ld e,a
        ld a,b
        call mul                ; high half
        pop hl
        ld a,l
        ld l,h
        ld h,#0
        add hl,de
        jr mq5
mq4:    pop hl
        ld a,l
        ld l,h
        ld h,#0
mq5:    add a,a
        adc hl,hl
        pop af
        rla
        ret nc
        ex de,hl
        ld hl,#0
        or a
        sbc hl,de
        ret
; nine numbers of the axes between the pieces _bk and _bn, the part _bf of 128
_mix9:  ld hl,(_AX0)
        ld (col),hl
        ld de,#_MIX
        ld b,#9
mx1:    push bc
        push de
        ld hl,(col)
        ld a,(_bk)
        ld e,a
        ld d,#0
        push hl
        add hl,de
        ld b,(hl)
        pop hl
        ld a,(_bn)
        ld e,a
        add hl,de
        ld a,(hl)
        sub a,b
        jr z,mx2
        push bc
        ld c,a
        ld a,(_bf)
        ld e,a
        ld a,c
        call smul
        pop bc
mx2:    add a,b
        pop de
        ld (de),a
        inc de
        ld hl,(col)
        ld a,(_piece_count)
        ld c,a
        ld b,#0
        add hl,bc
        ld (col),hl
        pop bc
        djnz mx1
        ret
twice:  ld l,a                  ; A in 1/128 as a word 8.8
        rla
        sbc a,a
        ld h,a
        add hl,hl
        ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ret
_sendm: ld a,l
        out (DATA),a
        ld a,#24
        out (DATA),a
        ld de,#_MIX
        ld bc,#_O
        call row
        call row
row:    ld a,(de)
        call twice
        inc de
        inc de
        inc de
        ld a,(de)
        call twice
        inc de
        inc de
        inc de
        ld a,(de)
        call twice
        ld hl,#-5
        add hl,de
        ex de,hl
        ld a,(bc)
        inc bc
        out (DATA),a
        ld a,(bc)
        inc bc
        out (DATA),a
        ret
_sendv: ld a,#0x29
        out (DATA),a
        ld a,#24
        out (DATA),a
        ld de,#_MIX
        ld b,#3
vi1:    ld c,#3
vi2:    ld a,(de)
        inc de
        call twice
        dec c
        jr nz,vi2
        xor a
        out (DATA),a
        out (DATA),a
        djnz vi1
        ret
; column pair hl (low bytes, the high ones a track behind) at A: de
point:  ld c,a
        ld b,#0
        add hl,bc
        ld e,(hl)
        ld a,(_piece_count)
        ld c,a
        add hl,bc
        ld d,(hl)
        ret
; the place between the pieces A (from) and A' (to) by the part in ab: only the difference, hl
apart:  push hl
        call point              ; from
        pop hl
        push de
        ex af,af'
        call point              ; to
        pop bc
        ld l,e
        ld h,d
        or a
        sbc hl,bc
        ld c,l
        ld b,h
        jp high
.macro  lies lo,n
        ld hl,(_frac)
        ld (ab),hl
        ld a,(_bn)
        ex af,af'
        ld a,(_bk)
        ld hl,(lo)
        call apart
        push hl
        ld a,(_bk)
        ld hl,(lo)
        call point
        pop hl
        add hl,de
        ld de,(_EYE+n*2)
        or a
        sbc hl,de
        push hl
        ld de,(side)
        ld a,(_MIX+n)
        call mq
        pop de
        add hl,de
        ld (_O+n*2),hl
.endm
_carpos: ld (side),hl
        lies _PXL,0
        lies _PYL,1
        lies _PZL,2
        ret
.macro  rides lo,n
        ld hl,(_frau)
        ld (ab),hl
        ld a,(_pb)
        ex af,af'
        ld a,(_bk)
        ld hl,(lo)
        call apart
        push hl
        ld hl,(_frat)
        ld (ab),hl
        ld a,(_pe)
        ex af,af'
        ld a,(_bk)
        ld hl,(lo)
        call apart
        push hl
        ld a,(_bk)
        ld hl,(lo)
        call point
        pop hl
        add hl,de
        pop de
        add hl,de
        ld (_EYE+n*2),hl
.endm
_eyepos: rides _PXL,0
        rides _PYL,1
        rides _PZL,2
        ret
; runs of pieces counted from the piece L; ORDER and POS are written, L is their number
_decode: ld a,(_piece_count)
        ld c,a
        ld a,l
        ld (from),a
        xor a
        ld (count),a
        ld hl,(_runs)
        ld b,(hl)               ; so many runs
        inc hl
        ld de,#_ORDER
dc1:    push bc
        ld a,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        ld l,a
        ld a,(from)
        bit 7,l
        jr nz,dc2
        add a,l
        jr c,dc3
        cp c
        jr c,dc4
dc3:    sub a,c
        jr dc4
dc2:    add a,l
        jr c,dc4
        add a,c
dc4:    ld (de),a               ; one piece
        inc de
        push hl
        ld hl,#count
        inc (hl)
        pop hl
        ld l,a
        ld h,#0
        push bc
        ld bc,#_POS
        add hl,bc
        pop bc
        ex af,af'
        ld a,(count)
        ld (hl),a
        ex af,af'
        or a
        jr nz,dc5
        ld a,c
dc5:    dec a
        djnz dc4
        pop hl
        pop bc
        djnz dc1
        ld a,(count)
        ld l,a
        ret
; four cars go on, at most 32 across
_advance: ld b,#4
ad1:    push bc
        ld e,b
        ld d,#0
        ld hl,#_V
        add hl,de
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
        ld hl,#_F
        add hl,de
        add hl,de
        ld a,(hl)
        add a,c
        ld (hl),a
        inc hl
        ld a,(hl)
        adc a,b
        ld (hl),a
        jr nc,ad3
        ld hl,#_K
        add hl,de
        inc (hl)
        ld a,(hl)
        cp #5                   ; just behind the line
        jr nz,ad2
        push hl
        ld hl,#_LAP
        add hl,de
        inc (hl)
        pop hl
ad2:    ld a,(_piece_count)
        cp (hl)
        jr nz,ad3
        ld (hl),#0
ad3:    ld hl,#_X
        add hl,de
        add hl,de
        push hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        ld hl,#_WANT
        add hl,de
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or a
        sbc hl,bc
        ld de,#32
        bit 7,h
        jr nz,ad4
        push hl
        or a
        sbc hl,de
        pop hl
        jr c,ad5
        ex de,hl
        jr ad5
ad4:    ld de,#-32
        push hl
        or a
        sbc hl,de
        pop hl
        jr nc,ad5
        ex de,hl
ad5:    add hl,bc
        ex de,hl
        pop hl
        ld (hl),e
        inc hl
        ld (hl),d
        pop bc
        djnz ad1
        ret
        .area _DATA
_bk:    .ds 1
_bn:    .ds 1
_bf:    .ds 1
_MIX:   .ds 9
_O:     .ds 6
_runs:  .ds 2
_pb:    .ds 1
_pe:    .ds 1
_frac:  .ds 2
_frat:  .ds 2
_frau:  .ds 2
side:   .ds 2
col:    .ds 2
from:   .ds 1
count:  .ds 1
