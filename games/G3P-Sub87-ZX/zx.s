SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
DATA_ = 0x7f
A_SHEET=1
A_MODEL=2
A_POSE=3
A_RING=4
; RACE SUB-87 for the ZX Spectrum 48K: start, interrupt with a rainbow in the border, sticks, the AY with drums. GPL-3.0-only.
        .module machine
        .globl _sent,_stick,_effect,_music,_look,_ticks,_pending
        .globl _game,tables_init,_bars_,_song_lo,_song_hi,_song_n,_notel,_noteh,s__DATA,l__DATA,s__COLD,l__COLD,s__TOP,l__TOP
        .area _COLD
        .area _TOP
        .area _CODE
start:  di
        ld sp,#STACK
        ld hl,#s__DATA          ; behind the program: maps for the place of the system, small tables for the top
        ld de,#s__COLD
        ld bc,#l__COLD
        ldir
        ld de,#s__TOP
        ld bc,#l__TOP
        ldir
        ld hl,#s__DATA          ; variables
        ld bc,#l__DATA
c1:     ld (hl),#0
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,c1
        call tables_init
        ld hl,#0xfd00           ; interrupt table: every byte leads to $FCFC
        ld b,#0
c2:     ld (hl),#0xfc
        inc hl
        djnz c2
        ld (hl),#0xfc
        ld a,#0xc3
        ld (0xfcfc),a
        ld hl,#irq
        ld (0xfcfd),hl
        ld a,#0xfd
        ld i,a
        im 2
        xor a
        out (0xfe),a
        call quiet
        ei
        call _game
        jr .
irq:    push af
        push bc
        push de
        push hl
        ld bc,#0xd0bf
        in a,(c)
        and #8
        jr z,i1
        ld b,#0xd2
        ld a,#4
        out (c),a
        ld hl,#_pending
        dec (hl)
i1:     ld hl,(_ticks)
        inc hl
        ld (_ticks),hl
        call play
        ld a,(title)
        or a
        jr z,i3
        ld a,(_ticks)           ; the upper border: stripes that go down
        rrca
        and #31
        ld e,a
        ld b,#26
i2:     push bc
        ld a,e
        inc e
        and #31
        ld c,a
        ld b,#0
        ld hl,#stripes
        add hl,bc
        ld a,(hl)
        out (0xfe),a
        ld b,#23
i4:     djnz i4
        pop bc
        djnz i2
        xor a
        out (0xfe),a
i3:     pop hl
        pop de
        pop bc
        pop af
        ei
        ret
stripes: .db 0,0,1,0,1,1,3,1,3,3,5,3,5,5,7,5,7,7,6,7,6,6,2,6,2,2,3,2,1,1,0,1
_sent:  ld hl,#_pending
        inc (hl)
        ret
_look:  ld a,l
        and #16
        ld (title),a
        ret
_stick: ld a,l
        ld a,#0x7f
        in a,(0xfe)
        cpl
        and #1
        rlca
        rlca
        rlca
        rlca
        ld l,a
        ld a,#0xfb
        in a,(0xfe)
        cpl
        and #1
        or l
        ld l,a
        ld a,#0xfd
        in a,(0xfe)
        cpl
        and #1
        add a,a
        or l
        ld l,a
        ld a,#0xdf
        in a,(0xfe)
        cpl
        ld h,a
        and #2
        add a,a
        or l
        ld l,a
        ld a,h
        and #1
        add a,a
        add a,a
        add a,a
        or l
        ld l,a
        in a,(0x1f)             ; right left down up fire
        cp #32                  ; nothing there reads as 255
        ret nc
        ld h,a
        and #16
        or l
        ld l,a
        bit 3,h
        jr z,k1
        set 0,l
k1:     bit 2,h
        jr z,k2
        set 1,l
k2:     bit 1,h
        jr z,k3
        set 2,l
k3:     bit 0,h
        ret z
        set 3,l
        ret
; ---- sound: lead and bass on two channels of the AY, effects and drums on the third
ay:     ld bc,#0xfffd           ; register A = E
        out (c),a
        ld b,#0xbf
        out (c),e
        ret
quiet:  ld a,#13
q1:     ld e,#0
        push af
        call ay
        pop af
        dec a
        jp p,q1
        ld a,#7
        ld e,#0x3c
        jr ay
; A: a register, C: a note
tone:   push af
        ld b,#0
        ld hl,#_notel
        add hl,bc
        ld e,(hl)
        ld hl,#_noteh
        add hl,bc
        ld d,(hl)
        pop af
        push af
        push de
        call ay
        pop de
        pop af
        inc a
        ld e,d
        jr ay
_music: ld a,l
        inc a
        jr nz,m1
        ld (playing),a
        ld (vol),a
        ld (vol+1),a
        ret
m1:     ld h,#0
        ex de,hl
        xor a
        ld (playing),a
        ld hl,#_song_lo
        add hl,de
        ld c,(hl)
        ld hl,#_song_hi
        add hl,de
        ld b,(hl)
        ld (from),bc
        ld (at),bc
        ld hl,#_song_n
        add hl,de
        ld a,(hl)
        ld (count),a
        ld (togo),a
        xor a
        ld (note),a
        inc a
        ld (beat),a
        ld (playing),a
        ret
play:   ld a,(left)
        or a
        jr z,p2
        dec a
        ld (left),a
        ld hl,(pitch)
        ld de,(slide)
        add hl,de
        ld (pitch),hl
        ld a,#4
        ld e,l
        call ay
        ld a,#5
        ld e,h
        call ay
        ld a,h
        add a,a
        add a,a
        add a,#4
        and #31
        ld e,a
        ld a,#6
        call ay
        ld hl,(loud)
        ld a,l
        sub h
        jr nc,p1
        xor a
p1:     ld (loud),a
        rrca
        rrca
        rrca
        rrca
        and #15
p2:     ld e,a
        ld a,#10
        call ay
        ld a,(_ticks)
        and #3
        jr nz,p4
        ld hl,#vol
        ld a,(hl)
        cp #6
        jr c,p3
        dec (hl)
p3:     inc hl
        ld a,(hl)
        cp #7
        jr c,p4
        dec (hl)
p4:     ld a,(vol)
        ld e,a
        ld a,#8
        call ay
        ld a,(vol+1)
        ld e,a
        ld a,#9
        call ay
        ld a,(playing)
        or a
        ret z
        ld hl,#beat
        dec (hl)
        ret nz
        ld (hl),#5
        ld hl,(at)
        call fetch
        or a
        jr z,t1
        cp #127
        jr z,t3
        jr c,t2
        and #127
        ld c,a
        ld a,#8
        jr t4
t2:     ld c,a
        ld a,#13
t4:     ld (vol),a
        xor a
        call tone
        jr t3
t1:     ld a,(vol)
        cp #4
        jr c,t3
        ld a,#4
        ld (vol),a
t3:     ld hl,(at)
        inc hl
        call fetch
        or a
        jr z,t5
        cp #127
        jr z,t5
        ld c,a
        ld a,#13
        ld (vol+1),a
        ld a,#2
        call tone
t5:     ld hl,(at)
        inc hl
        inc hl
        call fetch
        or a
        jr z,t6
        add a,#11
        ld l,a
        ld a,(left)
        or a
        call z,start_
t6:     ld hl,#note
        ld a,(hl)
        inc a
        and #15
        ld (hl),a
        ret nz
        ld hl,(at)
        ld de,#3
        add hl,de
        ld (at),hl
        ld hl,#togo
        dec (hl)
        ret nz
        ld a,(count)
        ld (hl),a
        ld hl,(from)
        ld (at),hl
        ret
fetch:  ld l,(hl)               ; a bar times 16
        ld h,#0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,#_bars_
        add hl,de
        ld a,(note)
        ld e,a
        ld d,#0
        add hl,de
        ld a,(hl)
        ret
_effect: ld a,(left)
        or a
        jr z,e2
        push hl
        call place
        ld a,(current)
        cp (hl)
        pop hl
        jr z,e2
        ret nc
e2:     di
        call start_
        ei
        ret
place:  ld h,#0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,#sounds
        add hl,de
        ret
start_: call place
        ld a,(hl)
        ld (current),a
        inc hl
        ld a,(hl)
        ld (left),a
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld (pitch),de
        ld e,(hl)
        ld a,e
        rla
        sbc a,a
        ld d,a
        ld (slide),de
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (loud),de
        inc hl
        ld e,(hl)
        ld a,#7
        jp ay
; rank, length, period (2), slide, loudness, fade, mixer (tones A B always; C tone $38, C noise $1c, both $18)
sounds: .db 2,8,0x30,0,12,0xa0,14,0x38, 2,8,0x50,0,14,0xa0,14,0x38, 2,9,0x18,0,8,0xb0,14,0x38, 2,14,0,5,-60,0xa0,9,0x1c
        .db 4,18,0,2,60,0xe0,12,0x18, 6,46,0,3,36,0xf0,5,0x18, 5,18,0x80,0,-6,0xd0,9,0x38, 3,15,0,1,-14,0xc0,8,0x38
        .db 5,24,0x80,0,50,0xf0,10,0x18, 1,5,0x20,0,0,0xc0,26,0x38, 7,46,0x90,0,0,0xe0,4,0x38, 3,16,0x80,1,-18,0xc0,8,0x38
        .db 0,5,0,2,110,0xf0,26,0x38, 0,6,0,2,20,0xd0,24,0x18, 0,2,0,0,0,0x80,30,0x1c
        .area _DATA
        .globl _boat_n
_boat_n: .ds 1
_ticks: .ds 2
_pending: .ds 1
title:  .ds 1
playing: .ds 1
vol:    .ds 2
beat:   .ds 1
note:   .ds 1
count:  .ds 1
togo:   .ds 1
from:   .ds 2
at:     .ds 2
left:   .ds 1
current: .ds 1
pitch:  .ds 2
slide:  .ds 2
loud:   .ds 2
