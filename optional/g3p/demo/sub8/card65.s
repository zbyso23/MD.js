; RACE SUB-87 for 8 bits: what the 6502 does in every picture, added to the card routines of ../stiny8/fast65.s. GPL-3.0-only.
        .include "ids.inc"
        .export _spr,_model,_fly,_rock_row,_rock4
        .exportzp _at_x,_at_y,_pose_,_rock_at_
        .import _spx,_spy,_spw,_sph,_mol,_moh,_mnl,_mnh
        .import _K,_X,_XF,_Y,_YF,_VX,_VXF,_VY,_VYF
        .zeropage
_at_x:  .res 2
_at_y:  .res 1
_pose_: .res 1
_rock_at_: .res 2
_rock4: .res 4
        .exportzp _rock4
        .code
.macro out v
        lda v
        sta DATA
.endmacro
_spr:   tax
@r:     lda STATUS
        bmi @r
        lsr
        bcc @r
        out #11
        out #14
        out #A_SHEET
        lda _spw,x
        lsr
        sta tmp1
        lda _at_x
        sec
        sbc tmp1
        sta DATA
        lda _at_x+1
        sbc #0
        sta DATA
        lda _sph,x
        lsr
        sta tmp1
        lda _at_y
        sec
        sbc tmp1
        sta DATA
        lda #0
        sbc #0
        sta DATA
        ldy #0
        lda _spw,x
        sta DATA
        sty DATA
        lda _sph,x
        sta DATA
        sty DATA
        lda _spx,x
        sta DATA
        sty DATA
        lda _spy,x
        sta DATA
        sty DATA
        lda #4
        sta DATA
        rts

.macro times32 at,high,middle        ; (at - middle) * 32 as a word
        lda at
        sec
        sbc #middle
        sta tmp1
        lda high
        sbc #0
        sta tmp2
        lda tmp1
        lsr tmp2                ; * 256 / 8
        ror
        ror tmp3
        lsr tmp2
        ror
        ror tmp3
        lsr tmp2
        ror
        ror tmp3
        tay
        lda tmp3
        and #$e0
        sta DATA
        sty DATA
.endmacro
_model: tax
@r:     lda STATUS
        bmi @r
        lsr
        bcc @r
        out #$29
        out #24
        ldy #0
        lda #128                ; a unit is four points wide
        sta DATA
        sty DATA
        sty DATA
        sty DATA
        sty DATA
        sty DATA
        times32 _at_x,_at_x+1,80
        ldy #0
        sty DATA
        sty DATA
        sty DATA                ; and eight lines high
        lda #1
        sta DATA
        sty DATA
        sty DATA
        times32 _at_y,#0,88
        ldy #0
        sty DATA
        sty DATA
        sty DATA
        sty DATA
        sty DATA
        lda #1
        sta DATA
        sty DATA
        lda #32
        sta DATA
        out #$26
        out #5
        out #A_POSE
        lda _pose_              ; * 26
        sta tmp1
        sty tmp2
        asl
        rol tmp2
        clc
        adc _pose_
        sta tmp1
        bcc @a
        inc tmp2
@a:     asl tmp1                ; * 3 * 4 + 1 = 13, twice
        rol tmp2
        asl tmp1
        rol tmp2
        lda tmp1
        clc
        adc _pose_
        sta tmp1
        bcc @b
        inc tmp2
@b:     asl tmp1
        rol tmp2
        lda tmp1
        sta DATA
        lda tmp2
        sta DATA
        out #26
        sty DATA
        out #$26
        out #5
        out #A_MODEL
        lda _mol,x
        sta DATA
        lda _moh,x
        sta DATA
        lda _mnl,x
        sta DATA
        lda _mnh,x
        sta DATA
        rts
_rock_row:
@r:     lda STATUS
        bmi @r
        lsr
        bcc @r
        out #8
        out #7
        out #A_RING
        out _rock_at_
        out _rock_at_+1
        out _rock4
        out _rock4+1
        out _rock4+2
        out _rock4+3
        rts
_fly:   ldx #43
@l:     lda _K,x
        beq @n
        lda _XF,x
        clc
        adc _VXF,x
        sta _XF,x
        lda _X,x
        adc _VX,x
        sta _X,x
        cmp #251
        bcs @gone
        lda _YF,x
        clc
        adc _VYF,x
        sta _YF,x
        lda _Y,x
        adc _VY,x
        sta _Y,x
        cmp #190
        bcc @n
        cmp #226
        bcs @n
@gone:  lda #0
        sta _K,x
@n:     dex
        bpl @l
        rts
; ---- small questions that are asked all the time
        .exportzp _da,_ex,_ey,_ew,_eh,_ej,_rs_,_camp,_rw,_rh,_ts_
        .export _dist_,_rock_,_hit_foe,_rect_,_glyph
        .import _top_,_bot_,_cell_,_WID,_HIG
        .zeropage
_da:    .res 1
_ex:    .res 1
_ey:    .res 1
_ew:    .res 1
_eh:    .res 1
_ej:    .res 1
_rs_:   .res 1
_camp:  .res 1
_rw:    .res 2
_rh:    .res 1
_ts_:   .res 1
        .code
_dist_: sec
        sbc _da
        bcs @p
        eor #255
        adc #1
@p:     ldx #0
        rts
_rock_: sta tmp1                ; da: x, A: y. Is there rock?
        lda _da
        sec
        sbc #32
        bcc @no
        cmp #160
        bcs @no
        adc _camp
        lsr
        lsr
        lsr
        clc
        adc _rs_
        cmp #22
        bcc @s
        sbc #22
@s:     tay
        lda tmp1
        cmp #176
        bcs @yes
        cmp _top_,y
        bcc @yes
        cmp _bot_,y
        bcs @yes
        and #$f8                ; cells: 32 for a row of eight lines
        sta tmp1
        lda #0
        asl tmp1
        rol
        asl tmp1
        rol
        clc
        adc #>_cell_
        sta ptr1+1
        tya
        ora tmp1
        clc
        adc #<_cell_
        sta ptr1
        bcc @c
        inc ptr1+1
@c:     ldy #0
        lda (ptr1),y
        and #3
        ldx #0
        rts
@yes:   lda #1
        ldx #0
        rts
@no:    lda #0
        tax
        rts
; the first enemy from ej on that is nearer to (ex, ey) than its size and ew, eh; 255 none
_hit_foe: ldx _ej
@l:     ldy _K,x
        beq @n
        cpy #11
        bcs @n
        lda _X,x
        sec
        sbc _ex
        bcs @x
        eor #255
        adc #1
@x:     sec
        sbc _ew
        bcc @in
        cmp _WID,y
        bcs @n
@in:    lda _Y,x
        cpy #9                  ; a tower is high
        bne @t
        clc
        adc #10
@t:     sec
        sbc _ey
        bcs @y
        eor #255
        adc #1
@y:     sec
        sbc _eh
        bcc @yes
        cmp _HIG,y
        bcc @yes
@n:     inx
        cpx #10
        bne @l
        ldx #255
@yes:   txa
        ldx #0
        rts
_rect_: tax                     ; rw is signed, rh is not
        lda _rw+1
        bmi @e
        ora _rw
        beq @e
        lda _rh
        beq @e
@r:     lda STATUS
        bmi @r
        lsr
        bcc @r
        out #3
        out #9
        out _at_x
        out _at_x+1
        ldy #0
        out _at_y
        sty DATA
        out _rw
        out _rw+1
        out _rh
        sty DATA
        txa
        ora #128
        sta DATA
@e:     rts
; a letter at (at_x, at_y) from the font ts
_glyph: sec
        sbc #32
        sta tmp1
@r:     lda STATUS
        bmi @r
        lsr
        bcc @r
        out #11
        out #14
        out _ts_
        out _at_x
        out _at_x+1
        ldy #0
        out _at_y
        sty DATA
        out #6
        sty DATA
        out #8
        sty DATA
        sty tmp2
        lda tmp1                ; * 6
        asl
        rol tmp2
        clc
        adc tmp1
        bcc @a
        inc tmp2
@a:     asl
        rol tmp2
        sta DATA
        out tmp2
        sty DATA
        sty DATA
        out #4
        rts
; four bytes of a line of rock: ey the line, rt the tile. Above t4 is the ceiling, below b4 the bottom
        .exportzp _rt
        .export _rock_fill
        .import _t4,_b4
        .zeropage
_rt:    .res 2
        .code
_rock_fill:
        ldy #3
@l:     lda _ey
        cmp _t4,y
        bcs @a
        adc #1
        cmp _t4,y
        bcc @tile
        lda #$22
        bne @s
@a:     sbc _b4,y
        bcc @no
        beq @high
        cmp #1
        beq @second
@tile:  lda (_rt),y
@s:     sta _rock4,y
        dey
        bpl @l
        rts
@no:    lda #$44
        bne @s
@high:  lda #$11
        bne @s
@second: lda #$33
        bne @s
; da * A / 128 with signs; the last ball or ring nearer to (ex, ey) than ew, eh
        .export _smulx,_near_ball
        .import _ox,_oy
_smulx: tay
        lda _da
        jsr smul
        ldx #0
        cmp #0
        bpl @p
        dex
@p:     rts
_near_ball: tay
@l:     dey
        bmi @no
        lda _ox,y
        sec
        sbc _ex
        bcs @x
        eor #255
        adc #1
@x:     cmp _ew
        bcs @l
        lda _oy,y
        sec
        sbc _ey
        bcs @y
        eor #255
        adc #1
@y:     cmp _eh
        bcs @l
        tya
        ldx #0
        rts
@no:    lda #255
        ldx #0
        rts
; eight lines of rock at once, without boxes: ey the first line, rt its tile, rock_at_ its place in the ring
        .export _rock_band
_rock_band:
        ldx #8
@row:   lda STATUS
        bmi @row
        lsr
        bcc @row
        out #8
        out #7
        out #A_RING
        out _rock_at_
        out _rock_at_+1
        ldy #0
@l:     lda _ey
        cmp _t4,y
        bcs @a
        adc #1
        cmp _t4,y
        bcc @tile
        lda #$22
        bne @s
@a:     sbc _b4,y
        bcc @no
        beq @high
        cmp #1
        beq @second
@tile:  lda (_rt),y
@s:     sta DATA
        iny
        cpy #4
        bne @l
        lda _rt
        clc
        adc #16
        sta _rt
        bcc @c
        inc _rt+1
        clc
@c:     lda _rock_at_
        adc #88
        sta _rock_at_
        bcc @d
        inc _rock_at_+1
@d:     inc _ey
        dex
        bne @row
        rts
@no:    lda #$44
        bne @s
@high:  lda #$11
        bne @s
@second: lda #$33
        bne @s
