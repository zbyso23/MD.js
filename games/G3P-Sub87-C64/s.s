PAGES=195
START=15616
FROM=$0801
ENTRY=$0801
; BOXER LEAGUE for the Commodore 64: looks for the card, moves the packed program to the end of the memory and unpacks it. GPL-3.0-only.
s       = $fb
d       = $fd
r       = $f9
        .segment "ADDR"
        .word $0801
        .segment "STUB"
        .word next,2026
        .byte $9e,"2061",0
next:   .word 0
        lda $de04
        cmp #$50
        bne @no
        lda $de07
        and #2
        bne yes
@no:    ldx #0
@say:   lda nocard,x
        beq @halt
        sta $0400+40*12+5,x
        lda #1
        sta $d800+40*12+5,x
        inx
        bne @say
@halt:  rts
nocard: .byte 20,8,5,32,7,51,16,32,3,1,18,4,32,9,19,32,13,9,19,19,9,14,7,0
yes:   sei
        lda #$7f
        sta $dc0d
        sta $dd0d
        lda #0
        sta $d011
        sta $d020
        lda #$34
        sta $01
        ldx #0
@m:     lda unpack,x
        sta $0100,x
        inx
        cpx #unpack_end-unpack
        bne @m
        ldx #$ff
        txs
        lda #>(packed+PAGES*256-256) ; whole pages, the last first
        sta s+1
        lda #<packed
        sta s
        lda #0
        sta d
        lda #$ff
        sta d+1
        ldx #PAGES
        ldy #0
@c:     lda (s),y
        sta (d),y
        iny
        bne @c
        dec s+1
        dec d+1
        dex
        bne @c
        lda #<START
        sta s
        lda #>START
        sta s+1
        lda #<FROM
        sta d
        lda #>FROM
        sta d+1
        jmp $0100
unpack: .org $0100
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
        jmp ENTRY
        .reloc
unpack_end:
packed:
