; SERPENTINA for the Atari XL and XE: start, interrupts, colours, stick, sound; made after ../stiny8/xe.s. GPL-3.0-only.
        .include "machine.inc"
        .export _sent,_stick,_effect,_music,_theme,_engine,_ticks,_pending
        .import _game,tables_init,_theme_back,_theme_sky,_theme_ground,_tune,_deep,__STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .importzp sp
        .zeropage
_ticks: .res 2
_pending: .res 1
cp:     .res 2
qh:     .res 1
qt:     .res 1
want:   .res 1
        .segment "STARTUP"
        sei
        lda #0
        sta $d40e
        sta $d400
        sta $022f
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
        sta _ticks
        sta _ticks+1
        sta _pending
        sta qh
        sta qt
        sta want
        jsr tables_init
        ldx #8
        lda #0
@q:     sta $d200,x
        dex
        bpl @q
        lda #3
        sta $d20f
        lda #1
        sta beat
        lda #32                 ; the card answers at $A000
        sta CONTROL
        lda $d013               ; and the system has to know about it
        sta $03fa
        lda #<dlist
        sta $d402
        sta $0230
        lda #>dlist
        sta $d403
        sta $0231
        lda #0
        sta $d01a
        sta $02c8
        jsr rows
        lda #<dli
        sta $0200
        lda #>dli
        sta $0201
        lda #<vbi
        sta $0222
        lda #>vbi
        sta $0223
        lda #1
        sta line
@v:     lda $d40b
        bne @v
        lda #$22
        sta $d400
        sta $022f
        lda #$c0
        sta $d40e
        cli
        jmp _game
        .code
dli:    pha
        txa
        pha
        ldx line
        lda pal,x
        sta $d40a
        sta $d016
        inc line
        pla
        tax
        pla
        rti
vbi:    lda STATUS              ; the system has already saved the registers
        and #8
        beq @w
        lda #4                  ; the other bank into the window
        sta CONTROL
        dec _pending
        ldx qt                  ; the horizon of the picture that has just come
        lda queue,x
        sta want
        inx
        txa
        and #3
        sta qt
        jsr rows
@w:     lda back
        sta $d01a
        lda pal
        sta $d016
        lda #$0e
        sta $d017
        lda #$36
        sta $d018
        lda #1
        sta line
        lda #0
        sta $4d                 ; no attract mode
        inc _ticks
        bne @t
        inc _ticks+1
@t:     jsr play
        jmp $e462
rows:   ldx #0                  ; sky, ground, letters of the panel
        lda sky
@s:     cpx want
        bcs @g
        sta pal,x
        inx
        bne @s
@g:     lda ground
@h:     sta pal,x
        inx
        cpx #20
        bcc @h
        lda #$1c
@p:     sta pal,x
        inx
        cpx #24
        bcc @p
        rts
_sent:  ldx qh
        sta queue,x
        inx
        txa
        and #3
        sta qh
        inc _pending
        rts
_theme: tax
@wait:  lda _pending
        bne @wait
        sei
        lda _theme_back,x
        sta back
        sta $02c8
        lda _theme_sky,x
        sta sky
        lda _theme_ground,x
        sta ground
        jsr rows
        cli
        rts
_stick: tax
        bne @two
        lda $d300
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
@two:   lda $d300
        eor #$f0
        lsr
        lsr
        lsr
        lsr
        ldx $d011
        bne @m
        ora #$10
@m:     ldx #0
        rts
; ---- sound: a music box on two voices, blows on the third and fourth
_music: sta playing
        cmp #0
        bne @e
        sta vol
        sta vol+1
@e:     rts
_engine: sta motor
        rts
play:   ldx #0                  ; the engine on the fourth voice
        lda motor
        beq @engine
        eor #255
        sec
        sbc #90
        sta $d206
        ldx #$c4
@engine: stx $d207
        lda left
        beq @quiet
        dec left
        lda pitch
        clc
        adc slide
        sta pitch
        sta $d204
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
        sta $d205
        jmp @m
@quiet: sta $d205
@m:     lda _ticks
        and #7
        bne @o
        lda vol
        beq @1
        dec vol
@1:     lda vol+1
        beq @o
        dec vol+1
@o:     lda vol
        ora #$a0
        sta $d201
        lda vol+1
        ora #$a0
        sta $d203
        lda playing
        beq @end
        dec beat
        bne @end
        lda #7
        sta beat
        ldx step
        lda _tune,x
        beq @rest
        sta $d200
        lda #7
        sta vol
@rest:  txa
        and #7
        bne @no
        txa
        lsr
        lsr
        lsr
        tay
        lda _deep,y
        sta $d202
        lda #6
        sta vol+1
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
@go:    sei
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
        cli
@out:   rts
;            low  high crash bump gravel tyres
rank:   .byte 2,   2,   4,    3,   0,   1
kinds:  .byte $a0, $a0, $80,  $80, $80, $80
pitches: .byte 72, 35,  12,   24,  60,  4
slides: .byte 0,   0,   3,    4,   3,   0
louds:  .byte $a0, $a0, $f0,  $c0, $50, $50
fades:  .byte 9,   6,   6,    18,  14,  6
length: .byte 14,  26,  38,   10,  5,   12
        .rodata
        .align 1024
dlist:  .byte $70,$70,$70,$4e,$00,$a0
        .repeat 99,i
        .byte $0e|(((i+1).mod 8=7)*128)
        .endrepeat
        .byte $4e,$00,$b0
        .repeat 91,i
        .byte $0e|((((i+101).mod 8=7)*128)*(i+101<191))
        .endrepeat
        .byte $41
        .word dlist
        .bss
pal:    .res 24
motor:  .res 1
sky:    .res 1
ground: .res 1
back:   .res 1
queue:  .res 4
line:   .res 1
step:   .res 1
beat:   .res 1
playing: .res 1
vol:    .res 2
left:   .res 1
current: .res 1
kind:   .res 1
pitch:  .res 1
slide:  .res 1
loud:   .res 1
fade:   .res 1
