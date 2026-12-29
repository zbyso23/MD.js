SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
DATA_ = 0x7f
A_SHEET=1
A_MODEL=2
A_POSE=3
A_RING=4
DATA = 0x7f
; RACE SUB-87: what the Z80 does in every picture, added to the card routines of ../stiny8/fastz80.s. GPL-3.0-only.
        .globl _spr,_model,_fly,_rock_row,_rock4,_at_x,_at_y,_pose_,_rock_at_
        .globl _spx,_spy,_spw,_sph,_mol,_moh,_mnl,_mnh,_K,_X,_XF,_Y,_YF,_VX,_VXF,_VY,_VYF
        .area _DATA
_at_x:  .ds 2
_at_y:  .ds 1
_pose_: .ds 1
_rock_at_: .ds 2
_rock4: .ds 4
        .area _CODE
wait_:  ld bc,#0xd0bf
wa1:    in a,(c)
        rra
        jr nc,wa1
        ret
; HL = table, E = number: A
pick_:  ld d,#0
        add hl,de
        ld a,(hl)
        ret
; HL to the card, the lower byte first
word_:  ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ret
byte_:  out (DATA),a            ; A and a zero
        xor a
        out (DATA),a
        ret
_spr:   push hl
        call wait_
        pop hl
        ld e,l
        ld a,#11
        out (DATA),a
        ld a,#14
        out (DATA),a
        ld a,#A_SHEET
        out (DATA),a
        ld hl,#_spw
        call pick_
        srl a
        ld c,a
        ld b,#0
        ld hl,(_at_x)
        or a
        sbc hl,bc
        call word_
        ld hl,#_sph
        call pick_
        srl a
        ld c,a
        ld a,(_at_y)
        ld l,a
        ld h,#0
        or a
        sbc hl,bc
        call word_
        ld hl,#_spw
        call pick_
        call byte_
        ld hl,#_sph
        call pick_
        call byte_
        ld hl,#_spx
        call pick_
        call byte_
        ld hl,#_spy
        call pick_
        call byte_
        ld a,#4
        out (DATA),a
        ret
times32: add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        jr word_
zeros:  xor a
ze1:    out (DATA),a
        djnz ze1
        ret
_model: push hl
        call wait_
        ld a,#0x29
        out (DATA),a
        ld a,#24
        out (DATA),a
        ld a,#128
        out (DATA),a
        ld b,#5
        call zeros
        ld hl,(_at_x)
        ld de,#-64
        add hl,de
        call times32
        ld b,#2
        call zeros
        ld a,#128
        out (DATA),a
        ld b,#3
        call zeros
        ld a,(_at_y)
        ld l,a
        ld h,#0
        ld de,#-44
        add hl,de
        call times32
        ld b,#5
        call zeros
        inc a
        out (DATA),a
        ld b,#1
        call zeros
        ld a,#32
        out (DATA),a
        ld a,#0x26
        out (DATA),a
        ld a,#5
        out (DATA),a
        ld a,#A_POSE
        out (DATA),a
        ld a,(_pose_)           ; * 26
        ld l,a
        ld h,#0
        ld e,l
        ld d,h
        add hl,hl
        add hl,de
        add hl,hl
        add hl,hl
        add hl,de
        add hl,hl
        call word_
        ld a,#26
        call byte_
        pop hl
        ld e,l
        ld a,#0x26
        out (DATA),a
        ld a,#5
        out (DATA),a
        ld a,#A_MODEL
        out (DATA),a
        ld hl,#_mol
        call pick_
        out (DATA),a
        ld hl,#_moh
        call pick_
        out (DATA),a
        ld hl,#_mnl
        call pick_
        out (DATA),a
        ld hl,#_mnh
        call pick_
        out (DATA),a
        ret
_rock_row: call wait_
        ld a,#8
        out (DATA),a
        ld a,#7
        out (DATA),a
        ld a,#A_RING
        out (DATA),a
        ld hl,(_rock_at_)
        call word_
        ld hl,#_rock4
        ld b,#4
        ld c,#DATA
        otir
        ret
_fly:   ld de,#0
fl1:    ld hl,#_K
        add hl,de
        ld a,(hl)
        or a
        jr z,fl3
        ld hl,#_VXF
        add hl,de
        ld b,(hl)
        ld hl,#_XF
        add hl,de
        ld a,(hl)
        add a,b
        ld (hl),a
        ex af,af'
        ld hl,#_VX
        add hl,de
        ld b,(hl)
        ld hl,#_X
        add hl,de
        ex af,af'
        ld a,(hl)
        adc a,b
        ld (hl),a
        cp #251
        jr nc,fl2
        ld hl,#_VYF
        add hl,de
        ld b,(hl)
        ld hl,#_YF
        add hl,de
        ld a,(hl)
        add a,b
        ld (hl),a
        ex af,af'
        ld hl,#_VY
        add hl,de
        ld b,(hl)
        ld hl,#_Y
        add hl,de
        ex af,af'
        ld a,(hl)
        adc a,b
        ld (hl),a
        cp #190
        jr c,fl3
        cp #226
        jr nc,fl3
fl2:    ld hl,#_K
        add hl,de
        ld (hl),#0
fl3:    inc e
        ld a,e
        cp #44
        jr nz,fl1
        ret
; ---- small questions that are asked all the time
        .globl _da,_ex,_ey,_ew,_eh,_ej,_rs_,_camp,_rw,_rh,_ts_,_dist_,_rock_,_hit_foe,_rect_,_glyph,_top_,_bot_,_cell_,_WID,_HIG
        .area _DATA
_da:    .ds 1
_ex:    .ds 1
_ey:    .ds 1
_ew:    .ds 1
_eh:    .ds 1
_ej:    .ds 1
_rs_:   .ds 1
_camp:  .ds 1
_rw:    .ds 2
_rh:    .ds 1
_ts_:   .ds 1
        .area _CODE
_dist_: ld a,(_da)
        sub l
        jr nc,di1
        neg
di1:    ld l,a
        ret
_rock_: ld c,l                  ; da: x, L: y
        ld a,(_da)
        sub #32
        jr c,ro0
        cp #128
        jr nc,ro0
        ld hl,#_camp
        add a,(hl)
        rrca
        rrca
        rrca
        and #31
        ld hl,#_rs_
        add a,(hl)
        cp #18
        jr c,ro1
        sub #18
ro1:    ld e,a
        ld d,#0
        ld a,c
        cp #176
        jr nc,ro2
        ld hl,#_top_
        add hl,de
        cp (hl)
        jr c,ro2
        ld hl,#_bot_
        add hl,de
        cp (hl)
        jr nc,ro2
        and #0xf8
        ld l,a
        ld h,#0
        add hl,hl
        add hl,hl
        add hl,de
        ld de,#_cell_
        add hl,de
        ld a,(hl)
        and #3
        ld l,a
        ret
ro2:    ld l,#1
        ret
ro0:    ld l,#0
        ret
_hit_foe: ld a,(_ej)
        ld e,a
        ld d,#0
hf1:    ld hl,#_K
        add hl,de
        ld a,(hl)
        or a
        jr z,hf9
        cp #11
        jr nc,hf9
        ld c,a
        ld b,#0
        ld hl,#_X
        add hl,de
        ld a,(_ex)
        sub (hl)
        jr nc,hf2
        neg
hf2:    ld hl,#_ew
        sub (hl)
        jr c,hf3
        ld hl,#_WID
        add hl,bc
        cp (hl)
        jr nc,hf9
hf3:    ld hl,#_Y
        add hl,de
        ld a,c
        cp #9
        ld a,(hl)
        jr nz,hf4
        add a,#10
hf4:    ld hl,#_ey
        sub (hl)
        jr nc,hf5
        neg
hf5:    ld hl,#_eh
        sub (hl)
        jr c,hf6
        ld hl,#_HIG
        add hl,bc
        cp (hl)
        jr nc,hf9
hf6:    ld a,e
        ret
hf9:    inc e
        ld a,e
        cp #10
        jr nz,hf1
        ld a,#255
        ret
_rect_: ld e,l
        ld hl,(_rw)
        bit 7,h
        ret nz
        ld a,h
        or l
        ret z
        ld a,(_rh)
        or a
        ret z
        push hl
        call wait_
        ld a,#3
        out (DATA),a
        ld a,#9
        out (DATA),a
        ld hl,(_at_x)
        call word_
        ld a,(_at_y)
        call byte_
        pop hl
        call word_
        ld a,(_rh)
        call byte_
        ld a,e
        or #128
        out (DATA),a
        ret
_glyph: ld e,l
        call wait_
        ld a,#11
        out (DATA),a
        ld a,#14
        out (DATA),a
        ld a,(_ts_)
        out (DATA),a
        ld hl,(_at_x)
        call word_
        ld a,(_at_y)
        call byte_
        ld a,#6
        call byte_
        ld a,#8
        call byte_
        ld a,e
        sub #32
        ld l,a
        ld h,#0
        ld e,l
        ld d,h
        add hl,hl
        add hl,de
        add hl,hl
        call word_
        xor a
        call byte_
        ld a,#4
        out (DATA),a
        ret
; da * L / 128 with signs; the last ball or ring nearer to (ex, ey) than ew, eh
        .globl smul,_smulx,_near_ball,_ox,_oy
_smulx: ld e,l
        ld a,(_da)
        call smul
        ld l,a
        ret
_near_ball: ld e,l
        ld d,#0
nb1:    dec e
        bit 7,e
        jr nz,nb9
        ld hl,#_ox
        add hl,de
        ld a,(_ex)
        sub (hl)
        jr nc,nb2
        neg
nb2:    ld hl,#_ew
        cp (hl)
        jr nc,nb1
        ld hl,#_oy
        add hl,de
        ld a,(_ey)
        sub (hl)
        jr nc,nb3
        neg
nb3:    ld hl,#_eh
        cp (hl)
        jr nc,nb1
        ld l,e
        ret
nb9:    ld l,#255
        ret
