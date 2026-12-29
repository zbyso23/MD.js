; RACE SUB-87 for the Atari XL and XE: the first part, called while the program loads. GPL-3.0-only.
        .include "machine.inc"
        .import _load,tables_init,__STACKTOP__,__BSS_RUN__,__BSS_SIZE__
        .importzp sp
        .segment "STARTUP"
        lda $d504
        cmp #$50
        bne no
        lda $d507
        and #2
        bne yes
no:     ldy #0                  ; screen of the system
@say:   lda nocard,y
        cmp #255
        beq *
        sta ($58),y
        iny
        bne @say
nocard: .byte 52,40,41,51,0,39,33,45,37,0,46,37,37,36,51,0,52,40,37,0,39,19,48,0,54,17,255
yes:    lda sp
        pha
        lda sp+1
        pha
        lda #<__STACKTOP__
        sta sp
        lda #>__STACKTOP__
        sta sp+1
        jsr tables_init
        lda #1
        sta CONTROL
        lda #4
        sta $d503
        lda #8
        sta CONTROL
        jsr _load
        pla
        sta sp+1
        pla
        sta sp
        rts
