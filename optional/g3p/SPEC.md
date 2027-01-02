# G3P: PICO V1 a V2

**ABI 0.3.** Smyšlený grafický koprocesor, vznikl pro MD.js Ultra. PICO V1 je pro osmibitové počítače a od ABI 0.3 má 96 KB a **všechny 3D příkazy** z kapitoly 9. V2 je pro Amigu 500. Kreslí do vlastní paměti a hotový obraz předá původnímu video čipu v jeho formátu. Vlastní výstup na monitor nemá.

Přesný popis pro stavbu čipu, zapojení konektorů a testovací vektory: [`docs/TECH_SPEC.md`](../../docs/TECH_SPEC.md).

Emulátor ukazuje, že rozhraní a dema fungují. **Není to důkaz, že by karta fungovala ve skutečném počítači.** Body k ověření na železe jsou v kapitole 8.

## 1. Paměť V1, 96 KB

| Adresa | Velikost | Obsah |
|---|---:|---|
| $0000 | 16 KB | plátno, 4 bity na pixel, levý pixel v horní polovině bajtu |
| $4000 | 2× 8 KB | obraz ve formátu hostitele (na Atari dvě banky) |
| $8000 | 60 KB | assety; ZX a C64 mají 68 KB od $6000, protože jim stačí jedna banka |
| $17000 | 4 KB | fronta příkazů |

Materiálů je 256, assetů 64. Po resetu je každý materiál plná barva 0.

## 2. Registry

| n | Čtení | Zápis |
|---|---|---|
| 0 | STATUS | nic |
| 1 | – | DATA: bajt do fronty |
| 2 | – | CONTROL |
| 3 | PROFILE | PROFILE, jen když karta nic nedělá |
| 4 | ID `$50` | nic |
| 5 | ABI `3` | nic |
| 6 | kód chyby | nic |
| 7 | CAPS: bit 0 vždy, bit 1 3D příkazy, bit 2 obraz v okně, bit 3 V2 Lite, bit 4 V2 | nic |

**STATUS:** 0 `READY`, 1 `BUSY`, 2 `DONE`, 3 `STAGED`, 7 `ERROR`.

- `READY` znamená místo na **celý největší paket (257 B)**. Hostitel se ptá jednou za paket, ne před každým bajtem.
- `STAGED`: obraz je převedený a čeká na COMMIT.
- `DONE`: obraz je u hostitele (na Atari už když je připravený). Smaže ho ACK nebo začátek dalšího přenosu (na Atari další PRESENT), aby ho hostitel stihl vidět, i když už posílá další snímek.
- `ERROR` drží do RESET. Fronta se vyprázdní a další příkazy se zahazují.

**CONTROL:** 1 `RESET`, 2 `ACK`, 4 `COMMIT`, 8 `HOLD`, 16 `FREE`, 32 `MAP`, 64 `UNMAP`, 128 `BURST`.

- Bez HOLD začne přenos hned po PRESENT. S HOLD karta počká na COMMIT, který patří do přerušení na konci obrazu. FREE vrátí výchozí stav.
- Na Atari se čeká na COMMIT vždycky. MAP a UNMAP připojí a odpojí okno `$A000–$BFFF`, po zapnutí je odpojené.
- RESET nesahá na paměť hostitele ani na připojení okna.
- **BURST** posílá do počítače jen to, co se od minulého obrazu změnilo. Karta si při PRESENT porovná nový obraz se starým a u každého bajtu (V2 slova) si poznamená, jestli je jiný. Cílový buffer může být o jeden nebo dva obrazy pozadu, takže funguje i střídání dvou bufferů. Jiný nebo neznámý buffer dostane obraz celý. RESET ho vypne, změna profilu způsobí, že další obraz přijde celý. Podmínka: do míst, kam píše karta, program sám nekreslí (nebo si po takovém zásahu vyžádá celý obraz změnou profilu). Na Atari 8bit, na Dreamu a ST nedělá nic: tam se obraz do paměti počítače neposílá.

**Chyby:** 1 neznámý příkaz, 2 špatná délka, 3 špatný parametr, 4 asset chybí nebo zápis mimo něj, 5 plná paměť assetů, 6 přetečení fronty, 7 špatný profil nebo změna za běhu.

| Hostitel | Registry | DATA navíc |
|---|---|---|
| ZX Spectrum | porty `$D0BF`, `$D1BF` … `$D7BF` | každý port se spodním bajtem `$7F` |
| C64 | `$DE00–$DE07` (IO1) | |
| Atari XL/XE | `$D500–$D507` (CCTL) | |

DATA má na ZX vlastní spodní bajt, protože `OTIR` a `OUTI` mají v horním bajtu čítač.

## 3. Profily

| ID | Hostitel | Plátno | Obraz |
|---|---|---|---|
| 1 | ZX | 128×96 | 256×192, 6912 B od `$4000` |
| 2 | C64 | 160×100 | multicolor bitmapa 8000 B od `$2000`, řádky dvakrát |
| 5 | C64 | 160×200 | totéž 1:1 |
| 3 | Atari | 80×96 | ANTIC E 160×192, pixely 2×2 |
| 4 | Atari | 160×192 | ANTIC E 1:1 |
| 7 | Atari | 160×96 | ANTIC E, řádky dvakrát |

- **ZX:** z každé buňky 8×8 zůstanou dvě nejčastější barvy (při shodě nižší index). Papír je ta častější. Ostatní pixely dostanou tu z nich, která se liší v méně složkách RGB, při shodě papír. Jas určuje papír, u černého papíru inkoust. Buňky se posílají po řadách shora, tedy před paprskem.
- **C64 a Atari** použijí z barvy jen spodní dva bity. Barvy samotné nastavuje hostitel.
- **Atari:** prvních 100 řádků je od `$A000`, zbylých 92 od `$B000`, protože ANTIC sám nepřejde přes 4 KB.

## 4. Příkazy

Paket je `kód, délka, data`. Dvoubajtové hodnoty mají první nižší bajt. Souřadnice jsou se znaménkem, šířky a výšky bez. Pravý a spodní okraj už do tvaru nepatří. Všechno se ořízne o plátno.

| Kód | Název | Data | Délka |
|---|---|---|---:|
| 01 | CLEAR | barva | 1 |
| 02 | MATERIAL | id, typ, c0, c1, měřítko 1–32, seed | 6 |
| 03 | RECT | x, y, š, v, materiál | 9 |
| 04 | VSPAN | x, y0, y1, materiál | 7 |
| 05 | HSPAN | y, x0, x1, materiál | 7 |
| 06 | TRI_FILL | x0, y0, x1, y1, x2, y2, materiál | 13 |
| 07 | ASSET_DEFINE | id, š:u16, v:u16 | 5 |
| 08 | ASSET_WRITE | id, posun:u16, data | 3+n |
| 09 | BLIT | id, x, y, klíč | 6 |
| 0A | SCALE | id, x, y, š, v, klíč | 10 |
| 0B | LAYER | id, x, y, š, v, posun x, posun y, klíč | 14 |
| 0C | ASSET_RESET | – | 0 |
| 0D | WALL | x, y0, y1, šířka:u8, materiál, u:u8, dv:u16 | 11 |
| 0F | PRESENT | – | 0 |

- **Klíč** 0–15 je průhledná barva, 255 znamená bez průhlednosti.
- **Asset** má 4 bity na pixel a řádek zaokrouhlený na celé bajty. Nová definice se stejnou velikostí v bajtech jen změní rozměry, jiná velikost je chyba 4. Celou paměť uvolní ASSET_RESET.
- **SCALE** bere pixel `floor(i · zdroj / cíl)`. **LAYER** asset opakuje dokola, posun smí být záporný.
- **WALL** je sloupec zdi. Vzor začíná na jeho horním okraji: `v = (y − y0) · dv / 256`. Pro zeď vysokou `h` pixelů a 64 dílků vzoru je `dv = 16384 / h`.
- **PRESENT** nemaže plátno. Další kreslení může začít hned, čeká až druhý PRESENT, dokud první obraz neodejde.

### Trojúhelník

Vrcholy leží na rozích pixelů a rozhoduje střed pixelu. Na řádku `y` je kraj hrany z `(xa, ya)` do `(xb, yb)`, `yb > ya`:

`x = xa + ceil(((xb − xa) · (2(y − ya) + 1) − d) / 2d)`, kde `d = yb − ya`.

Kreslí se od menšího kraje včetně po větší bez něj. Sousední trojúhelníky se tak nepřekryjí ani mezi nimi nevznikne mezera. V hardwaru stačí jedno dělení na hranu a pak jen sčítání.

### Materiály

`X = floor(x / měřítko)`, `Y = floor(y / měřítko)`. Souřadnice se počítají od rohu obdélníku (RECT), od vršku sloupce (WALL), jinak od rohu plátna.

| Typ | Kdy je c1 |
|---|---|
| 0 plná barva | nikdy |
| 1 šachovnice | `X + Y` je liché |
| 2 šum | `H(X, Y, seed) < 64` |
| 3 pruhy | lichý pruh; seed 0 vodorovné, 1 svislé, 2 a 3 šikmé |
| 4 mřížka | `x` nebo `y` je násobek měřítka |
| 5 cihly | spára; cihla má dvě měřítka na šířku, liché řady jsou posunuté o jedno |

Tabulka šumu je `P[i] = (i(i+1)/2 mod 256) xor $A5`, `H = P[P[P[seed xor Xlo] xor Ylo] xor (Xhi + Yhi)]`.

## 5. Snímek

1. HOLD jednou na začátku.
2. Hlavní smyčka: počkat na `READY`, poslat příkazy, nakonec PRESENT, a hned kreslit další snímek.
3. Přerušení na konci obrazu: když je `STAGED`, zapsat COMMIT.

## 6. Čas v emulátoru

Karta má vlastní hodiny, **předpoklad 25 MHz**. Příkaz se provede naráz a karta je pak zaneprázdněná tolik taktů, kolik by zhruba potřebovala: bajt paketu 1, pixel výplně 1, pixel assetu 1,5. Je to odhad, ne měření.

- **C64:** jeden bajt za cyklus, procesor stojí, VIC-II má přednost.
- **ZX:** jeden bajt za 3 T. Po 1536 bajtech karta sběrnici na 700 T pustí a nikdy ji nedrží přes přerušení. Během kreslení obrazu čeká na ULA.
- **Atari:** nic se nekopíruje, ANTIC čte rovnou z karty.

## 7. Změny

**0.3:** V1 má 96 KB místo 64, 3D příkazy, 256 materiálů, 64 assetů a profil 7. Programy pro 0.2 běží dál.

**0.2 proti návrhu 0.1:**

Přísnější `READY`, bit `STAGED`, HOLD a společný COMMIT, MAP a UNMAP, ASSET_RESET, WALL, čísla chyb, počátky vzorů, přesné pravidlo trojúhelníku a jiné porty na ZX. Původní `$E7` patří microdrive v ZX Interface 1.

## Demo G3P ULTRA

Zdrojáky jsou v `demo/`, sestaví je `node build.cjs` vlastními assemblery z repa. C64 a Atari sdílejí `scenes.a65`, ZX má `scenes.z80`. Rychlost naměřená v emulátoru:

| Scéna | C64 | ZX | Atari XE |
|---|---:|---:|---:|
| Parallax, 3 vrstvy a měřítko | 50 | 50 | 50 |
| Silnice | 32 | 37 | 50 |
| Dungeon, raycasting na procesoru | 21 | 28 | 31 |
| 3D tělesa, 208 trojúhelníků, otáčí a stínuje karta | 50 | 50 | 50 |

ZX číslo je z jádra ve studiu, které nemá contended memory. Program i data proto leží od `$8000`.

## 8. Co je potřeba ověřit na skutečném stroji

- **ZX:** cizí pán sběrnice není brzděný ULA jako Z80, kolizím musí předejít sám. Horní paměť potřebuje občerstvování, proto přestávky v přenosu. Porty zkontrolovat proti skutečným periferiím.
- **C64:** časování `/DMA` proti BA a kolize s cartridge na IO1, například EasyFlash.
- **Atari:** časování paměti karty při čtení ANTICem. Systém XL/XE hlídá změnu cartridge: při MAP a UNMAP je nutné zkopírovat TRIG3 (`$D013`) do GINTLK (`$03FA`) dřív, než přijde VBI.
- Napájení, převod úrovní a chování při resetu.

## 9. G3P V2 pro Amigu 500

V2 má 256 KB paměti a kreslí do bitplánů. Příkazy v téhle kapitole umí od ABI 0.3 i V1.

### Paměť

| Obsah | 320 bodů | 640 bodů |
|---|---:|---:|
| Plátno | 40 KB | 80 KB |
| Hotové bitplány | 40 KB | 80 KB |
| Assety | 144 KB | 64 KB |
| Fronta příkazů | 16 KB | 16 KB |
| Pracovní paměť | 16 KB | 16 KB |

Přepnutí mezi šířkou 320 a 640 bodů assety uvolní.

| Profil | Obraz |
|---|---|
| 16 | 320×256, 4 bitplány za sebou |
| 17 | 640×256, 4 bitplány |
| 18 | 320×200, 4 bitplány; zbytek obrazu patří hostiteli |

### Zapojení

Deska Zorro II, 64 KB I/O, výrobce 2011 (číslo pro prototypy), produkt 1. Adresu jí přidělí systém, program ji najde přes `expansion.library`.

| Adresa od začátku desky | Význam |
|---|---|
| `$00–$0E`, sudé | osm registrů, horní bajt |
| `$20–$3F` | proud příkazů, bajty v pořadí v paměti; jde zapisovat i `move.l` |
| `$40–$5F` | totéž, ale každé slovo má bajty prohozené, takže 68000 posílá čísla rovnou |

Karta zapisuje do chip RAM jako pán sběrnice, nejvýš slovo za dva barvové takty a jen ve volných slotech. Po 64 slovech pustí procesor ke slovu.

**Kde se čekalo:** celý obraz 320×200 má 16 000 slov a po dobu přenosu nemá 68000 sběrnici, takže stál asi 30 % času. Přitom se mezi dvěma obrazy nezmění 58 až 98 % slov. S BURST jde na obraz 2 až 12 KB místo 32. Čipů Amigy se to netýká, Agnus přiděluje kartě sběrnici stejně jako dřív.

| Obrázků za sekundu, 30 sekund hraní | celý obraz | BURST | KB na obraz |
|---|---:|---:|---:|
| Amiga: STINY | 34 | 50 | 2 |
| Amiga: SERPENTINE DELUXE | 33 | 49 | 6 |
| Amiga: RACE SUB-87 | 33 | 48 | 8 |
| Amiga: BOXER LEAGUE | 23 | 30 | 12 |
| C64: STINY | 24 | 31 | 0,2 |
| C64: SERPENTINA | 18 | 22 | 1,2 |
| C64: SERPENTINE DELUXE | 13 | 15 | 1,1 |
| C64: BOXER LEAGUE | 12 | 13 | 1,8 |
| ZX: STINY | 40 | 50 | 0,1 |
| ZX: SERPENTINA | 22 | 28 | 0,7 |
| ZX: SERPENTINE DELUXE | 19 | 22 | 1,1 |
| ZX: BOXER LEAGUE | 21 | 25 | 1,3 |

### Příkazy 3D (všechny karty)

| Kód | Název | Data | Délka |
|---|---|---|---:|
| 20 | SET_TARGET | adresa:u32 | 4 |
| 21 | SET_CAMERA | střed x, střed y, ohnisko:u16, blízká rovina:u16 (8.8) | 8 |
| 22 | TRI3 | 3× (x, y, z v 8.8), materiál | 19 |
| 23 | SET_MATRIX | 3×4 čísla 8.8 po řádcích | 24 |
| 24 | TEX_VSPAN | x, y0, y1, asset, u, v0, dv, klíč | 14 |
| 25 | TEX_HSPAN | y, x0, x1, asset, u0, v, du, klíč | 14 |
| 26 | CALL | asset, posun:u16, délka:u16 | 5 |
| 27 | LIGHT | x, y, z směru ke světlu (−127 až 127), základ 0–7 | 4 |
| 28 | TRI3N | jako TRI3 a normála 3× s8 | 22 |
| 29 | SET_VIEW | 3×4 čísla 8.8 | 24 |

- **SET_TARGET** platí pro další PRESENT, V1 a V2 Lite ho nepoužijí. Bez něj je PRESENT chyba 3.
- **SET_VIEW** nastaví pohled a zároveň výslednou matici. **SET_MATRIX** ji nahradí součinem pohled × matice. Hostitel tak u postavy počítá jednu matici a kosti jen posílá.
- **Souřadnice kamery:** x doprava, y dolů, z od nás. Projekce je `x = cx + floor((2·f·X + Z) / 2Z)`, stejně y. Před ní se trojúhelník ořízne na blízkou rovinu.
- **TRI3N** se kreslí, jen když jeho vrcholy jdou na obrazovce po směru hodin. Normála míří ven. Směr světla je v souřadnicích kamery. Materiál se posune o `min(7, základ + (N·L >> 11))`, materiály tedy tvoří osmice od tmavé po světlou.
- **CALL** přehraje příkazy uložené v assetu. Nesmí v nich být další CALL, PRESENT ani práce s assety.
- **Hloubku karta neřeší.** Pořadí určuje hostitel.

### STINY

Hra pro V2 je v `demo/amiga/`, sestaví ji `node build.cjs` a potřebuje 1 MB RAM.

- `scene.cjs`: dvě místnosti jako tělesa a path tracer, který z nich udělal šest pozadí (`rooms.bin.gz`).
- `picture.cjs`: převod do 16 barev, masky nábytku oříznuté na místa, kam se dá schovat, a komprese.
- `actor.cjs`: dvě postavy, asi 450 a 500 trojúhelníků, 11 kostí a 9 pohybů.
- `sound.cjs`: spočítané zvuky a hudba. `game.c`: pravidla, kamery, protihráč.

V emulátoru běží souboj kolem 50 obrázků za sekundu (bez BURST 34). Rychlost počítá s kartou na 25 MHz a s odhadem jejích taktů, není to měření hardwaru.

### V2 Lite v Atari 7800 Dream

Všechny příkazy V2 a 128 KB, z toho 72 KB na assety. Má jediný profil 6: 160×192, 12 barev a pozadí. Obraz čte MARIA rovnou z karty, SET_TARGET nemá účinek. Registry jsou na `$200031–$20003F`, proudy slov na `$200040` a `$200060`, podrobnosti v [`docs/TECH_SPEC.md`](../../docs/TECH_SPEC.md), kapitola 15. V `demo/dream/` je hra STINY pro 7800, sestaví ji `node build.cjs`. Pravidla, kamery a postavy má společné s Amigou (`demo/amiga/duel.h`).

### V2 Lite v Atari ST a STE

Port pro cartridge je jen pro čtení, příkazy se proto posílají jako adresy čtení. Profil 8 má 320×160 bodů v 16 barvách, hotový obraz leží na `$FA0000` a 68000 ho kopíruje na obrazovku. Na assety zbývá 74 KB. Adresy a příklad jsou v [`docs/TECH_SPEC.md`](../../docs/TECH_SPEC.md), kapitola 16. `demo/st/` je hra STINY, sestaví ji `node build.cjs`. Pozadí má v kartě jen právě zobrazená kamera, spodních 40 řádků je panel. V emulátoru asi 31 obrázků za sekundu na ST i STE.

### V2 Lite v Apple IIe

Slot 7, registry `$C0F0–$C0F7`, profil 9: 140×192 v 16 barvách (double hi-res), barva plátna je číslo barvy Apple II. `SET_TARGET $2000` nebo `$4000`, přenos přes `/DMA` jeden bajt za cyklus, BURST posílá jen změny. Emulátor: `Apple2.create(rom, {g3p: true})`. Zapojení a Dream: [`docs/DREAM-HOSTS.md`](../../docs/DREAM-HOSTS.md).

### STINY na osmibitech

`demo/stiny8/` je tatáž hra pro ZX Spectrum, C64 a Atari XE na V1. Sestaví ji `node build.cjs`, potřebuje cc65 a sdcc. Modely, pózy, nábytek v popředí i stín leží v kartě jako hotové příkazy. Procesor pošle za postavu jeden SET_VIEW a jedenáct dvojic CALL, asi 190 bajtů. Změřeno v emulátoru:

| | C64 | ZX | Atari XE |
|---|---:|---:|---:|
| Obrázků za sekundu | 31 | 50 | 40 |
| Trojúhelníků na obě postavy | 694 | 694 | 694 |
| Póz | 44 | 44 | 38 |

### SERPENTINA

`demo/serpentina/` je závod dvanácti aut na čtyřech tratích pro ZX Spectrum, C64 a Atari XE. Sestaví ho `node build.cjs`, potřebuje cc65 a sdcc.

- Trať je řetěz dílků po 6 m, 240 na okruh. V kartě je jeden dílek ve třech podobách. Procesor posílá pro každý z dvaceti viditelných jen SET_VIEW se zkosenou maticí (zatáčka a svah) a CALL, tedy 33 bajtů.
- Auto má jeden uložený model, barvu mu dá krátký uložený seznam MATERIAL před ním. Kulisy stojí v souřadnicích dílku, takže vlastní matici nepotřebují.
- Na C64 a Atari je jedna ze čtyř barev nad obzorem nebe a pod ním tráva. Hranici přepíná přerušení zároveň s novým obrazem.
- Pravidla běží 25krát za sekundu nezávisle na kreslení.

| | C64 | ZX | Atari XE |
|---|---:|---:|---:|
| Obrázků za sekundu po startu, při plném poli aut | 16 | 18 | 24 |

### SERPENTINE DELUXE

`demo/deluxe/` je závod ve 3D pro 7800 Dream, ST, STE a Amigu, sestaví ho `node build.cjs`. Hra je jeden soubor `race.h`, stroje mají jen `dream.c`, `st.c` a `amiga.c` s kartou, obrazem a zvukem.

- **Trať** (`track.cjs`) je uzavřená křivka v prostoru rozdělená na 235 dílků po 5 m. Každý dílek má v kartě vlastní seznam trojúhelníků, celkem 58 KB. Pořadí kreslení je pro každé místo spočítané předem.
- **Procesor násobí málo:** SET_VIEW pošle jednou za obraz jen natočení, posun každého dílku pošle jako SET_MATRIX a vynásobí ho karta.
- **Fyzika** je jedno pravidlo: auto drží, dokud ho silnice tlačí (gravitace a zakřivení krát čtverec rychlosti). Z toho vychází looping, hrby i skoky. Auto je těžké: plyn a brzda nabíhají postupně, bez plynu dlouho dojíždí, boční síla roste s tím, jak silnice auto tlačí (v dolíku drží, na hrbu klouže), a po dopadu se zhoupne na pérech.
- Pozadí jsou trojúhelníky, které se jen otáčejí a neposouvají.
- **Zvuk Dreamu:** motor a brzdy hraje TIA, ADPCM k tomu přidává charakter motoru, v menu bicí. Hudbu hrají dva POKEYe.
- **Generátor a editor** (`gen.h`): trať je jedno číslo tvaru (0 až 99) a šest prvků, takže stejné nastavení dá na všech strojích stejnou trať. 68000 projde uzavřený okruh po metrech, rozdělí ho na 235 dílků, spočítá osy, klopení, pořadí kreslení a trojúhelníky pošle rovnou do karty. Na Dreamu to trvá asi 6 sekund, na ST 11 a na Amize 12. Trať se neukládá, po vypnutí zmizí.
- Na Dreamu leží modely parádní trati v bankách cartridge, v RAM jsou jen tabulky.

| | 7800 Dream | ST a STE | Amiga 500 |
|---|---:|---:|---:|
| Obrázků za sekundu v závodě | 60 | 30 | 49 |

Pravidla běží 50krát za sekundu. Na Dreamu se proto auta kreslí i mezi dvěma kroky, posunutá o jejich část. Kamera jede po hladké křivce přes tři dílky a dohání auto se zpožděním, auto má boční setrvačnost a pérování.

### SERPENTINE DELUXE na 8 bitech

`demo/deluxe8/` je menší verze téhož pro C64, Atari XE a ZX Spectrum s V1, sestaví ji `node build.cjs`, potřebuje cc65 a sdcc. Ovladače strojů bere ze `serpentina/`, násobení a kartu ze `stiny8/`.

- **Co se vešlo:** tři tratě s loopingem, vývrtkou, skokem, hrby a kopcem, čtyři soupeři, čtyři kola, čtyři barvy auta. Generátor, editor a formule zůstaly na 16 bitech.
- **Trať** má na dílek 20 bajtů: místo, osy, zakřivení, rychlost a co stojí vedle. Opakující se pořadí kreslení se ukládají jednou. Trojúhelníky z toho spočítá procesor a pošle do karty, trvá to asi 5 sekund, proto se mění jen při volbě jiné trati.
- **Za jeden obraz** pošle procesor natočení kamery a pro nejvýš 18 dílků jen posun (SET_MATRIX) a CALL, 33 bajtů na dílek.
- **Pravidla** jsou stejná jako na 16 bitech, jen 25krát za sekundu.
- C64 a Atari mají na obraz čtyři barvy: noc a silnici, zem, bílou a červenou. Obzor se naklání s autem, takže nebe nemůže mít vlastní barvu.

| | C64 | ZX | Atari XE |
|---|---:|---:|---:|
| Obrázků za sekundu v závodě | 15 | 22 | 18 |

### RACE SUB-87

`demo/sub87/` je střílečka pro 7800 Dream (cartridge 512 KB), ST, STE a Amigu 500 (disketa, 1 MB). Sestaví ji `node build.cjs [dream|amiga|st] [full|demo]`. Má pět misí, demo (jen ST) první dvě: mapy, obrázky, modely a hudba ostatních v něm nejsou.

- `maps.cjs`: mapy všech pěti misí jako data a výpočet, že se dají proplout. `plan.cjs` je nakreslí.
- `game.h`, `view.h`: pravidla a obraz, společné pro oba stroje, 50 kroků za sekundu. `dream.c` a `amiga.c` mají kartu, obraz a zvuk.
- **Skála** se počítá po sloupcích 16 bodů a čeká v kartě ve 22 assetech dokola. Posun obrazu tak nic nekopíruje.
- `art.cjs`: barvy, sprity, pozadí a povrch skal jako funkce bodu. `models.cjs`: ponorka, nepřátelé a věž, dohromady kolem 660 trojúhelníků.
- `race.h`: závod uprostřed páté mise, pohled zezadu do tunelu. Díl tunelu je jeden seznam 16 trojúhelníků v kartě, zatáčky dělá matice, která ho zkosí od kruhu ke kruhu. Kreslí se odzadu, překážky a soupeř mezi díly.
- `music.cjs`: takt trvá 80 kroků hry. První boss se otevírá v druhé půlce každých čtyř taktů své hudby, druhý, když se zastaví obě turbíny. Drakovi jde rozbít jen svítící článek venku z trubky. Dráhu počítá jen hlava, články čtou, kudy proplula. Ďas s lucernou drží odstup od ponorky, a tak se dá nalákat nad erupci, která mu rozbije krunýř. Poslední boss má tři životy; střely v druhém zastavují tři otáčivé kruhy s mezerou, počítá se úhel a vzdálenost.
- `sound.cjs`: spočítané efekty, hlas je espeak-ng.
- **Scény:** v kartě je vždy jen to, co potřebuje titulní obrazovka nebo právě hraná mise. Při změně se assety zahodí a nahrají znovu. Na Amize jsou obrázky zabalené, rozbalí se až při nahrávání do karty (asi vteřina).
- **Zbraně** se otevírají po misích: druhá přidá odrazový laser, třetí laser, nejvyšší úrovně přijdou od čtvrté, nova v páté.
- **Speciální útoky bossů** se vždy ohlásí nápisem a dá se jim uhnout. Perla postaví z koulí zeď s mezerou a srdce zůstane chvíli nechráněné. Turbíny Titanu vtahují ponorku, zastavená netáhne. Drak proletí celý obraz tam, kde blikala čára. Lantern zhasne a pošle malá světla. SUB-86 a jádro pálí do dvou až tří z pěti drah, ostatní jsou bezpečné.
- **Vlny nepřátel** jsou smíšené: každý třetí může být jiný druh (pátý údaj v `maps.cjs`) a každá mise začíná jinak. Bublinek je polovina, místo nich je ve vlnách o třetinu víc nepřátel.
- V menu třikrát nahoru a třikrát dolů přidá řádek s cheaty a výběr mise.

**ST a STE** (`st.c`, `small.cjs`, `rocks.h`): 124 KB obrázků Amigy se muselo vejít do 74 KB karty.

- Voda má dvojnásobné body a kývá se po pruzích. Město se ukládá po dílech, jen tak vysoké, jak stojí.
- Sloupec skály drží jen povrch a deset bodů stínu, vnitřek je dlaždice 64×64. Balvany jsou samostatné obrázky, ocel se skládá z jednoho plátu.
- Obraz má 160 řádků ze 176 a posouvá se za ponorkou. Panel pod ním kreslí procesor, a to jen buňky, které se změnily.
- STE přehrává výbuchy a hlasy přes DMA, ST hlasitostí třetího hlasu YM2149 z časovače A.

V emulátoru 50 obrázků za sekundu na 7800, na Amize kolem 48, při plné palbě méně, na ST 21 až 27.

#### 8 bitů (G3P V1)

`demo/sub8/` je menší verze pro C64, Atari XE a ZX Spectrum 48K: `node build.cjs [c64|xe|zx]`, potřebuje cc65 a sdcc. Mapy, kresby a hudbu bere ze `sub87/`. Má pět misí a pět bossů se speciálními útoky, závod v tunelu v ní není.

- **Karta:** C64 kreslí v profilu 5 (160×200), XE v profilu 4 (160×192), tedy v plném rozlišení. Modely mají 667 trojúhelníků. Natočení leží v kartě jako 163 hotových matic, procesor posílá jen místo a dva `CALL`.
- **Skála** je prstenec 176×176 bodů v kartě. Procesor do něj po řádcích dopisuje nový sloupec a na obraz jde jedním příkazem LAYER.
- **Pravidla** běží 25krát za sekundu v bajtech. Pohyb, zásahy a příkazy pro kartu jsou v assembleru (`card65.s`).
- **C64:** barva pozadí se mění rastrem, na hranicích dvou barev se střídají řádky. Každá řada znaků má vlastní odstín kovu a skály. Ponorka jsou dva vícebarevné sprity a plamen. PRG obsahuje dva zabalené programy, první naplní kartu.
- **Atari XE:** nový odstín vody každé čtyři řádky (DLI), v menu duha po řádcích. Ponorka jsou čtyři hráči, plamen střely. Systém je vypnutý a pod ním leží data, hudba a část hry. První hlas má 16 bitů.
- **ZX Spectrum:** profil 1 (128×96), dvě barvy na buňku 4×4 body. Voda má barvu jen nahoře, pod ní je tma, aby barvy lodí a tvorů zůstaly čisté. Texty stojí na vlastních černých buňkách. Příkazy pro kartu jsou v `cardz80.s`. Program zabírá paměť od `$5F88`, mapy leží v místě systémových proměnných a malé tabulky nad tabulkou přerušení.
- **Nahrávací obraz** (`demo/loading/`) se kreslí od středu černobíle a pak se zvenčí pomalu barví. `pictures.cjs` počítá obrazy všech her paprsky, `intro.cjs` dělá kazety. Spuštěný sám sestaví kazetu LOADING GAMES: pět obrazů za sebou, každý se odkrývá jinak. Kartu nepotřebuje.

| | C64 | Atari XE | ZX Spectrum |
|---|---:|---:|---:|
| Obrázků za sekundu v misi | 11 až 26 | 15 až 33 | 29 až 44 |
| U bossů | 13 až 20 | 15 až 24 | 23 až 35 |

### BOXER LEAGUE

`demo/boxer/` je boxerská liga pro 7800 Dream (cartridge 512 KB), ST, STE a Amigu 500 (disketa, 1 MB RAM). Sestaví ji `node build.cjs`. Hra je v angličtině. Stroje mají jen `dream.c`, `st.c` a `amiga.c` s kartou, obrazem a zvukem.

- `rules.h`: pravidla a síť soupeřů, čisté céčko bez stroje a bez desetinných čísel. Stejné sticky dají vždy stejný zápas, takže **replay** je jen záznam sticků a kamery můžou být jiné. Totéž céčko se překládá i na PC.
- `train.c`: trénink sítě. 11 vstupů (náskok v energii a výdrži, únava, vzdálenost, co soupeř právě dělá), 12 výstupů (pět úderů, kryt, tři úhyby, pohyb), 132 osmibitových vah v `brain.json`. Vznikly výběrem z tisíců zápasů proti sobě, starším verzím a lidem s jedním zvykem.
- Dalších **20 vah se učí přímo v zápase**: po každém rozhodnutí se porovná očekávání s rozdílem daných a dostaných ran. V kódu hry mají 4 bity na váhu.
- `mocap.cjs`, `moves.cjs`: údery a kryt jsou motion capture skutečného boxera, převedený na 13 kostí. Ostatní pohyby vycházejí ze stejného postoje, kolena se dopočítají z chodidel. Celkem 251 póz, čtou se rovnou z cartridge.
- `body.cjs`, `scene.cjs`: jedno tělo ve dvou podobách a sedm hlav, barvy dává 64 materiálů na postavu. Ring, hala a tělocvična jsou uložené seznamy, žádná hotová pozadí.
- **Pořadí kreslení:** kosti všech postav se řadí dohromady, takže rukavice dopadne na obličej a ne za něj. Provazy a sloupky za kamerou se kreslí před postavami, bližší po nich.
- `sound.cjs`: vzorky pro ADPCM. POKEY hrají v menu hudbu a v hale šum publika.
- Blesky při vyhlášení jsou nejvýš třikrát za sekundu, a to jen zesvětlením palety.

- **ST** přehrává vzorky hlasitostí třetího hlasu YM2149 z časovače A, 6 269krát za sekundu. STE má DMA, Amiga Paulu a dva hlasy pro halu nebo hudbu.
- **Kosti** se řadí podle pořadí z minulého obrazu, takže řazení skoro nic nestojí. Na Amize je adresa karty pořád v registru `a5`.
- Kódy platí na všech strojích.

| | 7800 Dream | ST a STE | Amiga 500 |
|---|---:|---:|---:|
| Obrázků za sekundu v zápase, 3. osoba | 34 až 40 | 20 | 30 |

Pravidla běží všude padesátkrát za sekundu.

**Demoverze** vzniká ze stejných zdrojáků: `node build.cjs` sestaví obě, `node build.cjs amiga demo` jen jednu. Rozdíl drží `LOCKED` (kolik míst na vrcholu žebříčku je zamčených) a seznam lidí v `build.cjs`.

- Na výběr je TOMMY a ZOE, hraje se s posledními pěti soupeři. Prvních pět má v datech jen jméno a v tabulce je zašedlých.
- Obrazovky s kódem se vůbec nepřeloží. Na konci čeká titul DEMO CHAMPION.
- Na 8 bitech má žebříček jen pět soupeřů, zašedlý je tam šampion.

#### 8 bitů (G3P V1)

`demo/boxer8/` je tatáž liga pro C64, Atari XE a ZX Spectrum 48K: `node build.cjs [c64|xe|zx] [full|demo]`, potřebuje cc65 a sdcc. Assembler si bere ze STINY a při sestavení ho upraví (`parts.cjs`).

- **V kartě** leží 87 póz po jedenácti kostech, dvě těla a čtyři hlavy (814 trojúhelníků), ring, tělocvična, řady barev i hotové panely. Procesor posílá na postavu jen pohled a dvojice `CALL` pro kosti. Celkem 57 KB z karty.
- **Pravidla** (`rules8.h`) běží 25krát za sekundu v bajtech. Síť ze 16 bitů je předem vyčíslená pro třicet situací, devět vah se dál učí v zápase.
- **V zápase** jsou přes obraz jen dva tenké proužky, čas až posledních deset sekund.
- **Replay** po K.O. vychází ze zálohy stavu a sticků od té doby.
- **C64** má jeden zabalený PRG (`crunch.cjs`, `c64first.s`). XE plní kartu už při nahrávání.
- **ZX:** nahrávací obraz počítá `loading.cjs` (koule a kapsle, paprsky, rozptyl), `intro.s` ho kreslí od středu černobíle a pak zvenčí barví. Text drží v buňkách 8 × 8.

| | C64 | Atari XE | ZX Spectrum |
|---|---:|---:|---:|
| Obrázků za sekundu v zápase, 3. osoba | 13 | 20 | 25 |

### Ověřit na skutečné Amize

AUTOCONFIG a časování sběrnice podle A500/A2000 Technical Reference Manual, předávání sběrnice mezi 68000 a kartou, skutečná propustnost do chip RAM při zapnutém obrazu, chování vedle jiných zařízení na bočním konektoru a napájení.
