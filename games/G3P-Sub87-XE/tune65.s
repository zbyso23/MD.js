; music for the 6502: a song is a list of bars (lead, bass, drums), a bar sixteen notes: 0 silence, 127 goes on, 128 and more soft. The machine gives lead, bass, soft, hush1 and beats. GPL-3.0-only.
        .zeropage
sp1:    .res 2
np:     .res 2
        .bss
songl:  .res 1
songh:  .res 1
bars:   .res 1
bar:    .res 1
note:   .res 1
beat:   .res 1
playing: .res 1
        .code
_music: cmp #255
        bne @on
        lda #0
        sta playing
        jmp mute
@on:    tax
        lda #0
        sta playing
        lda _song_lo,x
        sta songl
        lda _song_hi,x
        sta songh
        lda _song_n,x
        sta bars
        lda #0
        sta bar
        sta note
        lda #1
        sta beat
        sta playing
        rts
tune:   lda playing
        bne @go
        rts
@go:    dec beat
        beq @step
        rts
@step:  lda #5
        sta beat
        lda bar                 ; three bytes for a bar
        asl
        clc
        adc bar
        adc songl
        sta sp1
        lda songh
        adc #0
        sta sp1+1
        ldy #0
        jsr pick
        beq @quiet
        cmp #127
        beq @bass
        bcs @soft
        jsr lead
        jmp @bass
@soft:  and #127
        jsr soft
        jmp @bass
@quiet: jsr hush1
@bass:  ldy #1
        jsr pick
        beq @drum
        cmp #127
        beq @drum
        jsr bass
@drum:  ldy #2
        jsr pick
        beq @next
        jsr beats
@next:  inc note
        lda note
        and #15
        sta note
        bne @end
        inc bar
        lda bar
        cmp bars
        bcc @end
        lda #0
        sta bar
@end:   rts
pick:   lda (sp1),y             ; a bar times 16
        sta np
        lda #0
        sta np+1
        .repeat 4
        asl np
        rol np+1
        .endrepeat
        lda np
        clc
        adc #<_bars_
        sta np
        lda np+1
        adc #>_bars_
        sta np+1
        ldy note
        lda (np),y
        rts
