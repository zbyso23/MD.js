        .include "machine.inc"
        .import _load,tables_init,__STACKTOP__
        .importzp sp
        .segment "STARTUP"
        lda #<__STACKTOP__
        sta sp
        lda #>__STACKTOP__
        sta sp+1
        jsr tables_init
        lda #1
        sta CONTROL
        lda #5
        sta $de03
        lda #$88
        sta CONTROL
        jsr _load
        ldx #0                  ; the second program is unpacked by a routine in the page of the stack
@m:     lda unpack2,x
        sta $0100,x
        inx
        cpx #unpack2_end-unpack2
        bne @m
        ldx #$ff
        txs
        lda #$34
        sta $01
        lda #<SECOND
        sta $fb
        lda #>SECOND
        sta $fc
        lda #$00
        sta $fd
        lda #$08
        sta $fe
        ldy #0
        jmp $0100
s = $fb
d = $fd
r = $f9
unpack2: .org $0100
next1:  jsr get
        tax
        beq done
        bmi copy
lit:    jsr get
        jsr store
        dex
        bne lit
        beq next1
copy:   and #63
        clc
        adc #2
        sta count+1
        jsr get
        eor #255                ; r = d - distance
        sec
        adc d
        sta r
        php
        lda #0
        cpx #192
        bcc near
        jsr get
near:   eor #255
        plp
        adc d+1
        sta r+1
count:  ldx #0
again:  lda (r),y
        inc r
        bne k1
        inc r+1
k1:     jsr store
        dex
        bne again
        beq next1
get:    lda (s),y
        inc s
        bne k2
        inc s+1
k2:     rts
store:  sta (d),y
        inc d
        bne k3
        inc d+1
k3:     rts
done:   lda #$35
        sta $01
        jmp $4000
        .reloc
unpack2_end:
