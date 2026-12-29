; BOXER LEAGUE, from ../stiny8 for the Atari XL and XE: start, interrupts, colours, sticks, sound. GPL-3.0-only.
        .include "machine.inc"
        .export _sent,_stick,_effect,_music,_colours,_page,_ticks,_pending,_shown_camera,_glow
        .exportzp _ink2,_ink3
        .import _game,tables_init,_tune,_deep,__STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .importzp sp
        .zeropage
_ticks: .res 2
_pending: .res 1
_shown_camera: .res 1
_glow:  .res 1
_ink2:  .res 1
_ink3:  .res 1
cp:     .res 2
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
        lda #$9a
        sta $d017
        lda #$ca
        sta $d018
        lda #6
        jsr _colours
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
vbi:    lda _glow               ; a camera flashes
        beq @dark
        lda #6
@dark:  sta $d01a
        lda STATUS              ; the system has already saved the registers
        and #8
        beq @w
        lda #4                  ; the other bank into the window
        sta CONTROL
        dec _pending
@w:     lda newpal              ; colours of the new camera come with its picture
        beq @same
        lda _pending
        bne @same
        sta newpal
        ldx #23
@c:     lda pal2,x
        sta pal,x
        dex
        bpl @c
@same:  lda pal
        sta $d016
        lda pal2+24
        sta $d017
        lda pal2+25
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
_sent:  inc _pending
_page:  rts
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
_colours:                       ; white, warmer in the hall, and the colours of the two boxers
        ldx #23
@l:     lda white,x
        sta pal2,x
        dex
        bpl @l
@w:     lda _pending
        bne @w
        lda _ink2
        sta pal2+24
        lda _ink3
        sta pal2+25
        lda #1
        sta newpal
        rts
white:  .byte 14,14,12,12,12,12,12,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14
; ---- sound: a music box on two voices, blows on the third and fourth
_music: sta playing
        cmp #0
        bne @e
        sta vol
        sta vol+1
@e:     rts
play:   lda left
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
        lda #10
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
; 0 miss 1 light 2 heavy 3 block 4 fall 5 bell 6 tick 7 cheer
rank:   .byte 1,   2,   4,    2,   5,   6,    0,    4
kinds:  .byte $80, $80, $80,  $c0, $80, $a0,  $a0,  $80
pitches: .byte 8,  14,  34,   90,  40,  30,   60,   9
slides: .byte 1,   4,   5,    6,   3,   0,    0,    0
louds:  .byte $60, $b0, $f0,  $a0, $f0, $e0,  $60,  $70
fades:  .byte 7,   20,  16,   20,  7,   4,    30,   1
length: .byte 9,   8,   14,   7,   32,  52,   3,    100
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
pal2:   .res 26
newpal: .res 1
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
