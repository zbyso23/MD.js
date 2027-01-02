# Postupy a triky

Co jsme se naučili při psaní her a co se hodí i jinde. Zdrojem je hlavně **THE DUSK** pro Atari 7800 Dream (`optional/a7800/soumrak/`). Každý trik má odkaz na soubor, kde je použitý.

## 1. Kresba kódem

Obrázek je funkce `make(šířka, výška, (x, y) => barva)`, barva je 0 až 3 a 0 je průhledná. Nikde není bitmapa, všechno se dá změnit jedním číslem. Základ je v `art.cjs`.

- **Pixel je dvakrát širší než vyšší.** V režimu 160 se kruh počítá jako elipsa s polovičním poloměrem v x. U ocasů se rozdíl v x násobí 1,65 (`tails.cjs`).
- **Silueta napřed.** Nejdřív podmínka „jsem uvnitř?“ z elips `((x-cx)/rx)² + ((y-cy)/ry)² ≤ 1`, teprve potom stín. Když tvar nefunguje jednou barvou, stíny ho nezachrání.
- **Tři barvy stačí:** 1 stín a obrys, 2 plocha, 3 světlo. Okraj elipsy (`d > 0,6`) dostane 1, horní část 3, zbytek 2. Světlo je v celé hře shora.
- **Souměrnost přes `u = |x − střed|`.** Lebka, pagoda, Tengu i Yuki-onna jsou popsané jen půlkou. Jedna nesouměrná věc navíc (prasklina, náušnice, lucerna) je oživí (`shrine.cjs`, `ridge.cjs`).
- **Opakování přes zbytek po dělení:** patra pagody `(y-15) % 23`, zuby `u % 6`, kolínka bambusu `y % 15`, spáry dlažby `(x + 8*(y>>3)) % 16`.
- **Textura bez šumu:** `(x*13 + y*7) % 29 === 2` rozhodí tečky, které vypadají náhodně a pokaždé stejně.
- **Zakřivená střecha** je parabola: `y = e + u*0,48 − u²*0,027` (svatyňka na louce v `art.cjs`).
- **Jedna lebka přes celou obrazovku:** 112 × 128 bodů je jen 28 bajtů na řádek. Velký boss z jednoho kusu stojí méně času než deset malých.
- **Dvě podoby z jedné kresby.** Mio je zrcadlená Kin s jednou jizvou navíc, kamenní lvi jsou jeden obrázek a jeho zrcadlo, soupeřka je zmenšená liška.

### Krajina, která nevypadá jako tapeta

- **Seskupovat, nerozsypávat.** Stromy jsou ve skupinách po jednom až pěti s mezerami, prostřední je nejvyšší. Hory mají ručně zvolené vrcholy místo náhodných: jeden hlavní, pár vedlejších, zbytek nízko.
- **Velikost vln z dvou sinů**, jeden uvnitř druhého: `sin(x*0,036 + sin(x*0,057)*1,8)`. Nepravidelné, ale plynulé.
- **Panely se společnými okraji.** Les a louka jsou rozřezané na panely, které na obou krajích končí stejně (`sin(π * (x % 64) / 64)` je na kraji nula, u lesa se kraj nechá prázdný). Panely pak jdou skládat v libovolném pořadí a švy nejsou vidět. Hra vybírá panel podle místa ve světě (`vista()` v `soumrak.c`).
- **Náhoda svázaná s místem.** Tabulka `scatter[256]` se indexuje souřadnicí světa, ne generátorem hry. Stejné místo vypadá vždy stejně a výzdoba neovlivní, kde se objeví ježek.
- **Odraz ve vodě** jsou tři pruhy, které se posouvají každý jinak rychle a každý se svým sinem.

### Ocasy

Devět ocasů jsou jen **čtyři obrázky** s posunem o jeden bod (`tails.cjs`).

- Každý pruh končí na `x = 11`, tedy na zadku lišky. Pro každou pózu běhu je tabulka `rootY`, kde zadek právě je, takže se ocas nikdy neodtrhne.
- Tloušťka je po délce `1,15 + 1,35*sin(πk) − 0,65k⁶`: u kořene tenký, uprostřed plný, na konci špička.
- Ocasy se kreslí před tělem, aby je tělo překrylo.
- `fan-test.cjs` hlídá, že každý ocas má s tělem v každé póze aspoň dva společné body.

## 2. Barvy a obloha

- Nálada je tabulka: 8 palet a seznam oblohy na každou denní dobu (`days.cjs`). Přechod jde po 16 krocích: jas se počítá plynule, odstín se přehodí v polovině (`mix()`).
- **Jeden obraz, víc palet.** Hory, mokřad, chrám i Yomi mění jen dvě palety z osmi (`paint()`), zbytek zůstane.
- **Paleta patří k obrazu.** Přepíná se ve stejném VBLANK jako display list, jinak jeden snímek problikne ve špatných barvách.
- **Oblohu kreslí 6502 rozepsaným kódem** (`raster.cjs`): `lda`, `sta WSYNC`, `sta BACKGRND`, bez smyčky a bez indexu. Barva se zapisuje jen na řádcích, kde se v některé denní době mění, tedy 53 zápisů místo 160. `raster-test.cjs` hlídá cykly ve všech 272 přechodech.

## 3. Rozpočet MARIE

- Objekt stojí 8 + 3 takty na bajt, zóna začíná na 26 a řádek má strop **431**. Kde 6502 maluje oblohu, počítáme jen s 384.
- **Nejdřív to, co být musí, pak ozdoby.** `hold[]` předem rezervuje místo pro lišku a zvířata. Ozdoba (`extra()`) se nakreslí, jen když se vejde. Zvíře, které by se nevešlo, se vůbec nenarodí (`place()`).
- **Zarovnat na hranici zóny.** Sprite vysoký 16 řádků na řádku 145 leží ve dvou zónách a platí se dvakrát, na řádku 144 jednou. Kin u ohně takhle o jediný řádek vytlačovala nohy lišky (434 z 431 taktů).
- Ze stromu se posílají jen sloupce, ve kterých něco je (`trimA`, `trimB`).
- Počítadlo `lost` v RAM říká, kolik objektů se nevešlo. V testu musí být nula.

## 4. Paměť

- **Díry MARIE jsou volné místo.** Sudé bloky, kde MARIA při „holes“ vrací nuly, drží display listy, HUD a zálohy grafiky.
- **Stránka pro kapitolu.** Obrázky mokřadu, hor a Yomi se vejdou do jednoho bloku 4 KB, který se při změně kapitoly přepíše z kopie v RAM. Chrám má vlastní okno.
- **Část, která se nesmí přepsat, má test:** logo a měsíc zůstávají na každé stránce na stejném místě a `build.cjs` skončí chybou, když na ně nová grafika dosáhne.
- **Zásobník patří nad program.** ⚠️ Dusk přerostl 32 KB a zásobník zůstal na `$8000`, uprostřed kódu. Hra se sestavila, testy pravidel prošly, chrámy běžely, ale les po pár vteřinách zamrzl. Teď má vlastní `start.s` se zásobníkem na `$C000` a `layout.cjs` nepustí program, který by mu nenechal aspoň 1 KB. Změřená spotřeba je 328 bajtů.
- Delší program se vejde s `-Os` místo `-O2`. 60 snímků to udrží.

## 5. Zvuk

- **Skladba je tabulka v jedné bance 16 KB** (`score.cjs`): krok má 16 bajtů s výškami už přepočtenými pro POKEY a SID. Přehrávač nic nepočítá.
- **Čas ve zlomcích.** Každý snímek přičte 10 997 a krok trvá `1648 * 60`. Tempo tak nezávisí na snímkové frekvenci a neutíká.
- **ADPCM jen na úder.** Místo nahraného orchestru hraje pět krátkých zvuků po 512 bajtech: dva bubny, dech, zvon, drnknutí. Tón nese SID. Uvolnilo to skoro 200 KB cartridge.
- Vzorky se před hrou zkopírují do RAM dekodéru, aby se za hry nečetla cartridge.
- **Každé prostředí má svůj doprovod** (`voices.cjs`): řádek šestnácti číslic vybírá interval k base. Melodie zůstává, změní se prostor okolo. Výměna čeká na začátek taktu.
- **Hra pozná slabší stroj.** Když chybí SID a směšovač, převezme melodii pravý POKEY.

## 6. Hra

- **Postup jako kód o 8 znacích** (`progress.h`): čtyři bajty stavu a CRC-8, abeceda bez `I`, `O`, `0` a `1`. Kód odmítne i stav, který ve hře nejde získat. Jeden změněný znak se pozná vždycky.
- **Nová mechanika má tři kroky:** věta od postavy, první pokus bez časového tlaku, potom teprve trest.
- **Nápověda je v dolním řádku a říká, co zmáčknout právě teď** (`STOMP NOW!`, `GO! TAP FIRE`, `FIRE AGAIN!`).
- **Poklona v horách** ukazuje volbu, která nic nebere: kdo se ukloní, má klid, kdo ne, jde dál.
- Držené tlačítko nesmí přeskočit obrazovku. Reaguje se na stisk, ne na stav, a po startu se zbytek snímků zahodí.

## 7. Jak to zkoušet

1. **Pravidla na počítači.** `test.cjs` vystřihne hru ze `soumrak.c`, nahradí jen hardware a přeloží ji běžným gcc s kontrolou přetečení. Projde příběh, oba konce cest i kódy za pár vteřin.
2. **Obraz bez emulátoru.** `gallery.cjs`, `road.cjs` a `teaser.cjs` uloží display listy a složí z nich RGB obrázky.
3. **Hudba z opravdového kódu.** `preview.cjs` přeloží přehrávač, zaznamená zápisy do registrů a přehraje je.
4. **Celý stroj.** `node tools/games/dusk.cjs obraz.png` projde v emulátoru všech deset kapitol přes menu CHEAT a změří snímky, DMA a vynechané objekty. Jen tenhle krok našel zásobník v kódu a problikávající nohy.
5. Všechno najednou: `node tools/games.cjs test soumrak`.

**Poučení:** testy pravidel nevidí paměť, zásobník ani čas obrazu. Hra je hotová, až projde i celým strojem.

## 8. Nahrávání videa

Tlačítko **● MOVIE** na stránce 7800 přepne na celou obrazovku, zresetuje stroj a čeká na černé. Zapneš záznam, klikneš a hra začne. **MOVIE GAME** spustí upravený průchod, který sám skončí přáním. Trik: stránka drží volání `requestAnimationFrame` a uspí zvuk, dokud nepřijde klepnutí, takže ve videu není start ani načítání.

## Testovací jezdec nesmí umět víc než hráč

V SERPENTINE DELUXE se ve vzduchu dalo řídit a testovací jezdec na tom stál. Po opravě (volant mimo vozovku nedělá nic, boční snos jen slábne) padal za hrbem u svodidel. Jezdec proto před skokem rovná auto a víc tlumí kličkování. Po změně fyziky hledej příčinu nejdřív v jezdci, ale vypiš si, kde a proč havaruje.

## Hra z jiného stroje na Apple IIe s Dream G3P

SERPENTINE DELUXE vznikla z verze pro 7800 tak, že přibyl jen soubor stroje (`apple.c`). Společný kód (`race.h`) dostal pár maker: barvy (`INK`, Apple má vlastních šestnáct z lo-res), střed obrazu (140 bodů místo 160) a místa čísel. Disketa (140 KB) je menší než paměť karty (512 KB): co jde zabalit, leží na ní zabalené a 68000 to po startu rozbalí. Demo je tentýž zdroják s `-DDEMO`, takže ho ostatní stroje jen zapnou.

## Apple II s Dream G3P: klávesnice, disketa, barvy

- Klávesnice Apple II hlásí jen poslední klávesu. Hra, kde se drží plyn a zároveň zatáčí, musí na stránce startovat s `joystick:true`.
- Dvě analogové osy joysticku měří časovače spuštěné stejným zápisem `$C070`. Před čtením druhé osy počkat, až její časovač doběhne, jinak „dolů“ nefunguje (`apple/main.a65`).
- Program, který se na disketu nevejde, `apple/disk.cjs` sám zabalí (deflate) a přibalí rozbalovač (`pack.s`, `unpack.c`).
- Šestnáct barev Apple II je pevných: automatické „nejbližší barva“ udělalo z moře olivovou, barvy scén se vybírají ručně.
- Vícebajtové čtení z bajtového proudu dělat přes `volatile`, jinak z něj gcc složí slovo na liché adrese a 68000 spadne.

## BOXER LEAGUE na Apple II: disketa, barvy, písmo

- Program se zabalený nevešel na 140 KB o 9 KB. Pohyby (`frames_`, 78 KB čísel) uložené po jednotlivých číslech kostry jako rozdíly se znaménkem v nejnižším bitu, horní bajty před dolními, se balí o třetinu lépe (38 → 26 KB). Nic se neztratí, 68000 je po startu složí zpátky (`unpack_motion`).
- Hnědá z lo-res je olivová. Kůže jedné hnědé se proto na Apple míchá šachovnicí s magentou.
- Rozvržení pro 160 sloupců se na 140 bodů přepočítá sedmi osminami (`SX`); písmo má šest bodů, a když se řádek nevejde, pět.
- Druhé tlačítko hlásí 6502 zvlášť (bit 6), v Boxerovi je to kryt. Na klávesnici kryje podržený mezerník.

## PC/XT s Dream G3P: obraz přes DMA

- Karta je v 8bitovém slotu ISA na portech 300h–30Fh (`optional/pc/PC-Dream.js`). Sběrnici neřídí: požádá a systémový 8237 (kanál 3) přenese obraz z karty do videopaměti.
- Karta drží jen plátno 160×200 v 16 barvách. Bajty pro CGA, Hercules nebo VGA vznikají až během přenosu, takže program pro 68000 je pro všechny tři stejný.
- Odhad rychlosti v emulátoru (10 taktů CPU na bajt): CGA asi 14, Hercules 9, VGA 6 snímků za sekundu. Na hardwaru neověřeno. VGA by šlo zhruba zdvojnásobit v neřetězeném režimu (jeden bajt zapíše dva body), MCGA to neumí.
- VGA se pozná podle DAC. `INT 10h` v emulátoru vrátí číslo režimu i kartě CGA.
- Po resetu karty musí zůstat profil obrazovky, který nastavil počítač.

## Sub-87 na PC/XT: palety scén přes DMA

- Hra mění barvy podle scény, záblesku a tmy. 68000 proto nezapisuje barvy, jen číslo sady do `REG(4)`; zavaděč 8088 má v sobě až 16 sad po 80 bajtech (48 pro DAC VGA, 32 pro tabulky CGA a Herculesu v kartě) a přepne je, když se číslo změní.
- Tabulky pro CGA a Hercules si `xt/disk.cjs` spočítá z barev (nejbližší směs dvou barev CGA, jas pro Hercules); ručně je zadává jen Boxer.
- Obraz i modely jdou ze stejné vrstvy jako Dream pro Atari 7800 (160 bodů, barvy hry beze změny), takže odpadá překládací tabulka jako na Apple II.

## Tandy a EGA na XT

- Tandy 160×200×16 je přesně plátno hry: 16 000 bajtů ve dvou bankách jako CGA, tedy stejná rychlost, a 16 barev. Tandy 1000 ale nemá řadič DMA bez paměťové desky.
- EGA 320×200×16 jsou čtyři roviny po 8000 bajtech. Karta je posílá za sebou, 8088 mezi nimi mění map mask (port 3C5h) a DMA programuje po 8000. Kreslí se do skryté stránky (A200h) a po čtvrté rovině se přehodí start address, jinak by byly vidět barevné třásně.
- Barvy obou jsou pevné RGBI: `xt/disk.cjs` ke každé barvě hry najde dvojici, jejíž šachovnice je nejblíž, s pokutou za příliš rozdílné barvy.
- Tandy se pozná podle ROM: F000:FFFE = FFh a F000:C000 = 21h. EGA odpoví na INT 10h AH=12h BL=10h (BL se změní).

## Stíny na PC/XT

- Složené ze dvou hotových verzí: obraz 160 bodů s paletou pro každou kameru z Atari 7800 (`dream/picture.cjs`), anglické texty a zvuk z Apple II.
- `PAL(c)` je číslo kamery; zavaděč podle něj přepne sadu barev. VGA dostane barvy 7800 beze změny, CGA, Hercules, Tandy a EGA počítají ze zesvětlených (`fixed`), jinak by tmavé pokoje splynuly s černou.

## Zrychlení her na XT

- Nečekat na DMA: `finish()` čeká na `DONE` až před dalším `commit`, takže 68000 kreslí další snímek, zatímco DMA nese předchozí. Karta má obraz k odeslání v odděleném staging bufferu.
- VGA v 16 barvách (režim 0Dh) místo 13h: 32 000 bajtů místo 64 000, stejná cesta jako EGA, jen se místo tabulek míchání nastavuje DAC. Atributové registry 0–15 nastavit na 0–15. MCGA tento režim nemá.
- DMA v XT: technická příručka IBM udává 5 taktů na bajt, emulátor počítá 6 (jeden navíc je odhad na předání sběrnice). Čekací stavy grafické karty se nepočítají, na skutečném stroji ověřit.
- Turbo 8 MHz: `new PCMachine('xt',{xtTurbo:true})`; DMA v emulátoru běží v taktech procesoru, takže zrychlí také.
- Stíny na čekání na DMA zatím zůstávají (na přání).

## AdLib a Sound Blaster 2.0 ve hrách na XT

- 68000 na porty PC nedosáhne: v paměti karty nechává poštovní schránku (`xt/sound.h`, adresa 7EE02h: krok hudby, noty, buben, číslo zvuku a jeho důležitost), 8088 ji čte ve smyčce.
- AdLib hraje noty spolu s POKEY z Dreamu. Sound Blaster přebírá digitální zvuky (8000 Hz, DMA kanál 1); smyčky haly zůstávají na Dreamu.
- Zvuky pro SB jsou na disketě za programem a zavádějí se od 20000h, žádný nesmí přes hranici 64 KB.
- AdLib se hledá podle časovače. Emulátor při čtení portu 388h dřív neposunul čas, takže časovač nikdy nedoběhl.

## Klávesnice Amigy vedle joysticku (SHADOWS)

Kód klávesy chodí do CIA-A: `0xbfed01` bit 3 říká, že přišel, `~0xbfec01` otočený o bit doprava je kód (bit 7 = puštěno). Potvrdit ho nastavením bitu 6 v `0xbfee01` aspoň na tři řádky obrazu, jinak klávesnice další nepošle. Čtení v přerušení od snímku stačí. Druhé tlačítko joysticku v portu 2 je bit 14 registru `POTGOR` (0 = stisk), po `POTGO=0xff00`.

## Modely na kartě jen tam, kde jsou potřeba (SHADOWS)

Postava, její předmět a dveře jsou v jednom obraze karty, model navíc (pes, židle, cizinec) se nahrává s místností do druhého. Jeden obraz unese nejvýš 32 KB paketů (šířka je 16bitová) a paměť karty v místnosti se třemi kamerami na všechny modely naráz nestačí. Dveře se kreslí mezi díly nahrávaných obrázků, takže přechod zakrývá nahrávání.

## Hra větší než chip RAM (SHADOWS)

Zabalená data mají v linker skriptu vlastní sekci `.packs` za `.bss`; po startu se zkopírují do slow RAM (`0xc00000`). Obrázky a masky místnosti se rozbalují až při vstupu do ní (`ROOMBUF`), postavy a pohyby jen jednou.

## Rozpočet paměti karty po místnostech

Sestavení sčítá obrázky, masky, modely a stín a skončí chybou dřív, než by ji nahlásila karta (kód 5). Nezapomenout na drobnosti jako stín (256 B): chybělo jen 8 bajtů. Masky velkých kulatých předmětů ušetří o málo víc dělení (`split: [úspora, nejvíc částí]`), hodně ušetří hrubší model postavy.

## Jeden příběh na víc strojů (SHADOWS)

- Pravidla hry jsou v `story.h`, stroj dodává jen kartu, text, stránky, zvuk a ovládání (seznam je v hlavičce souboru). Opravy se projeví všude.
- Karta 160 bodů na šířku (PC/XT): polovit první řádek matice pohledu (příkaz 29h) a souřadnice x při kreslení; pravidla dál počítají ve 320.
- Dithrovaný obrázek nezmenšovat; znovu ho vyrobit z barev ray traceru v poloviční šířce.
- Víc než 16 sad barev na XT: program zapíše 96 bajtů na 7E100h a do `REG(4)` číslo 80h a víc, zavaděč si je přečte.
- Na XT leží schránka 8088 pod 7F000h (klávesy 7EE00h). Větší program potřebuje zásobník pod ní, jinak se přepisují navzájem.
- A7800 s Dreamem má jen 128 KB: co jen putuje na kartu G3P (obrázky, masky, těla), posílat rovnou z okna cartridge na $8000, ne přes RAM. Ušetřilo to 40 KB.
- MARIA dá dvanáct barev a černou: šest jich patří postavám, šest si každá kamera vybere z 256 barev konzole a obrázek se z ray traceru dithruje znovu (`shadows/a7800/colours.cjs`).
- Přepínač RESET čtený jako druhé tlačítko dá hru i jednotlačítkovému ovladači.
- Obrazovka zavřená stiskem nesmí stejným stiskem spustit nic dalšího: po `act()` a zápisníku se čeká na puštění. Na rychlém stisku se to neprojeví, na delším se obrazovka otevřela znovu.
- Apple IIe: když 6502 posílá joystick jen s novým obrázkem, na stojící stránce hra ovládání nedostane. Posílat v každém kole.
- Apple IIe a fotografický pokoj: nejbližší barva z šestnácti dělá kaši. Čitelnější je jas v jedné řadě barev na místnost (`shadows/apple/art.cjs`).
- Apple IIe: program i s obrázky (290 KB) jde po zabalení na jednu stranu 5,25″ diskety (444 z 559 sektorů), balí ho `../apple/disk.cjs`.

## M68000-D (sx86): vyplnit všechny vektory
`stop #0x2000` při čekání na snímek povolí přerušení úrovně 6 (vektor 30). Když je tabulka vektorů v `start.s` kratší
a zbytek do 0x100 jsou nuly, procesor při každém snímku skočí na adresu 0, vykoná tabulku jako instrukce a přepíše
d0/d7. V KARPATECH se tím rozsypávaly právě rozbalované obrázky. Vektory vyplnit celé (`.rept 62`).
Velké obrázky se dají držet v ROM zabalené (LZ) a rozbalovat do jednoho sdíleného bufferu, až když jsou potřeba.

## sx86: 68000 nemá 32bitové dělení, a režim 16 MHz půlí obraz
Dělení `u32/u16` smyčkou o 32 posuvech sežralo v KARPATECH většinu snímku (3 dělení na každý sloupec stěny).
Dvě `divu.w` za sebou: z 4,2 M na 0,9 M cyklů na obrázek, z 10 na 30 obrázků/s.
V režimu COMPAT (16 MHz) kreslí karta 320×180 a každý druhý bod zmizí. Písmo 5×7 tam musí být aspoň 2×; v KARPATECH je teď 2× ve všech režimech a rámečky jsou vyšší.
- **Zbraň jako otáčená textura:** místo pěti velkých obrázků v Game ROM jedna textura 128×256 a dva otočené trojúhelníky (sekera v KARPATY): 32 KB RAM, plynulý sek.
- **LZ:** hledat 400 kandidátů místo 48 ušetřilo 12 KB ROM za nepatrný čas sestavení.

## Kresba, kterou BLIT čte z ROM: ořez do pruhů

BLIT čte syrová data, takže ruce se zbraní nejde zabalit. Rozřezané na pruhy po 8 řádcích, z nichž se ukládají jen malované úseky, klesla ROM hry KARPATY z 970 na 652 KB bez změny obrazu a bez RAM navíc (`strips()` v `build.cjs`, `held()` v `sx86.c`). Co se mění zřídka, se naopak balí a rozbalí do Fast RAM (levá ruka).

- **SX86: data hry na Game Disku.** Karta vidí disk na `$400000`, takže hra si sama přečte MBR, FAT12 a kořenový adresář a najde svůj soubor (musí být v jednom kuse). V `build.cjs` mají věci na disku adresu `$400000 + pozice v souboru`, `unpack()` k tomu přičte skutečný začátek. Soubor začíná značkou a kontrolním součtem, aby se nesmíchala dvě sestavení. DOS ani emulátor se neupravují.
