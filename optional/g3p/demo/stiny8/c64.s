; STINY for the Commodore 64: start, interrupt, picture, sticks, sound. GPL-3.0-only.
        .include "machine.inc"
        .export _sent,_stick,_effect,_music,_colours,_page,_ticks,_pending,_shown_camera
        .import _game,_load,tables_init,_colour_data,_colour_at,_tune,_deep,_tunehi,_deephi
        .import __STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .importzp sp
SCREEN  = $0400
        .zeropage
_ticks: .res 2
_pending: .res 1
_shown_camera: .res 1
cp:     .res 2
sc:     .res 2
co:     .res 2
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
        lda #255
        sta _shown_camera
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
        lda #6
        jsr _colours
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
@w:     inc _ticks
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
_sent:  inc _pending
        rts
_page:  rts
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
; colours of the cells: (count, value) for the screen, then for the panel; after the picture of the new camera is on
_colours:
        sta _shown_camera
@wait:  lda _pending
        bne @wait
        lda _shown_camera
        asl
        tax
        lda _colour_at,x
        sta cp
        lda _colour_at+1,x
        sta cp+1
        lda #<SCREEN
        sta sc
        lda #>SCREEN
        sta sc+1
@l:     ldy #0
        lda (cp),y
        beq @end
        tax
        iny
        lda (cp),y
        ldy #0
@c:     sta (sc),y
        inc sc
        bne @d
        inc sc+1
@d:     dex
        bne @c
        lda cp
        clc
        adc #2
        sta cp
        bcc @l
        inc cp+1
        bne @l
@end:   lda #13                 ; the monster: light green everywhere
        ldx #0
@g:     sta $d800,x
        sta $d900,x
        sta $da00,x
        sta $db00,x
        inx
        bne @g
        rts
; ---- sound: a music box on the first two voices, blows on the third
_music: sta playing
        cmp #0
        bne @e
        sta $d404
        sta $d40b
@e:     rts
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
        lda #10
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
;            swing hit  block step fall growl groan creak
rank:   .byte 1,   3,   3,    0,   4,   2,    2,    4
waves:  .byte $81, $81, $41,  $81, $81, $21,  $21,  $21
adsr:   .byte $46, $08, $07,  $04, $0a, $89,  $68,  $a9
sustain: .byte 0,  0,   0,    0,   0,   0,    0,    0
starthi: .byte $30,$14, $1c,  $05, $0c, $06,  $0a,  $05
startlo: .byte 0,  0,   0,    0,   0,   0,    0,    0
glidehi: .byte 2,  1,   0,    0,   0,   0,    0,    $ff
glidelo: .byte 0,  $40, $40,  $20, $60, $18,  $30,  $e8
length: .byte 10,  12,  8,    4,   24,  26,   18,   45
        .bss
step:   .res 1
beat:   .res 1
playing: .res 1
left:   .res 1
current: .res 1
wave:   .res 1
freq:   .res 2
glide:  .res 2
