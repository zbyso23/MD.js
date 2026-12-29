SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
DATA_ = 0x7f
A_SHEET=1
A_MODEL=2
A_POSE=3
A_RING=4
; RACE SUB-87 for the ZX Spectrum 48K: the first part of the tape fills the card and returns to BASIC for the second. GPL-3.0-only.
        .module machine
        .globl _load,tables_init
        .area _LOWDATA
        .area _CODE
        ld bc,#0xd4bf
        in a,(c)
        cp #0x50
        jr nz,no
        ld b,#0xd7
        in a,(c)
        and #2
        jr nz,yes
no:     ld a,#0xf4               ; words on the screen again
        ld (23739),a
        ld a,#2
        call 0x1601
        ld hl,#text
n1:     ld a,(hl)
        or a
        jr z,stop
        push hl
        rst 0x10
        pop hl
        inc hl
        jr n1
stop:   jr stop
text:   .ascii "THIS GAME NEEDS THE G3P V1"
        .db 13,0
yes:    di
        push ix
        push iy
        exx
        push hl
        exx
        call tables_init
        ld bc,#0xd2bf
        ld a,#1
        out (c),a
        ld b,#0xd3
        out (c),a
        ld b,#0xd2
        ld a,#0x88              ; HOLD and BURST
        out (c),a
        call _load
        exx
        pop hl
        exx
        pop iy
        pop ix
        ei
        ret
        .area _DATA
