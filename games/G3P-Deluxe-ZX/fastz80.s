SQ = 0xf600
RING = 0xfa00
STACK = 0xfcf0
; STINY: the card and multiplication for the Z80 (sdcc, arguments on the stack). GPL-3.0-only.
        .module fast
        .globl smul,high,ab,_ready,_put,_putw,_putn,_zopen,_putz,_mulhi,_smul7,_send_view,_send_bones,_send_place,_door_turn,tables_init,mul,__mulint,__divuint,__moduint
        .globl _view_c,_view_s,_view_r,_view_t,_view_x,_view_z,_view_m,_bones_order,_bones_part,_bones_at,_bones_id
        .area _DATA
_view_c: .ds 1
_view_s: .ds 1
_view_r: .ds 2
_view_t: .ds 2
_view_x: .ds 2
_view_z: .ds 2
_view_m: .ds 2
_bones_order: .ds 2
_bones_part: .ds 2
_bones_at: .ds 2
_bones_id: .ds 1
zsrc:   .ds 2
zcount: .ds 1
zback:  .ds 1
zpos:   .ds 1
t1:     .ds 1
t2:     .ds 1
t3:     .ds 1
t4:     .ds 1
ab:     .ds 2
        .area _CODE
DATA    = 0x7f
; squares of i / 4 for i below 512: low halves at SQ, high halves 512 behind
tables_init:
        ld ix,#SQ
        ld hl,#0                ; i * i, 18 bits in c:hl
        ld c,#0
        ld de,#1                ; 2 i + 1
        ld b,#0
ti1:    push bc
        call ti2
        pop bc
        call ti3
        djnz ti1
ti4:    push bc
        call ti2
        pop bc
        call ti3
        djnz ti4
        ret
ti2:    ld a,h                  ; / 4
        ld b,l
        srl c
        rra
        rr b
        srl c
        rra
        rr b
        ld 0(ix),b
        push ix
        pop bc
        inc b
        inc b
        ld (bc),a
        inc ix
        ret
ti3:    add hl,de
        jr nc,ti5
        inc c
ti5:    inc de
        inc de
        ret
_ready: ld bc,#0xd0bf
rd1:    in a,(c)
        rlca
        jr c,dead
        and #2
        jr z,rd1
        ret
dead:   out (0xfe),a            ; the card refused something: a mistake in the program
        inc a
        jr dead
_put:   ld a,l
        out (DATA),a
        ret
_putw:  ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ret
_putn:  pop de
        pop hl
        dec sp
        pop bc                  ; b: n
        push bc
        inc sp
        push hl
        push de
        ld c,#DATA
        otir
        ret
_zopen: ld (zsrc),hl
        xor a
        ld (zcount),a
        ld (zpos),a
        ret
_putz:  ld b,l                  ; b: n, hl: source, de: ring
        ld hl,(zsrc)
        ld d,#RING/256
        ld a,(zpos)
        ld e,a
pz1:    ld a,(zcount)
        or a
        jr nz,pz3
        ld a,(hl)               ; below 128: so many + 1 bytes follow; otherwise a copy of (n & 127) + 2 from a distance
        inc hl
        bit 7,a
        jr nz,pz2
        inc a
        ld (zcount),a
        xor a
        ld (zback),a
        jr pz3
pz2:    and #127
        add a,#2
        ld (zcount),a
        ld a,(hl)
        inc hl
        ld (zback),a
pz3:    ld a,(zback)
        or a
        jr z,pz4
        ld c,e
        push de
        ld e,a
        ld a,c
        sub e
        ld e,a
        ld a,(de)
        pop de
        jr pz5
pz4:    ld a,(hl)
        inc hl
pz5:    ld (de),a
        inc e
        out (DATA),a
        push hl
        ld hl,#zcount
        dec (hl)
        pop hl
        djnz pz1
        ld (zsrc),hl
        ld a,e
        ld (zpos),a
        ret
mul:    ld d,a                  ; A times E: DE. HL, C, A lost
        sub e
        jr nc,mu1
        neg
mu1:    ld c,a
        ld a,d
        add a,e
        ld l,a
        ld h,#SQ/256
        jr nc,mu2
        inc h
mu2:    ld a,(hl)
        inc h
        inc h
        ld d,(hl)
        ld h,#SQ/256
        ld l,c
        sub (hl)
        ld e,a
        inc h
        inc h
        ld a,d
        sbc a,(hl)
        ld d,a
        ret
; high half of (unsigned ab) x (signed bc): hl
high:   push bc
        ld a,(ab)               ; al bl
        ld e,c
        call mul
        ld a,d
        ld (t1),a
        pop bc
        push bc
        ld a,(ab)               ; al bh
        ld e,b
        call mul
        ld a,(t1)
        add a,e
        ld (t1),a
        ld a,d
        adc a,#0
        ld (t2),a
        pop bc
        push bc
        ld a,(ab+1)             ; ah bl
        ld e,c
        call mul
        ld a,(t1)
        add a,e
        ld a,(t2)
        adc a,d
        ld (t2),a
        ld a,#0
        adc a,#0
        ld (t3),a
        pop bc
        push bc
        ld a,(ab+1)             ; ah bh
        ld e,b
        call mul
        ld hl,(t2)
        add hl,de
        pop bc
        bit 7,b
        ret z
        ld de,(ab)
        or a
        sbc hl,de
        ret
_mulhi: pop hl
        pop de
        pop bc
        push bc
        push de
        push hl
        ld (ab),de
        jr high
_smul7: pop hl
        pop de                  ; e: a, d: b
        push de
        push hl
        ld a,d
smret:  call smul
        ld l,a
        ret
smul:   ld h,a                  ; A times E / 128, both signed
        ld l,e
        push hl
        call mul
        pop bc                  ; b: A, c: E
        bit 7,b
        jr z,sm1
        ld a,d
        sub c
        ld d,a
sm1:    bit 7,c
        jr z,sm2
        ld a,d
        sub b
        ld d,a
sm2:    sla e
        ld a,d
        rla
        ret
word:   ld l,a                  ; A in 1/128 as a word 8.8
        rla
        sbc a,a
        ld h,a
        add hl,hl
        ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ret
_send_view:
        ld a,#0x29
        out (DATA),a
        ld a,#24
        out (DATA),a
        ld hl,(_view_r)
        ld b,#3
sv1:    push bc
        ld a,(hl)
        ld (t1),a
        inc hl
        ld a,(hl)
        ld (t2),a
        inc hl
        ld a,(hl)
        ld (t3),a
        inc hl
        push hl
        ld a,(_view_c)          ; the line turned by the fighter
        ld e,a
        ld a,(t1)
        call smul
        ld (t4),a
        ld a,(_view_s)
        ld e,a
        ld a,(t3)
        call smul
        ld c,a
        ld a,(t4)
        sub c
        call word
        ld a,(t2)
        call word
        ld a,(_view_s)
        ld e,a
        ld a,(t1)
        call smul
        ld (t4),a
        ld a,(_view_c)
        ld e,a
        ld a,(t3)
        call smul
        ld c,a
        ld a,(t4)
        add a,c
        call word
        ld hl,(_view_t)
        ld a,(hl)
        out (DATA),a
        inc hl
        ld a,(hl)
        out (DATA),a
        inc hl
        ld (_view_t),hl
        pop hl
        pop bc
        djnz sv1
        ret
_send_place:
        ld b,#3
        ld hl,(_view_m)
sp1:    push bc
        push hl
        ld de,(_view_x)
        ld (ab),de
        ld de,#6
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
        push hl
        call high
        ex de,hl
        pop hl
        push de
        ld de,(_view_z)
        ld (ab),de
        ld de,#5
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
        call high
        pop de
        add hl,de
        ex de,hl
        pop hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        ex de,hl
        add hl,bc
        ex de,hl
        ld hl,(_view_t)
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (_view_t),hl
        pop hl
        pop bc
        djnz sp1
        ret
_send_bones:
        push ix
        ld hl,(_bones_order)
        ld b,#6
sb1:    push bc
        ld a,(hl)
        rrca
        rrca
        rrca
        rrca
        and #15
        push hl
        call bone
        pop hl
        ld a,(hl)
        inc hl
        and #15
        cp #15
        jr z,sb2
        push hl
        call bone
        pop hl
sb2:    pop bc
        djnz sb1
        pop ix
        ret
bone:   add a,a
        ld e,a
        ld d,#0
        ld hl,#by26
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
        ld hl,(_bones_at)
        add hl,bc
        ld a,#0x26              ; its pose
        out (DATA),a
        ld a,#5
        out (DATA),a
        ld a,(_bones_id)
        out (DATA),a
        ld a,l
        out (DATA),a
        ld a,h
        out (DATA),a
        ld a,#26
        out (DATA),a
        xor a
        out (DATA),a
        ld hl,(_bones_part)
        add hl,de
        ld a,#0x26              ; its triangles
        out (DATA),a
        ld a,#5
        out (DATA),a
        ld a,(_bones_id)
        add a,#2
        out (DATA),a
        ld e,(hl)
        ld a,e
        out (DATA),a
        inc hl
        ld d,(hl)
        ld a,d
        out (DATA),a
        inc hl
        ld a,(hl)
        sub e
        out (DATA),a
        inc hl
        ld a,(hl)
        sbc a,d
        out (DATA),a
        ret
by26:   .dw 0,26,52,78,104,130,156,182,208,234,260
; the leaf of the door: turned around the vertical axis by (c, s)
_door_turn:
        pop hl
        pop de                  ; e: c, d: s
        push de
        push hl
        push de
        ld a,e
        call word
        call zero
        pop de
        push de
        ld a,d
        call word
        call zero
        call zero
        xor a
        out (DATA),a
        inc a
        out (DATA),a
        call zero
        call zero
        pop de
        push de
        xor a
        sub d
        call word
        call zero
        pop de
        ld a,e
        call word
zero:   xor a
        out (DATA),a
        out (DATA),a
        ret

; the library of sdcc wants arguments in registers, this program sends them on the stack: own multiplication and division
__mulint: pop hl
        pop de
        pop bc
        push bc
        push de
        push hl
        ld hl,#0
        ld a,#16
li1:    add hl,hl
        rl e
        rl d
        jr nc,li2
        add hl,bc
li2:    dec a
        jr nz,li1
        ret
__divuint: pop hl
        pop de
        pop bc
        push bc
        push de
        push hl
        call divide
        ex de,hl
        ret
__moduint: pop hl
        pop de
        pop bc
        push bc
        push de
        push hl
divide: ld hl,#0                ; de / bc: quotient de, the rest hl
        ld a,#16
li3:    ex af,af'
        sla e
        rl d
        adc hl,hl
        or a
        sbc hl,bc
        jr nc,li4
        add hl,bc
        jr li5
li4:    inc e
li5:    ex af,af'
        dec a
        jr nz,li3
        ret
