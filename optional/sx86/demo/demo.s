; SuperXT DREAM: demo of the card, M68000-D. Assembled with data.s (characters) behind it. GPL-3.0-only.
IO equ $f00000
MODE equ IO+0
FRAME equ IO+6
KEYS equ IO+8
G3P equ IO+$10
MONO equ IO+$12
OVERLAY equ IO+$14
P equ IO+$20
DAC0 equ IO+$80
DAC1 equ IO+$a0
POKEY equ IO+$100
SID equ IO+$200
ADPCM equ $200000          ; explosion in the Game ROM
ADPCMLEN equ 5500             ; samples
PAD equ $40000
TEX equ $48000
DTC2 equ $49000
DTC4 equ $49800
MATS equ $50000
LOCAL equ $50800
SKINNED equ $60000
WORLD equ $50c00
ANGLES equ $50c40
TICK equ $52000
LASTKEYS equ $52002
ANIM equ $52004
TIMER equ $52006
TINT equ $52008

 dc.l $80000,start
 ds.b $78-8
 dc.l vblank                ; level 6
 ds.b $400-$7c

vblank:
 rte

start:
 clr.w TICK
 clr.w LASTKEYS
 clr.w ANIM
 clr.w TIMER
 move.w #1,TINT
 bsr makesound
 bsr maketexture
 bsr music
main:
 stop #$2000
 addq.w #1,TICK
 bsr input
 ; sky, two shades of blue
 move.w #$e3,P
 move.w #$e9,P+2
 move.w #1,G3P
 bsr textures
 bsr creatures
 bsr texts
 bsr sound
 move.w #6,G3P
 bra main

; keys: bit0 next animation, bit1 mono and tint, bit2 overlay
input:
 move.w KEYS,d0
 move.w LASTKEYS,d1
 move.w d0,LASTKEYS
 not.w d1
 and.w d1,d0
 btst #0,d0
 beq.s @mono
 move.w #96,TIMER
@mono:
 btst #1,d0
 beq.s @over
 addq.w #1,TINT
 cmpi.w #5,TINT
 bne.s @set
 clr.w TINT
@set:
 move.w TINT,d2
 beq.s @off
 subq.w #1,d2
 lsl.w #8,d2
 ori.w #1,d2
@off:
 move.w d2,MONO
@over:
 btst #2,d0
 beq.s @timer
 eori.w #1,LASTOVER
 move.w LASTOVER,d2
 eori.w #1,d2
 move.w d2,OVERLAY
@timer:
 ; every 96 pictures the next animation
 addq.w #1,TIMER
 cmpi.w #96,TIMER
 blt.s @done
 clr.w TIMER
 addq.w #1,ANIM
 cmpi.w #5,ANIM
 bne.s @start
 clr.w ANIM
@start:
 cmpi.w #2,ANIM
 bne.s @done
 bsr boom
@done:
 rts

; 64x64 picture, then the DTC hardware packs it twice
maketexture:
 lea TEX,a0
 moveq #0,d2
@y:
 moveq #0,d3
@x:
 move.w d2,d0
 eor.w d3,d0
 move.w d0,d1
 lsr.w #2,d0
 andi.w #15,d0
 ori.w #$20,d0
 btst #4,d1
 beq.s @put
 eori.w #$40,d0
@put:
 move.b d0,(a0)+
 addq.w #1,d3
 cmpi.w #64,d3
 bne.s @x
 addq.w #1,d2
 cmpi.w #64,d2
 bne.s @y
 move.l #TEX,P
 move.l #DTC2,P+4
 move.w #2,P+8
 move.w #3,G3P
 move.l #DTC4,P+4
 move.w #4,P+8
 move.w #3,G3P
 rts

textures:
 lea quads(pc),a2
 moveq #2,d7
@one:
 move.l (a2)+,P
 move.w (a2)+,P+4
 move.w (a2)+,P+6
 move.w #56,P+8
 move.w #34,P+10
 move.w TICK,d0
 mulu #300,d0
 move.w d0,P+12
 move.w #4,G3P
 dbra d7,@one
 rts
quads:
 dc.l TEX
 dc.w 1,200
 dc.l DTC2
 dc.w 2,320
 dc.l DTC4
 dc.w 4,440

; each character: world matrix, times the matrices of the frame, skin, draw
creatures:
 ; the turn of all of them: a slow swing about the height axis
 move.w TICK,d0
 andi.w #511,d0
 cmpi.w #256,d0
 blt.s @swing
 eori.w #511,d0
@swing:
 subi.w #128,d0
 mulu #96,d0
 addi.w #$7000,d0            ; face the viewer, half a turn less or more
 clr.w ANGLES
 move.w d0,ANGLES+2
 clr.w ANGLES+4
 lea ANGLES,a1
 lea origin(pc),a2
 lea WORLD,a0
 d.matrot
 moveq #3,d7
@model:
 move.w d7,d0
 lsl.w #2,d0
 lea heads(pc),a6
 movea.l 0(a6,d0.w),a6      ; head of the model
 move.w ANIM,d2
 mulu #6,d2
 move.w 14(a6,d2.w),d1      ; frames of this animation
 movea.l 16(a6,d2.w),a3
 moveq #0,d0
 cmpi.w #4,ANIM
 bne.s @loop
 move.w TIMER,d0            ; death plays once and stays
 lsr.w #2,d0
 cmp.w d1,d0
 blt.s @have
 move.w d1,d0
 subq.w #1,d0
 bra.s @have
@loop:
 move.w TICK,d0
 lsr.w #2,d0
 divu d1,d0
 swap d0
@have:
 move.w (a6),d6             ; bones
 move.w d6,d1
 mulu #48,d1
 mulu d1,d0
 adda.l d0,a3               ; matrices of the frame
 subq.w #1,d6
 lea MATS,a5
@bone:
 movea.l a5,a0
 lea WORLD,a1
 movea.l a3,a2
 d.matmul
 lea 48(a3),a3
 lea 48(a5),a5
 dbra d6,@bone
 movea.l 6(a6),a0
 lea MATS,a1
 lea SKINNED,a2
 move.w 2(a6),d0
 d.skin
 move.l #SKINNED,P
 move.l 10(a6),P+4
 move.w 4(a6),P+8
 move.w d7,d0
 add.w d0,d0
 lea places(pc),a0
 move.w 0(a0,d0.w),P+10
 move.w #-75,P+12
 move.w #700,P+14
 clr.w P+16
 move.w #2,G3P
 dbra d7,@model
 rts
origin:
 dc.w 0,0,0
heads:
 dc.l m0_head,m1_head,m2_head,m3_head
places:
 dc.w -270,-95,90,265

text:                       ; a0 string, d0 x, d1 y, d2 colour, d3 scale
 move.l a0,P
 move.w d0,P+4
 move.w d1,P+6
 move.w d2,P+8
 move.w d3,P+10
 move.w #5,G3P
 rts
texts:
 lea title(pc),a0
 moveq #16,d0
 moveq #12,d1
 moveq #$3f,d2
 moveq #4,d3
 bsr text
 move.w MODE,d0
 lsl.w #2,d0
 lea modes(pc),a1
 movea.l 0(a1,d0.w),a0
 move.w #400,d0
 moveq #12,d1
 moveq #$6f,d2
 bsr text
 move.w ANIM,d0
 lsl.w #2,d0
 lea anims(pc),a1
 movea.l 0(a1,d0.w),a0
 move.w #16,d0
 moveq #44,d1
 moveq #$1f,d2
 bsr text
 lea help(pc),a0
 moveq #16,d0
 move.w #340,d1
 moveq #$0f,d2
 moveq #2,d3
 bsr text
 rts
modes:
 dc.l compat,standard,turbo
anims:
 dc.l idle,walk,attack,hit,death
title:    dc.b "SUPERXT DREAM",0
compat:   dc.b "COMPAT 16 MHZ",0
standard: dc.b "STANDARD 33 MHZ",0
turbo:    dc.b "TURBO 50 MHZ",0
idle:     dc.b "IDLE",0
walk:     dc.b "WALK",0
attack:   dc.b "ATTACK",0
hit:      dc.b "HIT",0
death:    dc.b "DEATH",0
help:     dc.b "CTRL+1 2 3: CLOCK   SPACE: ANIMATION   M: MONO   O: OVERLAY",0
 even

; DAC 0: a pad of two triangle waves, 32 kHz, looped. DAC 1: the explosion, 11 kHz ADPCM.
makesound:
 lea PAD,a0
 moveq #0,d0
 move.w #16383,d7
@s:
 move.w d0,d1
 lsr.w #1,d1
 bsr.s triangle
 move.w d1,d3
 move.w d0,d1
 mulu #3,d1
 lsr.w #2,d1
 bsr.s triangle
 add.w d3,d1
 asr.w #1,d1
 move.b d1,(a0)+
 addq.w #1,d0
 dbra d7,@s
 move.l #PAD,DAC0
 move.l #16384,DAC0+4
 move.w #32000,DAC0+8
 move.w #70,DAC0+10
 move.w #128,DAC0+12
 move.w #5,DAC0+14           ; on, loop
 rts
triangle:                    ; d1 phase in, -64..63 out, period 256
 andi.w #255,d1
 cmpi.w #128,d1
 blt.s @up
 eori.w #255,d1
@up:
 subi.w #64,d1
 rts

boom:
 move.l #ADPCM,DAC1
 move.l #ADPCMLEN,DAC1+4
 move.w #11025,DAC1+8
 move.w #200,DAC1+10
 move.w #128,DAC1+12
 move.w #3,DAC1+14           ; on, ADPCM
 rts

music:
 move.w #3,POKEY+30          ; SKCTL
 move.w #0,POKEY+16          ; AUDCTL
 move.w #15,SID+48           ; volume
 move.w #$09,SID+10          ; attack, decay
 move.w #$00,SID+12
 move.w #$08,SID+6           ; pulse width
 rts

sound:
 ; the pad wanders between the speakers
 move.w TICK,d0
 andi.w #255,d0
 cmpi.w #128,d0
 blt.s @pan
 eori.w #255,d0
@pan:
 add.w d0,d0
 move.w d0,DAC0+12
 ; a note every 8 pictures: POKEY melody, SID bass
 move.w TICK,d0
 andi.w #7,d0
 bne.s @fade
 move.w TICK,d0
 lsr.w #3,d0
 andi.w #7,d0
 lea notes(pc),a0
 moveq #0,d1
 move.b 0(a0,d0.w),d1
 move.w d1,POKEY             ; AUDF1
 move.w #$a4,POKEY+2         ; AUDC1
 add.w d0,d0
 lea bass(pc),a0
 move.w 0(a0,d0.w),d1
 move.w #$40,SID+8
 move.w d1,SID
 lsr.w #8,d1
 move.w d1,SID+2
 move.w #$41,SID+8
 rts
@fade:
 cmpi.w #5,d0
 blt.s @keep
 move.w #$a0,POKEY+2
@keep:
 rts
notes:
 dc.b 121,96,81,60,72,96,81,108
bass:
 dc.w 1100,1100,1468,1468,980,980,1308,1648
LASTOVER equ $5200a
 include_data
