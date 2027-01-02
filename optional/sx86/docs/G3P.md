# G3P V3: kreslicí příkazy a kolizní jednotka

Implementace: `emu/g3p.js` (referenční pro přepis do Rustu). Registry jsou zatím provizorní.

## Jak se příkazy posílají

- **Po jednom:** parametry do portů `F00020h+` (slova), číslo příkazu do `F00010h`.
- **Seznamem:** adresa seznamu do `F00020h/22h`, do `F00010h` číslo `7`. Záznam v paměti: `[příkaz][počet slov][parametry]`, konec `2Eh`.

Souřadnice jsou vždy v prostoru 640×360, karta je přepočítá podle režimu. Příkaz `1` (clear) vrací stav kreslení na výchozí.

## Příkazy (čísla v hex, parametry po slovech; `L` = 32 bitů, horní slovo první)

| č. | příkaz | parametry |
|---|---|---|
| 05 | TEXT | L řetězec, x, y, barva, měřítko |
| 10 | SET_TARGET | 0 back buffer, 1 overlay |
| 11 / 12 | SET_VIEWPORT / SET_SCISSOR | x, y, š, v |
| 13 | SET_TEXTURE | L adresa, formát, log2 š, log2 v, posun palety, příznaky (1 = perspektiva) |
| 14 | SET_LIGHT | banka, úroveň 0–255, dithering |
| 15 | SET_BLEND | 0 neprůhledně, 1 barva 0 průhledná, 2 BlendCLUT |
| 16 | SET_DEPTH | 0 vypnuto, 1 test a zápis, 2 jen test |
| 17 | SET_STENCIL | 0 vypnuto, 1 zapsat, 2 kreslit kde je, 3 kde není; +4 smazat |
| 18 | CLEAR_Z | |
| 19 | FILLRECT | x, y, š, v, barva, z |
| 1A | LINE | x0, y0, x1, y1, barva |
| 1B | TRI_FLAT | 3× (x, y, z), barva |
| 1C | TRI_GOURAUD | 3× (x, y, z, světlo), barva |
| 1D / 1E / 1F | TRI_TEX / _LIT / _BLEND | 3× (x, y, z, u, v) / (…, světlo) |
| 20 | QUAD | 4× (x, y, z, u, v) |
| 21 / 22 / 23 | SPRITE / _SCALE / _ROT | x, y, z, š, v, L adresa, formát, posun palety [, měřítko 8.8 [, úhel 0–65535]] |
| 24 | SPRITE_BATCH | L adresa pole, počet (záznam 11 slov jako SPRITE_ROT) |
| 25 | TILEMAP | L mapa, L grafika, log2 dlaždice, log2 š \| log2 v<<8, posun x, y, cíl x, y, š, v |
| 26 | SPAN | y, x0, x1, L u, L v, L du, L dv (16.16, na bod prostoru 640), světlo, z, výška |
| 27 | COLUMN | x, y0, y1, u, L v, L dv, světlo, z, šířka |
| 28 | WARP | x, y, š, v, amplituda, délka vlny, fáze |
| 29 | COPYRECT | odkud x, y, kam x, y, š, v |
| 2A / 2B | PALSET / PALFADE | index, RGB565 / barva RGB565, míra 0–256 |
| 2C | FENCE | hodnota; čte se z `F0000Ch` |
| 2D / 2E | FLIP / END | |
| 30 | MESH | geometrie v kartě: L adresa záznamů, délka, střed x, y, ohnisko x, y, blízká rovina, světlo x, y, z, okolní 0–7, L tabulka materiál → barva, příznaky (1 = plynulé stínování, bity 8–11 jeho banka LightCLUT; 2 = mlha, bity 12–15 její banka), 12 slov matice 8.8, u mlhy metry začátku a konce a nejnižší úroveň |
| 2F | BLIT | x, y, š, v, L adresa obrázku RAW8, délka řádku, výřez sx, sy, sw, sh, příznaky (1 = barva 0 průhledná) |

LightCLUT `[banka][úroveň][barva]` je na `180000h` (64 KiB), BlendCLUT `[zdroj][cíl]` na `190000h`; program je může přepsat.

## Copper

Nová instrukce `6` = přerušení: procesor dostane **úroveň 4** (vektor `70h`). Rozklad obrazu běží až po snímku procesoru,
takže přerušení přijde se zpožděním, ne uprostřed řádku (pro efekty po řádcích slouží instrukce Copperu).

## COL.* (A-line `A200h–A20Ah`)

Hodnoty jsou slova se znaménkem. `A0` první objekt, `A1` druhý, výsledek v `D0` (1 = zásah).

| instrukce | A0 | A1 | výsledek |
|---|---|---|---|
| col.aabb2 / aabb3 | x, y[, z], rozměry | totéž | D0 |
| col.circle / sphere | střed, poloměr | totéž | D0, D1 = vzdálenost² |
| col.ray2 / ray3 | počátek, směr | kvádr | D0, D1 = t (16.16) |
| col.segment | x0, y0, x1, y1 | totéž | D0, D1/D2 = průsečík |
| col.tri | počátek, směr | 3 body | D0, D1 = t (16.16) |
| col.mask | x, y, š, v, L obrázek | totéž | D0 (pixelově přesně, 0 = prázdno) |
| col.batch | kvádr 2D | pole kvádrů, D0 = počet | D0 = zásahů, D1 = první (-1 žádný), do A2 indexy (A2=0 nezapisovat) |
| col.grid | odkud x, y, kam x, y (buňky 8.8) | mapa bajtů, D0 = šířka \| výška<<16 | D0 buňka (0 nic), D1 index, D2 vzdálenost po paprsku 16.16, D3 místo na stěně 0–255 (+256 stěna sever–jih) |

## Demo `sx86-dungeon.html` (zdroj `demo/dungeon.c`)

2.5D: `col.grid` vrhá 160 paprsků, podlaha jsou `SPAN`, stěny `COLUMN` s hloubkou, psi `SPRITE_SCALE`, mapka v overlayi.
Pohyb jde podle počítadla 60 Hz, ve všech režimech je stejně rychlý. Obrázky za sekundu: COMPAT 15, STANDARD a TURBO 30
(omezuje hodiny procesoru; kreslení G3P se zatím nepočítá do času).

G3P MESH, further flags: 4 = the corners keep their z for the depth test (Sub-87), 8 = smooth shading about the screen line in word 27.
