| KARPATY 1476 for sx86: vectors of M68000-D. The picture interrupt only wakes the processor. GPL-3.0-only.
        .text
        .long   0x7efe0,begin
        .rept   62
        .long   none
        .endr
        .org    0x100
none:   rte
        .globl  begin
begin:  move.w  #0x2700,%sr
        lea     0x7efe0,%sp
        jmp     start
