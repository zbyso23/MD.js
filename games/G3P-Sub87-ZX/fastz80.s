SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
DATA_ = 0x7f
A_SHEET=1
A_MODEL=2
A_POSE=3
A_RING=4
; STINY: the card and multiplication for the Z80 (sdcc, arguments on the stack). GPL-3.0-only.
        .module fast
        .globl _ready,_put,_putw,_putn4,_zopen,_putz,_smul7,smul,tables_init,mul,__mulint,__divuint,__moduint
        .area _DATA
zsrc:   .ds 2
zcount: .ds 1
zback:  .ds 1
zpos:   .ds 1
t1:     .ds 1
t2:     .ds 1
t3:     .ds 1
t4:     .ds 1
ab:     .ds 2
        .area _CODE
DATA    = 0x7f
; squares of i / 4 for i below 512: low halves at SQ, high halves 512 behind
tables_init:
        ld ix,#SQ
        ld hl,#0                ; i * i, 18 bits in c:hl
        ld c,#0
        ld de,#1                ; 2 i + 1
        ld b,#0
ti1:    push bc
        call ti2
        pop bc
        call ti3
        djnz ti1
ti4:    push bc
        call ti2
        pop bc
        call ti3
        djnz ti4
        ret
ti2:    ld a,h                  ; / 4
        ld b,l
        srl c
        rra
        rr b
        srl c
        rra
        rr b
        ld 0(ix),b
        push ix
        pop bc
        inc b
        inc b
        ld (bc),a
        inc ix
        ret
ti3:    add hl,de
        jr nc,ti5
        inc c
ti5:    inc de
        inc de
        ret
_ready: ld bc,#0xd0bf
rd1:    in a,(c)
        rlca
        jr c,dead
        and #2
        jr z,rd1
        ret
dead:   out (0xfe),a            ; the card refused something: a mistake in the program
        inc a
        jr dead
_put:   ld a,l
        out (DATA),a
        ret
_putw:  ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ret
_putn4: ld b,#4
        ld c,#DATA
        otir
        ret
_zopen: ld (zsrc),hl
        xor a
        ld (zcount),a
        ld (zpos),a
        ret
_putz:  ld b,l                  ; b: n, hl: source, de: ring
        ld hl,(zsrc)
        ld d,#RING/256
        ld a,(zpos)
        ld e,a
pz1:    ld a,(zcount)
        or a
        jr nz,pz3
        ld a,(hl)               ; below 128: so many + 1 bytes follow; otherwise a copy of (n & 127) + 2 from a distance
        inc hl
        bit 7,a
        jr nz,pz2
        inc a
        ld (zcount),a
        xor a
        ld (zback),a
        jr pz3
pz2:    and #127
        add a,#2
        ld (zcount),a
        ld a,(hl)
        inc hl
        ld (zback),a
pz3:    ld a,(zback)
        or a
        jr z,pz4
        ld c,e
        push de
        ld e,a
        ld a,c
        sub e
        ld e,a
        ld a,(de)
        pop de
        jr pz5
pz4:    ld a,(hl)
        inc hl
pz5:    ld (de),a
        inc e
        out (DATA),a
        push hl
        ld hl,#zcount
        dec (hl)
        pop hl
        djnz pz1
        ld (zsrc),hl
        ld a,e
        ld (zpos),a
        ret
mul:    ld d,a                  ; A times E: DE. HL, C, A lost
        sub e
        jr nc,mu1
        neg
mu1:    ld c,a
        ld a,d
        add a,e
        ld l,a
        ld h,#SQ/256
        jr nc,mu2
        inc h
mu2:    ld a,(hl)
        inc h
        inc h
        ld d,(hl)
        ld h,#SQ/256
        ld l,c
        sub (hl)
        ld e,a
        inc h
        inc h
        ld a,d
        sbc a,(hl)
        ld d,a
        ret
_smul7: pop hl
        pop de                  ; e: a, d: b
        push de
        push hl
        ld a,d
smret:  call smul
        ld l,a
        ret
smul:   ld h,a                  ; A times E / 128, both signed
        ld l,e
        push hl
        call mul
        pop bc                  ; b: A, c: E
        bit 7,b
        jr z,sm1
        ld a,d
        sub c
        ld d,a
sm1:    bit 7,c
        jr z,sm2
        ld a,d
        sub b
        ld d,a
sm2:    sla e
        ld a,d
        rla
        ret
