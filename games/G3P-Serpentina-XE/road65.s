; SERPENTINA: views and stored models for the card, 6502 (cc65). GPL-3.0-only.
        .include "machine.inc"
        .export _place,_mesh,_chain,_advance,_scale,_part,_strip
        .importzp p1,p2,p3,p4
        .import _head,_next,_strip_i,_strip_p,_bump,_yaw,_D,_paints,_things
        .import _P0,_P1,_P2,_LAP,_V0,_V1,_S0,_S1,_T0,_T1,_chain_p,_chain_pitch,_curve,_slope
        .importzp ptr1,ptr2,tmp1,tmp2,tmp3,tmp4
        .import _PX,_KX,_PY,_KY,_PZ,_mesh_lo,_mesh_hi,_size_lo,_size_hi
.macro byte v
        lda #v
        sta DATA
.endmacro
.macro word table
        lda table,y
        sta DATA
        lda table+1,y
        sta DATA
.endmacro
        .code
_place: asl
        tay
        byte $29
        byte 24
        ldx #0
        stx DATA                ; 256 0 KX PX
        lda #1
        sta DATA
        stx DATA
        stx DATA
        word _KX
        word _PX
        stx DATA                ; 0 256 KY PY
        stx DATA
        stx DATA
        lda #1
        sta DATA
        word _KY
        word _PY
        stx DATA                ; 0 0 256 PZ
        stx DATA
        stx DATA
        stx DATA
        stx DATA
        lda #1
        sta DATA
        word _PZ
        rts
_mesh:  tay
        byte $26
        byte 5
        byte 1
        lda _mesh_lo,y
        sta DATA
        lda _mesh_hi,y
        sta DATA
        lda _size_lo,y
        sta DATA
        lda _size_hi,y
        sta DATA
        rts
; every piece leans on the one before: x += 6 kx, y += 6 ky, z += 6 m, kx += curve, ky = slope - pitch
.macro lean to,k
        lda k,x                 ; 2 k
        asl
        sta tmp1
        lda k+1,x
        rol
        sta tmp2
        lda to,x
        clc
        adc tmp1
        sta tmp3
        lda to+1,x
        adc tmp2
        sta tmp4
        asl tmp1                ; 4 k
        rol tmp2
        lda tmp3
        clc
        adc tmp1
        sta to+2,x
        lda tmp4
        adc tmp2
        sta to+3,x
.endmacro
_chain: lda _curve
        sta ptr1
        lda _curve+1
        sta ptr1+1
        lda _slope
        sta ptr2
        lda _slope+1
        sta ptr2+1
        ldx #0
        ldy _chain_p
@l:     lean _PX,_KX
        lean _PY,_KY
        lda _PZ,x
        sta _PZ+2,x
        lda _PZ+1,x
        clc
        adc #6
        sta _PZ+3,x
        lda (ptr1),y
        php
        clc
        adc _KX,x
        sta _KX+2,x
        lda _KX+1,x
        adc #0
        plp
        bpl @p
        sec
        sbc #1
@p:     sta _KX+3,x
        iny
        cpy #240
        bne @w
        ldy #0
@w:     lda (ptr2),y
        php
        sec
        sbc _chain_pitch
        sta _KY+2,x
        lda #0
        sbc _chain_pitch+1
        plp
        bpl @q
        sec
        sbc #1
@q:     sta _KY+3,x
        inx
        inx
        cpx #38
        beq @end
        jmp @l
@end:   rts
_advance: sta tmp1
        ldx #11
@l:     lda _P0,x
        clc
        adc _V0,x
        sta _P0,x
        lda _P1,x
        adc _V1,x
        sta _P1,x
        bcc @s
        inc _P2,x
        lda _P2,x
        cmp #240
        bcc @s
        lda #0
        sta _P2,x
        inc _LAP,x
@s:     cpx tmp1
        bcs @n
        lda _T0,x               ; at most 24 parts across
        sec
        sbc _S0,x
        sta tmp2
        lda _T1,x
        sbc _S1,x
        beq @up
        cmp #$ff
        beq @down
        tay
        bmi @left
@right: lda #24
        bne @plus
@up:    lda tmp2
        cmp #24
        bcs @right
@plus:  clc
        adc _S0,x
        sta _S0,x
        bcc @n
        inc _S1,x
        bcs @n
@down:  lda tmp2
        cmp #$e8
        bcs @minus
@left:  lda #$e8
@minus: clc
        adc _S0,x
        sta _S0,x
        bcs @n
        dec _S1,x
@n:     dex
        bpl @l
        rts
_scale: stx tmp2                ; v * part / 256: 24 bits, the lowest away
        tay
        lda _part
        sta p1
        sta p2
        eor #255
        sta p3
        sta p4
        lda (p2),y
        sta tmp1
        sec
        lda (p1),y
        sbc (p3),y
        lda tmp1
        sbc (p4),y
        sta tmp1
        ldy tmp2
        sec
        lda (p1),y
        sbc (p3),y
        tax
        lda (p2),y
        sbc (p4),y
        bit tmp2
        bpl @a
        sec
        sbc _part
@a:     tay
        txa
        clc
        adc tmp1
        bcc @b
        iny
@b:     pha
        tya
        tax
        pla
        rts
.macro wait
        .local @w
@w:     lda STATUS
        bmi @w
        lsr
        bcc @w
.endmacro
_strip: lda _things
        sta ptr1
        lda _things+1
        sta ptr1+1
@l:     wait
        lda _strip_i
        jsr _place
        lda _strip_p            ; 1: the line, otherwise two shades by pairs
        cmp #1
        bne @s
        lda #2
        bne @r
@s:     lsr
        and #1
@r:     jsr _mesh
        ldy _strip_p
        lda _strip_i
        beq @c
        lda (ptr1),y
        beq @c
        clc
        adc #7
        jsr _mesh
@c:     ldy _strip_p
        bne @p
        ldy #240
@p:     dey
        sty _strip_p
        ldx _strip_i
        dec _strip_i
        lda _head,x
        bpl cars
        lda _strip_i
        bpl @l
        rts
.macro across to                ; between the starts of two pieces
        lda to+2,x
        sec
        sbc to,x
        pha
        lda to+3,x
        sbc to+1,x
        tax
        pla
        jsr _scale
        sta tmp3
        stx tmp4
        lda piece
        tax
        lda tmp3
        clc
        adc to,x
        sta to+40
        lda tmp4
        adc to+1,x
        sta to+41
.endmacro
cars:   sta car
        asl
        tay
        lda _D,y
        sta _part
        lda _D+1,y
        asl
        sta piece
        tax
        across _PX
        ldy car
        lda _PX+40
        clc
        adc _S0,y
        sta _PX+40
        lda _PX+41
        adc _S1,y
        sta _PX+41
        across _PY
        lda _KX,x
        sta _KX+40
        lda _KX+1,x
        sta _KX+41
        lda _KY,x
        sta _KY+40
        lda _KY+1,x
        sta _KY+41
        lda #0                  ; six times
        sta tmp4
        lda _part
        asl
        rol tmp4
        adc _part
        bcc @a
        inc tmp4
@a:     asl
        rol tmp4
        clc
        adc _PZ,x
        sta _PZ+40
        lda tmp4
        adc _PZ+1,x
        sta _PZ+41
        lda car
        cmp #11
        bne @o
        lda _KX+40              ; the player leans into his turn and shakes on the grass
        clc
        adc _yaw
        sta _KX+40
        lda _KX+41
        adc _yaw+1
        sta _KX+41
        lda _PY+40
        sec
        sbc _bump
        sta _PY+40
        bcs @o
        dec _PY+41
@o:     wait
        lda #20
        jsr _place
        ldy car
        lda _paints,y
        jsr _mesh
        lda #7
        jsr _mesh
        ldy car
        lda _next,y
        bmi @e
        jmp cars
@e:     rts
        .bss
car:    .res 1
piece:  .res 1
_part:  .res 1
