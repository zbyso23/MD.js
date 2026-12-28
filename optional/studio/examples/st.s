; CHYTEJ HVĚZDY · Atari ST a STE, sprity
; Obraz má čtyři bitové roviny promíchané po slovech. Sprite 32x32 je nejdřív maska, pak čtyři roviny,
; každý řádek má tři slova: dvě s obrázkem a jedno prázdné, aby bylo kam posouvat.
; STE má blitter a zvládne to sám, na obyčejném ST kreslí procesor.
BLIT    equ $ffff8a00
LINES   equ 32
PLANE   equ LINES*6             ; bajtů na jednu rovinu
ROW     equ 160

; void setup(void)
setup:  move.w  #-1,-(sp)       ; XBIOS Blitmode: je tu blitter?
        move.w  #64,-(sp)
        trap    #14
        addq.l  #4,sp
        cmp.w   #64,d0          ; starý TOS funkci nezná a vrátí její číslo
        beq.s   @no
        btst    #1,d0
        beq.s   @no
        st      blitter
@no:    rts

; adresa na obrazovce: vstup A1 obraz, D0 = x, D1 = y, výstup A1 adresa, D0 posun 0 až 15
place:  mulu    #ROW,d1
        add.l   d1,a1
        move.w  d0,d1
        lsr.w   #4,d1
        lsl.w   #3,d1           ; 16 bodů = 8 bajtů
        add.w   d1,a1
        and.w   #15,d0
        rts

; void erase(char *screen, int x, int y): smaže 48x32 bodů
erase:  move.l  4(sp),a1
        move.l  8(sp),d0
        move.l  12(sp),d1
        bsr.s   place
        moveq   #0,d0
        moveq   #LINES-1,d1
@row:   move.l  d0,(a1)+
        move.l  d0,(a1)+
        move.l  d0,(a1)+
        move.l  d0,(a1)+
        move.l  d0,(a1)+
        move.l  d0,(a1)+
        lea     ROW-24(a1),a1
        dbra    d1,@row
        rts

; void sprite(char *screen, int picture, int x, int y)
sprite: movem.l d2-d7/a2-a3,-(sp) ; tyhle registry patří céčku
        move.l  36(sp),a1
        move.l  40(sp),d0
        lsl.w   #2,d0
        lea     pictures(pc),a0
        move.l  0(a0,d0.w),a0
        move.l  44(sp),d0
        move.l  48(sp),d1
        bsr.s   place
        tst.b   blitter
        bne     hard

        ; ST: každý řádek posunout, maskou udělat díru a do ní dát obrázek
        move.w  d0,d2
        moveq   #16,d3
        sub.w   d2,d3
        moveq   #LINES-1,d7
@row:   move.l  (a0),d0         ; maska
        move.l  d0,d1
        lsr.l   d2,d0
        lsl.l   d3,d1
        not.l   d0
        not.w   d1
        move.l  d0,d4           ; díra: D4 dvě slova, D5 třetí
        move.w  d1,d5
        swap    d0
        move.w  d0,d6
        lea     PLANE(a0),a2
        move.l  a1,a3
        move.l  (a2),d0         ; rovina 0
        move.l  d0,d1
        lsr.l   d2,d0
        lsl.l   d3,d1
        and.w   d4,8(a3)
        or.w    d0,8(a3)
        swap    d0
        and.w   d6,(a3)
        or.w    d0,(a3)
        and.w   d5,16(a3)
        or.w    d1,16(a3)
        lea     PLANE(a2),a2
        addq.l  #2,a3
        move.l  (a2),d0         ; rovina 1
        move.l  d0,d1
        lsr.l   d2,d0
        lsl.l   d3,d1
        and.w   d4,8(a3)
        or.w    d0,8(a3)
        swap    d0
        and.w   d6,(a3)
        or.w    d0,(a3)
        and.w   d5,16(a3)
        or.w    d1,16(a3)
        lea     PLANE(a2),a2
        addq.l  #2,a3
        move.l  (a2),d0         ; rovina 2
        move.l  d0,d1
        lsr.l   d2,d0
        lsl.l   d3,d1
        and.w   d4,8(a3)
        or.w    d0,8(a3)
        swap    d0
        and.w   d6,(a3)
        or.w    d0,(a3)
        and.w   d5,16(a3)
        or.w    d1,16(a3)
        lea     PLANE(a2),a2
        addq.l  #2,a3
        move.l  (a2),d0         ; rovina 3
        move.l  d0,d1
        lsr.l   d2,d0
        lsl.l   d3,d1
        and.w   d4,8(a3)
        or.w    d0,8(a3)
        swap    d0
        and.w   d6,(a3)
        or.w    d0,(a3)
        and.w   d5,16(a3)
        or.w    d1,16(a3)
        addq.l  #6,a0
        lea     ROW(a1),a1
        dbra    d7,@row
        movem.l (sp)+,d2-d7/a2-a3
        rts

        ; STE: osm přenosů, pro každou rovinu díra a obrázek
hard:   lea     BLIT.w,a2
        move.w  #2,$20(a2)      ; zdroj: další slovo, další řádek
        move.w  #2,$22(a2)
        moveq   #-1,d1
        move.w  d1,$28(a2)
        move.l  d1,$2a(a2)
        move.w  #8,$2e(a2)      ; cíl: stejná rovina je o osm bajtů dál
        move.w  #ROW-16,$30(a2)
        move.w  #3,$36(a2)
        lea     PLANE(a0),a3
        moveq   #3,d3
@plane: move.l  a0,d1           ; maska: cíl a ne zdroj
        move.w  #$204,d2
        bsr.s   @go
        move.l  a3,d1           ; obrázek: cíl nebo zdroj
        move.w  #$207,d2
        bsr.s   @go
        lea     PLANE(a3),a3
        addq.l  #2,a1
        dbra    d3,@plane
        movem.l (sp)+,d2-d7/a2-a3
        rts
@go:    move.l  d1,$24(a2)
        move.l  a1,$32(a2)
        move.w  #LINES,$38(a2)
        move.w  d2,$3a(a2)
        move.b  d0,$3d(a2)      ; posun o D0 bodů
        move.b  #$80,$3c(a2)    ; běž, ale procesor pouštěj ke sběrnici
@wait:  bset    #7,$3c(a2)
        nop
        bne.s   @wait
        rts

; void dots(char *screen, short *xy, int count, int on): tečky 2x2 barvou 14 (roviny 1, 2 a 3), nebo je smaže
dots:   movem.l d2-d3/a2,-(sp)
        move.l  16(sp),a1
        move.l  20(sp),a0
        move.l  24(sp),d3
        bra.s   @next
@dot:   move.w  (a0)+,d0
        move.w  (a0)+,d1
        cmp.w   #318,d0         ; mimo obraz (záporné x je bez znaménka velké číslo)
        bhi.s   @next
        move.l  a1,a2
        mulu    #ROW,d1
        add.l   d1,a2
        move.w  d0,d1
        lsr.w   #4,d1
        lsl.w   #3,d1           ; 16 bodů = 8 bajtů
        add.w   d1,a2
        and.w   #14,d0
        move.w  #$c000,d2
        lsr.w   d0,d2
        tst.l   28(sp)
        beq.s   @clear
        or.w    d2,2(a2)
        or.w    d2,162(a2)
        or.w    d2,4(a2)
        or.w    d2,164(a2)
        or.w    d2,6(a2)
        or.w    d2,166(a2)
        bra.s   @next
@clear: not.w   d2
        and.w   d2,2(a2)
        and.w   d2,162(a2)
        and.w   d2,4(a2)
        and.w   d2,164(a2)
        and.w   d2,6(a2)
        and.w   d2,166(a2)
@next:  dbra    d3,@dot
        movem.l (sp)+,d2-d3/a2
        rts

pictures: dc.l  hrac,hvezda
blitter: dc.b   0
        even
hrac:   .sprite hrac,1
hvezda: .sprite hvezda,1
