| Entry points in the order of NAMES in build.cjs, interrupt stub and the state block. GPL-3.0-only.
        .text
        .irp f,start,finish,mul,div,mod,udiv,umod,vsync,shape,sprite,print,number,color,joy,rnd,sinus,ticks,sound,tell
        bra.w   rt_\f
        .endr
        .globl  vbl_entry,rt_mul,__mulsi3
__mulsi3:
rt_mul: move.l  4(%sp),%d0
        move.l  8(%sp),%d1
        move.w  %d0,%a0
        cmp.l   %a0,%d0
        bne.s   1f
        move.w  %d1,%a0
        cmp.l   %a0,%d1
        bne.s   1f
        muls.w  %d1,%d0
        rts
1:      bra.w   long_mul
vbl_entry:
        movem.l %d0-%d2/%a0-%a2,-(%sp)
        bsr.w   rt_vbl
        movem.l (%sp)+,%d0-%d2/%a0-%a2
        rte
        .globl  st
        .balign 4
st:     .space  64
