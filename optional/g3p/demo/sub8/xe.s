; RACE SUB-87 for the Atari XL and XE: a new shade of water every four lines, a rainbow behind the title, a boat of players. The system is switched off. GPL-3.0-only.
        .include "machine.inc"
        .export _sent,_stick,_effect,_music,_look,_ticks,_pending
        .exportzp _boat_x,_boat_y,_boat_n,_boat_c
        .import _game,tables_init,__STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .import _fires,_rain,_boats,_bars_,_song_lo,_song_hi,_song_n,_leadl,_leadh,_bassn
        .importzp sp
PM      = $1800                 ; missiles at +$300, players at +$400
        .zeropage
_ticks: .res 2
_pending: .res 1
_boat_x: .res 1
_boat_y: .res 1
_boat_n: .res 1
_boat_c: .res 1
cp:     .res 2
line:   .res 1
bp:     .res 2
        .segment "STARTUP"
        sei
        cld
        ldx #$ff
        txs
        lda #0
        sta $d40e
        sta $d20e
        sta $d400
        lda #$fe                ; memory under the system, no BASIC
        sta $d301
        lda #<__STACKTOP__
        sta sp
        lda #>__STACKTOP__
        sta sp+1
        lda #<__BSS_RUN__
        sta cp
        lda #>__BSS_RUN__
        sta cp+1
        ldx #>__BSS_SIZE__+1
        lda #0
        tay
@bss:   sta (cp),y
        iny
        bne @bss
        inc cp+1
        dex
        bne @bss
        lda #>PM                ; players and missiles
        sta cp+1
        ldx #8
        lda #0
@pm:    sta (cp),y
        iny
        bne @pm
        inc cp+1
        dex
        bne @pm
        sta _ticks
        sta _ticks+1
        sta _pending
        jsr tables_init
        ldx #8
        lda #0
@q:     sta $d200,x
        dex
        bpl @q
        lda #3
        sta $d20f
        lda #$50                ; the first two voices are one with a fine tone
        sta $d208
        lda #$a0
        sta $d201
        lda #32                 ; the card answers at $A000
        sta CONTROL
        lda #255
        sta _boat_n
        sta oldy
        lda #<dlist
        sta $d402
        lda #>dlist
        sta $d403
        lda #>PM
        sta $d407
        lda #3
        sta $d01d
        lda #$21                ; two players over one another make a third colour
        sta $d01b
        lda #0
        ldx #4
@z:     sta $d008,x
        dex
        bpl @z
        lda #14
        sta $d016
        lda #<nmi
        sta $fffa
        lda #>nmi
        sta $fffb
        lda #<none
        sta $fffe
        lda #>none
        sta $ffff
@v:     lda $d40b
        bne @v
        lda #$3e
        sta $d400
        lda #$c0
        sta $d40e
        jmp _game
none:   rti
        .code
nmi:    bit $d40f
        bpl vbi
        pha
        txa
        pha
        tya
        pha
        ldx line
        ldy shade2,x
        lda shade0,x
        sta $d40a
        sta $d01a
        sty $d017
        inc line
        lda title
        beq @e
        cpx #0
        bne @e
        lda #$40                ; no other lines call meanwhile
        sta $d40e
        ldx phase               ; sixty lines of a rainbow behind the name of the game
        ldy #60
@r:     lda _rain,x
        sta $d40a
        sta $d01a
        inx
        dey
        bne @r
        lda #16
        sta line
        lda #$c0
        sta $d40e
@e:     pla
        tay
        pla
        tax
        pla
        rti
vbi:    pha
        txa
        pha
        tya
        pha
        cld
        sta $d40f
        lda STATUS
        and #8
        beq @w
        lda #4                  ; the other bank into the window
        sta CONTROL
        dec _pending
@w:     lda newlook
        beq @s
        lda _pending
        bne @s
        sta newlook
        ldx #48
@c:     lda next0,x
        sta shade0,x
        lda next2,x
        sta shade2,x
        dex
        bpl @c
        lda next3
        sta $d018
        lda tnext
        sta title
@s:     lda shade0
        sta $d01a
        lda shade2
        sta $d017
        lda #0
        sta line
        lda _ticks
        and #1
        beq @f
        inc phase
@f:     jsr boat
        inc _ticks
        bne @t
        inc _ticks+1
@t:     jsr play
        pla
        tay
        pla
        tax
        pla
        rti
_sent:  inc _pending
        rts
; ---- the boat: players 0 and 1 over one another, 2 and 3 beside them, missiles are the flame
boat:   ldx oldy
        cpx #255
        beq @new
        ldy #22
        lda #0
@o:     sta PM+$300,x
        sta PM+$400,x
        sta PM+$500,x
        sta PM+$600,x
        sta PM+$700,x
        inx
        dey
        bne @o
        lda #255
        sta oldy
@new:   lda _boat_n
        cmp #255
        bne @on
        rts
@on:    cmp #5                  ; a loop has eight pictures
        bcc @i
        sbc #5
        lsr
        clc
        adc #5
@i:     tax
        lda boatl,x
        sta bp
        lda boath,x
        sta bp+1
        lda _boat_y             ; the picture begins at line 32
        clc
        adc #22
        sta oldy
        tax
        ldy #0
        lda #22
        sta cnt
@l:     lda (bp),y
        sta PM+$400,x
        iny
        lda (bp),y
        sta PM+$500,x
        iny
        lda (bp),y
        sta PM+$600,x
        iny
        lda (bp),y
        sta PM+$700,x
        iny
        inx
        dec cnt
        bne @l
        lda _boat_n
        cmp #5
        bcs @col
        ldx oldy                ; the flame
        lda _ticks
        and #2
        tay
        lda flame,y
        sta PM+$300+10,x
        sta PM+$300+12,x
        lda flame+1,y
        sta PM+$300+11,x
@col:   lda _boat_x             ; the picture begins at the clock 48, 32 is its edge
        clc
        adc #8
        sta $d000
        sta $d001
        clc
        adc #8
        sta $d002
        sta $d003
        lda _boat_x
        clc
        adc #6
        sta $d004
        sec
        sbc #2
        sta $d005
        sbc #2
        sta $d006
        sbc #2
        sta $d007
        lda _boat_c
        and #1
        beq @a
        lda #$ae
        bne @b
@a:     lda #14
@b:     sta $d012
        sta $d014
        lda _boat_c
        and #4
        beq @c
        lda _ticks
        asl
        asl
        ora #6
        bne @d
@c:     lda #$34
@d:     sta $d013
        sta $d015
        rts
boatl:  .repeat 13,i
        .byte <(_boats+i*88)
        .endrepeat
boath:  .repeat 13,i
        .byte >(_boats+i*88)
        .endrepeat
flame:  .byte $0b,$2f,$03,$0f
; ---- colours of a mission, of the sea without light, of the title
_look:  ldx #0
        cmp #16
        bcc @m
        inx
        lda #10
        bne @s
@m:     cmp #8
        bcc @s
        sbc #3
@s:     stx tnext
        tax
        lda _fires,x
        sta next3
        lda _look_lo,x
        sta cp
        lda _look_hi,x
        sta cp+1
        ldy #0
@l:     lda (cp),y
        sta next0,y
        iny
        cpy #48
        bne @l
        lda cp
        clc
        adc #48
        sta cp
        bcc @h
        inc cp+1
@h:     ldy #0
@k:     lda (cp),y
        sta next2,y
        iny
        cpy #48
        bne @k
        lda #0
        sta next0,y
        lda #6
        sta next2,y
        lda #1
        sta newlook
        rts
        .import _look_lo,_look_hi
_stick: lda $d300
        eor #$0f
        and #$0f
        ldx $d010
        bne @k
        ora #$10
@k:     tax
        lda $d20f               ; space
        and #4
        bne @n
        lda $d209
        and #$3f
        cmp #$21
        bne @n
        txa
        ora #$10
        tax
@n:     txa
        ldx #0
        rts
; ---- sound: lead of sixteen bits, bass, effects and drums
lead:   tax
        lda _leadl,x
        sta $d200
        lda _leadh,x
        sta $d202
        lda #$aa
        sta vol
        rts
soft:   tax
        lda _leadl,x
        sta $d200
        lda _leadh,x
        sta $d202
        lda #$a5
        sta vol
        rts
hush1:  lda vol
        cmp #$a4
        bcc @e
        lda #$a4
        sta vol
@e:     rts
bass:   tax
        lda _bassn,x
        sta $d204
        lda #9
        sta vol+1
        rts
mute:   lda #$a0
        sta vol
        lda #0
        sta vol+1
        rts
beats:  clc
        adc #11
        tax
        lda left
        bne @no
        jmp start
@no:    rts
_effect: tax
        lda left
        beq start
        lda rank,x
        cmp current
        bcs start
        rts
start:  lda #0
        sta left
        lda rank,x
        sta current
        lda kinds,x
        sta kind
        lda pitches,x
        sta pitch
        lda slides,x
        sta slide
        lda fades,x
        sta fade
        lda louds,x
        sta loud
        lda length,x
        sta left
        rts
play:   lda left
        beq @quiet
        dec left
        lda pitch
        clc
        adc slide
        sta pitch
        sta $d206
        lda loud
        sec
        sbc fade
        bcs @v
        lda #0
@v:     sta loud
        lsr
        lsr
        lsr
        lsr
        ora kind
        sta $d207
        jmp @m
@quiet: sta $d207
@m:     lda _ticks
        and #3
        bne @o
        lda vol
        cmp #$a1
        bcc @1
        dec vol
@1:     lda vol+1
        beq @o
        dec vol+1
@o:     lda vol
        sta $d203
        lda vol+1
        ora #$c0
        sta $d205
        jmp tune
;            shot spread laser rocket boom big pick charged cannon ting warn loop kick snare hat
rank:   .byte 2,   2,   2,    2,    4,   6,  5,   3,     5,     1,   7,   3,   0,   0,    0
kinds:  .byte $a0, $a0, $a0,  $80,  $80, $80, $a0, $a0,  $80,   $a0, $a0, $a0, $c0, $80,  $80
pitches: .byte 20, 34,  8,    50,   20,  40, 90,  120,   12,    10,  60,  140, 40,  12,   1
slides: .byte 8,   7,   5,    $fc,  5,   2,  $fb, $fa,   4,     0,   0,   $f8, 30,  2,    0
louds:  .byte $70, $70, $80,  $90,  $d0, $f0, $a0, $90,  $e0,   $90, $c0, $90, $c0, $90,  $50
fades:  .byte 10,  10,  10,   8,    12,  5,  8,   6,     9,     20,  4,   6,   30,  20,   24
length: .byte 8,   8,   9,    14,   18,  46, 18,  15,    24,    5,   46,  16,  5,   6,    2
        .include "tune65.s"
        .segment "DLIST"
dlist:  .byte $70,$70,$f0,$4e,$00,$a0
        .repeat 99,i
        .byte $0e|(((i+1).mod 4=3)*128)
        .endrepeat
        .byte $4e,$00,$b0
        .repeat 91,i
        .byte $0e|((((i+101).mod 4=3)*128)*(i+101<191))
        .endrepeat
        .byte $41
        .word dlist
        .bss
shade0: .res 49
shade2: .res 49
next0:  .res 49
next2:  .res 49
next3:  .res 1
newlook: .res 1
title:  .res 1
tnext:  .res 1
phase:  .res 1
oldy:   .res 1
cnt:    .res 1
vol:    .res 2
kind:   .res 1
pitch:  .res 1
slide:  .res 1
loud:   .res 1
fade:   .res 1
left:   .res 1
current: .res 1
