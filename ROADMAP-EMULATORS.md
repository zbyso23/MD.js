# Plán emulátorů

| Stroj | Stav | ROM |
|---|---|---|
| ZX Spectrum 48K | hotovo; chybí contended memory a časování uvnitř instrukce | OpenSE BASIC |
| PC XT / 286 AT | hotovo | FreeDOS |
| Atari ST / STE | první verze | EmuTOS |
| Amiga 500 | první verze | AROS |
| Commodore 64 | čeká | MEGA65 Open ROMs (LGPL-3.0-or-later) |
| Atari 130XE | hotovo: ANTIC, GTIA, POKEY, 128 KB, hra SOUMRAK; chybí skutečná mechanika a velké cartridge | AltirraOS XL a Altirra BASIC (Avery Lee, volná kopie se zachováním poznámky) |
| Atari 7800 | čeká | ROM nepotřebuje; místo loga vlastní úvod „MD.js ULTRA“ s duhou po řádcích |

## Další kroky

1. **Doladění ST/STE a Amigy:** triky v okrajích obrazu, pevné disky, víc otestovaných her a dem, STE hlasitost a tóny.
2. **8 bitů:** jedno jádro 6502/6510 pro C64, 130XE i 7800, ověřené proti SingleStepTests. Potom čipy VIC-II a SID, ANTIC, GTIA a POKEY, nakonec MARIA a TIA.
3. **Nástroje na osmibitech** (ZX, 130XE, C64, 7800): editor, debugger, projekt v JSON a zápis na kazetu, disketu nebo cartridge jako u céčka na ST a Amize. Nejdřív vestavěný asembler s překladačem pro Z80 a 6502, potom céčko s generátorem kódu pro oba procesory. Hotové až po C64, 130XE a 7800, aby to dostaly všechny najednou.
4. **Atari 7800 zvlášť:** program se uloží jako běžná cartridge `.a78` (i holý `.bin`) nebo jako projekt v JSON a obojí se dá zase načíst.

## Atari 7800 Dream

Vlastní rozšíření na dvířkách v boku konzole: 68000, 128 KB, dva POKEY, DAC s dekodérem ADPCM. Specifikace: `optional/a7800/DREAM.md`. Hotovo: stroj, Dream, demo pro oba, hra TUNEL a hra SOUMRAK (i pro samotnou konzoli). Dál: cizí volné hry k vyzkoušení emulátoru, export `.a78` ze studia.

## Společné studio pro osmibity

Jedno vývojové prostředí pro 7800, Dream, Atari XE, C64 a později ZX: editor, assembler 6502/Z80/68000, céčko, debugger obou procesorů naráz, projekt v JSON a export do běžných formátů (`.a78`, `.bin`, `.prg`, `.xex`, `.tap`).

Záložka MARIA: editor spritů v režimech 160 a 320, palety s náhledem skutečných barev, skládání zón a display listů a ukazatel, kolik času DMA na každém řádku zbývá. Pro C64 a Atari XE stejná záložka s jejich sprity a znaky.
