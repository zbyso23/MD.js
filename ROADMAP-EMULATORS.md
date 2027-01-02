# Plán emulátorů

| Stroj | Stav | ROM |
|---|---|---|
| ZX Spectrum 48K | hotovo; chybí contended memory a časování uvnitř instrukce | OpenSE BASIC |
| PC XT / 286 AT | hotovo | FreeDOS |
| Atari ST / STE | první verze | EmuTOS |
| Amiga 500 | první verze | AROS |
| Commodore 64 | čeká | MEGA65 Open ROMs (LGPL-3.0-or-later) |
| Atari 130XE | hotovo: ANTIC, GTIA, POKEY, 128 KB, hra SOUMRAK; chybí skutečná mechanika a velké cartridge | AltirraOS XL a Altirra BASIC (Avery Lee, volná kopie se zachováním poznámky) |
| Apple IIe | hotovo: 65C02, 128 KB, všechny režimy, Disk II po bitech se zápisem, Mockingboard, demo ULTRA, hra HONZA Z BEROUNA; laťka splněná: Prince of Persia (sestavený místně, v repu není) se hraje, mění strany a ukládá pozici; zbývá 3,5" a pevný disk | OpenII 1.0.7 (MIT), ROM řadiče vlastní |
| BBC Micro | později | žádná svobodná ROM se nenašla, šlo by to s vlastním malým systémem |
| Atari 7800 | čeká | ROM nepotřebuje; místo loga vlastní úvod „MD.js ULTRA“ s duhou po řádcích |

## Další kroky

1. **Doladění ST/STE a Amigy:** triky v okrajích obrazu, pevné disky, víc otestovaných her a dem, STE hlasitost a tóny.
2. **8 bitů:** jedno jádro 6502/6510 pro C64, 130XE i 7800, ověřené proti SingleStepTests. Potom čipy VIC-II a SID, ANTIC, GTIA a POKEY, nakonec MARIA a TIA.
3. **Nástroje na osmibitech** (ZX, 130XE, C64, 7800): editor, debugger, projekt v JSON a zápis na kazetu, disketu nebo cartridge jako u céčka na ST a Amize. Nejdřív vestavěný asembler s překladačem pro Z80 a 6502, potom céčko s generátorem kódu pro oba procesory. Hotové až po C64, 130XE a 7800, aby to dostaly všechny najednou.
4. **Atari 7800 zvlášť:** program se uloží jako běžná cartridge `.a78` (i holý `.bin`) nebo jako projekt v JSON a obojí se dá zase načíst.

## Atari 7800 Dream

Vlastní rozšíření na dvířkách v boku konzole: 68000, 128 KB, dva POKEY, DAC s dekodérem ADPCM. Specifikace: `optional/a7800/DREAM.md`. Hotovo: stroj, Dream, demo pro oba, hra TUNEL a hra THE DUSK (i pro samotnou konzoli), směšovač ENH a SID. Dál: cizí volné hry k vyzkoušení emulátoru, export `.a78` ze studia. THE DUSK na PC/XT s kartou G3P V2 Lite (CGA, HGC, EGA, VGA v 16 barvách), první scéna je cedrový les; plán v `optional/a7800/soumrak/DUSK09.md`.

## Společné studio

Hotovo v `optional/studio/`: ZX, C64, Atari 130XE, Apple IIe, 7800, Dream, Atari ST/STE a Amiga. Editor, assembler 6502, Z80 a 68000, C pro 68000, debugger obou procesorů, sprity a palety, paměť, čas řádků, seznam pásů MARIE, projekty v JSON a export `.tap`, `.prg`, `.xex`, `.dsk`, `.a78`, `.bin`, `.st`, `.adf`. Snapshoty stavu stroje v JSON u všech emulátorů.

Dál: céčko i pro 6502 a Z80, znakové sady a mapy, režimy 160B a 320B až D, editor zvuků, digitální podpis cartridge pro skutečnou 7800, cizí volné hry k vyzkoušení emulátorů.

## TODO

- **Dream pro Apple II a ostatní stroje.** Návrh je v [`docs/DREAM-HOSTS.md`](docs/DREAM-HOSTS.md), G3P V2 Lite na Apple IIe už v emulátoru běží. Původní zadání: jak se rozšíření připojí přes slot, co z něj Apple využije (68000, sdílená RAM, POKEY, SID, směšovač, ADPCM) a jak se dostane k obrazu.
- **Commodore Plus/4**, přijde na řadu spolu s Dreamem pro Apple II. Jádro 6502 a assembler už jsou, nový je čip TED: obraz se 121 barvami, dva hlasy a časovače, bez spritů. Předem vyřešit volně šiřitelnou ROM, nebo spouštění her bez ní. Pořadí: emulátor, krátké demo, potom zkusit THE DUSK.
