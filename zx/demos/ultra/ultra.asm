; MD.js ULTRA demo for the 48K Spectrum + Melodik (AY). GPL-3.0-only, original code, picture and tune.
; Build: python3 zx/demos/ultra/build.py
CHARS   equ 05C36h
PICTURE equ 0A000h
SPEED   equ 7
        org 08000h
start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        call aytest
        call reveal
        ld hl,0BE00h          ; IM 2 table: 257 x BFh -> handler at BFBFh
        ld de,0BE01h
        ld bc,256
        ld (hl),0BFh
        ldir
        ld a,0FBh             ; EI
        ld (0BFBFh),a
        ld a,0C9h             ; RET
        ld (0BFC0h),a
        ld a,0BEh
        ld i,a
        im 2
        ei
main:   halt
; ---- top border: scroller, always the same number of T-states
        call scroll
        call scroll
        ld bc,(waitn)         ; wait for the beam to reach ULTRA
wait:   dec bc
        ld a,b
        or c
        jr nz,wait
; ---- raster bars: exactly 224 T per line
        ld h,rainbow/256
        ld a,(frame)
        and 63
        ld l,a
        ld c,40
bars:   ld a,(hl)             ; 7
        inc l                 ; 4
        out (0FEh),a          ; 11
        ld b,13               ; 7
bars1:  djnz bars1            ; 164
        ld a,(hl)             ; 7
        nop                   ; 4
        nop                   ; 4
        dec c                 ; 4
        jr nz,bars            ; 12
        xor a
        out (0FEh),a
; ---- everything else
        call letters
        call stars
        call newchar
        call music
        ld hl,frame
        inc (hl)
        ld a,07Fh
        in a,(0FEh)
        rra
        jp c,main             ; SPACE ends the demo
        di
        ld a,7
        ld e,255
        call ayout
        ld a,8
quiet:  ld e,0
        push af
        call ayout
        pop af
        inc a
        cp 11
        jr nz,quiet
        ld a,(oldi)
        ld i,a
        im 1
        ld sp,(oldsp)
        ei
        ret
;---- the picture grows from the centre in black and white, then colours close in from the edges.
; Both passes walk one table of 768 cells sorted by distance from the centre: forwards, then backwards.
reveal: ld bc,500
        call pilot
        ld hl,04000h
        ld de,04001h
        ld bc,017FFh
        ld (hl),0
        ldir
        ld (hl),047h
        ld bc,02FFh
        ldir
        ld a,1
        ex af,af'
        ld hl,order
rev1:   ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,d
        inc a
        jr z,colour
        push hl
        ld a,d                ; cell number -> address of its top line
        add a,a
        add a,a
        add a,a
        or 040h
        ld d,a
        xor 0E0h              ; 4000h.. -> A000h..
        ld h,a
        ld l,e
        ld b,8
rev2:   push bc
        ld a,(hl)
        ld (de),a
        call stripe
        pop bc
        inc h
        inc d
        djnz rev2
        pop hl
        jr rev1
colour: ld bc,250
        call pilot
        ld hl,orderend-1
col1:   ld d,(hl)
        dec hl
        ld e,(hl)
        dec hl
        ld a,d
        inc a
        jr z,col3
        push hl
        ld a,d
        or 0B8h
        ld h,a
        ld l,e
        xor 0E0h              ; B800h.. -> 5800h..
        ld d,a
        ld a,(hl)
        ld (de),a
        ld b,4
col2:   push bc
        ld a,(hl)
        call stripe
        pop bc
        djnz col2
        pop hl
        jr col1
col3:   xor a
        out (0FEh),a
        ret
pilot:  ld a,2
pil0:   xor 017h
        out (0FEh),a
        ld d,130
pil1:   dec d
        jr nz,pil1
        ld e,a
        dec bc
        ld a,b
        or c
        ld a,e
        jr nz,pil0
        ret
stripe: ld c,a                ; blue/yellow pulses that follow the data byte
        ld b,3
str1:   ex af,af'
        xor 017h
        out (0FEh),a
        ex af,af'
        ld a,20
        rl c
        jr nc,str2
        ld a,40
str2:   dec a
        jr nz,str2
        djnz str1
        ret
; ---- one pixel left, bottom text row
scroll: ld hl,050FFh
        ld de,glyph
        ld b,8
scr1:   ld a,(de)
        rla
        ld (de),a
        inc de
        push hl
        rept 32
        rl (hl)
        dec l
        endm
        pop hl
        inc h
        djnz scr1
        ret
newchar: ld a,(frame)
        and 3
        ret nz
        ld hl,(textp)
newc1:  ld a,(hl)
        or a
        jr nz,newc2
        ld hl,text
        jr newc1
newc2:  inc hl
        ld (textp),hl
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,(CHARS)
        add hl,de
        ld de,glyph
        ld bc,8
        ldir
        ret
; ---- blinking ULTRA: a rainbow runs through the letters, then they flash white
letters: ld a,(frame)
        rrca
        rrca
        and 63
        ld e,a
        ld d,wave/256
        ld a,(frame)
        and 48
        jr nz,let1
        ld d,white/256
let1:   ld hl,05800h+13*32
        ld c,5
let2:   ld b,32
let3:   ld a,(de)
        ld (hl),a
        inc e
        inc hl
        djnz let3
        ld a,e                ; next row is shifted by one cell
        sub 31
        ld e,a
        dec c
        jr nz,let2
        ret
stars:  ld a,(frame)
        and 3
        ret nz
        ld hl,(starp)
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,d
        or a
        jr nz,star1
        ld hl,starlist
        ld (starp),hl
        ret
star1:  ld (starp),hl
        ld a,(de)
        xor 046h              ; bright white <-> blue
        ld (de),a
        ret
; ---- sound
aytest: xor a
        ld e,055h
        call ayout
        ld bc,0FFFDh
        xor a
        out (c),a
        in a,(c)
        cp 055h
        ld a,0
        jr nz,ayt1
        inc a
ayt1:   ld (hasay),a
        ld a,7
        ld e,038h             ; three tones, no noise
ayout:  ld bc,0FFFDh
        out (c),a
        ld b,0BFh
        out (c),e
        ret
; HL = note index -> DE = period
period: ld h,0
        ld l,a
        add hl,hl
        ld de,notes
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ret
aytone: push de               ; A = low register, DE = period
        push af
        call ayout
        pop af
        pop de
        ld e,d
        inc a
        jr ayout
music:  ld hl,tick
        dec (hl)
        jr nz,mus2
        ld (hl),SPEED
        ld a,(row)
        inc a
        and 63
        ld (row),a
        ld e,a
        ld d,0
        ld hl,lead
        add hl,de
        ld a,(hl)
        or a
        jr z,mus1
        ld (cur),a
        ld a,15
        ld (vol),a
mus1:   ld a,(row)
        and 7
        jr nz,mus2
        ld a,(row)            ; next chord every 8 rows
        rrca
        rrca
        rrca
        and 7
        ld e,a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,chords
        add hl,de
        ld (chord),hl
mus2:   ld a,(hasay)
        or a
        jp z,beeper
        ld a,(cur)            ; A: melody with a decaying volume
        call period
        xor a
        call aytone
        ld a,(vol)
        ld e,a
        ld a,8
        call ayout
        ld a,(frame)
        and 3
        jr nz,mus3
        ld hl,vol
        ld a,(hl)
        cp 7
        jr c,mus3
        dec (hl)
mus3:   ld hl,(chord)         ; B: bass, octave jump on every other row
        ld a,(row)
        and 1
        ld a,(hl)
        jr z,mus4
        add a,12
mus4:   call period
        ld a,2
        call aytone
        ld a,(tick)
        add a,6
        ld e,a
        ld a,9
        call ayout
        ld hl,(chord)         ; C: arpeggio, a new note every frame
        inc hl
        ld a,(arp)
        inc a
        cp 3
        jr c,mus5
        xor a
mus5:   ld (arp),a
        ld e,a
        ld d,0
        add hl,de
        ld a,(hl)
        call period
        ld a,4
        call aytone
        ld a,10
        ld e,9
        call ayout
        ld a,(row)            ; drum: noise mixed into B for the first frames of rows 4, 12, ...
        and 7
        cp 4
        ld e,038h
        jr nz,mus6
        ld a,(tick)
        cp SPEED-2
        jr c,mus6
        ld a,6
        ld e,9
        call ayout
        ld e,028h
mus6:   ld a,7
        jp ayout
; no AY chip: a short slice of the melody on the beeper in every frame
beeper: ld a,(cur)
        call period
        srl d
        rr e
        ld b,4
        ld a,010h
bee1:   push de
        out (0FEh),a
        ld h,a
bee2:   dec de
        ld a,d
        or e
        jr nz,bee2
        pop de
        ld a,h
        xor 010h
        djnz bee1
        ret
waitn:  dw 1009
oldsp:  dw 0
oldi:   db 0
frame:  db 0
tick:   db 1
row:    db 63
cur:    db 24
vol:    db 0
arp:    db 0
hasay:  db 0
chord:  dw chords
textp:  dw text
starp:  dw starlist
glyph:  ds 8
        include "data.inc"
        include "order.inc"
        org (($+255)/256)*256
rainbow: db 2,2,2,2,2,6,6,6,6,6,4,4,4,4,4,5,5,5,5,5,1,1,1,1,1,3,3,3,3,3,2,2
        db 2,2,2,6,6,6,6,6,4,4,4,4,4,5,5,5,5,5,1,1,1,1,1,3,3,3,3,3,0,0,0,0
        db 2,2,2,2,2,6,6,6,6,6,4,4,4,4,4,5,5,5,5,5,1,1,1,1,1,3,3,3,3,3,2,2
        db 2,2,2,6,6,6,6,6,4,4,4,4,4,5,5,5,5,5,1,1,1,1,1,3,3,3,3,3,0,0,0,0
        org (($+255)/256)*256
        include "wave.inc"
