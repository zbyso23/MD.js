# Zdrojáky všech her a dem

Soubory `G3P-*.js`, `A7800-*.js` a podobné, které načítají stránky, jsou **sestavené hry**, ne zdrojáky. Zdrojáky jsou na dvou místech:

1. **Psané ručně** (druhý sloupec): céčko, assembler, mapy, kresby a hudba. Tady se hra mění.
2. **Úplné pro každý stroj** (třetí sloupec): složka v `games/` se všemi `.c`, `.h`, `.s`, `.a65` a linker skripty přesně tak, jak jdou do překladače, včetně dat, která vyrobily skripty. `build.sh` je přeloží jen pomocí `gcc`, `cc65` nebo `sdcc` a porovná výsledek s tím, z čeho je publikovaná hra. Tyhle složky se neupravují ručně, obnoví je `export`.

Na zabalení do disku, kazety nebo cartridge a na data pro kartu G3P slouží `build.cjs` ve složce hry.

| Hra | Psané zdrojáky | Úplné pro každý stroj | Testy |
|---|---|---|---|
| **BOXER LEAGUE (68000)**<br>`boxer` | [`optional/g3p/demo/boxer/`](../optional/g3p/demo/boxer/)<br>[`optional/g3p/demo/apple`](../optional/g3p/demo/apple)<br>[`optional/g3p/demo/xt`](../optional/g3p/demo/xt)<br>[`optional/g3p/demo/amiga/boot.s`](../optional/g3p/demo/amiga/boot.s)<br>[`optional/g3p/demo/st/boot.s`](../optional/g3p/demo/st/boot.s)<br>[`optional/g3p/demo/dream/start.s`](../optional/g3p/demo/dream/start.s)<br>[`optional/g3p/demo/dream/loader.a65`](../optional/g3p/demo/dream/loader.a65)<br>[`optional/g3p/demo/dream/font.cjs`](../optional/g3p/demo/dream/font.cjs) | [G3P-Boxer-Dream](G3P-Boxer-Dream/)<br>[G3P-Boxer-Dream-Demo](G3P-Boxer-Dream-Demo/)<br>[G3P-Boxer-ST](G3P-Boxer-ST/)<br>[G3P-Boxer-ST-Demo](G3P-Boxer-ST-Demo/)<br>[G3P-Boxer-Amiga](G3P-Boxer-Amiga/)<br>[G3P-Boxer-Amiga-Demo](G3P-Boxer-Amiga-Demo/)<br>[G3P-Boxer-Apple2](G3P-Boxer-Apple2/)<br>[G3P-Boxer-Apple2-Demo](G3P-Boxer-Apple2-Demo/)<br>[G3P-Boxer-XT](G3P-Boxer-XT/)<br>[G3P-Boxer-XT-Demo](G3P-Boxer-XT-Demo/) | [g3p-boxer](../test/hw/g3p-boxer.test.cjs)<br>[g3p-boxer-demo](../test/hw/g3p-boxer-demo.test.cjs)<br>[g3p-boxer-xt](../test/hw/g3p-boxer-xt.test.cjs) |
| **BOXER LEAGUE (8 bitů)**<br>`boxer8` | [`optional/g3p/demo/boxer8/`](../optional/g3p/demo/boxer8/)<br>[`optional/g3p/demo/stiny8`](../optional/g3p/demo/stiny8)<br>[`optional/g3p/demo/boxer`](../optional/g3p/demo/boxer) | [G3P-Boxer-C64](G3P-Boxer-C64/)<br>[G3P-Boxer-C64-Demo](G3P-Boxer-C64-Demo/)<br>[G3P-Boxer-XE](G3P-Boxer-XE/)<br>[G3P-Boxer-XE-Demo](G3P-Boxer-XE-Demo/)<br>[G3P-Boxer-ZX](G3P-Boxer-ZX/)<br>[G3P-Boxer-ZX-Demo](G3P-Boxer-ZX-Demo/) | [g3p-boxer8](../test/hw/g3p-boxer8.test.cjs)<br>[g3p-boxer-demo](../test/hw/g3p-boxer-demo.test.cjs) |
| **RACE SUB-87 (68000)**<br>`sub87` | [`optional/g3p/demo/sub87/`](../optional/g3p/demo/sub87/)<br>[`optional/g3p/demo/amiga/boot.s`](../optional/g3p/demo/amiga/boot.s)<br>[`optional/g3p/demo/st/boot.s`](../optional/g3p/demo/st/boot.s)<br>[`optional/g3p/demo/apple`](../optional/g3p/demo/apple)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga)<br>[`optional/g3p/demo/xt`](../optional/g3p/demo/xt) | [G3P-Sub87-Dream](G3P-Sub87-Dream/)<br>[G3P-Sub87-ST](G3P-Sub87-ST/)<br>[G3P-Sub87-Amiga](G3P-Sub87-Amiga/)<br>[G3P-Sub87-ST-Demo](G3P-Sub87-ST-Demo/)<br>[G3P-Sub87-Apple2](G3P-Sub87-Apple2/)<br>[G3P-Sub87-Apple2-Demo](G3P-Sub87-Apple2-Demo/)<br>[G3P-Sub87-XT](G3P-Sub87-XT/)<br>[G3P-Sub87-XT-Demo](G3P-Sub87-XT-Demo/) | [g3p-sub87](../test/hw/g3p-sub87.test.cjs)<br>[g3p-sub87-xt](../test/hw/g3p-sub87-xt.test.cjs) |
| **RACE SUB-87 (8 bitů)**<br>`sub8` | [`optional/g3p/demo/sub8/`](../optional/g3p/demo/sub8/)<br>[`optional/g3p/demo/stiny8`](../optional/g3p/demo/stiny8)<br>[`optional/g3p/demo/sub87`](../optional/g3p/demo/sub87)<br>[`optional/g3p/demo/loading`](../optional/g3p/demo/loading) | [G3P-Sub87-C64](G3P-Sub87-C64/)<br>[G3P-Sub87-XE](G3P-Sub87-XE/)<br>[G3P-Sub87-ZX](G3P-Sub87-ZX/) | [g3p-sub8](../test/hw/g3p-sub8.test.cjs) |
| **SERPENTINE DELUXE (68000)**<br>`deluxe` | [`optional/g3p/demo/deluxe/`](../optional/g3p/demo/deluxe/)<br>[`optional/g3p/demo/amiga/boot.s`](../optional/g3p/demo/amiga/boot.s)<br>[`optional/g3p/demo/st/boot.s`](../optional/g3p/demo/st/boot.s)<br>[`optional/g3p/demo/apple`](../optional/g3p/demo/apple) | [G3P-Deluxe-Dream](G3P-Deluxe-Dream/)<br>[G3P-Deluxe-Dream-Demo](G3P-Deluxe-Dream-Demo/)<br>[G3P-Deluxe-ST](G3P-Deluxe-ST/)<br>[G3P-Deluxe-ST-Demo](G3P-Deluxe-ST-Demo/)<br>[G3P-Deluxe-Amiga](G3P-Deluxe-Amiga/)<br>[G3P-Deluxe-Amiga-Demo](G3P-Deluxe-Amiga-Demo/)<br>[G3P-Deluxe-Apple2](G3P-Deluxe-Apple2/)<br>[G3P-Deluxe-Apple2-Demo](G3P-Deluxe-Apple2-Demo/) | [g3p-deluxe](../test/hw/g3p-deluxe.test.cjs)<br>[g3p-deluxe-apple2](../test/hw/g3p-deluxe-apple2.test.cjs) |
| **SERPENTINE DELUXE (8 bitů)**<br>`deluxe8` | [`optional/g3p/demo/deluxe8/`](../optional/g3p/demo/deluxe8/)<br>[`optional/g3p/demo/serpentina`](../optional/g3p/demo/serpentina)<br>[`optional/g3p/demo/stiny8`](../optional/g3p/demo/stiny8) | [G3P-Deluxe-C64](G3P-Deluxe-C64/)<br>[G3P-Deluxe-XE](G3P-Deluxe-XE/)<br>[G3P-Deluxe-ZX](G3P-Deluxe-ZX/) | [g3p-deluxe8](../test/hw/g3p-deluxe8.test.cjs) |
| **SERPENTINA**<br>`serpentina` | [`optional/g3p/demo/serpentina/`](../optional/g3p/demo/serpentina/)<br>[`optional/g3p/demo/stiny8`](../optional/g3p/demo/stiny8) | [G3P-Serpentina-C64](G3P-Serpentina-C64/)<br>[G3P-Serpentina-XE](G3P-Serpentina-XE/)<br>[G3P-Serpentina-ZX](G3P-Serpentina-ZX/) | [g3p-serpentina](../test/hw/g3p-serpentina.test.cjs) |
| **STINY pro Amigu**<br>`stiny` | [`optional/g3p/demo/amiga/`](../optional/g3p/demo/amiga/) | [G3P-Demo-Amiga](G3P-Demo-Amiga/) | [g3p-stiny](../test/hw/g3p-stiny.test.cjs) |
| **STINY pro Atari ST**<br>`stiny-st` | [`optional/g3p/demo/st/`](../optional/g3p/demo/st/)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga) | [G3P-Demo-ST](G3P-Demo-ST/) | [g3p-st](../test/hw/g3p-st.test.cjs) |
| **STINY pro Atari 7800 Dream**<br>`stiny-dream` | [`optional/g3p/demo/dream/`](../optional/g3p/demo/dream/)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga) | [G3P-Demo-Dream](G3P-Demo-Dream/) | [g3p-dream](../test/hw/g3p-dream.test.cjs) |
| **THE SHADOW CASE pro Apple IIe s Dream G3P**<br>`shadow-apple2` | [`optional/g3p/demo/apple/`](../optional/g3p/demo/apple/)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga) | [G3P-ShadowCase-Apple2](G3P-ShadowCase-Apple2/) | [g3p-shadow-apple2](../test/hw/g3p-shadow-apple2.test.cjs) |
| **THE SHADOW CASE pro PC/XT s Dream G3P**<br>`shadow-xt` | [`optional/g3p/demo/shadowxt/`](../optional/g3p/demo/shadowxt/)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga)<br>[`optional/g3p/demo/dream/picture.cjs`](../optional/g3p/demo/dream/picture.cjs)<br>[`optional/g3p/demo/dream/font.cjs`](../optional/g3p/demo/dream/font.cjs)<br>[`optional/g3p/demo/apple/start.s`](../optional/g3p/demo/apple/start.s)<br>[`optional/g3p/demo/xt`](../optional/g3p/demo/xt) | [G3P-ShadowCase-XT](G3P-ShadowCase-XT/) | [g3p-shadow-xt](../test/hw/g3p-shadow-xt.test.cjs) |
| **SHADOWS, Case I, pro Amigu 500**<br>`shadows` | [`optional/g3p/demo/shadows/`](../optional/g3p/demo/shadows/)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga) | [G3P-Shadows-Amiga](G3P-Shadows-Amiga/) | [g3p-shadows](../test/hw/g3p-shadows.test.cjs) |
| **SHADOWS, Case I, pro Atari ST a STE**<br>`shadows-st` | [`optional/g3p/demo/shadows/st/`](../optional/g3p/demo/shadows/st/)<br>[`optional/g3p/demo/shadows`](../optional/g3p/demo/shadows)<br>[`optional/g3p/demo/st`](../optional/g3p/demo/st)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga) | [G3P-Shadows-ST](G3P-Shadows-ST/) | [g3p-shadows](../test/hw/g3p-shadows.test.cjs) |
| **SHADOWS, Case I, pro PC/XT s Dream G3P**<br>`shadows-xt` | [`optional/g3p/demo/shadows/xt/`](../optional/g3p/demo/shadows/xt/)<br>[`optional/g3p/demo/shadows`](../optional/g3p/demo/shadows)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga)<br>[`optional/g3p/demo/xt`](../optional/g3p/demo/xt)<br>[`optional/g3p/demo/apple/start.s`](../optional/g3p/demo/apple/start.s) | [G3P-Shadows-XT](G3P-Shadows-XT/) | [g3p-shadows](../test/hw/g3p-shadows.test.cjs) |
| **SHADOWS, Case I, pro Atari 7800 s Dream G3P**<br>`shadows-7800` | [`optional/g3p/demo/shadows/a7800/`](../optional/g3p/demo/shadows/a7800/)<br>[`optional/g3p/demo/shadows`](../optional/g3p/demo/shadows)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga)<br>[`optional/g3p/demo/shadows/xt/font.cjs`](../optional/g3p/demo/shadows/xt/font.cjs) | [G3P-Shadows-Dream](G3P-Shadows-Dream/) | [g3p-shadows](../test/hw/g3p-shadows.test.cjs) |
| **STINY (8 bitů)**<br>`stiny8` | [`optional/g3p/demo/stiny8/`](../optional/g3p/demo/stiny8/)<br>[`optional/g3p/demo/amiga`](../optional/g3p/demo/amiga) | [G3P-Stiny-C64](G3P-Stiny-C64/)<br>[G3P-Stiny-XE](G3P-Stiny-XE/)<br>[G3P-Stiny-ZX](G3P-Stiny-ZX/) | [g3p-stiny8](../test/hw/g3p-stiny8.test.cjs) |
| **LOADING GAMES, kazeta pro ZX**<br>`loading` | [`optional/g3p/demo/loading/`](../optional/g3p/demo/loading/)<br>[`optional/g3p/demo/boxer8/loading.cjs`](../optional/g3p/demo/boxer8/loading.cjs) | [G3P-LoadingGames-ZX](G3P-LoadingGames-ZX/) | [g3p-sub8](../test/hw/g3p-sub8.test.cjs) |
| **demo G3P ULTRA (8 bitů)**<br>`g3p` | [`optional/g3p/demo/`](../optional/g3p/demo/) | [G3P-Demo-C64](G3P-Demo-C64/)<br>[G3P-Demo-XE](G3P-Demo-XE/)<br>[G3P-Demo-ZX](G3P-Demo-ZX/) | [g3p-hosts](../test/hw/g3p-hosts.test.cjs) |
| **THE DUSK pro Atari 7800**<br>`soumrak` | [`optional/a7800/soumrak/`](../optional/a7800/soumrak/) | [A7800-Soumrak](A7800-Soumrak/) | [a7800](../test/hw/a7800.test.cjs)<br>[dusk](../test/hw/dusk.test.cjs) |
| **SOUMRAK pro Atari 130XE**<br>`soumrak-xe` | [`optional/atari8/soumrak/`](../optional/atari8/soumrak/)<br>[`optional/a7800/soumrak/days.cjs`](../optional/a7800/soumrak/days.cjs) | [XE-Soumrak](XE-Soumrak/) | [atari8](../test/hw/atari8.test.cjs) |
| **demo a hra pro Atari 7800**<br>`a7800-demo` | [`optional/a7800/demo/`](../optional/a7800/demo/) | [A7800-Demo](A7800-Demo/)<br>[A7800-Game](A7800-Game/) | [a7800](../test/hw/a7800.test.cjs) |
| **demo pro C64**<br>`c64-demo` | [`optional/c64/demo/`](../optional/c64/demo/) | [C64-Demo](C64-Demo/) | [c64](../test/hw/c64.test.cjs) |
| **demo pro Apple IIe**<br>`apple2-demo` | [`optional/apple2/demo/`](../optional/apple2/demo/)<br>[`optional/atari8/soumrak/music.cjs`](../optional/atari8/soumrak/music.cjs) | [Apple2-Demo](Apple2-Demo/) | [apple2](../test/hw/apple2.test.cjs) |
| **HONZA Z BEROUNA pro Apple IIe**<br>`honza` | [`optional/apple2/honza/`](../optional/apple2/honza/) | [Apple2-Honza](Apple2-Honza/) | [honza](../test/hw/honza.test.cjs) |
| **demo MD.js ULTRA pro Amigu a ST**<br>`m68k-demo` | [`optional/m68k/demo/`](../optional/m68k/demo/) | `MDJS-ULTRA.ADF.gz`<br>`MDJS-ULTRA.ST.gz` | [amiga-machine](../test/hw/amiga-machine.test.cjs)<br>[st-machine](../test/hw/st-machine.test.cjs) |
| **demo MD.js ULTRA pro ZX Spectrum**<br>`zx-demo` | [`zx/demos/ultra/`](../zx/demos/ultra/) | `MDJS-ULTRA.TAP`<br>`MDJS-ULTRA.SCR` | [studio8](../test/hw/studio8.test.cjs) |

## Nástroj

```
node tools/games.cjs <příkaz> [hra ..]

  list                       hry, zdrojáky, výsledky a testy
  doctor                     co je nainstalované a co chybí
  build   [hra ..]           sestaví hru a přepíše publikované soubory
  export  [hra ..]           zapíše do games/ zdrojáky, jak jdou do překladače, a build.sh; hned je i přeloží
  check   [hra ..]           spustí build.sh v games/ a porovná výsledky
  verify  [hra ..]           sestaví hru v kopii a porovná ji na bajt s publikovanou
  test    [hra ..] [--full]  testy hry: rychlé; s --full i celé průchody (po velkých změnách)
  media   [složka] [hra ..]  opravdové soubory: .prg .xex .tap .a78 .st .adf .dsk
  shot    <soubor.js> [kroky] [obraz.png]   spustí hru a uloží obrázky
          kroky: 300 = čekej 300 snímků, fire up down left right = stisk, fire*50 = drž, s = obrázek
  fps     <soubor.js> [snímků]              obrázků za sekundu z karty G3P
  card    <soubor.js> [snímků]              příkazy, které karta dostává
```

Příklad: `node tools/games.cjs build boxer`, `node tools/games.cjs export boxer`, `node tools/games.cjs verify boxer`, `node tools/games.cjs test boxer`.

Překladače na Debianu a Ubuntu: `apt install gcc-m68k-linux-gnu cc65 sdcc`. Co chybí, řekne `node tools/games.cjs doctor`. V `build.sh` pro ZX se čeká knihovna v `/usr/share/sdcc/lib/z80`.
