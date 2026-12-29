        .segment "STARTUP"
move:   sei
        lda $d40e
        pha
        lda #0
        sta $d40e
        lda $d301
        pha
        and #$fe
        sta $d301
        lda #<$2100
        sta $80
        lda #>$2100
        sta $81
        lda #<$c000
        sta $82
        lda #>$c000
        sta $83
        ldy #0
@l:     lda ($80),y
        sta ($82),y
        iny
        bne @l
        inc $81
        inc $83
        lda $83
        cmp #$d0
        bne @n
        lda #$d8
        sta $83
@n:     lda $83
        bne @l
        pla
        sta $d301
        lda #$40
        sta $d40e
        pla
        cli
        rts
