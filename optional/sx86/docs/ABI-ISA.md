# SuperXT DREAM: kódování vlastních instrukcí

Zdroj pravdy je [`../development/isa.js`](../development/isa.js). Instrukce nemají psané operandy, pracují
s pevně danými registry. Přiřazení registrů se doplní sem vždy před stavbou příslušné jednotky.

## SX86: 0Fh + bajt

Na 8086 je 0Fh `POP CS`, SX86 ji nemá.

| Bajty | Instrukce |
|---|---|
| 0F 00 | XMOV |
| 0F 01 | XMOVR |
| 0F 02 | XFILL |
| 0F 03 | XZERO |
| 0F 04 | XCMP |
| 0F 05 | XFIND |
| 0F 06 | XSWAP |
| 0F 07 | XBSWAP |
| 0F 08 | XSTRLEN |
| 0F 09 | XCRC16 |
| 0F 10 | XMIN |
| 0F 11 | XMAX |
| 0F 12 | XCLAMP |
| 0F 13 | XABS |
| 0F 14 | XSIGN |
| 0F 15 | XSATADD |
| 0F 16 | XSATSUB |
| 0F 17 | XMAC |
| 0F 18 | XISQRT |
| 0F 19 | XMULQ |
| 0F 1A | XDIVQ |
| 0F 1B | XLERP |
| 0F 1C | XROL32 |
| 0F 1D | XSHL32 |
| 0F 1E | XSHR32 |
| 0F 20 | XSIN |
| 0F 21 | XCOS |
| 0F 22 | XSINCOS |
| 0F 23 | XATAN2 |
| 0F 24 | XDIST2 |
| 0F 25 | XDIST3 |
| 0F 26 | XDOT2 |
| 0F 27 | XDOT3 |
| 0F 28 | XCROSS3 |
| 0F 29 | XNORM3 |
| 0F 2A | XROT2 |
| 0F 2B | XRAND |
| 0F 30 | XWAITIRQ |
| 0F 31 | XWAITGPU |
| 0F 32 | XWAITDMA |
| 0F 33 | XWAITDCC |
| 0F 34 | XWAITVBL |
| 0F 35 | XWAITMSG |
| 0F 36 | XSLEEP |
| 0F 37 | XYIELD |
| 0F 38 | XSIGNAL |
| 0F 39 | XSUBMIT |
| 0F 3A | XCALL |

## M68000-D: A-line

| Slovo | Instrukce |
|---|---|
| $A000 | D.MATID |
| $A001 | D.MATMUL |
| $A002 | D.MATROT |
| $A003 | D.MATINV |
| $A004 | D.TRANSFORM |
| $A005 | D.PROJECT |
| $A006 | D.CLIP |
| $A007 | D.CULL |
| $A008 | D.LIGHT |
| $A009 | D.NORMAL |
| $A00A | D.SORTZ |
| $A00B | D.SKIN |
| $A00C | D.MORPH |
| $A00D | D.INSTANCE |
| $A100 | D.COPY |
| $A101 | D.FILL |
| $A102 | D.SWAP16 |
| $A103 | D.SWAP32 |
| $A104 | D.PLANAR |
| $A105 | D.CHUNKY |
| $A106 | D.SUBMIT |
| $A107 | D.WAIT |
| $A200 | COL.AABB2 |
| $A201 | COL.AABB3 |
| $A202 | COL.CIRCLE |
| $A203 | COL.SPHERE |
| $A204 | COL.RAY2 |
| $A205 | COL.RAY3 |
| $A206 | COL.SEGMENT |
| $A207 | COL.TRI |
| $A208 | COL.MASK |
| $A209 | COL.BATCH |
| $A20A | COL.GRID |
