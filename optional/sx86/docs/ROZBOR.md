# SuperXT DREAM: rozbor před stavbou (2027-01-02)

Specifikace: [`SPEC.md`](SPEC.md) (v1.1).

## 1. Pravidla pro `optional/sx86`

- Vše je vlastní kopie uvnitř složky. Žádný `require`, `<script src>` ani odkaz ven.
- Pracuje se jen ve větvi `ultra`. Na `master`, `index-ultra.html` a ostatní složky se nesahá.
- JS je referenční implementace pro pozdější přepis do Rustu: moduly podle kapitoly 42.2, celočíselné
  jádro, typovaná pole, žádné objekty vznikající v horké smyčce, testovací vektory jako samostatná data.
- Každá převzatá kopie dostane záznam o původu (soubor a commit).

## 2. Co převzít

| Potřeba v SX86 | Zdroj v `optional/` | Jak |
|---|---|---|
| M68000-D | `m68k/M68K-Core.js` (483 ř.) | Převzít. Přidat vlastní instrukce v prostoru A-line. |
| POKEY | `m6502/POKEY.js` | Převzít. |
| SID 6581/8580 | `c64/SID.js` | Převzít, upravit hodiny a výstup. |
| Směšovač, panoráma | `a7800/Mixer.js` | Vzor, SX86 má víc zdrojů. |
| IMA ADPCM | `a7800/Dream.js` (dekodér a enkodér) | Převzít algoritmus. |
| Formát karty, HW okna | `a7800/Dream.js`, `pc/PC-Dream.js`, `g3p/` | Jen vzor. G3P V1/V2 není G3P V3. |
| G3P V3 | `g3p/G3P-Core.js` | Vzor: fronta příkazů, celočíselný trojúhelník, snapshot. Rasterizér je nový. |
| SX86 | `pc/PC-Core.js` | Jen jako referenci chování, viz kapitola 3. |
| SX87 | `pc/PC-FPU287.js` | Dekodér a binary64 část. Rozšířené operace dopsat, 80bit vypustit. |
| PIC, PIT, DMA, klávesnice | `pc/PC-Machine.js` | Vyjmout do samostatných modulů. 8237 nahradí SuperDMA. |
| Textové, CGA, EGA, VGA režimy | `pc/PC-Video.js`, `pc/PC-VGA.js` | Převzít jako kompatibilní cestu scanoutu. |
| BIOS | `pc/PC-BIOS.js` | Převzít a rozšířit (INT 10h, 13h, 16h, 60h, 67h). |
| FDD, HDD | `pc/PC-Floppy.js`, `pc/PC-IDE.js` | Převzít. |
| Tvorba obrazů FAT12/FAT16 | `pc/PC-Disk-Images.js` | Převzít pro diskety, HDD a Game Disk. |
| FreeDOS a DEBUG.COM | `pc/PC-EmbeddedAssets.js`, `pc/licenses/` | Převzít včetně licencí a zdrojů (asi 1,4 MB). |
| OPL2 | `pc/PC-OPL2.js` (94 ř.) | Nestačí: chybí bicí a přesné obálky. Přepsat. |
| PC speaker | `pc/PC-Audio.js` | Převzít. |
| Testy CPU | `test/hw/cpu-8088.json.gz`, harness | Zkopírovat (MIT). |

Nové bez předlohy: DTC, DreamCodec, SuperDMA, EMS, Copper, vrstvy, sprity, geometrická a kolizní
jednotka, DreamLink, plánovač, MCP.

Licence: převzatý kód je GPL-3.0 (PC-BIOS vychází z DOSBox-X). `sx86` i jeho přepis do Rustu tak
budou GPL-3.0, pokud se BIOS nenapíše znovu.

## 3. Výkon

Orientační měření na cloudovém stroji, Node 22, krátká smyčka o čtyřech instrukcích:

| Jádro | Výsledek |
|---|---|
| `PC-Core.js` v `PCMachine('xt')` | asi 10 mil. instrukcí/s |
| `M68K-Core.js` s plochou pamětí | asi 35 mil. instrukcí/s, 353 mil. taktů/s |

- TURBO chce 50 mil. taktů/s na SX86. `PC-Core` počítá pevně 4 takty na instrukci, tedy 12,5 mil.
  instrukcí/s. Ani na tomto stroji to nestíhá a na Celeronu N4020 bude hůř.
- SX86 proto potřebuje nové jádro: tabulkový dekodér, přímý přístup do RAM, cache dekódovaných
  instrukcí, bez větví protected mode. Testy 8088 ze `test/hw` ohlídají shodu.
- M68000 má na tomto stroji rezervu (TURBO chce 25 mil. taktů/s).
- Druhé riziko je scanout: 8 vrstev a 256 spritů v 640×360 skládaných po pixelech.
- Na N4020 nic změřeno není.

## 4. Nesrovnalosti a návrhy

| # | Problém | Návrh |
|---|---|---|
| 1 | DTC s maskou má blok 6 nebo 8 B, ale adresní vzorec počítá 4 a 6 B. | Maska jako samostatná rovina, 2 B na blok. Vzorec zůstane. |
| 2 | DTC4 s COLOR_KEY: interpolace může vrátit průhledný index a udělat díry. Kompresor neříká, co s průhlednými pixely. | Blok s průhledností má klíč jako A nebo B a CLUT pro jiné dvojice klíč nikdy nevrací. |
| 3 | Generování DTC CLUT nemá určené zaokrouhlení, metriku ani shodu. | `(2A+B+1)//3` po složkách, součet absolutních rozdílů, při shodě nižší index, `CLUT[A][A]=A`. |
| 4 | DTC cache nemá funkci pro výběr sady. | Číslo bloku AND 15. |
| 5 | Sprity a vrstvy: není řečeno, zda se skládají při scanoutu, nebo kreslí do framebufferu. | Skládat po řádcích při scanoutu, příkaz SPRITE kreslí do framebufferu. |
| 6 | Čas instrukcí SX86 není definován. | Vlastní tabulka taktů na třídu instrukcí. Bez ní nemají režimy taktu měřitelný význam. |
| 7 | Propustnosti DCC byly pro 25 MHz. | Škálovat s taktem (zapsáno v SPEC). |
| 8 | Specifikace chtěla Rust, stavíme nejdřív JS. | JS referenční, Rust potom. |

## 5. Co ve specifikaci chybí

Bez tohoto nejde psát BIOS, SDK ani hry:

1. Registry a binární formát příkazů G3P V3.
2. Descriptor spritu (32 B) a nastavení vrstev.
3. Kódování instrukcí Copperu.
4. Registry a descriptor SuperDMA.
5. Registry audio enginu a PCM/ADPCM kanálů.
6. Descriptor DTC pro INT 60h.
7. Registry vlastních instrukcí 0Fh a A-line (kódy jsou v `ABI-ISA.md`).
8. Řízení EMS na portech 0290h.

Tyto formáty navrhnu postupně, vždy před příslušným modulem, jako `docs/ABI-*.md`.

## 6. Navržené pořadí

1. Kostra: plánovač s časovou základnou 13,2 GHz, paměti, sběrnice, IRQ, režimy taktu, snapshot.
2. SX86 jádro, testy 8088 a měření výkonu. Na něm stojí rozhodnutí o všem dalším.
3. BIOS, textový režim, klávesnice, disketa: boot FreeDOS.
4. Dream karta: M68000-D, komunikace, SuperDMA, 320×180 a 640×360.
5. G3P V3 s DTC, potom DreamCodec.
6. Zvuk.
7. Sprity, vrstvy, Copper, geometrie.
8. SDK, Game ROM, Game Disk, tři dema.

## 7. Assembler a C kompiler

**Assemblery** (oba naše rozšířené procesory):

- SX86 [`../development/asm.js`](../development/asm.js): 8086 + 186 a rozšíření 0Fh, syntaxe NASM (podmnožina).
  Základ 8086/186 porovnává test na 1594 zdrojích s NASM na bajt.
- M68000-D [`../development/asm68k.js`](../development/asm68k.js): 68000 a instrukce A-line, kopie našeho MD-A68.
- Kódování vlastních instrukcí: [`ABI-ISA.md`](ABI-ISA.md).

Chybí: registry vlastních instrukcí, SX87, makra a sekce v SX86.

**C kompiler** (zatím nezačatý, dva výstupy: SX86 a M68000-D):

| Základ | Licence | Poznámka |
|---|---|---|
| `m68k/c68/MD-C68.js` (náš) | GPL-3.0 | Frontend v JS, backend M68000 hotový. Doplnit backend SX86 a 16bitový `int`. **Navrženo.** |
| SmallerC | BSD-2-Clause | Překládá sám sebe, ale 16bitový výstup je pro 80386+. Backend by se musel předělat a celý přepsat do JS. |
| Small-C 2.5 (v `pc/devtools`) | public domain | Běží v DOSu, jen velmi malá podmnožina C. |

Navržený postup: kopie frontendu do `development/`, dva backendy (SX86, M68000-D), jeden jazyk pro oba procesory.
