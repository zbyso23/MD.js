| A program that is too large for the disk lies on it packed (deflate). This head is what the 68000 starts: it moves the unpacker (unpack.c, linked to
| ASIDE) with the packed program out of the way and calls it. GPL-3.0-only.
        .set    ASIDE,0x50000
        .text
start:  .long   0x7efe0,begin
begin:  move.w  #0x2700,%sr
        lea     moved(%pc),%a0
        lea     ASIDE,%a1
        move.l  #(LENGTH+3)/4,%d0
copy:   move.l  (%a0)+,(%a1)+
        subq.l  #1,%d0
        bne.s   copy
        jmp     ASIDE
moved:
