# Obrazová jednotka karty (`emu/video.js`): vrstvy, sprity, Copper

Referenční model SPEC §10–12. Adresy jsou z pohledu M68000-D; rozložení registrů je prozatímní.
Souřadnice jsou ve všech režimech v prostoru 640×360; COMPAT bere každý druhý bod. Obraz se skládá po řádcích při `FLIP`.
Dokud není zapnutá žádná vrstva, sprity ani Copper, zobrazuje se framebuffer G3P jako dřív. Index 0 je všude průhledný.

## Registry ($F00300)

| Adresa | Význam |
|---|---|
| $300 | bit 0: sprity zapnuté |
| $302 | bit 0: Copper zapnutý |
| $304/$306 | adresa seznamu Copperu ve Fast RAM (horní, dolní slovo) |
| $308 | barva pozadí (index palety) |
| $400+n×32 | vrstva n = 0–7, 16 slov |

Slova vrstvy: 0 typ (0 vypnutá, 1 dlaždice, 2 bitmapa, 3 framebuffer G3P), 1 log2 dlaždice (3–5),
2 log2 šířky | log2 výšky<<8, 3 posun palety, 4 scroll X, 5 scroll Y (se znaménkem), 6–7 adresa mapy nebo bitmapy,
8–9 adresa dlaždic, 10–11 tabulka line scrollu (slovo na řádek, 0 = není), 12 příznaky (1 neopakovat svisle, 2 neopakovat vodorovně).
Mapa: slovo na dlaždici, bity 0–9 číslo, $4000 flip X, $8000 flip Y. Dlaždice a sprity RAW8.

## Priority

Po vrstvě n se kreslí sprity s prioritou 2n a 2n+1 (0–15). Overlay je nad vším.

## Sprite OAM ($1D0000, 256 × 32 B)

| Bajt | Význam |
|---|---|
| 0 | příznaky: 1 zapnutý, 2 flip X, 4 flip Y, 8 ping-pong, 16 jednou, 32 po dohrání skrýt, bity 8–9 formát (RAW8, DTC2, DTC4) |
| 2, 4 | x, y |
| 6, 8 | šířka, výška snímku (do 256) |
| 10 | priorita |
| 12 | adresa dat (long) |
| 16 | posun palety |
| 18, 20 | počet snímků, délka snímku v 1/60 s |
| 22, 24 | měřítko 8.8 (0 = 1.0), úhel (65536 = otočka) |
| 26 | kolize: maska (horní bajt), skupina (dolní) |
| 28 | výsledek: do kterých skupin z masky objekt narazil (po bodech) |
| 30 | stáří pro animaci; přičítá hardware, program nulou spustí znovu |

## Copper

Instrukce `6` vyvolá přerušení úrovně 4 (viz [G3P.md](G3P.md)).

Instrukce jsou dvě slova, na řádek nejvýš 64: `$0000` END, `$1yyy` WAIT na řádek, `$2rrr v` MOVE do registru $300–$4FF,
`$30ii v` PAL (RGB565), `$4nnn v` LOOP (zopakuj předchozích v instrukcí nnn krát), `$5yyy v` SKIP v instrukcí od řádku yyy.
Změny palety platí do konce obrazu; registry zůstávají zapsané.

## Zatím chybí

WINDOW a BANK, IRQ po dohrání animace, řetězení objektů, dlaždice a sprity v RLE8.

## Demo `demo/race.c` → `demo/sx86-race.html`

Obloha z Copperu, dvě vrstvy dlaždic s paralaxou, silnice jako bitmapa s line scrollem a pruhy z palety,
auta, stromy, hvězdy a pes jako sprity (škálování, rotace, animace, kolize).
