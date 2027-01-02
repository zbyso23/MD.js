# KARPATY 1476: plná hra

Rozpracovaná plná hra. Začíná jako kopie uzavřeného dema z `../karpaty/`; demo se tím nemění.

Zatím obsahuje totéž co demo: ves, kryptu s tajnou místností a malý sklep s bludičkou a sekerou.

## Co čeká na zařazení

Předlohy jsou v `assets/` (viz `assets/README.md`): Bestiář II, kouzelný luk, palcát, tři kostlivci odlišení barvou a zbraní.
Zadání jsou v `docs/`.

## Omezení, se kterým se počítá

Game ROM karty má 1 MiB a demo ho skoro zaplnilo. Plná hra bude muset nahrávat lokace z disku po částech.

## Sestavení

`node build.cjs` (potřebuje `m68k-linux-gnu-gcc`) udělá `dist/karpaty.bin` a `dist/karpaty.rom`. Kresby znovu: `node draw/all.cjs`.

## Lidé ve vsi

Osm postav a z třetího listu kupec s vozem, Maruša, Ondřej a Dorota; karavana stojí náhodně na jednom ze čtyř krajů vsi, Ondřej poví kde. Levá ruka (štít, louče) je v ROM zabalená a rozbalí se do Fast RAM. Osm postav (`draw/villagers.cjs` → `assets/sprites/folk-*.png`) stojí na povrchu jako 2.5D sprity. Na povrchu není nepřítel, takže se jejich obrázky rozbalují do míst kostlivce ve Fast RAM; v podzemí se tam vracejí potvory (`picture()` v `sx86.c`).

## Vodní mlýn

Východním obloukem ze vsi (`[E]`). Vlastní mapa 20×18 s potokem a mostem, kolo a pád vody z geometrie, mlynář s pytlem u dveří. Obrázky mlýna (`draw/mill.cjs`) se při vstupu rozbalí přes obrázky vsi ve Fast RAM a při odchodu se vrátí ty původní (`place_pictures()`), takže nestojí žádnou RAM navíc; zatím z Game ROM, ne z disku. Předlohy: `assets/mock-mill.png` (před) a `assets/mock-mill-frozen.png` (po zamrznutí ledovým mečem, ještě není ve hře).

### Noc u mlýna

Za soumraku vykukuje z rákosí vodníkova čepice. Rozhovor s mlynářem dá hrdinovi ledový meč a setmí se: zaútočí utopenec, po něm se vynoří vodník. Seknutí mrazem do vody zamrazí potok i celé okolí (třetí sada obrázků a obloha), po ledu se dá k vodníkovi dojít. Předlohy: `assets/mock-mill-miller.png`, `assets/mock-mill-night.png`.
- `mock-forest-path.png`, `mock-forest-deadfall.png`, `mock-forest-fiend.png`, `mock-forest-goblin.png`: lesní stezka, polom, lesní běs a skřet, autor zbyso23, 2027-01-02.

## Data na Game Disku

Mlýn (noční a zamrzlé obrázky, utopenec, vodník) se čte z `KARPATY2.DAT` na Game Disku. Soubor musí ležet v jednom kuse a patřit k tomuto sestavení; jinak je cesta k mlýnu zavřená a hra to řekne.

## Chytřejší souboje (neklidný mrtvý, utopenec, vodník)

- Obyčejný kostlivec a bludička bojují jako dřív.
- Občas chystají těžkou ránu (hlásí se): štít ji jen ztlumí, ustoupením ji mineš a soupeř zůstane chvíli otevřený.
- Po dvou zásazích ucouvnou, po oddechu obcházejí a před napřaženým silným sekem někdy uhnou.
- Utopenec se po třetím zásahu propadne a vynoří se ti za zády; jeho těžký chvat bere i výdrž.
- Vodník pije z hrnečku duší a léčí se (nejvýš dvakrát). Silný sek během pití hrneček vylije, slabý pití jen přeruší. Bez hrnečku je rychlejší.
- `mock-cemetery-gate.png`, `-raven`, `-grave`, `-striga`: hřbitov (brána s havranem, havran s klíčem, otevřený hrob se schody, noční střetnutí se strigou), autor zbyso23, 2027-01-02.

## Hřbitov

Z vesnice branou na jihu. Havran na bráně pustí klíč (E), ten odemkne hrob u kamene s hvězdou. V hrobě leží magický meč, setmí se a vstane striga se třemi svícemi: po každé třetině zdraví jedna zhasne a ona se rozplyne a vynoří za zády. Po ní zůstanou schody dolů (krypta pod nimi zatím není). Kresby: `draw/cemetery.cjs`.
