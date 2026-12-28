| Entry points in the order of RUNTIME in MD-C68.js, interrupt stubs and the state block. GPL-3.0-only.
        .text
        .irp f,start,finish,mul,div,mod,udiv,umod,cls,plot,point,line,box,circle,disc,print,big,number,color,raster,vsync,flip,key,joy,mousex,mousey,mouseb,sound,drum,rnd,sinus,ticks,screen
        bra.w   rt_\f
        .endr
        .globl  vbl_entry,fast_fill,rt_mul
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
fast_fill:
        movem.l %d2-%d7/%a2-%a6,-(%sp)
        move.l  48(%sp),%a0
        move.l  52(%sp),%d0
        move.l  56(%sp),%d1
        move.l  60(%sp),%d2
        move.l  %d1,%d3
        move.l  %d2,%d4
        move.l  %d1,%d5
        move.l  %d2,%d6
        move.l  %d1,%a1
        move.l  %d2,%a2
        move.l  %d1,%a3
        move.l  %d2,%a4
        move.l  %d1,%a5
        move.l  %d2,%a6
        bra.s   2f
1:      movem.l %d1-%d6/%a1-%a6,-(%a0)
2:      dbra    %d0,1b
        movem.l (%sp)+,%d2-%d7/%a2-%a6
        rts
vbl_entry:
        movem.l %d0-%d2/%a0-%a2,-(%sp)
        bsr.w   rt_vbl
        movem.l (%sp)+,%d0-%d2/%a0-%a2
        .ifdef  ST
        subq.l  #4,%sp
        move.l  %a0,-(%sp)
        lea     st(%pc),%a0
        move.l  OLDVBL(%a0),4(%sp)
        move.l  (%sp)+,%a0
        rts
        .globl  line_entry,joy_entry
line_entry:                             | one colour per line, as short as it gets
        move.l  %a0,-(%sp)
        lea     next(%pc),%a0
        addq.l  #2,(%a0)
        move.l  (%a0),%a0
where:  move.w  (%a0),0xffff8240.w
        move.l  (%sp)+,%a0
        move.b  #0xfe,0xfffffa0f.w
        rte
next:   .long   0
        .globl  raster_reset
raster_reset:
        lea     next(%pc),%a0
        move.l  4(%sp),(%a0)
        lea     where+2(%pc),%a0
        move.w  10(%sp),%d0
        add.w   %d0,%d0
        add.w   #0x8240,%d0
        move.w  %d0,(%a0)
        rts
joy_entry:
        move.l  %a1,-(%sp)
        lea     st(%pc),%a1
        move.b  2(%a0),JOY+1(%a1)
        move.l  (%sp)+,%a1
        rts
        .else
        rte
        .globl  key_entry
key_entry:
        movem.l %d0-%d2/%a0-%a2,-(%sp)
        bsr.w   rt_keyboard
        movem.l (%sp)+,%d0-%d2/%a0-%a2
        rte
        .endif
        .globl  st
        .balign 4
st:     .space  708
