# SHADOWS, Case I: The Fourth Shadow

Nová hra vedle STINY (ta zůstává). Dohodnuto 2. 1. 2027.

- **Stroje:** Atari 7800 (cartridge, Dream + G3P), Amiga 500 s 1 MB, Atari ST, Apple IIe (Dream + G3P). Vše na jednu disketu nebo cartridge.
- **Místnosti:** 5. Pracovna vychází z knihovny ze STINY, vstupní hala ze sklepa. Lucerna musí mít vlastní styl a odehraje se v ní druhý souboj i závěrečná hádanka.
- **Zůstává:** 5 dopisů, 2 souboje, 5 hádanek, medailon, 3 konce, událost se dvěma stíny.
- **Ořezáno:** dvě kamery v nových místnostech (lucerna tři), inventář jako seznam, 3 hudební témata, asi 5 samplů, bez závěsů a živých plamenů, pokračování kódem o 8 znacích.
- **Jazyky:** čeština a angličtina, česky bez háčků a čárek. Výběr po načtení, přepnutí v hlavním menu.
- **Příběh:** na úvodní obrazovce a v zápisníku stojí, že je inspirovaný skutečným zmizením na Flannanských ostrovech (1900) a že je smyšlený.
- **Postup:** první cíl je demo (pracovna, hala, jídelna, souboj se psem, tři dopisy). Ladí se na Amize, paměť 7800 a Apple II se hlídá od začátku.

`node preview.cjs 36 /tmp` nakreslí kamery lucerny: vlevo ray tracer, vpravo šestnáct barev Amigy.
- **Ovládání:** palba je na souboj (a může i zkoumat), druhé tlačítko je **Enter** (nebo druhé tlačítko joysticku) na zkoumání, sbírání a zápisník. Mezerník ne, někde slouží jako palba. Na Atari 7800 dvě tlačítka ovladače.
- **Další část:** průchod dveřmi jako ve STINY (3D dveře) se skřípnutím: na Amize sampl, na 8 bitech syntéza.
- **Manuál:** `optional/amiga/shadows.html`, ovládání po strojích se doplňuje při každé změně.
- Do ložnice se chodí jen z haly (z jídelny ne: stěny, které by to unesly, zabírá krb, kredenc a okno).

- **PC/XT (hotovo 2. 1. 2027):** `xt/`, vychází z verze pro ST. Obraz 160×200, pozadí přepočítaná z ray traceru na poloviční šířku, písmo 3×7, barvy posílá program zavaděči sám. Na CGA je obraz chudší.

## Maják (hotovo 2. 1. 2027)

- Druhý souboj (Pozorovatel), převodovka, červené sklo, směr 315, signál tři krátké a jeden dlouhý, schránka na medailon, rozbor případu, tři konce.
- Paměť karty majáku je na hraně (necelých 147456 B). Pozorovatel má proto vlastní hrubý model a masky lucerny se dělí na víc obdélníků (`split` ve scene.cjs).
- ST a STE hotovo (1 MB): 160 řádků obrazu s vlastním výřezem pro každou kameru, panel 40 řádků, příběh je společný (`story.h`).
- Další porty v pořadí: PC/XT, potom Tandy, Apple II a A7800.
