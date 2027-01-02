# SuperDMA a burst (`emu/dma.js`)

## Burst

Dávka má 16 slov (32 B): první slovo stojí 3 takty sběrnice, každé další 1. Sběrnice běží na 8 / 16 / 25 MHz.

- SuperDMA přenese slovo jedním průchodem sběrnicí, mezi dávkami rozhoduje priorita.
- `rep movs`, `rep stos`, XMOV, XMOVR, XFILL a XZERO platí dávky v taktech CPU (sběrnice = polovina taktu); kopie čte i zapisuje, takže dvakrát.
- Ostatní instrukce beze změny.

XMOV, XMOVR, XFILL, XZERO: z DS:SI do ES:DI, CX bajtů, XFILL plní AL. Na konci CX = 0, SI a DI za blokem.

## Registry: 8 kanálů po 32 bajtech

SX86: porty `0400h–04FFh`. M68000-D: `$F00500–$F005FF` (prozatím). Slova jsou na obou stranách little-endian v registrovém
souboru: 68000 zapisuje hodnotu slova s prohozenými bajty.

| Bajt | Význam |
|---|---|
| 0 | operace: 0 COPY, 1 MOVE, 2 FILL, 3 ZERO, 4 COPY2D, 5 SWAP16, 6 SWAP32 |
| 1 | bit 7: start |
| 2 | stav: 0 hotovo, 1 běží, 2 chyba |
| 4, 5 | prostor zdroje, cíle: 0 HOST_RAM, 2 FAST_RAM, 3 VRAM (zadní buffer), 7 GAME_ROM, 9 FDD, 12 SPRITE_OAM |
| 6, 10 | adresa zdroje, cíle (32 bitů) |
| 14 | délka řádku v bajtech (32 bitů) |
| 18, 20, 22 | COPY2D: počet řádků, rozteč zdroje, cíle |
| 24 | hodnota pro FILL |
| 26, 28 | fence: číslo úlohy; po dokončení se opíše do 28 |

Priorita kanálů: 6, 7, 4, 5, 2, 3, 0, 1. Po osmi dávkách po sobě dostane jednu další čekající kanál.

Zatím chybí: řetězení descriptorů, kruhové buffery, IRQ, RLE, LZSS, DTC a ADPCM přes DMA, EMS, HDD, Game Disk, audio FIFO.
`CARD_LOAD` (INT 61h) zůstává okamžitý.
