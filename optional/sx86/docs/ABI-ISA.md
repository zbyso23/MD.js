# SuperXT DREAM: kódování vlastních instrukcí

Zdroj pravdy je [`../development/isa.js`](../development/isa.js). Instrukce nemají psané operandy, pracují
s pevně danými registry. Registry hotových instrukcí jsou níže; u ostatních se doplní před stavbou jednotky.

## SX86: 0Fh + bajt

Hotové blokové instrukce (XMOV, XMOVR, XFILL, XZERO) a jejich časování: [DMA.md](DMA.md).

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
| 0F 50 | XDOT4 |
| 0F 51 | XADDUS4 |
| 0F 52 | XSUBUS4 |
| 0F 53 | XLERP4 |
| 0F 54 | XRELU4 |
| 0F 55 | XMANH |
| 0F 56 | XDOTV |
| 0F 57 | XARGMAX |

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
| $A300 | D.FMUL |
| $A301 | D.DOT4 |
| $A302 | D.ADDUS4 |
| $A303 | D.SUBUS4 |
| $A304 | D.LERP4 |
| $A305 | D.RELU4 |
| $A306 | D.MANH |
| $A307 | D.DOTV |
| $A308 | D.ARGMAX |

## Hotové instrukce a jejich registry

| SX86 | M68000-D | Funkce |
|---|---|---|
| XDOT4: EDX += EAX · EBX | D.DOT4: D2 += D0 · D1 | skalární součin čtyř int8 |
| XADDUS4, XSUBUS4: EAX, EBX → EAX | D.ADDUS4, D.SUBUS4: D0, D1 → D0 | čtyři bajty se saturací |
| XLERP4: EAX k EBX podle CL | D.LERP4: D0 k D1 podle D2 | prolnutí po bajtech (0–255) |
| XRELU4: EAX | D.RELU4: D0 | záporné int8 na nulu |
| XMANH: AX = \|AX−BX\| + \|DX−CX\| | D.MANH: D0 = \|D0−D1\| + \|D2−D3\| | manhattanská vzdálenost |
| XDOTV: EDX += DS:SI · ES:DI, CX bajtů | D.DOTV: D2 += (A0) · (A1), D0 bajtů | skalární součin int8 vektorů |
| XARGMAX: DS:SI, CX → AX index, DX hodnota | D.ARGMAX: (A0), D0 → D1 index, D2 hodnota | největší int8 |
| | D.FMUL: D0 = D0 · D1 v 16.16 | |

Ostatní instrukce v tabulkách výše mají zatím jen kód. D.* geometrie: viz [`DEMO.md`](DEMO.md).

Registry `col.*` (A200h–A20Ah) a příkazy karty popisuje [G3P.md](G3P.md).

## Sada z 80386 na SX86

Kódování jako u 386 (ověřeno proti NASM): prefix 66h s registry EAX–EDI, IMUL, IDIV, MOVZX, MOVSX,
SHLD, SHRD, BSF, BSR, BT, BTS, BTR, BTC a blízké podmíněné skoky (`jz near`). Adresování zůstává 16bitové,
chráněný režim není.

## Doplnění z 68020 na M68000-D

`MULS.L`, `MULU.L`, `DIVS.L`, `DIVU.L`, `DIVSL.L`, `DIVUL.L` s 32bitovým výsledkem.
