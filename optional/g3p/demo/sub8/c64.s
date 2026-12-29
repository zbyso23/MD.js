; RACE SUB-87 for the Commodore 64: water of raster lines, a boat of sprites, the SID with its filter. GPL-3.0-only.
        .include "machine.inc"
        .export _sent,_stick,_effect,_music,_look,_ticks,_pending
        .exportzp _boat_x,_boat_y,_boat_n,_boat_c
        .import _game,tables_init,__STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .import _split_lo,_split_hi,_cells2,_cells3,_bars_,_song_lo,_song_hi,_song_n,_freql,_freqh
        .importzp sp
SCREEN  = $0400
        .zeropage
_ticks: .res 2
_pending: .res 1
_boat_x: .res 1
_boat_y: .res 1
_boat_n: .res 1
_boat_c: .res 1
cp:     .res 2
sl:     .res 2
si:     .res 1
sc:     .res 2
iz:     .res 1
        .segment "STARTUP"
        sei
        ldx #$ff
        txs
        lda #$7f
        sta $dc0d
        sta $dd0d
        lda $dc0d
        lda $dd0d
        lda #$35
        sta $01
        lda #0
        sta $d011
        sta $d020
        sta $d021
        sta $d015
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
        lda #$20
        sta cp+1
        ldx #32
        lda #0
@pic:   sta (cp),y
        iny
        bne @pic
        inc cp+1
        dex
        bne @pic
        sta _ticks
        sta _ticks+1
        sta _pending
        jsr tables_init
        ldx #24
        lda #0
@q:     sta $d400,x
        dex
        bpl @q
        lda #$1f                ; low pass, loud
        sta $d418
        lda #$f2                ; the bass goes through the filter
        sta $d417
        lda #$2a
        sta $d405
        lda #$8a
        sta $d406
        lda #$08
        sta $d403
        lda #$0a
        sta $d40c
        lda #$a9
        sta $d40d
        lda #4
        sta $d40a
        lda #255
        sta _boat_n
        lda #$18
        sta $d016
        sta $d018
        lda #3
        sta $dd00
        lda #3                  ; two parts of the hull in many colours, the flame
        sta $d01c
        lda #1
        sta $d025
        lda #2
        sta $d026
        lda #12
        sta $d027
        lda #15
        sta $d028
        lda #0
        sta $d01b
        sta $d017
        sta $d01d
        sta $d010
        lda #<table0
        sta sl
        sta want
        lda #>table0
        sta sl+1
        sta want+1
        lda #0
        sta si
        lda #<irq
        sta $fffe
        lda #>irq
        sta $ffff
        lda #<none
        sta $fffa
        lda #>none
        sta $fffb
        lda #250
        sta $d012
        lda #1
        sta $d01a
        sta $d019
        lda #$3b
        sta $d011
        cli
        jmp _game
none:   rti
table0: .byte 0,0
        .code
; the lines of the water: pairs of a line of the raster and a colour, 0 the end. Lines that follow one another are waited for here
irq:    pha
        tya
        pha
        lda $d012
        cmp #249
        bcs frame
        ldy si
@next:  lda (sl),y
        iny
@wait:  cmp $d012
        beq @now
        bcs @wait
@now:   lda (sl),y
        sta $d021
        iny
        lda (sl),y
        beq @last
        sec
        sbc #2
        cmp $d012
        bcc @next
        clc
        adc #1
        sta $d012
        sty si
        lda #1
        sta $d019
        pla
        tay
        pla
        rti
@last:  lda #250
        sta $d012
        sty si
        lda #1
        sta $d019
        pla
        tay
        pla
        rti
frame:  txa
        pha
        lda #1
        sta $d019
        lda STATUS
        and #8
        beq @w
        lda #4
        sta CONTROL
        dec _pending
@w:     lda want
        sta sl
        lda want+1
        sta sl+1
        jsr boat
        lda title
        beq @t0
        jsr rainbow
@t0:    ldy #0
        sty si
        lda (sl),y
        beq @no
        cmp #51
        bcc @no
        sec
        sbc #1
        sta $d012
@no:    ldy #1
        inc _ticks
        bne @t
        inc _ticks+1
@t:     jsr play
        pla
        tax
        pla
        tay
        pla
        rti
_sent:  inc _pending
        rts
; ---- the boat: two sprites side by side, a flame behind them
boat:   lda _boat_n
        cmp #255
        bne @on
        lda #0
        sta $d015
        rts
@on:    cmp #5                  ; a loop has eight pictures
        bcc @a
        sbc #5
        lsr
        clc
        adc #5
@a:     asl
        clc
        adc #32
        sta SCREEN+$3f8
        adc #1
        sta SCREEN+$3f9
        lda _ticks
        lsr
        and #1
        clc
        adc #58
        sta SCREEN+$3fa
        lda _boat_y
        clc
        adc #40
        sta $d001
        sta $d003
        sta $d005
        ldx #0                  ; the ninth bits
        lda _boat_x             ; 32 is the left edge: 24 + 2 (x - 32) - 24
        sec
        sbc #32
        asl
        bcc @h
        ldx #1
@h:     sta $d000
        clc
        adc #24
        sta $d002
        bcc @i
        inx
        inx
@i:     cpx #1
        bne @j
        ldx #3
@j:     lda $d000
        sec
        sbc #24
        sta $d004
        bcs @k
        txa
        and #3
        tax
        cpx #0
        bne @k
        lda #0                  ; behind the left border: nothing
        sta $d004
@k:     cpx #3
        bne @l
        lda $d000
        cmp #24
        bcc @l
        ldx #7
@l:     stx $d010
        lda _boat_c
        and #1
        beq @c0
        lda #3
        bne @c1
@c0:    lda #12
@c1:    sta $d027
        eor #3
        sta $d028
        lda _boat_c
        and #6
        tax
        lda flames,x
        sta $d029
        lda _boat_n
        cmp #5
        lda #7
        bcc @s
        lda #3
@s:     sta $d015
        rts
flames: .byte 7,0,1,0,3,0,1
; ---- colours: rows of cells and the lines of the water
_look:  ldx #0
        cmp #16
        bcc @m
        inx
        lda #10
        bne @s
@m:     cmp #8
        bcc @s
        sbc #3                  ; without light: 5 to 9
@s:     stx tnext
        tay
@wait:  lda _pending
        bne @wait
        lda tnext
        bne @t1
        sta title
@t1:    lda _split_lo,y
        ldx _split_hi,y
        sei
        sta want
        stx want+1
        cli
        lda tnext
        sta title
        beq @rows
        lda #<rain
        ldx #>rain
        sei
        sta want
        stx want+1
        cli
@rows:  tya                     ; times 25
        asl
        asl
        asl
        sta cp
        asl
        clc
        adc cp
        sta cp
        tya
        clc
        adc cp
        sta cp
        lda #0
        adc #0
        sta cp+1
        lda #<SCREEN
        sta sc
        lda #>SCREEN
        sta sc+1
        ldx #25
@row:   ldy #0
        lda cp
        clc
        adc #<_cells2
        sta @r2+1
        lda cp+1
        adc #>_cells2
        sta @r2+2
        lda cp
        clc
        adc #<_cells3
        sta @r3+1
        lda cp+1
        adc #>_cells3
        sta @r3+2
        ldy #39
@r2:    lda $ffff
@c:     sta (sc),y
        dey
        bpl @c
        lda sc+1
        pha
        clc
        adc #$d4
        sta sc+1
        ldy #39
@r3:    lda $ffff
@d:     sta (sc),y
        dey
        bpl @d
        pla
        sta sc+1
        lda sc
        clc
        adc #40
        sta sc
        bcc @e
        inc sc+1
@e:     inc cp
        bne @f
        inc cp+1
@f:     dex
        bne @row
        rts
; the title: shades that go up behind the name of the game
rainbow: lda _ticks
        lsr
        tay
        ldx #0
@l:     tya
        and #31
        sty iz
        tay
        lda shades,y
        ldy iz
        sta rain+1,x
        iny
        inx
        inx
        cpx #96
        bne @l
        rts
shades: .byte 0,0,6,0,6,6,4,6,4,4,14,4,14,14,3,14,3,3,14,3,14,14,4,14,4,4,6,4,6,6,0,6
; ---- sticks
_stick: lda #$ff
        sta $dc02
        lda #$7f
        sta $dc00
        lda $dc01               ; space is fire as well
        eor #255
        and #$10
        sta key
        lda #$ff
        sta $dc00
        lda #$e0
        sta $dc02
        lda $dc00
        eor #255
        and #31
        ora key
        ldx #0
        rts
; ---- sound
lead:   tax
        lda #$40
        sta $d404
        lda #$8a
        sta $d406
        lda _freql,x
        sta $d400
        lda _freqh,x
        sta $d401
        lda #$41
        sta $d404
        rts
soft:   tax
        lda #$10
        sta $d404
        lda #$48
        sta $d406
        lda _freql,x
        sta $d400
        lda _freqh,x
        sta $d401
        lda #$11
        sta $d404
        rts
hush1:  lda #$40
        sta $d404
        rts
bass:   tax
        lda #$20
        sta $d40b
        lda _freql,x
        sta $d407
        lda _freqh,x
        sta $d408
        lda #$21
        sta $d40b
        lda #$70                ; the filter opens and falls
        sta cut
        rts
mute:   lda #$40
        sta $d404
        lda #$20
        sta $d40b
        rts
beats:  clc
        adc #11
        tax
        lda left
        bne @no
        jmp start
@no:    rts
_effect: tax
        sei
        lda left
        beq @go
        lda rank,x
        cmp current
        bcc @out
@go:    jsr start
@out:   cli
        rts
start:  lda rank,x
        sta current
        lda #0
        sta $d412
        lda adsr,x
        sta $d413
        lda sustain,x
        sta $d414
        lda #0
        sta freq
        sta $d40e
        lda starthi,x
        sta freq+1
        sta $d40f
        lda glidelo,x
        sta glide
        lda glidehi,x
        sta glide+1
        lda #8
        sta $d411
        lda waves,x
        sta wave
        sta $d412
        lda length,x
        sta left
        rts
play:   lda left
        beq @m
        dec left
        bne @g
        lda wave
        and #$fe
        sta $d412
        jmp @m
@g:     lda freq
        clc
        adc glide
        sta freq
        sta $d40e
        lda freq+1
        adc glide+1
        cmp #250
        bcc @f
        lda #0
@f:     sta freq+1
        sta $d40f
@m:     lda cut
        cmp #$14
        bcc @p
        sbc #4
        sta cut
@p:     sta $d416
        lda width               ; the width of the lead breathes
        clc
        adc #24
        sta width
        sta $d402
        bcc @w
        lda widthh
        eor #1
        sta widthh
        ora #6
        sta $d403
@w:     jmp tune
;            shot spread laser rocket boom big pick charged cannon ting warn loop kick snare hat
rank:   .byte 2,   2,   2,    2,    4,   6,  5,   3,     5,     1,   7,   3,   0,   0,    0
waves:  .byte $41, $41, $21,  $81,  $81, $81, $11, $11,  $81,   $15, $21, $11, $11, $81,  $81
adsr:   .byte $06, $06, $07,  $18,  $09, $0b, $09, $59,  $0a,   $06, $1a, $58, $07, $06,  $03
sustain: .byte 0,  0,   0,    0,    0,   0,  0,   0,     0,     0,   0,   0,   0,   0,    0
starthi: .byte $50,$34, $70,  $18,  $20, $16, $20, $10,  $40,   $60, $18, $10, $12, $28,  $c0
glidelo: .byte 0,  0,   0,    $80,  $80, $c0, $c0, $60,  $40,   0,   $40, 0,   $c0, $40,  0
glidehi: .byte $f8,$fb, $f6,  0,    $fe, $ff, 1,   1,    $fd,   0,   0,   1,   $fd, $fe,  0
length: .byte 8,   8,   9,    14,   18,  46, 20,  16,    26,    6,   48,  18,  5,   6,    2
        .include "tune65.s"
        .bss
want:   .res 2
title:  .res 1
tnext:  .res 1
key:    .res 1
cut:    .res 1
width:  .res 1
widthh: .res 1
left:   .res 1
current: .res 1
wave:   .res 1
freq:   .res 2
glide:  .res 2
        .segment "RAIN"
rain:   .repeat 48,i            ; lines 55 to 102 of the raster, then the water of the harbour
        .byte 55+i,0
        .endrepeat
        .include "rain.inc"
