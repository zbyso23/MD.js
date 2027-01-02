# KARPATY 1476

Dungeon z pohledu hrdiny pro SuperXT DREAM (sx86). Program běží na M68000-D karty, DOS ho spouští přes `DREAM.COM`
(stejně jako ostatní hry v repu). Texty EN/CS, jazyk se volí po startu.

Spuštění: v `optional/sx86/demo/sx86-dos.html` tlačítko KARPATY.

## Ovládání
Šipky nebo W/S chůze a otáčení, A/D úkroky, Shift běh, mezerník útok (podržet = silný sek / nátah luku), M/X kryt,
E/Enter akce, I batoh, 1–8 rychlé předměty, PgUp/PgDn pohled, Backspace nabídka.

## Demo (uzavřené)
Ves s knězem (domy se střechami, studna), sestup do krypty se sloupy a sarkofágy, dveře a kostlivec. V jeho kostech je
rezavý klíč, ten otevře uvolněnou fresku ve východním výklenku. Za ní čeká neklidný mrtvý a uzlík po kovářově synovi,
tím demo končí. Meč, štít, louč, luk, batoh.

Nakreslené, ale v demu nezapojené: hůl, vlk, lupič, bludička, strážce.

Bestiář II (`assets/mock-bestiary-2.png`) čeká na plnou hru.

V západním kraji vsi je druhý, malý sklep: bludička a truhla s bradaticí (klávesa 1 střídá meč, sekeru a prázdnou ruku). Sekera je pomalejší, silnější a víc unaví; kreslí se jako jeden obrázek, který karta otáčí kolem zápěstí.

## Soubory
- `sx86.c`, `game.h`, `start.s`, `l.ld`: program (obraz a pravidla).
- `text.cjs`: texty EN/CS a písmo.
- `assets/`: předlohy (`assets/README.md`) a `assets/sprites/*.png`. Hra čte jen tyhle PNG, takže obrázek stačí přepsat a znovu sestavit.
- `draw/*.cjs`: malíři, kteří PNG vyrobili. `node draw/all.cjs` je přepíše, ruční úpravy PNG tedy před tím uložit.
- `build.cjs`: složí paletu, zabalí textury a přeloží program do `dist/`.
- `docs/`: zadání.

Zkouška: `node --test test/hw/karpaty.test.cjs`, snímky: `node tools/karpaty.cjs`.
