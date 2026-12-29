# G3P: technická specifikace pro hardware

**PICO V1** pro ZX Spectrum, Commodore 64 a Atari XL/XE, **V2** pro Amigu 500, **V2 Lite** pro Atari 7800 Dream. **ABI 0.3**: všechny karty mají stejné příkazy včetně 3D a liší se jen pamětí, formátem obrazu a zapojením.

Tenhle dokument má stačit k napsání čipu pro FPGA. Kratší popis pro programátory je v [`optional/g3p/SPEC.md`](../optional/g3p/SPEC.md).

## 1. Co je závazné a co je návrh

| Část | Stav |
|---|---|
| Registry, příkazy, chyby, pixely, formáty obrazu (kapitoly 3 až 9) | **Závazné na bit.** Ověřené dvěma nezávislými modely, viz kapitola 14. |
| Doba příkazů (kapitola 10) | Závazná jako **horní mez**. Čip smí být rychlejší, ne pomalejší. |
| Zapojení a časování sběrnic (kapitola 11) | **Návrh.** Funguje v emulátoru, na železe ho nikdo nezkusil. |
| Dělení na bloky, výběr FPGA (kapitola 12) | Doporučení. |
| V2 Lite v Atari 7800 Dream (kapitola 15) | Příkazy a převod závazné na bit. Dream sám je smyšlený. |
| V2 Lite v Atari ST a STE (kapitola 16) | Příkazy, převod a adresy závazné na bit. Časování portu je **návrh**. |

Když se text a kód liší, platí `optional/g3p/G3P-Core.js` a rozdíl je chyba dokumentu.

**Zápis:** `$` je šestnáctkově. `>>` je aritmetický posun, `floor` zaokrouhluje dolů i u záporných čísel. `u8, u16, u32` jsou čísla bez znaménka, `s8, s16, s32` ve dvojkovém doplňku. Dvoubajtová čísla v paketech mají první nižší bajt.

## 2. Přehled

```
            sběrnice hostitele (5 V)
                    │
            převod úrovní 5 V / 3,3 V
                    │
   ┌────────────────┴────────────────┐
   │ BUS    dekodér adres, synchronizace, u V2 AUTOCONFIG
   │        pán sběrnice (ZX, C64, Amiga) nebo okno pro čtení (Atari)
   └──┬───────────────▲──────────────┘
      │ bajty         │ hotový obraz
   ┌──▼────┐      ┌───┴────┐
   │ FIFO  │      │ STAGE  │  obraz ve formátu hostitele
   └──┬────┘      └───▲────┘
   ┌──▼────┐      ┌───┴────┐
   │ PARSE │      │ PACK   │  převod při PRESENT
   └──┬────┘      └───▲────┘
   ┌──▼────────────┐  │
   │ GEOMETRY      │  │      matice, ořez, projekce, světlo
   └──┬────────────┘  │
   ┌──▼────┐      ┌───┴────┐      ┌────────┐
   │ RASTER├─────►│ CANVAS │      │ ASSETS │
   └──▲────┘      └────────┘      └───┬────┘
      └───────────────────────────────┘
```

Hostitel pošle příkazy do fronty. Karta kreslí do **plátna** se 4 bity na pixel. PRESENT plátno převede do **STAGE** ve formátu původního video čipu. Pak se obraz přenese do paměti hostitele (ZX, C64, Amiga), nebo ho video čip čte rovnou z karty (Atari). Vlastní výstup na monitor karta nemá.

Příkazy se vykonávají přesně v pořadí, v jakém přišly, a jeden začne až po konci předchozího.

## 3. Paměť

### V1

| Adresa | Velikost | Obsah |
|---|---:|---|
| `$0000` | 16 KB | plátno |
| `$4000` | 8 KB | STAGE, banka 0 |
| `$6000` | 8 KB | STAGE, banka 1, **jen Atari** |
| `$8000` | 60 KB | assety na Atari |
| `$6000` | 68 KB | assety na ZX a C64, které druhou banku nepotřebují |
| `$17000` | 4 KB | FIFO |

Celkem 96 KB na všech strojích. ABI 0.2 mělo 64 KB, z toho 16 KB na assety, a V1 neumělo 3D.

### V2

| Obsah | šířka 320 | šířka 640 |
|---|---:|---:|
| plátno | `$00000`, 40 KB | `$00000`, 80 KB |
| STAGE | `$0A000`, 40 KB | `$14000`, 80 KB |
| assety | `$14000`, 144 KB | `$28000`, 64 KB |
| FIFO | `$38000`, 16 KB | `$38000`, 16 KB |
| nepoužito | `$3C000`, 16 KB | `$3C000`, 16 KB |

**Všechny karty** mají k tomu 256 materiálů po 5 bajtech, 64 popisů assetů, dvě matice 3×4 po 16 bitech, kameru a světlo. Adresy uvnitř karty hostitel nevidí, čip je smí mít jinde.

### Uložení pixelů

Plátno i assety mají 4 bity na pixel, levý pixel je v horní polovině bajtu. Řádek plátna má `šířka / 2` bajtů. Řádek assetu má `(w + 1) >> 1` bajtů, u liché šířky se poslední polovina bajtu nepoužije.

## 4. Registry

| n | Čtení | Zápis |
|---|---|---|
| 0 | STATUS | bez účinku |
| 1 | `$FF` | DATA: jeden bajt do FIFO |
| 2 | `$FF` | CONTROL |
| 3 | PROFILE | PROFILE |
| 4 | `$50` | bez účinku |
| 5 | `$03` | bez účinku |
| 6 | kód chyby, 0 = žádná | bez účinku |
| 7 | CAPS: bit 0 vždy 1, bit 1 příkazy 3D (od ABI 3 vždy 1), bit 2 obraz v okně (Atari, Dream), bit 3 V2 Lite, bit 4 V2 | bez účinku |

Čtení registru nikdy nic nezmění.

### STATUS

| Bit | Jméno | Přesná podmínka |
|---|---|---|
| 0 | READY | není chyba **a** ve FIFO je volno aspoň 257 bajtů |
| 1 | BUSY | FIFO není prázdná, nebo běží příkaz, převod či přenos |
| 2 | DONE | viz níže |
| 3 | STAGED | obraz je převedený a čeká na COMMIT |
| 4–6 | – | 0 |
| 7 | ERROR | kód chyby není 0 |

257 bajtů je nejdelší paket. Kdo se zeptá na READY, může poslat celý paket bez dalších dotazů.

**DONE** se nastaví po posledním bajtu přenosu, na Atari už po převodu. Smaže ho ACK, RESET a začátek dalšího přenosu, na Atari začátek dalšího PRESENT.

### CONTROL

Bity se vyhodnotí v tomto pořadí, všechny v jednom zápisu:

| Pořadí | Bit | Jméno | Účinek |
|---|---|---|---|
| 1 | 0 | RESET | viz níže |
| 2 | 1 | ACK | DONE = 0 |
| 3 | 3 | HOLD | hotový obraz počká na COMMIT |
| 4 | 4 | FREE | HOLD = 0; obraz, který už čeká, dál čeká na COMMIT |
| 5 | 5 | MAP | jen Atari: připojí okno `$A000–$BFFF` |
| 6 | 6 | UNMAP | odpojí okno |
| 7 | 7 | BURST | posílat jen změny, viz níže; spolu s RESET a na Atari a Dreamu nic |
| 8 | 2 | COMMIT | je-li STAGED: STAGED = 0 a začne přenos, na Atari se vymění banky; jinak nic |

**RESET** vyprázdní FIFO, zruší chybu, STAGED, DONE, HOLD i běžící přenos, BURST vypne, materiály nastaví na nulu (plná barva 0), uvolní assety, vrátí profil na výchozí a u V2 nastaví stav z kapitoly 8. **Nesahá** na plátno, paměť hostitele, zobrazenou banku ani na MAP.

**BURST** potřebuje dvě bitové masky, u V1 bit na bajt (8192 b), u V2 bit na slovo (20 480 b).

1. Převod při PRESENT čte ze STAGE staré slovo dřív, než zapíše nové. Masky se prohodí a do nové se zapíše, kde se slova liší. Pořadové číslo obrazu se zvýší o jedna.
2. Karta si pamatuje dvě cílové adresy a číslo obrazu, který na každou poslala naposledy.
3. Na začátku přenosu: cíl je o 1 obraz pozadu → platí nová maska; o 2 → nová NEBO předchozí; jinak se pošle vše.
4. Slova bez bitu se přeskočí bez cyklu sběrnice. Čítač přenosu je počet bitů; když je nula, nastaví se rovnou DONE.
5. Zapnutí BURST, RESET a změna profilu obě adresy zapomenou.

Emulátor přeskakuje zadarmo. V obvodu to znamená hledat další jedničku po 16 bitech masky, tedy nejvýš jeden takt na 16 přeskočených slov.

**Zapnutí a reset počítače** udělá totéž a navíc vynuluje celou paměť, zobrazí banku 0, odpojí okno a u V2 zruší adresu desky.

### Profily

| ID | Hostitel | Plátno | STAGE |
|---|---|---|---:|
| 1 (výchozí) | ZX | 128×96 | 6912 B |
| 2 (výchozí) | C64 | 160×100 | 8000 B |
| 5 | C64 | 160×200 | 8000 B |
| 3 (výchozí) | Atari | 80×96 | 7680 B |
| 4 | Atari | 160×192 | 7680 B |
| 7 | Atari | 160×96 | 7680 B |
| 16 (výchozí) | Amiga | 320×256 | 40 960 B |
| 17 | Amiga | 640×256 | 81 920 B |
| 18 | Amiga | 320×200 | 32 000 B |
| 6 (výchozí) | Dream | 160×192 | 16 384 B |
| 8 (výchozí) | ST | 320×160 | 25 600 B |

Zápis do PROFILE je chyba 7, když profil hostiteli nepatří, když je BUSY, nebo když je STAGED. Při chybě se zápis ignoruje. Plátno se nemaže. Změna mezi šířkou 320 a 640 uvolní assety.

## 5. Proud příkazů

Paket je `kód, délka n, n bajtů dat`. Zápis do DATA:

1. Je-li chyba, bajt se zahodí.
2. Je-li FIFO plná, chyba 6.
3. Jinak se bajt uloží.

PARSE pracuje, jen když není chyba:

1. Počká na dva bajty.
2. Neznámý kód: chyba 1. Špatná délka: chyba 2. **Hned, bez čekání na zbytek.**
3. Počká na celý paket.
4. PRESENT počká, dokud je STAGED nebo běží přenos.
5. Provede příkaz a paket odebere z FIFO.

| Chyba | Význam |
|---:|---|
| 1 | neznámý kód, nebo kód zakázaný uvnitř CALL |
| 2 | špatná délka |
| 3 | parametr mimo rozsah |
| 4 | asset neexistuje, zápis mimo něj, nová definice jiné velikosti |
| 5 | plná paměť assetů |
| 6 | přetečení FIFO |
| 7 | nepovolená změna profilu |

Zapíše se **první** chyba a drží do RESET. Chyba vyprázdní FIFO a zruší STAGED. Přenos, který už běží, doběhne. Příkaz s chybou nenakreslí nic; u CALL zůstane, co stihly předchozí vnitřní příkazy.

## 6. Příkazy 2D

Čísla u dat jsou posuny bajtů. Není-li uvedeno jinak, souřadnice jsou `s16` a rozměry `u16`.

| Kód | Název | n | Data |
|---|---|---:|---|
| `$01` | CLEAR | 1 | 0 barva |
| `$02` | MATERIAL | 6 | 0 id, 1 typ, 2 c0, 3 c1, 4 měřítko, 5 seed |
| `$03` | RECT | 9 | 0 x, 2 y, 4 w, 6 h, 8 materiál |
| `$04` | VSPAN | 7 | 0 x, 2 y0, 4 y1, 6 materiál |
| `$05` | HSPAN | 7 | 0 y, 2 x0, 4 x1, 6 materiál |
| `$06` | TRI_FILL | 13 | 0 x0, 2 y0, 4 x1, 6 y1, 8 x2, 10 y2, 12 materiál |
| `$07` | ASSET_DEFINE | 5 | 0 id, 1 w, 3 h |
| `$08` | ASSET_WRITE | 4–255 | 0 id, 1 posun `u16`, 3 data |
| `$09` | BLIT | 6 | 0 id, 1 x, 3 y, 5 klíč |
| `$0A` | SCALE | 10 | 0 id, 1 x, 3 y, 5 w, 7 h, 9 klíč |
| `$0B` | LAYER | 14 | 0 id, 1 x, 3 y, 5 w, 7 h, 9 sx `s16`, 11 sy `s16`, 13 klíč |
| `$0C` | ASSET_RESET | 0 | |
| `$0D` | WALL | 11 | 0 x, 2 y0, 4 y1, 6 w `u8`, 7 materiál, 8 u `u8`, 9 dv `u16` |
| `$0F` | PRESENT | 0 | |

`$0E` a `$00` jsou neznámé kódy.

**Kontroly.** Barva 0–15. Typ 0–5, měřítko 1–32. Klíč 0–15 nebo 255. Porušení je chyba 3. Neexistující asset je chyba 4 a kontroluje se dřív než klíč.

**Assety.** ASSET_DEFINE přiděluje místo jedno za druhým, `velikost = ((w + 1) >> 1) · h`. Nulový rozměr nebo id mimo rozsah je chyba 3. Když asset už existuje, stejná velikost jen změní `w` a `h`, jiná je chyba 4. Nedostatek místa je chyba 5. Obsah nového assetu není určený. ASSET_WRITE nesmí přesáhnout konec assetu.

## 7. Kreslení

### 7.1 Ořez

Všechny tvary zahrnují levý a horní okraj, pravý a spodní ne. Průnik s plátnem:

`l = max(0, x0)`, `r = min(W, x1)`, `t = max(0, y0)`, `e = min(H, y1)`; kreslí se `l ≤ x < r`, `t ≤ y < e`.

Součet `x + w` potřebuje **18 bitů se znaménkem**. V 16 bitech by přetekl.

### 7.2 Obdélník a úsečky

| Příkaz | x0, y0, x1, y1 | počátek vzoru `(ox, oy)` |
|---|---|---|
| RECT | `x, y, x + w, y + h` | `(x, y)` |
| VSPAN | `x, y0, x + 1, y1` | `(0, 0)` |
| HSPAN | `x0, y, x1, y + 1` | `(0, 0)` |

Pixel dostane `barva(materiál, x − ox, y − oy)`. Opačné meze (`y1 ≤ y0`) nenakreslí nic a nejsou chyba. CLEAR vyplní celé plátno barvou bez materiálu.

### 7.3 Trojúhelník

Vrcholy leží na rozích pixelů, rozhoduje střed pixelu. Pro řádky `max(0, min y) ≤ y < min(H, max y)`:

1. Hrana se otočí shora dolů: z `(xa, ya)` do `(xb, yb)`, `yb > ya`. Vodorovná se vynechá.
2. Pro `ya ≤ y < yb`, `d = yb − ya`, `k = y − ya`:

   `X(y) = xa + ceil(((xb − xa)·(2k + 1) − d) / 2d)`

3. `l` je nejmenší a `r` největší `X` hran na řádku. Kreslí se `max(0, l) ≤ x < min(W, r)` s počátkem vzoru `(0, 0)`.

Na pořadí vrcholů nezáleží. Dva trojúhelníky se společnou hranou se nepřekryjí ani mezi nimi nezůstane mezera.

**Postup pro hardware**, dvě dělení na hranu a pak jen sčítání. `k0 = max(0, první řádek − ya)`:

```
dx   = xb − xa                    18 bitů se znaménkem
a    = dx·(2·k0 + 1) + d − 1      36 bitů se znaménkem
X    = xa + floor(a / 2d)         zbytek R = a mod 2d
krok = floor(dx / d)              přírůstek P = 2·(dx mod d)
každý další řádek:  X += krok;  R += P;  když R ≥ 2d: R −= 2d, X += 1
```

### 7.4 Materiál

Vstup `x, y` je `s32`, `s` je měřítko. `X = floor(x / s)`, `Y = floor(y / s)`. Výsledek je `c1`, když platí podmínka, jinak `c0`.

| Typ | Podmínka pro c1 |
|---|---|
| 0 plná | nikdy |
| 1 šachovnice | `(X + Y)` je liché |
| 2 šum | `H(X, Y) < 64` |
| 3 pruhy | liché je: `seed & 3` = 0: `Y`; 1: `X`; 2: `floor((x + y) / s)`; 3: `floor((x + 1024 − y) / s)` |
| 4 mřížka | `x mod s = 0` nebo `y mod s = 0` |
| 5 cihly | `y mod s = 0` nebo `(x + (Y & 1)·s) mod 2s = 0` |

Šum: `P[i] = ((i(i+1)/2) & 255) xor $A5`, tabulka 256×8 bitů.

`H = P[ P[ P[seed xor (X & 255)] xor (Y & 255) ] xor (((X >> 8) + (Y >> 8)) & 255) ]`

Po řádku stačí čítač `x mod s` a dělit jen na začátku úseku. Dělitel je 1 až 32, takže se místo děličky vejde i tabulka převrácených hodnot.

### 7.5 Kopie assetů

Cíl je `x, y, w, h` (BLIT má `w, h` assetu). Pro pixel `(i, j)` relativně k cíli:

| Příkaz | sloupec zdroje | řádek zdroje |
|---|---|---|
| BLIT | `i` | `j` |
| SCALE | `floor(i · aw / w)` | `floor(j · ah / h)` |
| LAYER | `(i + sx) mod aw` | `(j + sy) mod ah` |

`mod` má vždy nezáporný výsledek. Pixel s barvou rovnou klíči se nekreslí, klíč 255 kreslí všechno. SCALE se počítá stejně jako hrana: podíl a zbytek na začátku, pak sčítání. Nulová šířka nebo výška nenakreslí nic.

### 7.6 WALL

`x0 = x`, `x1 = x + w`, řádky `y0` až `y1`. Pro řádek `y`: `V = (y − y0)·dv` **modulo 2³²**, čtené jako `s32`. Celý řádek pruhu má jednu barvu `barva(materiál, u, V >> 8)`.

## 8. Příkazy 3D

| Kód | Název | n | Data |
|---|---|---:|---|
| `$20` | SET_TARGET | 4 | 0 adresa `u32` |
| `$21` | SET_CAMERA | 8 | 0 cx, 2 cy, 4 f `u16`, 6 near `u16` |
| `$22` | TRI3 | 19 | 0 tři vrcholy po x, y, z; 18 materiál |
| `$23` | SET_MATRIX | 24 | 0 dvanáct `s16` po řádcích |
| `$24` | TEX_VSPAN | 14 | 0 x, 2 y0, 4 y1, 6 asset, 7 u `u16`, 9 v `u16`, 11 dv `s16`, 13 klíč |
| `$25` | TEX_HSPAN | 14 | 0 y, 2 x0, 4 x1, 6 asset, 7 u `u16`, 9 v `u16`, 11 du `s16`, 13 klíč |
| `$26` | CALL | 5 | 0 asset, 1 posun `u16`, 3 délka `u16` |
| `$27` | LIGHT | 4 | 0 lx, 1 ly, 2 lz (`s8`), 3 základ 0–7 |
| `$28` | TRI3N | 22 | jako TRI3, 19 nx, 20 ny, 21 nz (`s8`) |
| `$29` | SET_VIEW | 24 | 0 dvanáct `s16` po řádcích |

**Stav po resetu:** adresa 0, `cx = 160`, `cy = 128`, `f = 256`, `near = 128`, světlo `(0, 0, 0)` se základem 7, `VIEW` i `M` jednotkové (256 na úhlopříčce).

**Chyba 3:** adresa lichá, nulová nebo od `$1000000` výš; `near = 0`; základ světla nad 7; TRI3N s materiálem nad 248; PRESENT bez nastavené adresy, a to jen na kartě V2 v Amize. Ostatní karty SET_TARGET přijmou, zkontrolují a nepoužijí.

### 8.1 Matice

Matice mají tři řádky po čtyřech číslech `s16` ve formátu 8.8. Čtvrtý sloupec je posun.

- SET_VIEW: `VIEW = zadaná`, `M = zadaná`.
- SET_MATRIX: `M = VIEW · zadaná (N)`:

  `q = V[r][0]·N[0][c] + V[r][1]·N[1][c] + V[r][2]·N[2][c]` **modulo 2³²**, čtené jako `s32`

  `M[r][c] = sat16((q >> 8) + (c = 3 ? V[r][3] : 0))`

`sat16` omezí číslo na −32768 až 32767.

### 8.2 Světlo a normála

Směr světla je v **souřadnicích kamery**, protože se násobí normálou otočenou maticí `M`. Míří od tělesa ke světlu. Plná délka je kolem 127.

### 8.3 TRI3 a TRI3N

1. **Do kamery**, pro každý vrchol a řádek `r`: `C[r] = floor((M[r][0]·x + M[r][1]·y + M[r][2]·z) / 256) + M[r][3]`. Součet má 34 bitů, výsledek 26. **Neořezává se na 16 bitů.** Kamera má x doprava, y dolů, z od nás.
2. **Ořez na `near`.** Projdou se hrany 0→1, 1→2, 2→0. Vrchol je uvnitř, když `z ≥ near`. U každé hrany se nejdřív přidá její počátek, je-li uvnitř, a pak průsečík, když hrana rovinu protíná. Průsečík se počítá **vždy z vnitřního vrcholu Q k vnějšímu O**:

   `x = Qx + floor((Ox − Qx)·(near − Qz) / (Oz − Qz))`, stejně y, `z = near`.

   Čitatel má 53 bitů. Díky jednotnému směru vyjde průsečík společné hrany u obou trojúhelníků stejně. Vznikne 0, 3 nebo 4 vrcholy.
3. **Projekce:** `X = sat16(cx + floor((2·f·x + z) / 2z))`, `Y = sat16(cy + floor((2·f·y + z) / 2z))`.
4. **Jen TRI3N, odvrácené strany:** `S = Σ (Xi·Y(i+1) − X(i+1)·Yi)` přes všechny vrcholy po ořezu, 36 bitů. Když `S ≤ 0`, nekreslí se. Viditelná strana jde na obrazovce po směru hodin.
5. **Jen TRI3N, světlo:** `d = Σr (((M[r][0]·nx + M[r][1]·ny + M[r][2]·nz) >> 8) · l[r])`, `stupeň = min(7, (max(0, d) >> 11) + základ)`. Materiál je `zadaný + stupeň`.
6. **Kreslení** podle 7.3 jako vějíř: vrcholy `(0, 1, 2)` a při čtyřech ještě `(0, 2, 3)`.

Hloubku karta neřeší, pořadí určuje hostitel.

### 8.4 Texturované úseky

TEX_VSPAN kreslí sloupec `x`, sloupec textury je pevný: `(u >> 8) mod aw`. Pro `y` od `y0` do `y1 − 1`:

`řádek textury = ((v + (y − y0)·dv) >> 8) mod ah`, `mod` nezáporný, mezivýsledek `s32`.

TEX_HSPAN je totéž s prohozenými osami: pevný řádek `(v >> 8) mod ah`, posouvá se `u` o `du`. Ořez horního nebo levého okraje texturu neposune. Úsek celý mimo plátno není chyba.

### 8.5 CALL

Přehraje pakety uložené v assetu od `posun`, dlouhé celkem `délka` bajtů. Rozsah mimo asset je chyba 4. Uvnitř jsou zakázané `$07`, `$08`, `$0C`, `$0F` a `$26`, jsou to chyby 1. Paket přes konec rozsahu je chyba 2. Zanoření tedy není a stačí jeden ukazatel navíc.

## 9. PRESENT a formáty obrazu

PRESENT čte plátno a zapisuje STAGE. Další příkaz začne až po konci převodu, plátno se nemaže. Potom:

- **ZX, C64, Amiga:** při HOLD se nastaví STAGED, jinak hned začne přenos.
- **Atari:** STAGE se píše do banky, která **není** vidět. Pak se nastaví STAGED i DONE.

V2 si adresu ze SET_TARGET zapamatuje při PRESENT. Další SET_TARGET už rozběhnutý snímek neovlivní.

### 9.1 ZX, 6912 B od `$4000`

Buňka `r` (0–23), `c` (0–31) vznikne z pixelů plátna `4r…4r+3` a `4c…4c+3`.

1. Barva 8 se bere jako 0. Spočítá se 16 četností.
2. `paper` je nejčastější barva, při shodě nižší číslo. `ink` je druhá nejčastější, při shodě nižší. Není-li druhá, `ink = paper`.
3. `jas = bit 3` barvy `paper`; když je `paper & 7 = 0`, vezme se z `ink`.
4. Atribut `= jas·64 + (paper & 7)·8 + (ink & 7)`.
5. Pixel `q` je inkoust, když `(paper & 7) ≠ (ink & 7)` a počet jedniček `(q xor ink) & 7` je menší než `(q xor paper) & 7`.
6. Každý pixel dá dva stejné bity a každý řádek plátna dva řádky obrazu.

Adresy: řádek `y` (0–7) buňky je na `(r & 24)·256 + y·256 + (r & 7)·32 + c`, atribut na `$1800 + r·32 + c`.

**Pořadí přenosu** po řadách buněk shora: pro každé `r` nejdřív 8 řádků po 32 bajtech, pak 32 atributů. Bajt `i`: `r = i div 288`, `k = i mod 288`.

### 9.2 C64, 8000 B od `$2000`

Bajt má čtyři pixely, `barva & 3`, levý v bitech 7–6. Bajt sloupce `c` (0–39) na řádku `y` (0–199) je na `(y >> 3)·320 + c·8 + (y & 7)`. Profil 2 bere řádek plátna `y >> 1`. Pořadí je od nuly nahoru.

### 9.3 Atari, 7680 B v okně

Stejné bajty jako C64, ale po řádcích: `y < 100`: `y·40 + c`, jinak `$1000 + (y − 100)·40 + c`. Mezera `$0FA0–$0FFF` nemá určený obsah. Profil 3 kreslí každý pixel plátna 2×2, profil 7 každý řádek dvakrát. Okno vrací `STAGE[zobrazená banka·$2000 + (A & $1FFF)]`.

### 9.4 Amiga, čtyři bitplány za sebou

Bitplán `b` (0–3) začíná na `b·(W/8)·H` a obsahuje bit `b` barvy. Řádek má `W/8` bajtů, bit 7 je levý pixel. Pořadí je od nuly nahoru, po slovech.

## 10. Čas

Hodiny **25 MHz**. Čip nesmí být pomalejší, než říká tabulka. Rychlejší být smí, programy čekají na READY a STAGED.

| Práce | Takty |
|---|---|
| každý paket | `2 + n` a k tomu: |
| CLEAR | `W·H / 4` |
| MATERIAL, ASSET_DEFINE, ASSET_RESET, SET_TARGET, SET_CAMERA, LIGHT, SET_VIEW | 0 |
| RECT, VSPAN, HSPAN | `4 + řádky·(3 + šířka)` |
| TRI_FILL | `60 + Σ řádků (3 + šířka)` |
| ASSET_WRITE | počet bajtů dat |
| BLIT, SCALE, LAYER | `8 + řádky·(4 + 1,5·šířka)` |
| WALL | `8 + řádky·(2 + šířka)` |
| PRESENT | ZX 24 576, C64 16 000, Atari 15 360, Amiga `W·H` |
| SET_MATRIX | 40 |
| TRI3 | `36 + 40` za průsečík `+ 36` za vrchol po ořezu, `+ 12` světlo, `+` trojúhelníky |
| TEX_VSPAN, TEX_HSPAN | `4 + 2·délka` |
| CALL | součet vnitřních příkazů `+ (1 + n/2)` za každý |

Řádky a šířky jsou po ořezu. Tvar celý mimo plátno stojí jen první číslo.

## 11. Zapojení

### 11.1 Společná pravidla

- **Napětí.** Všechny čtyři sběrnice jsou 5V, dnešní FPGA 3,3V. Každý vstup jde přes obvod, který snese 5 V (například 74LVC245 nebo 74LVC16245 napájený z 3,3 V). Jeho výstup 3,3 V stačí vstupům TTL. Vstupy CMOS v 5V obvodech ověřit zvlášť.
- **Směr dat.** Budič dat má dva vodiče, `OE` a `DIR`. Ven smí jen při čtení registru nebo okna a když je karta pánem sběrnice. Po zapnutí a během nahrávání FPGA musí `OE` držet odpor ve stavu **vypnuto**.
- **Sdílené vodiče** `/DMA`, `/BUSRQ`, `/BR`, `/BGACK`: jen otevřený kolektor (74LVC07 nebo tranzistor). Karta je stahuje k nule, nikdy je nebudí do jedničky.
- **Řídicí signály** projdou dvěma klopnými obvody do hodin jádra. Adresa a data se berou, až když je řídicí signál platný.
- **Napájení.** Odběr změřit a porovnat s dokumentací daného stroje. Nad jeho mez patří kartě vlastní zdroj se společnou zemí.
- **Blokovací kondenzátory** 100 nF u každého obvodu a 10 až 47 µF u konektoru.

### 11.2 ZX Spectrum 48K

Hranový konektor 2×28, klíč na pozici 5. Pořadí při pohledu na desku podle zdroje [1]:

| Pozice | Strana součástek | Strana spojů | | Pozice | Strana součástek | Strana spojů |
|---:|---|---|---|---:|---|---|
| 1 | **A15** | **A14** | | 15 | /HALT | video |
| 2 | **A13** | **A12** | | 16 | **/MREQ** | Y |
| 3 | **D7** | **+5 V** | | 17 | **/IORQ** | V |
| 4 | – | +9 V | | 18 | **/RD** | U |
| 5 | klíč | klíč | | 19 | **/WR** | **/BUSRQ** |
| 6 | **D0** | **GND** | | 20 | −5 V | **/RESET** |
| 7 | **D1** | **GND** | | 21 | /WAIT | **A7** |
| 8 | **D2** | **CK** | | 22 | +12 V | **A6** |
| 9 | **D6** | **A0** | | 23 | 12 V~ | **A5** |
| 10 | **D5** | **A1** | | 24 | **/M1** | **A4** |
| 11 | **D3** | **A2** | | 25 | /RFSH | /ROMCS |
| 12 | **D4** | **A3** | | 26 | **A8** | **/BUSACK** |
| 13 | **/INT** | /IORQGE | | 27 | **A10** | **A9** |
| 14 | /NMI | GND | | 28 | – | **A11** |

Tučné signály karta potřebuje. A, D, /MREQ, /RD, /WR a /IORQ jsou obousměrné.

**Registry.** Platí při `/IORQ = 0` a `/M1 = 1`:

- `A7–A0 = $BF` a `A15–A11 = 11010`: registr `A10–A8`, tedy porty `$D0BF` až `$D7BF`.
- `A7–A0 = $7F`: vždy registr 1 (DATA). `OTIR` má v horním bajtu čítač, proto na něm nesmí záležet.

Zápis se bere na konci `/WR`. Port `$7F` používá i Fuller Box, dohromady nepůjdou.

**Přenos.** Zápis bajtu trvá 3 T jako u Z80:

| T | A | /MREQ | /WR | D |
|---|---|---|---|---|
| 1 | platná | klesne v půlce | 1 | platná od půlky |
| 2 | drží | 0 | klesne v půlce | drží |
| 3 | drží | stoupne v půlce | stoupne v půlce | drží až po /WR |

1. `/BUSRQ = 0`, počkat na `/BUSACK = 0`, zapnout budiče. `/RD` a `/IORQ` držet v jedničce.
2. Nejvýš **1536 bajtů**. Pak pustit sběrnici aspoň na 700 T, aby se občerstvila horní paměť.
3. Nikdy nedržet sběrnici při příchodu `/INT`. Karta počítá 69 888 T od sestupné hrany `/INT` a pustí ji dřív.
4. Video paměť `$4000–$7FFF` se dělí s ULA. Emulátor čeká na řádcích 64–255 prvních 128 T s opakováním `6, 5, 4, 3, 2, 1, 0, 0`. Na železe je návrh řídit přenos hranami `CK`, které ULA při kolizi pozastaví. **Nutno změřit osciloskopem**, jestli je pozastaví i cizímu pánovi sběrnice.

Celý obraz je 20 736 T a čekání, tedy asi třetina snímku.

### 11.3 Commodore 64

Port pro cartridge, 44 kontaktů [2]:

| Kontakt | Signál | | Kontakt | Signál |
|---|---|---|---|---|
| 1, 22, A, Z | **GND** | | B | /ROMH |
| 2, 3 | **+5 V** | | C | **/RESET** |
| 4 | /IRQ | | D | /NMI |
| 5 | **R/W** | | E | **PHI2** |
| 6 | dot clock | | F, H, J, K | **A15, A14, A13, A12** |
| 7 | **/IO1** (`$DE00–$DEFF`) | | L, M, N, P | **A11, A10, A9, A8** |
| 8, 9 | /GAME, /EXROM (nechat být) | | R, S, T, U | **A7, A6, A5, A4** |
| 10, 11 | /IO2, /ROML | | V, W, X, Y | **A3, A2, A1, A0** |
| 12 | **BA** | | 14–21 | **D7 až D0** |
| 13 | **/DMA** | | | |

**Registry.** `/IO1 = 0`, `PHI2 = 1`, `A7–A3 = 0`: registr `A2–A0`. Zápis se bere na sestupné hraně PHI2, čtení budí data jen při `PHI2 = 1`. Na zbytku `$DE08–$DEFF` karta mlčí.

**Přenos.** `/DMA = 0` odpojí 6510 od adres, dat i R/W. Smí klesnout **jen při PHI2 = 0** [3] a **jen před čtecím cyklem procesoru**, jinak se rozbije rozdělaný zápis.

- **S HOLD (doporučeno):** přenos začne COMMITem. Po `STA $DE02` je další cyklus vždy načtení instrukce, tedy čtení. Karta stáhne `/DMA` v nejbližší spodní půlce PHI2.
- **Bez HOLD** karta počká na další přístup procesoru k některému registru a začne hned po něm. Programy proto mají registry obsluhovat obyčejným `LDA`, `STA` nebo `BIT` s absolutní adresou. `INC` a podobné instrukce čtou i zapisují a jsou zakázané.

V každém cyklu, kdy je `BA = 1`: při `PHI2 = 1` karta budí adresu, data a `R/W = 0`, jeden bajt za cyklus. Při `PHI2 = 0` a při `BA = 0` odpojí **všechno**, sběrnice patří VIC-II. Pozor na začátek: BA klesá tři cykly předtím, než VIC-II sběrnici opravdu převezme. Karta je nevyužije, stejně jako emulátor.

Po posledním bajtu se budiče vypnou a `/DMA` se pustí při PHI2 = 0. Obraz trvá 8000 cyklů a krádeže VIC-II, zhruba polovinu snímku. Celou tu dobu procesor stojí, takže čekají i přerušení.

### 11.4 Atari XL/XE

Konektor cartridge, 30 kontaktů [4]:

| Kontakt | Signál | | Kontakt | Signál |
|---:|---|---|---|---|
| 1 | /S4 | | A | RD4 (nechat být) |
| 2 | **A3** | | B | **GND** |
| 3 | **A2** | | C | **A4** |
| 4 | **A1** | | D | **A5** |
| 5 | **A0** | | E | **A6** |
| 6 | **D4** | | F | **A7** |
| 7 | **D5** | | H | **A8** |
| 8 | **D2** | | J | **A9** |
| 9 | **D1** | | K | **A12** |
| 10 | **D0** | | L | **D3** |
| 11 | **D6** | | M | **D7** |
| 12 | **/S5** (`$A000–$BFFF`) | | N | **A11** |
| 13 | **+5 V** | | P | **A10** |
| 14 | **RD5** | | R | **R/W** |
| 15 | **/CCTL** (`$D500–$D5FF`) | | S | **PHI2** |

- **Registry:** `/CCTL = 0` a `A7–A3 = 0`, registr `A2–A0`. Zápis na sestupné hraně PHI2.
- **Okno:** `RD5` je výstup karty, 1 = připojeno (MAP). Při `/S5 = 0` a `R/W = 1` karta vrací STAGE. ANTIC čte stejnou cestou jako procesor, DMA karta nepotřebuje.
- Data musí být platná včas před koncem PHI2. Bloková paměť FPGA to při 25 MHz a víc zvládne během několika taktů.
- COMMIT vymění banky **okamžitě**. Program ho zapisuje ve VBI.
- **Pozor na systém.** XL/XE hlídá výměnu cartridge a při změně `RD5` se zastaví. Program po MAP i UNMAP okamžitě zkopíruje `TRIG3` (`$D013`) do `GINTLK` (`$03FA`), dřív než přijde VBI, tedy se zakázaným přerušením NMI nebo hned za VBI.

### 11.5 Amiga 500

Boční konektor, 86 kontaktů [5]:

| Kontakt | Signál |
|---|---|
| 1–4, 13, 25, 37, 49, 61, 73, 85 | **GND** |
| 5, 6 | **+5 V** |
| 8, 10 | −12 V, +12 V |
| 12 | /CONFIG |
| 14, 15, 16 | **C3, CDAC, C1** (hodiny 3,55; 7,09; 3,55 MHz) |
| 17, 18 | /OVR, XRDY |
| 19, 22 | /INT2, /INT6 |
| 21, 23, 24, 26, 27, 28, 29 | **A5, A6, A4, A3, A2, A7, A1** |
| 30, 32, 34, 36, 38, 39, 41, 43 | **A8, A9, A10, A11, A12, A13, A14, A15** |
| 45, 47, 52, 54, 56, 59 | **A16, A17, A18, A19, A20, A23** |
| 57, 58 | **A22, A21** (viz poznámka) |
| 31, 33, 35 | **FC0, FC1, FC2** |
| 40, 42, 44 | /IPL0, /IPL1, /IPL2 |
| 46, 48, 50, 51, 55 | /BERR, /VPA, E, /VMA, /HLT |
| 53 | **/RESET** |
| 60, 62, 64 | **/BR, /BGACK, /BG** |
| 66, 68 | **/DTACK, R/W** |
| 70, 72, 74 | **/LDS, /UDS, /AS** |
| 75, 77, 79, 81, 83, 86, 84, 82 | **D0, D1, D2, D3, D4, D5, D6, D7** |
| 80, 78, 76, 71, 69, 67, 65, 63 | **D8, D9, D10, D11, D12, D13, D14, D15** |

> **Ověřit před výrobou desky.** Zdroj [5] uvádí dva seznamy a ty se liší v kontaktech 8, 11, 12, 14 až 18, 20, 57 a 58. Tabulka drží ten, který má pocházet z A500 Technical Reference Manual. Rozhodne schéma konkrétní revize desky.

**AUTOCONFIG.** Po resetu odpovídá na `$E80000–$E8FFFF`, na D15–D12 po čtyřech bitech:

| Adresa | D15–D12 | Význam |
|---|---|---|
| `$00`, `$02` | `$C`, `$1` | Zorro II, 64 KB, bez paměti |
| `$04`, `$06` | `$F`, `$E` | produkt 1 (invertováno) |
| `$10`, `$12` | `$F`, `$8` | výrobce `$07DB` = 2011, horní bajt |
| `$14`, `$16` | `$2`, `$4` | výrobce, dolní bajt |
| `$18`–`$22` | `$F` | sériové číslo, první tři bajty |
| `$24`, `$26` | `$F`, `$E` | sériové číslo 1, poslední bajt |
| ostatní do `$3E` | `$F` | 0 |

Zápis: `$4A` uloží `A19–A16` z D15–D12, `$48` uloží `A23–A20` z D15–D12 a desku připojí. Zápis na `$4C` ji umlčí do resetu. Číslo výrobce 2011 je určené pro prototypy.

**Registry** na základní adrese desky:

| Posun | Přístup |
|---|---|
| `$00, $02 … $0E` | registr `posun / 2` v horním bajtu (`/UDS`), dolní bajt se čte `$FF` |
| `$20–$3F` | jen zápis do DATA: slovo jako horní, pak dolní bajt |
| `$40–$5F` | jen zápis do DATA: slovo jako **dolní, pak horní** bajt |

Horní proud je pro pakety připravené v paměti, dolní pro čísla rovnou z registrů 68000. Zapsaný jeden bajt přidá do FIFO jeden bajt. `move.l` jsou dvě slova po sobě a `movem.l` jede přes celých 32 bajtů okna. Jiné posuny čtou `$FFFF` a zápis ignorují.

Karta je jako podřízené zařízení dost rychlá, `/DTACK` nechá vyrobit počítač. FIFO proto musí přijmout dva bajty za jeden cyklus sběrnice (4 takty 7,09 MHz).

**Přenos, karta jako pán sběrnice:**

1. `/BR = 0`.
2. Počkat na `/BG = 0` a zároveň `/AS`, `/DTACK` a `/BGACK` v jedničce.
3. `/BGACK = 0`, zapnout budiče adresy, dat, `R/W`, `/AS`, `/UDS`, `/LDS`, `FC2–FC0 = 101`. Pustit `/BR`.
4. Zapisovat slova běžným cyklem 68000 (8 stavů, 4 takty). Do chip RAM karta čeká na `/DTACK`, tím ji brzdí Agnus.
5. Po **64 slovech** vypnout budiče, pustit `/BGACK` a nechat procesor aspoň 12 barvových taktů běžet.

Hodnoty `/AS`, `/UDS`, `/LDS` a data drží přesné časy z listu MC68000. Nejvyšší rychlost je slovo za dva barvové takty. Obraz 320×200 je 16 000 slov, tedy 32 000 z 70 980 barvových taktů snímku PAL. Obraz 640×256 má 40 960 slov a do jednoho snímku se nevejde. S BURST posílají hry na obraz 1 000 až 5 900 slov.

## 12. Doporučená stavba FPGA

### 12.1 Velikost

| | V1 | V2 |
|---|---|---|
| Bloková paměť | 96 KB + tabulky | 240 KB + tabulky |
| Násobičky 18×18 | 8 až 12 | 8 až 12 |
| Děličky | 1 sekvenční, 54/27 bitů | 1 sekvenční, 54/27 bitů |
| Vývody k hostiteli | 30 až 40 | asi 60 |
| Příklad | Lattice ECP5 LFE5U-25 | LFE5U-85, nebo LFE5U-45 s vnější SRAM |

ECP5 má blokové paměti 1008 Kb (typ 25), 1944 Kb (typ 45) a 3744 Kb (typ 85) [6]. Blok o 18 Kb dá při šířce 8 bitů 2 KB, V1 tedy zabere 48 z 56 bloků a V2 120 z 208. Na tabulky, matice a materiály zbývá u typu 25 osm bloků, 96 KB je proto největší paměť, která se do něj rozumně vejde. V typu 45 je jich 108, proto ta vnější paměť. Počty násobiček a děliček jsou odhad, ne výsledek syntézy.

### 12.2 Hodiny a domény

- Jádro na **50 MHz** z PLL. Tabulka v kapitole 10 počítá s 25 MHz, takže zůstává dvojnásobná rezerva.
- Sběrnici hostitele jen vzorkovat, nepoužívat její hodiny jako hodiny logiky.
- Mezi BUS a zbytkem je jediná cesta: FIFO, STAGE a pár stavových bitů.

### 12.3 Paměťové porty

| Paměť | Port A | Port B |
|---|---|---|
| CANVAS | RASTER, zápis poloviny bajtu | PACK, čtení |
| STAGE | PACK, zápis | BUS, čtení |
| ASSETS | ASSET_WRITE, zápis | RASTER a CALL, čtení |
| FIFO | BUS, zápis | PARSE, čtení |

Zápis jednoho pixelu vyžaduje zápis půl bajtu. Bloková paměť s 9bitovým slovem ho mít nemusí, řešením jsou **dvě paměti po 4 bitech**, zvlášť levé a pravé pixely. Pak jde i plná výplň po dvou pixelech za takt.

PACK pro ZX potřebuje 16 čítačů po 5 bitech a dva průchody buňkou.

### 12.4 Šířky čísel

| Hodnota | Bitů |
|---|---:|
| souřadnice z paketu, `M`, `VIEW` | 16 se znaménkem |
| `x + w`, `dx` | 18 se znaménkem |
| `d` hrany | 17 |
| čitatel hrany | 36 se znaménkem |
| součet pro kameru | 34 se znaménkem |
| souřadnice v kameře | 26 se znaménkem |
| čitatel ořezu | 54 se znaménkem |
| čitatel projekce `2·f·x + z` | 44 se znaménkem |
| jmenovatel projekce `2z` | 27 |
| plocha TRI3N | 36 se znaménkem |
| součet v SET_MATRIX, `V` ve WALL | 32, přetéká dokola |

Šířky jsou s malou rezervou. Kde je „přetéká dokola“, musí přetéct i v čipu.

### 12.5 Řízení

- **PARSE:** `IDLE → HEADER → CHECK → DATA → RUN → POP`, chyba vede do `ERROR` a ven jen RESETem. Při CALL se jen přepne zdroj bajtů z FIFO na ASSETS.
- **OUTPUT:** `EMPTY → PACKING → STAGED → TRANSFER → EMPTY`. Bez HOLD se STAGED přeskočí. Na Atari vede STAGED po COMMIT rovnou do EMPTY.
- **BUSMASTER:** `OFF → REQUEST → OWN → RELEASE → PAUSE → REQUEST`.

RESET od hostitele musí přenos ukončit na hranici bajtu nebo slova: nejdřív dokončit cyklus, pak vypnout budiče, nakonec vrátit sběrnici.

## 13. Použití

### 13.1 Vždycky stejný postup

1. Přečíst ID (`$50`) a ABI (`3`). Na prázdné sběrnici se objeví jiná čísla.
2. CONTROL = RESET, pak PROFILE, pak CONTROL = HOLD.
3. Nahrát materiály a assety.
4. Smyčka: před každým paketem počkat na READY, poslat ho, na konci snímku PRESENT. Další snímek se smí kreslit hned.
5. Přerušení na konci obrazu: je-li STAGED, zapsat COMMIT.

Nejmenší viditelný snímek, stejné bajty na všech strojích V1:

```
01 01 00                           CLEAR 0
02 06 01 00 03 00 01 00            MATERIAL 1: plná barva 3
06 0D 20 00 08 00 08 00 40 00 50 00 48 00 01      TRI_FILL
0F 00                              PRESENT
```

### 13.2 C64

```asm
        lda #1              ; RESET
        sta $de02
        lda #5              ; 160x200
        sta $de03
        lda #8              ; HOLD
        sta $de02
; paket na ($fb), Y = 0, X = jeho délka
send:   lda $de00
        lsr                 ; READY do C
        bcc send
next:   lda ($fb),y
        sta $de01
        iny
        dex
        bne next
        rts
; v přerušení pod obrazem
irq:    lda $de00
        and #8              ; STAGED
        beq none
        lda #4              ; COMMIT, procesor stojí do konce přenosu
        sta $de02
none:   rts
```

VIC-II: multicolor bitmapa na `$2000`, obrazovka `$0400`, barvy 1 až 3 nastaví program. Atari se liší jen adresou `$D500` a tím, že COMMIT nic nekopíruje.

### 13.3 ZX Spectrum

```asm
send:   ld bc,$d0bf         ; HL paket, E jeho délka
        in a,(c)
        rra
        jr nc,send
        ld b,e
        ld c,$7f
        otir
        ret
frame:  ld bc,$d0bf         ; v přerušení
        in a,(c)
        and 8
        ret z
        ld b,$d2
        ld a,4
        out (c),a
        ret
```

### 13.4 Amiga 500

```asm
; a5 = adresa desky z expansion.library (FindConfigDev, 2011, 1)
wait:   btst    #0,(a5)             ; READY
        beq.s   wait
        move.w  #$0420,$40(a5)      ; SET_TARGET, délka 4
        move.w  #$0000,$40(a5)      ; nižší slovo adresy $20000
        move.w  #$0002,$40(a5)      ; vyšší slovo
        move.w  #$000f,$40(a5)      ; PRESENT
```

V proudu `$40` jde první dolní bajt slova, takže kód příkazu je dole a délka nahoře. Dvojité kreslení: SET_TARGET na skrytý obraz před PRESENT, ve VBI při DONE přepnout ukazatele bitplánů a zapsat ACK, při STAGED zapsat COMMIT. Celý příklad je `optional/g3p/demo/amiga/game.c`.

## 14. Ověření čipu

V `optional/g3p/model/` jsou dvě pomůcky:

- `node vectors.cjs složka` zapíše pro každý vektor proud příkazů, očekávané plátno a všechny hotové obrazy. Soubory `.hex` jdou načíst přes `$readmemh`. Přidá i tabulku šumu.
- `model.c` je druhý model, napsaný podle tohoto dokumentu s celými čísly a krokováním místo dělení. Hodí se do Verilatoru.

Oba modely daly stejné bajty na 2021 proudech ze všech profilů, včetně souřadnic přes celý rozsah 16 bitů. Vektory neobsahují čas ani chybové stavy, ty zkouší `test/hw/g3p-core.test.cjs`.

Sloupce jsou prvních 16 znaků SHA-256 z plátna a ze všech obrazů za sebou. Obraz pro Atari se bere bez mezery, pro Dream i s nepoužitými nulami.

| Vektor | Hostitel | Profil | Bajtů | Obrazů | Plátno | Obrazy |
|---|---|---:|---:|---:|---|---|
| scene-zx | zx | 1 | 56 | 1 | `57ef3854baa681ce` | `97073bbee5341837` |
| scene-c64 | c64 | 2 | 56 | 1 | `480575dc9e683059` | `455a83c9033ded46` |
| scene-xe | xe | 4 | 56 | 1 | `d34aa115ff0b510c` | `c4d8159a4994badc` |
| flat | c64 | 5 | 3790 | 59 | `897c49fbd12859ce` | `9c533f3650aa56fb` |
| triangle | c64 | 5 | 5420 | 46 | `d6f4f63e6d75f7bb` | `07454f01eff72609` |
| copy | c64 | 5 | 5075 | 51 | `e98b0701cfec3a14` | `242ffeac8f522476` |
| all-zx | zx | 1 | 4814 | 29 | `369e5b12cd39f0dd` | `4327d664f3dbc2d8` |
| all-c64 | c64 | 2 | 4935 | 32 | `f353f67fd4b43e5a` | `5cb18f2707b1f1df` |
| all-xe-low | xe | 3 | 4715 | 38 | `08f0741686555e59` | `4d105dfddab3f42c` |
| all-xe | xe | 4 | 4837 | 20 | `cf207ea43b4286b3` | `4306b5dc0a0d0eef` |
| v2-flat | a500 | 18 | 4976 | 35 | `f63ab782a3eae251` | `83845fd42b067c0e` |
| v2-space | a500 | 18 | 8013 | 37 | `2b766aa218ebcb32` | `8392af8ead7a24a9` |
| v2-texture | a500 | 16 | 6124 | 66 | `c09c2f0de47eaeb5` | `341767b4f6e3c57a` |
| v2-all | a500 | 16 | 6486 | 38 | `609d92540e7545f0` | `686ca53b1a486caa` |
| v2-high | a500 | 17 | 6437 | 39 | `70ead91ee08275ca` | `630a45eb902366b6` |
| lite-space | dream | 6 | 8298 | 32 | `1797f5a2405f1d42` | `f76c9978144a1a3d` |
| lite-all | dream | 6 | 6536 | 36 | `87fe7e3c5e54d5bb` | `8cfd9a934037ce67` |
| space-zx | zx | 1 | 8381 | 27 | `97bad08ba94c1496` | `3b5935e4e062a367` |
| space-c64 | c64 | 2 | 8642 | 22 | `33350f8e6f4260fc` | `61795a79ffb610b6` |
| space-xe | xe | 4 | 7631 | 38 | `492785df69461046` | `cf028a745aaa4050` |
| space-xe-wide | xe | 7 | 6803 | 36 | `7f513b8fb67dfb57` | `5efd3ae6912cec70` |
| lite-st | st | 8 | 6719 | 40 | `8820f2a94fc158f7` | `93ab43028103cf27` |

**Pořadí oživování:**

1. Simulace: `scene-*`, pak `flat`, `triangle`, `copy`, `all-*`, `space-*`, nakonec `v2-*` a `lite-*`.
2. FPGA bez počítače: vektory po sériové lince, hash plátna zpět.
3. **Jen registry**, budiče DMA vypnuté. Číst ID a STATUS, zkusit chyby.
4. Atari jako první stroj, protože nepotřebuje DMA.
5. C64, potom ZX, nakonec Amiga. Přenos nejdřív s jedním bajtem a s osciloskopem na všech řídicích vodičích.

## 15. V2 Lite v Atari 7800 Dream

Dream je smyšlené rozšíření ([`DREAM.md`](../optional/a7800/DREAM.md)) s 68000 na 14,318 MHz. Karta v něm sedí na stejné sběrnici. Umí **všechny příkazy V2**, má 128 KB a její obraz čte MARIA přímo, nic se nekopíruje. SET_TARGET se přijme, ale nemá účinek, a PRESENT ho nepotřebuje.

| Adresa v kartě | Velikost | Obsah |
|---|---:|---|
| `$00000` | 16 KB | plátno |
| `$04000` | 2× 16 KB | STAGE, dvě banky |
| `$0C000` | 72 KB | assety, nejvýš 64 |
| `$1E000` | 8 KB | FIFO |

| Věc | Popis |
|---|---|
| Registry | registry Dream 24–31: 68000 `$200031–$20003F` (lichá), 6502 `$0718–$071F` (jen když je Dream zapnutý) |
| Proud slov | jen 68000: `$200040–$20005F` jako v paměti, `$200060–$20007F` s prohozenými bajty |
| CAPS | `$0F`: V1, V2, obraz v okně, bit 3 = Lite |
| Profil 6 (jediný) | 160×192, 4 bity na pixel, MARIA v režimu 160B |
| Okno | bit 6 v registrech MAR0–MAR2 připojí místo RAM zobrazenou banku; procesory ji nevidí |
| COMMIT | vymění banky okamžitě, patří do VBLANK |

**Převod**, `W·H` = 30 720 taktů. Levý pixel `a`, pravý `b`:

`bajt = (a & 3)·64 + (b & 3)·16 + (a >> 2)·4 + (b >> 2)`

`adresa = (z div 3)·4096 + (15 − (y & 15))·256 + (z mod 3)·80 + c`, `z = y >> 4`, `c` = 0–79. Posledních 16 bajtů každé stránky je nepoužitých.

Barva `p` je registr MARIE `$20 + p`. Barvy 0, 4, 8 a 12 ukážou pozadí, zbývá tedy **12 barev** a 4, 8 a 12 se hodí jako klíč. Pixel je dvakrát širší než vysoký a SET_CAMERA má jen jedno ohnisko. Program proto násobí první řádek VIEW poměrem stran a složku x světla dělí stejným číslem.

**Změřeno** na postavách ze STINY (950 trojúhelníků), pozadí 160×144 a masky nábytku, v emulátoru:

| | |
|---|---:|
| Samotné kreslení | 60 obrázků za sekundu |
| Zaneprázdněná karta (25 MHz) | 62 % |
| 68000 čeká | 68 % |
| Celá hra | 50 (víc nedovolí pravidla, počítají v krocích po 1/50 s) |
| Paměť assetů pro jednu místnost | nejvýš 71 942 z 73 728 B |

Hra je v `optional/g3p/demo/dream/`. **Na čip** stačí 128 KB, tedy 64 bloků ECP5 a typ LFE5U-45 bez vnější paměti.

## 16. V2 Lite v Atari ST a STE

Stejný čip a 128 KB jako v kapitole 15, jen jinak rozdělené, protože ST má obraz 320 bodů široký. Karta patří do portu pro cartridge.

| Adresa v kartě | Velikost | Obsah |
|---|---:|---|
| `$00000` | 25 600 B | plátno |
| `$06400` | 25 600 B | STAGE, jedna banka |
| `$0C800` | 75 776 B | assety, nejvýš 64 |
| `$1F000` | 4 KB | FIFO |

### 16.1 Zápis čtením

Port má 16 datových vodičů jen směrem do počítače a adresy A1–A15. `/ROM4` vybírá `$FA0000–$FAFFFF`, `/ROM3` `$FB0000–$FBFFFF`. Zápis tam skončí chybou sběrnice. Program proto **čte** a hodnotu pro kartu schová do adresy. Karta ji převezme při sestupné hraně `/ROM3` nebo `/ROM4` spolu s `/UDS` nebo `/LDS`. Jeden přístup je jeden zápis, ať se čte bajt nebo slovo.

| Adresa | Význam |
|---|---|
| `$FA0000 + n` | obraz ze STAGE, `n` = 0 až 25 598 |
| `$FA8000 + 2·v` | bajt `v` do proudu |
| `$FA8200 + 2·v` | CONTROL = `v` |
| `$FA8400 + 2·v` | PROFILE = `v` |
| `$FA8600` | horní bajt STATUS, dolní ERROR |
| `$FA8602` | `$5003`, ID a verze |
| `$FA8604` | horní bajt CAPS = `$0F` |
| `$FB8000 + 2·v` | slovo `v` do proudu, nižší bajt první, `v` = −16 384 až 16 383 |

- Pro slovo platí `v = ((A15–A1) − $4000)` a karta ho rozšíří na 16 bitů se znaménkem. Program napíše `add.w d0,d0` a `tst.b (a0,d0.w)`, kde `a0 = $FB8000`. Větší čísla pošle po bajtech.
- **CONTROL bit 5 (MAP)** přepne `$FB0000–$FBFFFF` na balená data: každé čtení přidá 15 bitů z A15–A1 od nejvyššího a karta z nich skládá celé bajty. **Bit 6 (UNMAP)** přepne zpátky a zbylé bity zahodí. Hodí se na obrázky, 15 bajtů je 8 čtení.
- Čtení z adres pro zápis vrátí `$FFFF`. Přerušení ani `/RESET` na portu nejsou, program kartu na začátku resetuje sám.
- Na `$FA0000` nesmí být `$FA52235F` ani `$ABCDEF42`, jinak si TOS myslí, že je tam program. Po zapnutí tam proto musí být nuly.
- PRESENT adresu nepotřebuje. Karta po převodu nastaví STAGED, program obraz zkopíruje na skrytou obrazovku a dá COMMIT. Kreslit další obraz smí už během kopírování.

**Převod**, `W·H` = 51 200 taktů. Bod `(x, y)` barvy `p`, rovina `b` = 0 až 3:

`bajt na y·160 + (x >> 4)·8 + b·2 + (x >> 3 & 1)`, bit `7 − (x & 7)` je bit `b` barvy `p`.

### 16.2 Příklad

Reset, jeden obraz z proudu v `a1` (délka `d1` bajtů) a jeho kopie na obrazovku `a2`:

```asm
        lea     $fa8000,a0      ; bajty
        tst.b   $fa8200+2       ; CONTROL = 1, reset
send:   moveq   #0,d0
        move.b  (a1)+,d0
        add.w   d0,d0
        tst.b   (a0,d0.w)
        subq.w  #1,d1
        bne.s   send
done:   move.b  $fa8600,d0      ; STAGED
        btst    #3,d0
        beq.s   done
        lea     $fa0000,a3
        move.w  #6399,d1
copy:   move.l  (a3)+,(a2)+
        dbra    d1,copy
        tst.b   $fa8200+8       ; COMMIT = 4
```

### 16.3 Změřeno na STINY

V emulátoru, plných 320 bodů, 950 trojúhelníků, pozadí a masky nábytku:

| | ST | STE |
|---|---:|---:|
| Obrázků za sekundu | 31 | 31 |
| Kopie obrazu (`movem.l`, 13 registrů), z taktů | 15 ms | 15 ms |

Do karty se vejde jen pozadí jedné kamery. Při střihu ho 68000 pošle znovu, balené je to 13 648 čtení a obraz se na 2 až 3 snímky zastaví. Hra je v `optional/g3p/demo/st/`.

**Ověřit na skutečném stroji:** zatížení sběrnice (port nemá oddělovače), doběh adres kolem `/ROM3` a `/ROM4` a STE, kde port obsluhuje jiný obvod.

## 17. Co není rozhodnuté

- Všechno z kapitoly 11 na skutečném stroji, hlavně kolize s ULA, začátek `/DMA` a kontakty A500.
- Spectrum 128K a novější: jiná délka snímku i kolize. V1 je navržená jen pro 48K.
- NTSC: C64 a Atari se liší jen časem na přenos, Amiga 500 NTSC není vyzkoušená.
- Skutečný odběr, velikost a rychlost po syntéze.

## Zdroje k zapojení

1. ZX, hranový konektor: <https://www.shot.org/mirrors/oldcomputer.info/8bit/zxspectrum/index.htm>
2. C64, port pro cartridge: <https://c64-wiki.com/wiki/Game_Port>, <https://www.commodore.ca/manuals/128_system_guide/app-c.htm>
3. C64, podmínky pro /DMA a BA: Programmer's Reference Guide, <https://www.devili.iki.fi/Computers/Commodore/C64/Programmers_Reference/Chapter_6/page_368.html>
4. Atari, konektor cartridge: <https://atarimuseum.ctrl-alt-rees.com/archives/atari-8-bit-faq/faq-doc-43.html>
5. Amiga, 86 kontaktů: <https://old.pinouts.ru/Slots/amiga_zorro_i.shtml>; závazný je A500/A2000 Technical Reference Manual
6. Atari ST, port pro cartridge: <https://atarimagazines.com/st-log/issue27/138_1_A_16-BIT_CARTRIDGE_PORT_INTERFACE.php>, <https://mikrosk.github.io/doitarchive/doit_st/0f0605.htm>
7. Lattice ECP5: <https://www.latticesemi.com/products/fpgaandcpld/ecp5>
