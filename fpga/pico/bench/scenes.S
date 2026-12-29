/* the recorded scenes, in flash */
 .syntax unified
 .section .rodata.scenes,"a"
.macro SCENE name,file
 .global \name
 .balign 4
\name: .incbin "\file"
.endm
 SCENE scene_boxer_xe,"boxer-xe.bin"
 SCENE scene_boxer_c64,"boxer-c64.bin"
 SCENE scene_boxer_zx,"boxer-zx.bin"
 SCENE scene_boxer_dream,"boxer-dream.bin"
 SCENE scene_sub87_dream,"sub87-dream.bin"
#ifdef WITH_AMIGA
 SCENE scene_boxer_amiga,"boxer-amiga.bin"
#endif
