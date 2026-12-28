; CHYTEJ HVĚZDY · Amiga, sprity
; Obraz má čtyři bitové roviny za sebou. Blitter umí přečíst masku, obrázek i pozadí naráz a složit je jedním průchodem.
; Sprite 32x32 je nejdřív maska, pak čtyři roviny, každý řádek má tři slova: dvě s obrázkem a jedno prázdné pro posun.
CUSTOM  equ $dff000
DMACONR equ $002
BLTCON0 equ $040
BLTCON1 equ $042
BLTAFWM equ $044
BLTCPT  equ $048
BLTBPT  equ $04c
BLTAPT  equ $050
BLTDPT  equ $054
BLTSIZE equ $058
BLTCMOD equ $060
BLTBMOD equ $062
BLTAMOD equ $064
BLTDMOD equ $066
LINES   equ 32
PLANE   equ LINES*6             ; bajtů na jednu rovinu spritu
SCREEN  equ 8000                ; a na jednu rovinu obrazu
ROW     equ 40

; void setup(void): na Amize není co připravovat
setup:  rts

; adresa na obrazovce: vstup A1 obraz, D0 = x, D1 = y, výstup A1 adresa, D0 posun 0 až 15
place:  mulu    #ROW,d1
        add.l   d1,a1
        move.w  d0,d1
        lsr.w   #4,d1
        add.w   d1,d1           ; 16 bodů = 2 bajty
        add.w   d1,a1
        and.w   #15,d0
        rts

ready:  tst.b   DMACONR(a2)     ; první čtení po startu blitteru nemusí platit
@wait:  btst    #6,DMACONR(a2)
        bne.s   @wait
        rts

; void erase(char *screen, int x, int y): smaže 48x32 bodů, stačí cíl D
erase:  move.l  a2,-(sp)
        move.l  8(sp),a1
        move.l  12(sp),d0
        move.l  16(sp),d1
        bsr.s   place
        lea     CUSTOM,a2
        moveq   #3,d1
@plane: bsr.s   ready
        move.l  #$01000000,BLTCON0(a2)
        move.w  #ROW-6,BLTDMOD(a2)
        move.l  a1,BLTDPT(a2)
        move.w  #LINES<<6|3,BLTSIZE(a2)
        add.w   #SCREEN,a1
        dbra    d1,@plane
        move.l  (sp)+,a2
        rts

; void sprite(char *screen, int picture, int x, int y)
sprite: movem.l d2-d3/a2-a3,-(sp) ; tyhle registry patří céčku
        move.l  20(sp),a1
        move.l  24(sp),d0
        lsl.w   #2,d0
        lea     pictures(pc),a0
        move.l  0(a0,d0.w),a0
        move.l  28(sp),d0
        move.l  32(sp),d1
        bsr.s   place
        lea     CUSTOM,a2
        ror.w   #4,d0           ; posun patří do horních čtyř bitů
        move.w  d0,d2
        or.w    #$0fca,d2       ; A, B, C i D; kde je maska, tam obrázek, jinde pozadí
        lea     PLANE(a0),a3
        moveq   #3,d3
@plane: bsr     ready
        move.w  d2,BLTCON0(a2)
        move.w  d0,BLTCON1(a2)
        move.l  #-1,BLTAFWM(a2)
        clr.w   BLTAMOD(a2)
        clr.w   BLTBMOD(a2)
        move.w  #ROW-6,BLTCMOD(a2)
        move.w  #ROW-6,BLTDMOD(a2)
        move.l  a0,BLTAPT(a2)   ; maska
        move.l  a3,BLTBPT(a2)   ; rovina obrázku
        move.l  a1,BLTCPT(a2)   ; pozadí
        move.l  a1,BLTDPT(a2)   ; a zpátky na stejné místo
        move.w  #LINES<<6|3,BLTSIZE(a2)
        lea     PLANE(a3),a3
        add.w   #SCREEN,a1
        dbra    d3,@plane
        movem.l (sp)+,d2-d3/a2-a3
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
        add.w   d1,d1           ; 16 bodů = 2 bajty
        add.w   d1,a2
        and.w   #14,d0
        move.w  #$c000,d2
        lsr.w   d0,d2
        tst.l   28(sp)
        beq.s   @clear
        or.w    d2,8000(a2)
        or.w    d2,8040(a2)
        or.w    d2,16000(a2)
        or.w    d2,16040(a2)
        or.w    d2,24000(a2)
        or.w    d2,24040(a2)
        bra.s   @next
@clear: not.w   d2
        and.w   d2,8000(a2)
        and.w   d2,8040(a2)
        and.w   d2,16000(a2)
        and.w   d2,16040(a2)
        and.w   d2,24000(a2)
        and.w   d2,24040(a2)
@next:  dbra    d3,@dot
        movem.l (sp)+,d2-d3/a2
        rts

pictures: dc.l  hrac,hvezda
hrac:   .sprite hrac,1
hvezda: .sprite hvezda,1
