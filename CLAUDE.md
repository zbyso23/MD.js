# Pravidla pro práci v tomto repu

## Zdrojáky ukládat do repa. Vždy!

- Ke každé hře a demu patří do větve `ultra` **úplné zdrojáky**: `.c`, `.h`, `.s`, `.a65`, `.z80`, linker skripty, mapy, kresby a hudba. Ve stejném commitu jako sestavená hra, ne „potom“.
- **`.js` s base64 uvnitř není zdroják.** `G3P-*.js`, `A7800-*.js` a podobné jsou výsledek sestavení.
- Assembler ani céčko neschovávat do sestavovacích skriptů, když jde o samostatný soubor. Co skript vyrobí nebo upraví, musí být vidět v `games/` (viz níž).
- Pomocné nástroje, kterými se hra ladila nebo zkoušela, patří do `tools/`, ne do `/tmp`.
- Vstupy, které nejdou vyrobit znovu (nahrávky, mocap), ukládat s původem a licencí.

## Po každé změně hry

1. `node tools/games.cjs build <hra>`
2. `node tools/games.cjs export <hra>` obnoví `games/<výsledek>/`: zdrojáky přesně tak, jak jdou do překladače, a `build.sh` bez JavaScriptu.
3. `node tools/games.cjs verify <hra>`: publikovaný soubor se musí složit ze zdrojáků na bajt stejně.
4. `node tools/games.cjs test <hra>` (rychlé testy). Celé průchody hrou (`--full`) jen po velkých změnách: nová hra nebo platforma, zásah do pravidel nebo společného kódu.
5. `npm run build:ultra`, commit a push.

## Větve

- `ultra`: všechno, tedy zdrojáky, testy, nástroje, dokumentace i `index-ultra.html`.
- `master`: jen obnovený `index-ultra.html`.

## Ostatní

- Postupy a triky z her (kresba kódem, rozpočet MARIE, paměť, zvuk, testy) jsou v `docs/POSTUPY-A-TRIKY.md`. Nové tam připisovat.
- Texty ve hrách anglicky, popisy na stránkách kolem nich česky. Výjimka: SHADOWS je dvojjazyčná (EN/CS bez diakritiky, jazyk se volí po nahrání a v hlavním menu).
- Emulace čipsetu Amigy se nemění.

## Operátor má přednost

- **Odpovídat operátorovi je důležitější než rozdělané úkoly.** Na otázku odpovědět hned a krátce, práce počká.
- Na otázku se jen odpovídá. Nic navíc nespouštět (testy, sestavení, rendery), dokud si o to operátor neřekne.

## Co děláme, musí být vidět

- Každá nová věc (hra, stroj, stránka) dostane ve stejném commitu kartu nebo odkaz, přes který se k ní operátor z `index-ultra.html` proklikne.
- Potom obnovit `index-ultra.html` (`npm run build:ultra`), commit a push do `ultra` i `master`.
