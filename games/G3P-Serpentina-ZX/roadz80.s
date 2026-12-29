SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
; SERPENTINA: views and stored models for the card, Z80 (sdcc). GPL-3.0-only.
        .module road
        .globl _scale,_part,mul,_strip,_ready,_head,_next,_strip_i,_strip_p,_bump,_yaw,_D,_paints,_things
        .globl _chain,_advance,_P0,_P1,_P2,_LAP,_V0,_V1,_S0,_S1,_T0,_T1,_chain_p,_chain_pitch,_curve,_slope
        .globl _place,_mesh,_PX,_KX,_PY,_KY,_PZ,_mesh_lo,_mesh_hi,_size_lo,_size_hi
        .area _CODE
DATA    = 0x7f
_place: ld a,l
        add a,a
        ld e,a
        ld d,#0
        ld c,#DATA
        ld a,#0x29
        out (DATA),a
        ld a,#24
        out (DATA),a
        ld b,#1
        out (c),d               ; 256 0 KX PX
        out (c),b
        out (c),d
        out (c),d
        ld hl,#_KX
        call word
        ld hl,#_PX
        call word
        out (c),d               ; 0 256 KY PY
        out (c),d
        out (c),d
        out (c),b
        ld hl,#_KY
        call word
        ld hl,#_PY
        call word
        out (c),d               ; 0 0 256 PZ
        out (c),d
        out (c),d
        out (c),d
        out (c),d
        out (c),b
        ld hl,#_PZ
word:   add hl,de
        ld a,(hl)
        out (DATA),a
        inc hl
        ld a,(hl)
        out (DATA),a
        ret
_mesh:  ld e,l
        ld d,#0
        ld a,#0x26
        out (DATA),a
        ld a,#5
        out (DATA),a
        ld a,#1
        out (DATA),a
        ld hl,#_mesh_lo
        call one
        ld hl,#_mesh_hi
        call one
        ld hl,#_size_lo
        call one
        ld hl,#_size_hi
one:    add hl,de
        ld a,(hl)
        out (DATA),a
        ret
; every piece leans on the one before: x += 6 kx, y += 6 ky, z += 6 m, kx += curve, ky = slope - pitch
_chain: push ix
        ld ix,#0
        ld b,#19
ch1:    push bc
        push ix
        pop bc
        ld hl,#_KX
        call six
        ld hl,#_PX
        call next
        ld hl,#_KY
        call six
        ld hl,#_PY
        call next
        ld de,#1536
        ld hl,#_PZ
        call next
        ld a,(_chain_p)
        ld hl,(_curve)
        call signed
        ld hl,#_KX
        call next
        ld a,(_chain_p)
        inc a
        cp #240
        jr nz,ch2
        xor a
ch2:    ld (_chain_p),a
        ld hl,(_slope)
        call signed
        ex de,hl
        ld de,(_chain_pitch)
        or a
        sbc hl,de
        ex de,hl
        ld hl,#_KY+2
        add hl,bc
        ld (hl),e
        inc hl
        ld (hl),d
        inc ix
        inc ix
        pop bc
        djnz ch1
        pop ix
        ret
six:    add hl,bc               ; de = 6 x word hl + bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld l,e
        ld h,d
        add hl,hl
        add hl,de
        add hl,hl
        ex de,hl
        ret
next:   add hl,bc               ; the word behind = this one + de
        ld a,(hl)
        inc hl
        add a,e
        ld e,a
        ld a,(hl)
        inc hl
        adc a,d
        ld (hl),e
        inc hl
        ld (hl),a
        ret
signed: ld e,a                  ; de = signed byte a of the table hl
        ld d,#0
        add hl,de
        ld a,(hl)
        ld e,a
        rla
        sbc a,a
        ld d,a
        ret
_advance: ld c,l                ; how many move across
        ld b,#12
        ld de,#11
ad1:    push bc
        ld hl,#_V0
        add hl,de
        ld a,(hl)
        ld hl,#_P0
        add hl,de
        add a,(hl)
        ld (hl),a
        push af
        ld hl,#_V1
        add hl,de
        ld b,(hl)
        ld hl,#_P1
        add hl,de
        pop af
        ld a,(hl)
        jr nc,ad8
        inc a
        jr nz,ad8
        ld (hl),b               ; 255 + 1: the carry is sure
        jr ad9
ad8:    add a,b
        ld (hl),a
        jr nc,ad2
ad9:    ld hl,#_P2
        add hl,de
        inc (hl)
        ld a,(hl)
        cp #240
        jr c,ad2
        ld (hl),#0
        ld hl,#_LAP
        add hl,de
        inc (hl)
ad2:    ld a,e
        cp c
        jr nc,ad7
        ld hl,#_S0
        add hl,de
        ld c,(hl)
        ld hl,#_S1
        add hl,de
        ld b,(hl)
        push hl
        ld hl,#_T1
        add hl,de
        ld a,(hl)
        ld hl,#_T0
        add hl,de
        ld l,(hl)
        ld h,a
        or a
        sbc hl,bc               ; at most 24 parts across
        ld a,h
        or a
        jr z,ad3
        inc a
        jr z,ad4
        bit 7,h
        jr nz,ad5
ad6:    ld hl,#24
        jr add0
ad3:    ld a,l
        cp #24
        jr nc,ad6
        jr add0
ad4:    ld a,l
        cp #0xe8
        jr nc,add0
ad5:    ld hl,#0xffe8
add0:   add hl,bc
        ld a,l
        ld b,h
        pop hl
        ld (hl),b
        ld hl,#_S0
        add hl,de
        ld (hl),a
ad7:    pop bc
        dec de
        djnz ad1
        ret
_scale: push hl                 ; v * part / 256
        ld a,(_part)
        ld e,l
        call mul
        ld a,d
        ex af,af'
        pop de
        push de
        ld e,d
        ld a,(_part)
        call mul
        ld hl,#_part
        pop bc
        bit 7,b
        jr z,sc1
        ld a,d
        sub (hl)
        ld d,a
sc1:    ex af,af'
        ld l,a
        ld h,#0
        add hl,de
        ret
_strip: call _ready
        ld a,(_strip_i)
        ld l,a
        call _place
        ld a,(_strip_p)         ; 1: the line, otherwise two shades by pairs
        ld l,#2
        cp #1
        jr z,st1
        rrca
        and #1
        ld l,a
st1:    call _mesh
        ld a,(_strip_i)
        or a
        jr z,st2
        ld hl,(_things)
        ld de,(_strip_p)
        ld d,#0
        add hl,de
        ld a,(hl)
        or a
        jr z,st2
        add a,#7
        ld l,a
        call _mesh
st2:    ld hl,#_strip_p
        ld a,(hl)
        or a
        jr nz,st3
        ld a,#240
st3:    dec a
        ld (hl),a
        ld hl,#_strip_i
        ld e,(hl)
        dec (hl)
        ld d,#0
        ld hl,#_head
        add hl,de
        ld a,(hl)
        cp #255
        jr nz,cars
        ld a,(_strip_i)
        inc a
        jr nz,_strip
        ret
across: ld bc,(piece)           ; hl: starts of the pieces; de: the place between two of them
        add hl,bc
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push bc
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or a
        sbc hl,bc
        call _scale
        pop de
        add hl,de
        ret
pick:   ld bc,(piece)
        add hl,bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ret
cars:   ld (car),a
        ld l,a
        ld h,#0
        add hl,hl
        ld de,#_D
        add hl,de
        ld a,(hl)
        ld (_part),a
        inc hl
        ld l,(hl)
        ld h,#0
        add hl,hl
        ld (piece),hl
        ld hl,#_PX
        call across
        ld bc,(car)
        ld b,#0
        push hl
        ld hl,#_S0
        add hl,bc
        ld e,(hl)
        ld hl,#_S1
        add hl,bc
        ld d,(hl)
        pop hl
        add hl,de
        ld (_PX+40),hl
        ld hl,#_PY
        call across
        ld (_PY+40),hl
        ld hl,#_KX
        call pick
        ld (_KX+40),hl
        ld hl,#_KY
        call pick
        ld (_KY+40),hl
        ld hl,#_PZ
        call pick
        ld a,(_part)            ; six times
        ld e,a
        ld d,#0
        add hl,de
        add hl,de
        add hl,de
        add hl,de
        add hl,de
        add hl,de
        ld (_PZ+40),hl
        ld a,(car)
        cp #11
        jr nz,ca1
        ld hl,(_KX+40)          ; the player leans into his turn and shakes on the grass
        ld de,(_yaw)
        add hl,de
        ld (_KX+40),hl
        ld hl,(_PY+40)
        ld a,(_bump)
        ld e,a
        ld d,#0
        or a
        sbc hl,de
        ld (_PY+40),hl
ca1:    call _ready
        ld l,#20
        call _place
        ld hl,(car)
        ld h,#0
        ld de,#_paints
        add hl,de
        ld l,(hl)
        call _mesh
        ld l,#7
        call _mesh
        ld hl,(car)
        ld h,#0
        ld de,#_next
        add hl,de
        ld a,(hl)
        cp #255
        jp nz,cars
        ret
        .area _DATA
car:    .ds 1
piece:  .ds 2
_part:  .ds 1
