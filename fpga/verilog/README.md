# G3P ve Verilogu

Jádro karty G3P pro FPGA **Lattice ECP5 LFE5U-45F**, hodiny 50 MHz. Závazný popis je v [`docs/TECH_SPEC.md`](../../docs/TECH_SPEC.md), vzorem je `optional/g3p/G3P-Core.js`.

**Jedno jádro pro všechny karty.** Píše se V2, V1 a Lite jsou stejný kód s menší pamětí (`rtl/g3p_config.vh`). Příkazy mají všechny karty stejné.

## Stav

| Část | Stav |
|---|---|
| FIFO, čtení paketů, chyby 1, 2 a 3 | hotovo pro příkazy níže |
| CLEAR, MATERIAL, RECT, VSPAN, HSPAN, TRI_FILL | hotovo, všech šest materiálů |
| PRESENT | jen signál, že je plátno hotové; převod do formátu hostitele chybí |
| ASSET_* | paket se přečte a zahodí |
| Ostatní příkazy | zatím chyba 1 |
| 3D: matice, ořez, projekce, světlo, CALL | čeká |
| Registry, chyba 6, STAGE, sběrnice počítačů | čeká |

## Soubory

| Soubor | Obsah |
|---|---|
| `rtl/g3p_core.v` | čtení příkazů a řízení |
| `rtl/g3p_tri.v` | trojúhelník na řádky |
| `rtl/g3p_div.v` | dělička, bit za takt |
| `rtl/g3p_fill.v` | řádek na pixely, materiály |
| `rtl/g3p_canvas.v`, `rtl/g3p_fifo.v` | paměti |
| `rtl/g3p_top.v` | jádro s velikostí jedné karty, pro syntézu |
| `sim/run.cjs`, `sim/tb.v` | porovnání s `G3P-Core.js` |

## Simulace

`node sim/run.cjs [počet]`, potřebuje Icarus Verilog. Stejný proud příkazů jde do Verilogu i do `G3P-Core.js` a plátno se při každém PRESENT porovná bajt po bajtu. První je vektor `triangle` ze specifikace i s jeho otiskem, další jsou náhodné proudy pro všechny profily, včetně souřadnic přes celých 16 bitů.

Vypíše také, kolik z povoleného času (kapitola 10) jádro spotřebovalo. Je to součet za celý proud, ne kontrola každého příkazu zvlášť.

## Syntéza

`./synth.sh V1|LITE|LITE_ST|V2`, potřebuje Yosys a nextpnr-ecp5 (jde i `pip install yowasp-yosys yowasp-nextpnr-ecp5`). Naměřeno pro současný stav, tedy bez 3D, assetů, STAGE a sběrnic:

| Karta | LUT4 ze 43 848 | Klopné obvody | Bloky paměti ze 108 | Násobičky ze 72 | Nejvyšší frekvence |
|---|---:|---:|---:|---:|---:|
| V1 | 3634 | 1542 | 11 | 6 | 52 MHz |
| Lite (7800 Dream) | 3575 | 1544 | 13 | 6 | 50,5 MHz |
| Lite (ST, STE) | 3636 | 1550 | 17 | 6 | 58 MHz |
| V2 | 3600 | 1564 | 49 | 6 | 58 MHz |

Frekvence se mezi běhy o několik MHz mění a rezerva je zatím malá. Na skutečném čipu jádro nikdo nezkusil.
