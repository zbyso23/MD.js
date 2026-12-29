; A loading picture of the ZX Spectrum: it appears in white on black, cell after cell in the order of one table, then colours come in the order of another. GPL-3.0-only.
        .module intro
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
        ld hl,#0x5800           ; black on black, nobody sees the old picture go
        ld de,#0x5801
        ld bc,#767
        ld (hl),#0
        ldir
        ld hl,#0x4000
        ld de,#0x4001
        ld bc,#6143
        ld (hl),#0
        ldir
        ld hl,#0x5800
        ld de,#0x5801
        ld bc,#767
        ld (hl),#7
        ldir
        ei
        ld hl,#first
        ld (order),hl
        ld hl,#cell
        ld (what),hl
        ld c,#SLOW1
        call all
        ld b,#30
w1:     halt
        djnz w1
        ld hl,#second
        ld (order),hl
        ld hl,#colour
        ld (what),hl
        ld c,#SLOW2
        call all
        ld bc,#LOOK             ; time to look; a key goes on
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
all:    xor a                   ; STEPS steps, C frames for each
al1:    ld (now),a
        push bc
        ld b,c
al2:    halt
        djnz al2
        call step
        pop bc
        ld a,(now)
        inc a
        cp #STEPS
        jr nz,al1
        ret
step:   ld de,(order)
        ld hl,#0                ; the number of a cell
st1:    ld a,(now)
        ld c,a
        ld a,(de)
        cp c
        jr nz,st2
        push hl
        push de
        ld bc,(what)
        call jump
        pop de
        pop hl
st2:    inc de
        inc hl
        ld a,h
        cp #3
        jr nz,st1
        ret
jump:   push bc
        ret
cell:   ld a,h                  ; HL = cell: eight bytes, thirds of the screen have 2 KB
        rlca
        rlca
        rlca
        ld h,a
        ld de,#picture
        push hl
        add hl,de
        pop de
        ld a,d
        or #0x40
        ld d,a
        ld b,#8
ce1:    ld a,(hl)
        ld (de),a
        inc h
        inc d
        djnz ce1
        ret
colour: ld de,#colours
        push hl
        add hl,de
        ld a,(hl)
        pop hl
        ld de,#0x5800
        add hl,de
        ld (hl),a
        ret
now:    .db 0
what:   .dw 0
order:  .dw 0
