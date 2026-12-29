; STINY: the card and multiplication for the 6502 (cc65). GPL-3.0-only. STATUS, DATA come from the machine.
        .include "machine.inc"
        .export _ready,_put,_putw,_putn,_putz,_zopen,_mulhi,_smul7,_send_view,_send_bones,_send_place,_view_x,_view_z,_view_m,_door_turn,tables_init
        .export _view_c,_view_s,_view_r,_view_t,_bones_order,_bones_part,_bones_at,_bones_id
        .exportzp p1,p2,p3,p4
        .import popa,popax
        .importzp ptr1,ptr2,tmp1,tmp2,tmp3,tmp4
        .zeropage
p1:     .res 2
p2:     .res 2
p3:     .res 2
p4:     .res 2
zsrc:   .res 2
zcount: .res 1
zback:  .res 1
zpos:   .res 1
ma:     .res 1
mb:     .res 1
al:     .res 1
ah:     .res 1
bl:     .res 1
bh:     .res 1
r0:     .res 1
r1:     .res 1
r2:     .res 1
_view_c: .res 1
_view_s: .res 1
_view_r: .res 2
_view_t: .res 2
_view_x: .res 2
_view_z: .res 2
_view_m: .res 2
line:   .res 1
_bones_order: .res 2
_bones_part: .res 2
_bones_at: .res 2
_bones_id: .res 1
        .segment "TABLES"
        .align 256
.ifdef MAKE_TABLES
sql:    .res 512
sqh:    .res 512
nql:    .res 512
nqh:    .res 512
.else
sql:    .repeat 512,i
        .byte <((i*i)/4)
        .endrepeat
sqh:    .repeat 512,i
        .byte >((i*i)/4)
        .endrepeat
nql:    .repeat 512,i
        .byte <(((i-255)*(i-255))/4)
        .endrepeat
nqh:    .repeat 512,i
        .byte >(((i-255)*(i-255))/4)
        .endrepeat
.endif
        .code
tables_init:
        lda #>sql
        sta p1+1
        lda #>sqh
        sta p2+1
        lda #>nql
        sta p3+1
        lda #>nqh
        sta p4+1
.ifdef MAKE_TABLES
        ldy #0                  ; squares of i / 4: from one to the next 2 i + 1 quarters
        sty p1
        sty p2
        sty r0                  ; the square, 18 bits
        sty r1
        sty r2
        sty al                  ; i
        sty ah
@sq:    lda r2                  ; / 4
        sta bh
        lda r1
        sta bl
        lda r0
        lsr bh
        ror bl
        ror
        lsr bh
        ror bl
        ror
        sta (p1),y
        lda bl
        sta (p2),y
        lda al                  ; + 2 i + 1
        asl
        sta bl
        lda ah
        rol
        sta bh
        lda bl
        sec
        adc r0
        sta r0
        lda bh
        adc r1
        sta r1
        lda #0
        adc r2
        sta r2
        inc al
        bne @i
        inc ah
@i:     iny
        bne @sq
        inc p1+1
        inc p2+1
        lda ah
        cmp #2
        bne @sq
        ldx #0                  ; nq(i) = sq(|i - 255|)
        ldy #255
@n:     lda sql,y
        sta nql,x
        lda sqh,y
        sta nqh,x
        dey
        inx
        bne @n
@m:     lda sql+1,x
        sta nql+256,x
        lda sqh+1,x
        sta nqh+256,x
        inx
        bne @m
        lda #>sql
        sta p1+1
        lda #>sqh
        sta p2+1
.endif
        rts
_ready: lda STATUS
        bmi dead
        lsr
        bcc _ready
        rts
dead:   inc BORDER              ; the card refused something: a mistake in the program
        jmp dead
_put:   sta DATA
        rts
_putw:  sta DATA
        stx DATA
        rts
_putn:  sta tmp1
        jsr popax
        sta ptr1
        stx ptr1+1
        ldy #0
        ldx tmp1
@l:     lda (ptr1),y
        sta DATA
        iny
        dex
        bne @l
        rts
_zopen: sta zsrc
        stx zsrc+1
        lda #0
        sta zcount
        sta zpos
        rts
_putz:  sta tmp1
        ldy #0
@next:  lda zcount
        bne @byte
        lda (zsrc),y            ; below 128: so many + 1 bytes follow; otherwise a copy of (n & 127) + 2 from a distance
        jsr step
        cmp #128
        bcs @copy
        adc #1
        sta zcount
        sty zback
        bcc @byte
@copy:  and #127
        clc
        adc #2
        sta zcount
        lda (zsrc),y
        jsr step
        sta zback
@byte:  lda zback
        beq @new
        lda zpos
        sec
        sbc zback
        tax
        lda RING,x
        jmp @out
@new:   lda (zsrc),y
        jsr step
@out:   ldx zpos
        sta RING,x
        sta DATA
        inc zpos
        dec zcount
        dec tmp1
        bne @next
        rts
step:   inc zsrc
        bne @s
        inc zsrc+1
@s:     rts
.macro set                      ; the first factor for mul8
        sta p1
        sta p2
        eor #255
        sta p3
        sta p4
.endmacro
.macro mul8                     ; times Y: A high, X low
        sec
        lda (p1),y
        sbc (p3),y
        tax
        lda (p2),y
        sbc (p4),y
.endmacro
_send_place:
        lda #0
        sta line
@l:     lda _view_x
        sta al
        lda _view_x+1
        sta ah
        lda line
        clc
        adc #6                  ; a
        jsr @m
        ldy line
        clc
        adc (_view_m),y
        pha
        iny
        txa
        adc (_view_m),y
        sta (_view_t),y
        dey
        pla
        sta (_view_t),y
        lda _view_z
        sta al
        lda _view_z+1
        sta ah
        lda line
        clc
        adc #12                 ; b
        jsr @m
        ldy line
        clc
        adc (_view_t),y
        sta (_view_t),y
        iny
        txa
        adc (_view_t),y
        sta (_view_t),y
        iny
        sty line
        cpy #6
        bne @l
        rts
@m:     tay
        lda (_view_m),y
        sta bl
        iny
        lda (_view_m),y
        sta bh
        jmp high
_mulhi: sta bl                  ; high half of (unsigned a) x (signed b)
        stx bh
        jsr popax
        sta al
        stx ah
high:   lda al
        set                     ; al
        ldy bl
        mul8
        sta r0
        ldy bh
        mul8
        sta r1
        txa
        clc
        adc r0
        sta r0
        bcc @a
        inc r1
@a:     lda ah
        set
        ldy bl
        mul8
        sta r2
        txa
        clc
        adc r0
        lda r2
        adc r1
        sta r1
        lda #0
        rol
        sta r2
        ldy bh
        mul8
        sta r0
        txa
        clc
        adc r1
        tax
        lda r0
        adc r2
        bit bh
        bpl @p
        sta r2
        txa
        sec
        sbc al
        tax
        lda r2
        sbc ah
@p:     stx r1
        tax
        lda r1
        rts
; a x b / 128, both signed
_smul7: sta mb
        jsr popa
        ldy mb
        jsr smul
        ldx #0
        cmp #0
        bpl @p
        dex
@p:     rts
smul:   sta ma                  ; A x Y / 128
        sty mb
        set
        mul8
        bit ma
        bpl @a
        sec
        sbc mb
@a:     bit mb
        bpl @b
        sec
        sbc ma
@b:     stx r0
        asl r0
        rol
        rts
word:   sta r0                  ; A in 1/128 as a word 8.8
        asl
        sta DATA
        lda #0
        bit r0
        bpl @p
        lda #255
@p:     sta DATA
        rts
_send_view:
        lda #$29
        sta DATA
        lda #24
        sta DATA
        ldy #0
@row:   sty tmp2                ; a line of the camera turned by the fighter
        lda (_view_r),y
        sta tmp3
        ldy _view_c
        jsr smul
        sta tmp4
        ldy tmp2
        iny
        iny
        lda (_view_r),y
        sta tmp1
        ldy _view_s
        jsr smul
        eor #255
        sec
        adc tmp4
        jsr word
        ldy tmp2
        iny
        lda (_view_r),y
        jsr word
        lda tmp3
        ldy _view_s
        jsr smul
        sta tmp4
        lda tmp1
        ldy _view_c
        jsr smul
        clc
        adc tmp4
        jsr word
        ldy #0
        lda (_view_t),y
        sta DATA
        iny
        lda (_view_t),y
        sta DATA
        lda _view_t
        clc
        adc #2
        sta _view_t
        bcc @c
        inc _view_t+1
@c:     lda tmp2
        clc
        adc #3
        tay
        cpy #9
        bne @row
        rts
_send_bones:
        ldy #0
@next:  sty tmp2
        lda (_bones_order),y
        lsr
        lsr
        lsr
        lsr
        jsr bone
        ldy tmp2
        lda (_bones_order),y
        and #15
        cmp #15
        beq @end
        jsr bone
        ldy tmp2
        iny
        bne @next
@end:   rts
bone:   tax
        lda #$26                ; its pose
        sta DATA
        ldy #5
        sty DATA
        lda _bones_id
        sta DATA
        lda by26l,x
        clc
        adc _bones_at
        sta DATA
        lda by26h,x
        adc _bones_at+1
        sta DATA
        ldy #26
        sty DATA
        ldy #0
        sty DATA
        lda #$26                ; its triangles
        sta DATA
        ldy #5
        sty DATA
        lda _bones_id
        clc
        adc #2
        sta DATA
        txa
        asl
        tay
        lda (_bones_part),y
        sta DATA
        sta r0
        iny
        lda (_bones_part),y
        sta DATA
        sta r1
        iny
        lda (_bones_part),y
        sec
        sbc r0
        sta DATA
        iny
        lda (_bones_part),y
        sbc r1
        sta DATA
        rts
by26l:  .byte 0,26,52,78,104,130,156,182,208,234,<260
by26h:  .byte 0,0,0,0,0,0,0,0,0,0,1
; the leaf of the door: turned around the vertical axis by (c, s)
_door_turn:
        sta tmp4
        jsr popa
        sta tmp3
        jsr word
        jsr zero
        lda tmp4
        jsr word
        jsr zero
        jsr zero
        lda #0
        sta DATA
        lda #1
        sta DATA
        jsr zero
        jsr zero
        lda tmp4
        eor #255
        clc
        adc #1
        jsr word
        jsr zero
        lda tmp3
        jsr word
zero:   lda #0
        sta DATA
        sta DATA
        rts
