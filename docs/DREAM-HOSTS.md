# Dream a G3P na ostatních strojích

**Návrh 0.1.** Rozšiřuje [`optional/a7800/DREAM.md`](../optional/a7800/DREAM.md), který platí pro Atari 7800. Dream je smyšlené rozšíření. Všechno o časování a konektorech je **návrh neověřený na železe**.

## 1. Jedno zařízení

Cílem je, aby **Dream a G3P byly jedno zařízení**: jedna deska, jeden čip FPGA, jeden konektor do počítače. Žádná nástavba ani druhá karta.

- **Jeden rozhodčí sběrnice.** Pořadí: video čip počítače, přenos G3P, 68000 z Dreamu, procesor počítače.
- **Vnitřní sběrnice.** 68000 z Dreamu krmí G3P přímo v čipu, sběrnici počítače k tomu nepotřebuje.
- **Paměť.** Dream má mimo 7800 **512 KB** (`$000000–$07FFFF` pro 68000): počítače nemají cartridge, ze které by 68000 četla data. Program pro 7800 se 128 KB běží dál. Paměť G3P je oddělená, jako na 7800. Na desce můžou být v jedné vnější RAM.
- **Data se nahrávají po dávkách.** I pomalá cesta z počítače do Dreamu stačí: při startu, mezi koly nebo po kouskách během hry. Co už v Dreamu leží, po sběrnici počítače znovu neputuje.
- **G3P může číst z RAM Dreamu (zatím neuděláno).** Seznamy povelů, modely a grafika by zůstaly u 68000 a G3P by si je bral přímo, místo aby je 68000 posílala bajt po bajtu do registrů. Šlo by o nový povel, staré programy se nemění.
- **Zpětná kompatibilita.** Registry G3P zůstávají, kde jsou. Program, který o Dreamu neví, běží beze změny, protože Dream je po zapnutí neviditelný.
- **Velikost čipu (odhad).** LFE5U-45, navržený pro samotnou G3P V2 Lite, na obě paměti nestačí. Buď LFE5U-85, nebo menší FPGA s vnější RAM. Ověří až syntéza.
- **Vlastní stereo výstup.** Směšovač (2× POKEY, SID, ADPCM) jde na konektor desky. Zvuk počítače se do něj nemíchá, leda kabelem.
- **Společný zvukový program.** Hra nahraje do Dreamu jeden program pro 68000 s hudbou a efekty. Počítač pak posílá jen čísla povelů do schránky. Zvuk je tak stejný na všech strojích a mění se jen zavaděč.

## 2. Přehled po strojích

| Stroj | Konektor | Registry Dream | Registry G3P | Obraz z G3P | Smí být pánem sběrnice |
|---|---|---|---|---|---|
| Atari 7800 | dvířka (viz DREAM.md) | `$0700` | `$0718` | MARIA čte z karty | ano |
| Apple IIe | slot 7 | `$C0F8` | `$C0F0` | DMA do DHGR, BURST | ano, `/DMA` |
| C64 | cartridge | `$DF00` (IO2) | `$DE00` (IO1) | DMA, BURST | ano, `/DMA` |
| ZX Spectrum 48K | hranový | porty se spodním bajtem `$AF` | `$BF`, `$7F` | DMA, BURST | ano, `/BUSRQ` |
| Atari 130XE | cartridge | `$D520–$D53F` (CCTL) | `$D500` | ANTIC čte okno `$A000` | ne |
| Atari ST, STE | cartridge | čtení od `$FA8800` | čtení `$FA8000–$FA8604` | kopíruje 68000 | ne |
| Amiga 500 | boční, Zorro II | deska `+$1000` | deska `+$00` až `+$5F` | DMA do chip RAM, BURST | ano |

Volné adresy jsou vybrané proti tomu, co v repu už používá G3P. Kolize s cizími periferiemi je potřeba ověřit: na C64 sedí na IO2 i rozšíření paměti REU, na ZX se port `$AF` musí zkontrolovat proti disketovým řadičům.

## 3. Apple IIe

Potřebuje **enhanced IIe se 128 KB**. II a II+ nemají double hi-res, //c nemá sloty.

### Slot a adresy

| Adresa | Obsah |
|---|---|
| `$C0F0–$C0F7` | registry G3P 0 až 7, stejné jako jinde |
| `$C0F8`, `$C0F9` | `D`, `R`: karta je tu |
| `$C0FA` | CONTROL Dreamu |
| `$C0FB`, `$C0FC`, `$C0FD` | schránka do 68000, schránka do 6502, příznaky |
| `$C0FE` | adresa do paměti Dreamu: tři zápisy, od nejnižšího bajtu |
| `$C0FF` | data, adresa se sama zvětšuje |

Slot 6 zůstává disketám, slot 4 Mockingboardu. Okno do paměti ani přímé registry POKEY a SID pro 6502 nejsou: hru i zvuk počítá 68000, 6502 jen čte disketu, klávesy a páčky a přepíná stránky. Na Apple II je to takhle hotové v emulátoru (`optional/apple2/Apple2-Dream.js`).

### Hodiny

Na slotu je signál 7M (polovina krystalu 14,318 MHz). Z něj si FPGA násobičkou udělá stejných 14,318 MHz, na kterých běží Dream v 7800. Synchronizuje se na Φ0, protože každý 65. cyklus NTSC je prodloužený. PAL stroje mají jiný krystal, tempo hudby proto musí řídit časovač Dreamu, ne počítání snímků.

### DMA

- `/DMA` (kontakt 22) zastaví procesor, karta pak budí adresu, data a R/W. Řetěz DMA IN a DMA OUT (27 a 24) se musí propojit i tehdy, když karta sběrnici nežádá.
- Jeden bajt za cyklus. Video čte v druhé půlce cyklu dál, takže obraz nebliká a paměť se občerstvuje.
- **Aux paměť.** Karta si před zápisem přepne `RAMWRT` (`$C004`, `$C005`) a potom vrátí původní stav, který přečte z `$C014`. `80STORE` musí mít program vypnuté.
- Přenos běží po jedné stránce: napřed 8 KB aux, potom 8 KB main.
- Během čtení diskety se neposílá, časování Disk II by se rozbilo.

### Obraz

Profil 9 karty G3P V2 Lite: plátno **140×192 v 16 barvách**. Barva plátna je přímo číslo barvy Apple II (stejné pořadí jako v lo-res). Pixel je přibližně dvakrát širší než vyšší.

- `SET_TARGET $2000` nebo `$4000` určí stránku. Jiná adresa je chyba 3.
- Celý obraz je 16 384 bajtů, tedy asi 16 ms stojícího procesoru. Snímek NTSC má 17 030 cyklů.
- **BURST** posílá jen změněné bajty. Program střídá obě stránky a zapíná `PAGE2` až po `DONE`.

### Zvuk

Slot nemá zvukový vodič. Deska má vlastní stereo konektor, reproduktor Apple II hraje zvlášť.

### Napájení

Referenční příručka dává všem slotům dohromady jen zlomek ampéru na +5 V. FPGA, 68000 v ní a paměti se musí změřit; s Mockingboardem a řadičem disket může být potřeba vlastní zdroj.

## 4. Ostatní stroje

- **C64.** Dream na IO2, G3P beze změny na IO1. `/DMA` smí klesnout jen podle pravidel z TECH_SPEC 11.3. Cartridge port nemá zvukový vstup.
- **ZX Spectrum.** Jen porty, okno do paměti chybí: program 68000 se nahrává proudem bajtů se samočinným zvyšováním adresy. Přestávky po 1536 bajtech a puštění sběrnice před `/INT` platí i pro 68000.
- **Atari 130XE.** Cartridge port neumí procesor zastavit. 68000 proto na paměť počítače nedosáhne a všechno dostává přes okno `$8000–$9FFF` (`/S4`) a registry.
- **Atari ST a STE.** Port je jen pro čtení a nemá přerušení. Povely i zvuková data se posílají stejným trikem jako u G3P, hodnotou schovanou v adrese.
- **Amiga 500.** Jedna deska AUTOCONFIG pro G3P i Dream. Paula a její zvuk zůstávají, Dream hraje vlastním výstupem.

## 5. Pořadí prací

1. **G3P V2 Lite na Apple IIe v emulátoru** (DMA a BURST). Hotovo, test `test/hw/g3p-apple2.test.cjs`.
2. Jádro Dreamu oddělit od emulátoru 7800, aby ho mohl použít kterýkoli stroj.
3. Dream ve slotu Apple II (hotovo, běží na něm THE SHADOW CASE, test `test/hw/g3p-shadow-apple2.test.cjs`, a SERPENTINE DELUXE s demem, test `test/hw/g3p-deluxe-apple2.test.cjs`), potom C64, XE, ZX, ST, Amiga.
4. Zvukový program pro THE SHADOW CASE (anglické STINY) a hra na všech strojích.
5. Příprava portů pro Apple II z verzí pro Atari 7800: RACE SUB-87, BOXER LEAGUE, SERPENTINE DELUXE, k prvním dvěma i dema.

## 6. Ověřit

- Apple IIe: DMA do aux přes `RAMWRT` na skutečné desce, zatížení sběrnice, odběr.
- Rozdělení kontaktů a mezní proudy podle referenčních příruček před návrhem desky.
- Model G3P v C (`optional/g3p/model/model.c`) zatím profil 9 nezná.
