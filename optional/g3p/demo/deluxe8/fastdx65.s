; SERPENTINE DELUXE: numbers without the stack of C, 6502 (cc65). GPL-3.0-only.
        .include "machine.inc"
        .export _mulx,_smulx,_mqx,_mix9,_sendm,_sendv,_bk,_bn,_bf,_MIX,_O,_carpos,_eyepos,_pb,_pe,_frac,_frat,_frau,_advance,_decode,_runs
        .exportzp _mul_a=al,_smul_a,_mq_v
        .import _AX0,_piece_count,smul,high
        .import _EYE,_F,_V,_X,_WANT,_K,_LAP,_ORDER,_POS
        .importzp _PXL,_PXH,_PYL,_PYH,_PZL,_PZH
        .importzp al,ah,bl,bh,ptr1,tmp1,tmp2,p1,p2,p3,p4
        .zeropage
_smul_a: .res 1
_mq_v:  .res 2
q0:     .res 1
q1:     .res 1
q2:     .res 1
sign:   .res 1
        .code
_mulx:  sta bl                  ; high half of (unsigned _mul_a) x (signed AX)
        stx bh
        jmp high
_smulx: tay                     ; _smul_a x A / 128
        lda _smul_a
        jsr smul
        ldx #0
        cmp #0
        bpl @p
        dex
@p:     rts
; _mq_v x A / 128, a word and a byte, both signed
_mqx:   ldx _mq_v+1
        stx sign
        tax
        bpl @a
        eor #255
        clc
        adc #1
        tax
        lda sign
        eor #255
        sta sign
        txa
@a:     sta p1                  ; |a|
        sta p2
        eor #255
        sta p3
        sta p4
        lda _mq_v+1
        bpl @v
        lda #0
        sec
        sbc _mq_v
        sta _mq_v
        lda #0
        sbc _mq_v+1
        sta _mq_v+1
@v:     ldy _mq_v
        sec
        lda (p1),y
        sbc (p3),y
        sta q0
        lda (p2),y
        sbc (p4),y
        sta q1
        ldy _mq_v+1
        beq @h0
        sec
        lda (p1),y
        sbc (p3),y
        tax
        lda (p2),y
        sbc (p4),y
        sta q2
        txa
        clc
        adc q1
        sta q1
        bcc @s
        inc q2
        bne @s
@h0:    sty q2
@s:     asl q0
        rol q1
        rol q2
        lda sign
        bmi @n
        lda q1
        ldx q2
        rts
@n:     sec
        lda #0
        sbc q1
        tay
        lda #0
        sbc q2
        tax
        tya
        rts
; nine numbers of the axes between the pieces _bk and _bn, the part _bf of 128
_mix9:  lda _AX0
        sta ptr1
        lda _AX0+1
        sta ptr1+1
        ldx #0
@l:     stx tmp1
        ldy _bk
        lda (ptr1),y
        sta tmp2
        ldy _bn
        sec
        lda (ptr1),y
        sbc tmp2
        beq @same
        ldy _bf
        jsr smul
@same:  clc
        adc tmp2
        ldx tmp1
        sta _MIX,x
        lda ptr1
        clc
        adc _piece_count
        sta ptr1
        bcc @c
        inc ptr1+1
@c:     inx
        cpx #9
        bne @l
        rts
.macro twice                    ; A in 1/128 as a word 8.8
        .local m,n
        asl
        sta DATA
        bcs m
        lda #0
        beq n
m:      lda #255
n:      sta DATA
.endmacro
; the matrix of a car: columns are its axes, the last one is its place
_sendm: sta DATA
        lda #24
        sta DATA
        ldx #0
sm1:     lda _MIX,x
        twice
        lda _MIX+3,x
        twice
        lda _MIX+6,x
        twice
        txa
        asl
        tay
        lda _O,y
        sta DATA
        lda _O+1,y
        sta DATA
        inx
        cpx #3
        bne sm1
        rts
; the view: rows are the axes of the eye
_sendv: lda #$29
        sta DATA
        lda #24
        sta DATA
        ldx #0
sv1:     lda _MIX,x
        twice
        lda _MIX+1,x
        twice
        lda _MIX+2,x
        twice
        lda #0
        sta DATA
        sta DATA
        inx
        inx
        inx
        cpx #9
        bne sv1
        rts
; from one piece to another by a part: P[to] - P[from] into bl bh
.macro apart lo,hi,to,from
        ldy to
        lda (lo),y
        ldy from
        sec
        sbc (lo),y
        sta bl
        ldy to
        lda (hi),y
        ldy from
        sbc (hi),y
        sta bh
.endmacro
.macro part f
        lda f
        sta al
        lda f+1
        sta ah
        jsr high
.endmacro
; the place of a car for the card: between its pieces by _frac and _mq_x across
.macro lies lo,hi,n
        apart lo,hi,_bn,_bk
        part _frac
        ldy _bk
        clc
        adc (lo),y
        sta tmp1
        txa
        adc (hi),y
        sta tmp2
        lda tmp1
        sec
        sbc _EYE+n
        sta tmp1
        lda tmp2
        sbc _EYE+n+1
        sta tmp2
        lda side_
        sta _mq_v
        lda side_+1
        sta _mq_v+1
        lda _MIX+n/2
        jsr _mqx
        clc
        adc tmp1
        sta _O+n
        txa
        adc tmp2
        sta _O+n+1
.endmacro
_carpos: sta side_
        stx side_+1
        lies _PXL,_PXH,0
        lies _PYL,_PYH,2
        lies _PZL,_PZH,4
        rts
; the eye goes along a curve over three places
.macro rides lo,hi,n
        apart lo,hi,_pb,_bk
        part _frau
        sta _EYE+n
        stx _EYE+n+1
        apart lo,hi,_pe,_bk
        part _frat
        clc
        adc _EYE+n
        sta _EYE+n
        txa
        adc _EYE+n+1
        tax
        ldy _bk
        lda _EYE+n
        clc
        adc (lo),y
        sta _EYE+n
        txa
        adc (hi),y
        sta _EYE+n+1
.endmacro
_eyepos: rides _PXL,_PXH,0
        rides _PYL,_PYH,2
        rides _PZL,_PZH,4
        rts
; four cars go on, at most 32 across
_advance: ldx #4
@l:     txa
        asl
        tay
        lda _F,y
        clc
        adc _V,y
        sta _F,y
        lda _F+1,y
        adc _V+1,y
        sta _F+1,y
        bcc @x
        inc _K,x
        lda _K,x
        cmp #5                  ; just behind the line
        bne @k
        inc _LAP,x
@k:     cmp _piece_count
        bne @x
        lda #0
        sta _K,x
@x:     sec
        lda _WANT,y
        sbc _X,y
        sta tmp1
        lda _WANT+1,y
        sbc _X+1,y
        bmi @left
        bne @far
        lda tmp1
        cmp #33
        bcc @r
@far:   lda #32
@r:     clc
        adc _X,y
        sta _X,y
        bcc @n
        lda _X+1,y
        adc #0
        sta _X+1,y
        jmp @n
@left:  cmp #255
        bne @fal
        lda tmp1
        cmp #224
        bcs @m
@fal:   lda #224
@m:     clc
        adc _X,y
        sta _X,y
        bcs @n
        lda _X+1,y
        sbc #0
        sta _X+1,y
@n:     dex
        bne @l
        rts
; runs of pieces counted from the piece A: ptr1 is set by _runs; ORDER and POS are written, the number comes back
_decode: sta tmp1
        lda _runs
        sta ptr1
        lda _runs+1
        sta ptr1+1
        ldy #0
        lda (ptr1),y
        sta tmp2
        ldx #0
@run:   iny
        lda (ptr1),y
        clc
        bmi @back
        adc tmp1
        bcs @o
        cmp _piece_count
        bcc @go
@o:     sec
        sbc _piece_count
        jmp @go
@back:  adc tmp1
        bcs @go
        adc _piece_count
@go:    sta q0
        iny
        lda (ptr1),y
        sta q1
        sty q2
@one:   ldy q0
        tya
        sta _ORDER,x
        inx
        txa
        sta _POS,y
        tya
        bne @d
        ldy _piece_count
@d:     dey
        sty q0
        dec q1
        bne @one
        ldy q2
        dec tmp2
        bne @run
        txa
        ldx #0
        rts
        .bss
_runs:  .res 2
_pb:    .res 1
_pe:    .res 1
_frac:  .res 2
_frat:  .res 2
_frau:  .res 2
side_:  .res 2
_bk:    .res 1
_bn:    .res 1
_bf:    .res 1
_MIX:   .res 9
_O:     .res 6
