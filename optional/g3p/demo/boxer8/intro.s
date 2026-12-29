; BOXER LEAGUE for the ZX Spectrum: the picture appears from the centre in white on black, then colours come from the edges inwards. GPL-3.0-only.
        .module intro
        .area _LOWDATA
        .area _DATA
        .area _CODE
start:  di
        push ix
        push iy
        exx
        push hl
        exx
        xor a
        out (0xfe),a
        ld (23624),a            ; the border stays black while loading
        ld hl,#0x5800           ; white on black before there is a dot to see
        ld de,#0x5801
        ld bc,#767
        ld (hl),#7
        ldir
        ld hl,#0x4000
        ld de,#0x4001
        ld bc,#6143
        ld (hl),#0
        ldir
        ei
        xor a                   ; rings from the centre
r1:     ld (now),a
        ld hl,#cell
        ld (what),hl
        call ring
        ld a,(now)
        inc a
        cp #RINGS
        jr nz,r1
        ld b,#25
w1:     halt
        djnz w1
        ld a,#RINGS-1           ; and back
r2:     ld (now),a
        ld hl,#colour
        ld (what),hl
        call ring
        ld a,(now)
        sub #1
        jr nc,r2
        ld bc,#150              ; three seconds to look; a key goes on
w2:     halt
        xor a
        in a,(0xfe)
        cpl
        and #31
        jr nz,w3
        dec bc
        ld a,b
        or c
        jr nz,w2
w3:     exx
        pop hl
        exx
        pop iy
        pop ix
        ret
ring:   halt
        halt
        ld b,#0                 ; b: line, c: column
y1:     ld c,#0
x1:     ld a,b                  ; a quarter of the table is enough
        cp #12
        jr c,q1
        ld a,#23
        sub b
q1:     add a,a
        add a,a
        add a,a
        add a,a
        ld l,a
        ld a,c
        cp #16
        jr c,q2
        ld a,#31
        sub c
q2:     add a,l
        ld l,a
        ld h,#0
        ld de,#rings
        add hl,de
        ld a,(now)
        cp (hl)
        jr nz,n1
        push bc
        ld hl,(what)
        call jump
        pop bc
n1:     inc c
        ld a,c
        cp #32
        jr nz,x1
        inc b
        ld a,b
        cp #24
        jr nz,y1
        ret
jump:   jp (hl)
cell:   ld a,b                  ; eight bytes of one cell
        and #0x18
        ld h,a
        ld a,b
        and #7
        rrca
        rrca
        rrca
        or c
        ld l,a
        ld de,#picture
        push hl
        add hl,de
        pop de
        ld a,d
        or #0x40
        ld d,a
        ld b,#8
c1:     ld a,(hl)
        ld (de),a
        inc h
        inc d
        djnz c1
        ret
colour: ld l,b
        ld h,#0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld b,#0
        add hl,bc
        ld de,#0x5800
        push hl
        add hl,de
        ex de,hl
        pop hl
        ld bc,#colours
        add hl,bc
        ld a,(hl)
        ld (de),a
        ret
now:    .db 0
what:   .dw 0
