# Hry z DOSu

Na Game Disku (`D:`) leží `DREAM.COM`, ke každé hře `NÁZEV.DRM` a `NÁZEV.BAT`. Po `D:` stačí napsat název (`SUB87`, `DUNGEON`,
`ROAD`, `SOUND`, `DEMO`). Na jiném disku (třeba `C:`) jde totéž jako `DREAM NÁZEV` s oběma soubory po ruce.
`Esc` vrací do DOSu, `Ctrl+1 2 3` mění takt.

## Formát `.DRM`

| od | délka | obsah |
|---|---|---|
| 0 | 4 | `SXDR` |
| 4 | 4 | délka programu M68000-D (little-endian), nahraje se do Fast RAM od 0; začíná vektory |
| 8 | 4 | délka dat pro Game ROM (`200000h` karty) |
| 12 | 4 | volné (0) |
| 16 | | program, za ním data |

## Spouštěč (`demo/dream.asm`)

`CARD_RESET` (celá karta do výchozího stavu), soubor po 16 KiB přes `INT 61h AH=0Ah` (`DS:SI` data, `CX` počet, `DI:BX`
adresa v kartě), `CARD_START`, potom jednou za snímek klávesy (`CARD_SUBMIT`) a takt. Po `Esc` znovu `CARD_RESET`.
Nová hra: přidat ji do `games()` v `demo/build.cjs`.


## Boxer League, demo (`games/boxer/`)

Rozsah jako demo na ostatních strojích: muž a žena, posledních pět soupeřů, bez kódů. Pravidla, pohyby, kamery a menu jsou ze hry
(`games/G3P-Boxer-XT-Demo`), `sx86.c` je vrstva pro sx86: 640×360, 256 barev, geometrie v kartě příkazem `MESH` (G3P 30h), matice
přes `D.MATMUL`, písmo přes `BLIT`. Sestavení: `node games/boxer/build.cjs`, potom `node demo/build.cjs`.

Šipky pohyb, mezerník úder (s šipkami různé údery), `M` kryt, `W` nebo `O` kamera. V menu GPU: LOW ploché trojúhelníky, MED navíc reflektory
(míchání přes BlendCLUT), HIGH navíc plynulé stínování těl přes LightCLUT. Rozlišení se nemění.

## Serpentine Deluxe, demo (`games/serpentine/`)

Rozsah jako demo na ostatních strojích: jedno auto v garáži, tři tvary v editoru, bez náhodné trati. Závod, stavba trati a menu jsou ze hry
(`games/G3P-Deluxe-ST-Demo`), `sx86.c` je vrstva pro sx86: 640×360, 256 barev, geometrie v kartě (`MESH`), motor na SIDu, hudba na POKEY,
rány a hlasy na DACu. Sestavení: `node games/serpentine/build.cjs`, potom `node demo/build.cjs`.

Šipka nahoru nebo mezerník plyn, dolů nebo `M` brzda, do stran volant. V menu GPU: LOW ploché trojúhelníky, MED navíc mlha do dálky
(LightCLUT s ditheringem) a čáry rychlosti, HIGH navíc plynulé stínování, záře slunce (BlendCLUT) a tetelení horka (`WARP`).
Rozlišení se nemění.

## Race Sub-87 (`games/sub87/`)

Demo se dvěma misemi. Pravidla (`game.h`, `race.h`, `maps.h` z `maps.cjs`) jsou hra z ostatních strojů, `view.h` je její obraz,
`sx86.c` překládá její pakety G3P V2 Lite na příkazy G3P V3. Obrázky se z generátorů (`art.cjs`, `models.cjs`) kreslí znovu
ve 256 barvách; 3D modely transformuje `D.TRANSFORM`. Sestavení: `node games/sub87/build.cjs` (potřebuje `m68k-linux-gnu-gcc`),
potom `node demo/build.cjs`.

Šipky plavou, `Mezera` střílí (podržet = nabít), `X` nebo `M` mění zbraň.

Menu má nastavení GPU (rozlišení nemění): `LOW` bez efektů, `MED` vlnění vody (`WARP`), `HIGH` navíc paprsky světla
(BlendCLUT) a stínování modelů (Gouraud přes LightCLUT).

`Ctrl+1/2/3` (COMPAT, STANDARD, TURBO) obsluhuje sám stroj (`Machine.hotkey` v `emu/machine.js`), program o tom vědět nemusí.

## Menu, GPU a titulky

Každá hra má v menu nastavení GPU (`LOW`, `MED`, `HIGH`; mění jen efekty, ne rozlišení) a `ZBYSO AND GAABA 2027`.
Dungeon a Road: menu po startu, šipky vlevo/vpravo mění GPU, `Mezera` začne, šipka dolů menu vrátí.
Dungeon: `LOW` jednobarevná podlaha, `MED` texturovaná, `HIGH` i strop a rozptýlené stínování.
Road: `LOW` jen silnice a auta, `MED` hory, kopce a stromy, `HIGH` i hvězdy a pes.

**Sub-87 sprites.** The small pictures (shots, bubbles, blasts, mines, orbs, weeds, gates) are painted for this machine in `games/sub87/sprites.cjs` at 640×360: lit bodies, highlights, dithered glows. They share one sheet in the Game ROM.
