SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
; SERPENTINE DELUXE: the pieces of the track for the card, Z80 (sdcc). GPL-3.0-only.
        .module piece
        .globl _pieces,_ready,_PXL,_PXH,_PYL,_PYH,_PZL,_PZH,_EYE,_ORDER,_order_i,_ATL,_ATH
        .area _CODE
DATA    = 0x7f
; SET_MATRIX that only moves, and CALL of the triangles
_pieces: ld a,l
        or a
        ret z
        ld b,a
pi1:    push bc
        call _ready
        ld a,(_order_i)
        ld e,a
        ld d,#0
        inc a
        ld (_order_i),a
        ld hl,#_ORDER
        add hl,de
        ld e,(hl)               ; de: number of the piece
        ld c,#DATA
        ld a,#0x23
        out (DATA),a
        ld a,#24
        out (DATA),a
        ld b,#1
        out (c),d
        out (c),b
        out (c),d
        out (c),d
        out (c),d
        out (c),d
        ld hl,(_PXL)
        add hl,de
        ld a,(_EYE)
        ld b,a
        ld a,(hl)
        sub a,b
        out (DATA),a
        ld hl,(_PXH)
        ld a,(_EYE+1)
        call high
        out (c),d
        out (c),d
        out (c),d
        out (c),b
        out (c),d
        out (c),d
        ld hl,(_PYL)
        add hl,de
        ld a,(_EYE+2)
        ld b,a
        ld a,(hl)
        sub a,b
        out (DATA),a
        ld hl,(_PYH)
        ld a,(_EYE+3)
        call high
        out (c),d
        out (c),d
        out (c),d
        out (c),d
        out (c),d
        out (c),b
        ld hl,(_PZL)
        add hl,de
        ld a,(_EYE+4)
        ld b,a
        ld a,(hl)
        sub a,b
        out (DATA),a
        ld hl,(_PZH)
        ld a,(_EYE+5)
        call high
        ld hl,#_ATL
        add hl,de
        ld c,(hl)
        inc hl
        ld a,(hl)
        sub a,c
        push af
        ld hl,#_ATH
        add hl,de
        ld b,(hl)
        inc hl
        ld d,(hl)               ; bc: from, a: low half of the length
        pop af
        ld e,a
        ld a,d
        sbc a,b
        ld d,a
        or e
        jr z,pi2                ; an empty piece has nothing to call
        ld a,#0x26
        out (DATA),a
        ld a,#5
        out (DATA),a
        ld a,#1
        out (DATA),a
        ld a,c
        out (DATA),a
        ld a,b
        out (DATA),a
        ld a,e
        out (DATA),a
        ld a,d
        out (DATA),a
pi2:    pop bc
        dec b
        jp nz,pi1
        ret
high:   ld b,a                  ; the high byte of the table hl minus a, with the borrow; then b is 1
        jr c,hi1
        add hl,de
        ld a,(hl)
        sub a,b
        jr hi2
hi1:    add hl,de
        ld a,(hl)
        scf
        sbc a,b
hi2:    out (DATA),a
        ld b,#1
        ret
        .area _DATA
_PXL:   .ds 2
_PXH:   .ds 2
_PYL:   .ds 2
_PYH:   .ds 2
_PZL:   .ds 2
_PZH:   .ds 2
