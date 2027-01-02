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
