# KARPATY 1476

Dungeon z pohledu hrdiny pro SuperXT DREAM (sx86). Program běží na M68000-D karty, DOS ho spouští přes `DREAM.COM`
(stejně jako ostatní hry v repu). Texty EN/CS, jazyk se volí po startu.

Spuštění: v `optional/sx86/demo/sx86-dos.html` tlačítko KARPATY.

## Ovládání
Šipky nebo W/S chůze a otáčení, A/D úkroky, Shift běh, mezerník útok (podržet = silný sek / nátah luku), M/X kryt,
E/Enter akce, I batoh, 1–8 rychlé předměty, PgUp/PgDn pohled, Backspace nabídka.

## Co je v prototypu
Ves s knězem, sestup do krypty, dveře, souboj s kostlivcem, meč, štít, louč, luk, batoh.
Nakreslené, ale zatím nezapojené: hůl, vlk, lupič, mrtvý, bludička, strážce.

## Soubory
- `sx86.c`, `game.h`, `start.s`, `l.ld`: program (obraz a pravidla).
- `text.cjs`: texty EN/CS a písmo.
- `assets/`: předlohy (`assets/README.md`) a `assets/sprites/*.png`. Hra čte jen tyhle PNG, takže obrázek stačí přepsat a znovu sestavit.
- `draw/*.cjs`: malíři, kteří PNG vyrobili. `node draw/all.cjs` je přepíše, ruční úpravy PNG tedy před tím uložit.
- `build.cjs`: složí paletu, zabalí textury a přeloží program do `dist/`.
- `docs/`: zadání.

Zkouška: `node --test test/hw/karpaty.test.cjs`, snímky: `node tools/karpaty.cjs`.
