SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
; SERPENTINA for the ZX Spectrum 48K: start, interrupt, stick, AY sound; made after ../stiny8/zx.s. GPL-3.0-only.
        .module machine
        .globl _sent,_stick,_effect,_music,_theme,_engine,_ticks,_pending
        .globl _game,tables_init,_tunelo,_tunehi,_deeplo,_deephi,s__DATA,l__DATA
        .area _LOWDATA
        .area _CODE
start:  di
        ld sp,#STACK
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
        pop hl
        pop de
        pop bc
        pop af
        ei
        ret
_sent:  ld hl,#_pending
        inc (hl)
        ret
_theme: ld a,(_pending)
        or a
        jr nz,_theme
        ret
_engine: ld a,l
        ld (motor),a
        ret
; the first player: space, Q A O P, Kempston; the second 6 7 8 9 0
_stick: ld a,l
        or a
        jr nz,two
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
two:    ld a,#0xef              ; 0 9 8 7 6: fire up down right left
        in a,(0xfe)
        cpl
        ld l,#0
        rrca
        jr nc,t1
        set 4,l
t1:     rrca
        jr nc,t2
        set 0,l
t2:     rrca
        jr nc,t3
        set 1,l
t3:     rrca
        jr nc,t4
        set 3,l
t4:     rrca
        ret nc
        set 2,l
        ret
; ---- sound: a music box on two channels of the AY, blows on the third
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
        ld e,#0x3c              ; tones A and B
        jr ay
_music: ld a,l
        ld (playing),a
        or a
        ret nz
        ld (vol),a
        ld (vol+1),a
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
        ld a,h                  ; noise follows the tone
        add a,a
        add a,a
        add a,#4
        and #31
        ld e,a
        ld a,#6
        call ay
        ld hl,(loud)            ; l: loudness * 16, h: fade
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
        ld b,#2
p3:     ld a,(hl)
        or a
        jr z,p5
        dec (hl)
p5:     inc hl
        djnz p3
p4:     ld a,(vol)
        ld e,a
        ld a,#8
        call ay
        ld a,(motor)            ; the engine on the second channel
        or a
        jr z,p8
        ld l,a
        ld h,#0
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        ld hl,#0x680
        or a
        sbc hl,de
        push hl
        ld e,l
        ld a,#2
        call ay
        pop de
        ld e,d
        ld a,#3
        call ay
        ld e,#9
        jr p9
p8:     ld a,(vol+1)
        ld e,a
p9:     ld a,#9
        call ay
        ld a,(playing)
        or a
        ret z
        ld hl,#beat
        ld a,(hl)
        or a
        jr z,p6
        dec (hl)
        ret
p6:     ld (hl),#6
        ld hl,#step
        ld a,(hl)
        ld e,a
        inc a
        and #127
        ld (hl),a
        ld d,#0
        push de
        ld hl,#_tunehi
        add hl,de
        ld a,(hl)
        ld hl,#_tunelo
        add hl,de
        ld e,(hl)
        ld d,a
        or e
        jr z,p7
        push de
        xor a
        call ay
        pop de
        ld e,d
        ld a,#1
        call ay
        ld a,#12
        ld (vol),a
p7:     pop de
        ld a,e
        and #7
        ret nz
        srl e
        srl e
        srl e
        ld hl,#_deephi
        add hl,de
        ld a,(hl)
        ld hl,#_deeplo
        add hl,de
        ld e,(hl)
        ld d,a
        push de
        ld a,#2
        call ay
        pop de
        ld e,d
        ld a,#3
        call ay
        ld a,#11
        ld (vol+1),a
        ret
_effect: ld h,#0                ; eight bytes for every effect
        ld e,l
        ld d,h
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,#sounds
        add hl,de
        ld a,(left)
        or a
        jr z,e1
        ld a,(current)
        cp (hl)
        jr z,e1
        ret nc
e1:     di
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
        call ay
        ei
        ret
; rank, length, period (2), slide, loudness, fade, mixer (tones A B always; C tone $38, C noise $1c, both $18): low high crash bump gravel tyres
sounds: .db 2,14,0xf0,0,0,0xd0,11,0x38, 2,26,0x78,0,0,0xd0,7,0x38, 4,38,0,2,40,0xf0,6,0x1c, 3,10,0,4,60,0xd0,20,0x18, 0,5,0,5,20,0x70,18,0x1c, 1,12,0x40,0,0,0x70,8,0x1c
        .area _DATA
_ticks: .ds 2
_pending: .ds 1
motor:  .ds 1
step:   .ds 1
beat:   .ds 1
playing: .ds 1
vol:    .ds 2
left:   .ds 1
current: .ds 1
pitch:  .ds 2
slide:  .ds 2
loud:   .ds 2
