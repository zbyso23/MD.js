; SERPENTINA for the Commodore 64: start, interrupt, picture, stick, sound; made after ../stiny8/c64.s. GPL-3.0-only.
        .include "machine.inc"
        .export _sent,_stick,_effect,_music,_theme,_engine,_ticks,_pending
        .import _game,_load,tables_init,_theme_back,_theme_sky,_theme_ground,_tune,_deep,_tunehi,_deephi
        .import __STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .importzp sp
SCREEN  = $0400
        .zeropage
_ticks: .res 2
_pending: .res 1
cp:     .res 2
sc:     .res 2
shown:  .res 1
want:   .res 1
qh:     .res 1
qt:     .res 1
        .segment "ADDR"
        .word $0801
        .segment "STUB"
        .word next,2026
        .byte $9e,"2061",0
next:   .word 0
        .segment "STARTUP"
        lda $de04
        cmp #$50
        bne @no
        lda $de07
        and #2
        bne start
@no:    ldx #0
@say:   lda nocard,x
        beq @halt
        sta SCREEN+40*12+6,x
        lda #1
        sta $d800+40*12+6,x
        inx
        bne @say
@halt:  rts
nocard: .byte 11,1,18,20,1,32,7,51,16,32,14,5,14,9,32,22,32,11,15,14,5,11,20,15,18,21,0
start:  sei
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
        sta $d020
        sta $d021
        sta $d015
        sta $d011               ; dark while the program unpacks itself over the place of the picture
        sta _ticks
        sta _ticks+1
        sta _pending
        sta qh
        sta qt
        sta shown
        sta want
        lda #<__STACKTOP__
        sta sp
        lda #>__STACKTOP__
        sta sp+1
        jsr tables_init
        lda #1
        sta CONTROL
        lda #2
        sta $de03
        lda #$88                ; HOLD and BURST
        sta CONTROL
        jsr _load
        lda #0                  ; variables, then the picture
        tay
        lda #<__BSS_RUN__
        sta cp
        lda #>__BSS_RUN__
        sta cp+1
        ldx #>__BSS_SIZE__+1
        lda #0
@bss:   sta (cp),y
        iny
        bne @bss
        inc cp+1
        dex
        bpl @bss
        lda #$20
        sta cp+1
        lda #0
        sta cp
        ldx #32
@pic:   sta (cp),y
        iny
        bne @pic
        inc cp+1
        dex
        bne @pic
        jsr quiet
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
        lda #$18
        sta $d016
        sta $d018
        lda #3
        sta $dd00
        ldx #0                  ; white letters, yellow in the panel, red everywhere from the colour memory
@k:     lda #$71
        sta SCREEN,x
        sta SCREEN+$100,x
        sta SCREEN+$200,x
        sta SCREEN+$2f8,x
        lda #2
        sta $d800,x
        sta $d900,x
        sta $da00,x
        sta $db00,x
        inx
        bne @k
        lda #$3b
        sta $d011
        cli
        jmp _game
none:   rti
irq:    pha                     ; the picture has just ended: now the card may take the bus
        txa
        pha
        tya
        pha
        lda #1
        sta $d019
        lda STATUS
        and #8
        beq @w
        lda #4
        sta CONTROL
        dec _pending
        ldx qt                  ; the horizon of the picture that has just come
        lda queue,x
        sta want
        inx
        txa
        and #3
        sta qt
@w:     jsr repaint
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
        .code
_sent:  ldx qh
        sta queue,x
        inx
        txa
        and #3
        sta qh
        inc _pending
        rts
; at most four rows of cells in one interrupt go over from the sky to the ground or back
repaint: ldx #4
@r:     lda shown
        cmp want
        beq @end
        bcc @more
        dec shown               ; the ground rises
        ldy shown
        lda ground
        jsr row
        jmp @n
@more:  tay
        inc shown
        lda sky
        jsr row
@n:     dex
        bne @r
@end:   rts
row:    pha
        lda rowlo,y
        sta sc
        lda rowhi,y
        sta sc+1
        pla
        ldy #39
@c:     sta (sc),y
        dey
        bpl @c
        rts
rowlo:  .repeat 25,i
        .byte <(SCREEN+i*40)
        .endrepeat
rowhi:  .repeat 25,i
        .byte >(SCREEN+i*40)
        .endrepeat
_theme: tax
@wait:  lda _pending
        bne @wait
        sei
        lda _theme_back,x
        sta $d021
        lda _theme_sky,x
        sta sky
        lda _theme_ground,x
        sta ground
        lda #20
        sta shown
        lda #0
        sta want
        cli
@all:   lda shown               ; the interrupt paints it, five frames
        bne @all
        rts
_stick: tax                     ; the first player in port 2, the second in port 1
        bne @two
        lda #$ff
        sta $dc02
        lda #$7f
        sta $dc00
        lda $dc01               ; space is fire as well
        eor #255
        and #$10
        sta cp
        lda #$ff
        sta $dc00
        lda #$e0
        sta $dc02
        lda $dc00
        eor #255
        and #31
        ora cp
        ldx #0
        rts
@two:   lda #$ff
        sta $dc00
        lda $dc01
        eor #255
        and #31
        ldx #0
        rts
; ---- sound: a music box on the first two voices, blows on the third
_music: sta playing
        cmp #0
        bne @e
        sta $d404
        sta $d40b
@e:     lda #$0c                ; the second voice belongs to the bass again
        sta $d40c
        lda #$48
        sta $d40d
        rts
_engine: sta motor
        cmp #0
        bne @on
        sta $d40b
        rts
@on:    ldx #0
        stx $d40c
        ldx #$60
        stx $d40d
        sta mt                ; frequency 16 n + $200
        lda #0
        lsr mt
        ror
        lsr mt
        ror
        lsr mt
        ror
        lsr mt
        ror
        sta $d407
        lda mt
        clc
        adc #2
        sta $d408
        lda #$21
        sta $d40b
        rts
quiet:  ldx #24
        lda #0
@q:     sta $d400,x
        dex
        bpl @q
        sta step
        sta playing
        sta left
        lda #1
        sta beat
        lda #15
        sta $d418
        lda #$0a
        sta $d405
        lda #$09
        sta $d406
        lda #$0c
        sta $d40c
        lda #$48
        sta $d40d
        rts
play:   lda left                ; an effect: noise or tone gliding down
        beq @m
        dec left
        bne @g
        lda wave
        and #$fe
        sta $d412
        jmp @m
@g:     lda freq
        sec
        sbc glide
        sta freq
        lda freq+1
        sbc glide+1
        bcs @f
        lda #0
@f:     sta freq+1
        sta $d40f
        lda freq
        sta $d40e
@m:     lda playing
        beq @end
        dec beat
        bne @end
        lda #7
        sta beat
        ldx step
        lda _tune,x
        ora _tunehi,x
        beq @rest
        lda #$10
        sta $d404
        lda _tune,x
        sta $d400
        lda _tunehi,x
        sta $d401
        lda #$11
        sta $d404
@rest:  txa
        and #7
        bne @no
        txa
        lsr
        lsr
        lsr
        tay
        lda #$10
        sta $d40b
        lda _deep,y
        sta $d407
        lda _deephi,y
        sta $d408
        lda #$11
        sta $d40b
@no:    inx
        txa
        and #127
        sta step
@end:   rts
_effect: tax
        lda left
        beq @go
        lda rank,x
        cmp current
        bcc @out
@go:    lda rank,x
        sta current
        sei
        lda #0
        sta $d412
        lda adsr,x
        sta $d413
        lda sustain,x
        sta $d414
        lda startlo,x
        sta freq
        sta $d40e
        lda starthi,x
        sta freq+1
        sta $d40f
        lda glidelo,x
        sta glide
        lda glidehi,x
        sta glide+1
        lda waves,x
        sta wave
        sta $d412
        lda length,x
        sta left
        cli
@out:   rts
;            low  high crash bump gravel tyres
rank:   .byte 2,   2,   4,    3,   0,   1
waves:  .byte $11, $11, $81,  $81, $81, $81
adsr:   .byte $09, $0a, $0b,  $07, $04, $36
sustain: .byte 0,  0,   0,    0,   0,   0
starthi: .byte $1d,$3a, $18,  $10, $09, $50
startlo: .byte 0,  0,   0,    0,   0,   0
glidehi: .byte 0,  0,   0,    0,   0,   0
glidelo: .byte 0,  0,   $a0,  $c0, $60, $20
length: .byte 14,  24,  34,   10,  5,   12
        .bss
motor:  .res 1
mt:     .res 1
sky:    .res 1
ground: .res 1
queue:  .res 4
step:   .res 1
beat:   .res 1
playing: .res 1
left:   .res 1
current: .res 1
wave:   .res 1
freq:   .res 2
glide:  .res 2
