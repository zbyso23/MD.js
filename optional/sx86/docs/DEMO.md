# Demo karty, první řez

Spuštění: otevřít [`../demo/sx86-demo.html`](../demo/sx86-demo.html). Sestavení: `node demo/build.cjs`.

Program [`../demo/demo.s`](../demo/demo.s) běží na M68000-D; postavy a animace jsou v
[`../demo/models.cjs`](../demo/models.cjs), model karty v [`../emu/card.js`](../emu/card.js).

Ukazuje: tři režimy taktu, instrukce D.MATROT, D.MATMUL a D.SKIN, trojúhelníky se Z a světlem,
kompresi a texturování DTC2/DTC4, overlay, DREAM MONO, DAC s vlastní frekvencí a panorámou,
IMA ADPCM, POKEY, SID.

Zjednodušeno proti specifikaci:

- Host SX86 běží program [`../demo/host.c`](../demo/host.c) (přeložený `cc86`). BIOS, DOS ani disky nejsou; INT 60h a 61h
  obsluhuje firmware v [`../emu/machine.js`](../emu/machine.js). Program karty je předem v paměti od 2000:0000.
- Takt omezuje jen SX86 a M68000-D. Čas G3P, DTC a D.* je nula nebo hrubý odhad.
- **Registry karty od $F00000 a registry instrukcí D.\* jsou prozatímní** (popsané v `card.js`).
- DTC interpolační CLUT je nahrazena výpočtem v paletové rampě.

## Registry instrukcí D.* (prozatímní)

| Instrukce | Vstup | Výstup |
|---|---|---|
| D.MATID | – | matice (A0) |
| D.MATROT | tři úhly (A1), pivot (A2) | matice (A0) |
| D.MATMUL | matice (A1), (A2) | matice (A0) |
| D.SKIN | vrcholy x,y,z,kost (A0), matice (A1), počet D0 | vrcholy (A2) |
| D.TRANSFORM | vrcholy x,y,z (A0), matice (A1), počet D0 | vrcholy (A2) |
| D.FILL | (A0), hodnota D1, počet slov D0 | |
| D.COPY | (A0), počet slov D0 | (A1) |

Matice 3×4 v 16.16, úhel 65536 = celá otáčka.
