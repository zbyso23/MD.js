| Entry points in the order of RUNTIME in MD-C68.js, interrupt stubs and the state block. GPL-3.0-only.
        .text
        .irp f,start,finish,mul,div,mod,udiv,umod,cls,plot,point,line,box,circle,disc,print,big,number,color,raster,vsync,flip,key,joy,mousex,mousey,mouseb,sound,drum,rnd,sinus,ticks
        bra.w   rt_\f
        .endr
        .globl  vbl_entry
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
line_entry:
        movem.l %d0/%a0-%a1,-(%sp)
        lea     st(%pc),%a0
        move.w  SHIFT(%a0),%d0
        addq.w  #1,SHIFT(%a0)
        add.w   %d0,%d0
        move.w  RINDEX(%a0),%a1
        add.l   %a1,%a1
        add.l   #0xffff8240,%a1
        move.w  RTABLE(%a0,%d0.w),(%a1)
        cmp.w   #398,%d0
        bcs.s   1f
        clr.b   0xfffffa1b.w
1:      movem.l (%sp)+,%d0/%a0-%a1
        move.b  #0xfe,0xfffffa0f.w
        rte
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
st:     .space  700
