; SERPENTINE DELUXE: the pieces of the track for the card, 6502 (cc65). GPL-3.0-only.
        .include "machine.inc"
        .export _pieces
        .exportzp _PXL,_PXH,_PYL,_PYH,_PZL,_PZH
        .import _EYE,_ORDER,_order_i,_ATL,_ATH
        .importzp tmp1
        .zeropage
_PXL:   .res 2
_PXH:   .res 2
_PYL:   .res 2
_PYH:   .res 2
_PZL:   .res 2
_PZH:   .res 2
.macro moved lo,hi,n
        sec
        lda (lo),y
        sbc _EYE+n
        sta DATA
        lda (hi),y
        sbc _EYE+n+1
        sta DATA
.endmacro
        .code
; SET_MATRIX that only moves, and CALL of the triangles
_pieces: sta tmp1
        ora #0
        bne @l
        rts
@l:     lda STATUS
        bmi @l
        lsr
        bcc @l
        ldx _order_i
        ldy _ORDER,x
        inc _order_i
        lda #$23
        sta DATA
        lda #24
        sta DATA
        ldx #0
        lda #1
        stx DATA
        sta DATA
        stx DATA
        stx DATA
        stx DATA
        stx DATA
        moved _PXL,_PXH,0
        lda #1
        stx DATA
        stx DATA
        stx DATA
        sta DATA
        stx DATA
        stx DATA
        moved _PYL,_PYH,2
        lda #1
        stx DATA
        stx DATA
        stx DATA
        stx DATA
        stx DATA
        sta DATA
        moved _PZL,_PZH,4
        lda _ATL+1,y            ; an empty piece has nothing to call
        cmp _ATL,y
        bne @some
        lda _ATH+1,y
        cmp _ATH,y
        beq @next
@some:  lda #$26
        sta DATA
        lda #5
        sta DATA
        lda #1
        sta DATA
        lda _ATL,y
        sta DATA
        lda _ATH,y
        sta DATA
        sec
        lda _ATL+1,y
        sbc _ATL,y
        sta DATA
        lda _ATH+1,y
        sbc _ATH,y
        sta DATA
@next:  dec tmp1
        beq @end
        jmp @l
@end:   rts
