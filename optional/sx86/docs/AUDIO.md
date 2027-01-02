# Zvuk karty

Vše je v `emu/`: `opl2.js`, `pokey.js` (2×), `sid.js` (8580 a 6581), dva kanály DAC a mixér v `card.js`. Výstup 48 kHz stereo.

## Registry M68000-D (`$F00000` +, prozatímní; bajt ve spodní polovině slova)

| Adresa | Čip |
|---|---|
| $080, $0A0 | DAC A, B |
| $100–$11F, $120–$13F | POKEY 1, POKEY 2 (registr × 2) |
| $140 / $142 | OPL2 adresa (čtení: stav) / data |
| $200–$23F, $240–$27F | SID 8580, SID 6581 (registr × 2) |
| $700–$708 | mixér: OPL2, POKEY 1, POKEY 2, SID 8580, SID 6581; horní bajt hlasitost, dolní panoráma |

SX86 má OPL2 na portech AdLib `0388h/0389h`.

## OPL2

9 kanálů po dvou operátorech, čtyři průběhy, bicí, vibrato, tremolo, oba časovače. Celočíselný model, 49 716 vzorků/s
převzorkovaných na 48 kHz. Není porovnaný se skutečným čipem; chybí režim CSM.

Zápisy do čipů platí od začátku obrazu, v němž přišly (rozlišení 1/60 s). Čip, do kterého se nezapsalo, nic nepočítá.
Zatím chybí: PC speaker, MPU-401, ring buffery DAC a jejich IRQ, přímý přístup SX86 k POKEY a SID.

Demo: `demo/sound.c` → `demo/sx86-sound.html`.
