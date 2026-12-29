; BOXER LEAGUE, from ../stiny8 for the Commodore 64: start, interrupt, picture, sticks, sound. GPL-3.0-only.
        .include "machine.inc"
        .export _sent,_stick,_effect,_music,_colours,_page,_ticks,_pending,_shown_camera,_glow
        .exportzp _ink2,_ink3
        .import _game,_load,tables_init,_tune,_deep,_tunehi,_deephi
        .import __STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .importzp sp
SCREEN  = $0400
        .zeropage
_ticks: .res 2
_pending: .res 1
_shown_camera: .res 1
_glow:  .res 1
_ink2:  .res 1
_ink3:  .res 1
cp:     .res 2
sc:     .res 2
co:     .res 2
        .segment "STARTUP"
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
        lda _glow
        beq @dark
        lda #12
@dark:  sta $d021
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
; white and the colours of the two boxers, after the last picture is on
_colours:
        lda _pending
        bne _colours
        lda _ink2
        ora #$10
        ldx #0
@s:     sta SCREEN,x
        sta SCREEN+$100,x
        sta SCREEN+$200,x
        sta SCREEN+$300,x
        inx
        bne @s
        lda _ink3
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
; 0 miss 1 light 2 heavy 3 block 4 fall 5 bell 6 tick 7 cheer
rank:   .byte 1,   2,   4,    2,   5,   6,    0,    4
waves:  .byte $81, $81, $81,  $41, $81, $11,  $41,  $81
adsr:   .byte $25, $07, $09,  $06, $0b, $0b,  $04,  $8c
sustain: .byte 0,  0,   0,    0,   0,   0,    0,    $a9
starthi: .byte $30,$22, $16,  $12, $10, $4a,  $20,  $1c
startlo: .byte 0,  0,   0,    0,   0,   0,    0,    0
glidehi: .byte 2,  3,   1,    1,   0,   0,    0,    0
glidelo: .byte 0,  $80, $80,  $40, $68, 0,    0,    $08
length: .byte 9,   8,   13,   7,   30,  48,   3,    90
        .bss
step:   .res 1
beat:   .res 1
playing: .res 1
left:   .res 1
current: .res 1
wave:   .res 1
freq:   .res 2
glide:  .res 2
