# Hry z DOSu

Na Game Disku (`D:`) leží `DREAM.COM`, ke každé hře `NÁZEV.DRM` a `NÁZEV.BAT`. Po `D:` stačí napsat název (`DUNGEON`,
`ROAD`, `SOUND`, `DEMO`). Na jiném disku (třeba `C:`) jde totéž jako `DREAM NÁZEV` s oběma soubory po ruce.
`Esc` vrací do DOSu, `1 2 3` mění takt.

## Formát `.DRM`

| od | délka | obsah |
|---|---|---|
| 0 | 4 | `SXDR` |
| 4 | 4 | délka programu M68000-D (little-endian), nahraje se do Fast RAM od 0; začíná vektory |
| 8 | 4 | délka dat pro Game ROM (`200000h` karty) |
| 12 | 4 | volné (0) |
| 16 | | program, za ním data |

## Spouštěč (`demo/dream.asm`)

`CARD_RESET` (celá karta do výchozího stavu), soubor po 16 KiB přes `INT 61h AH=0Ah` (`DS:SI` data, `CX` počet, `DI:BX`
adresa v kartě), `CARD_START`, potom jednou za snímek klávesy (`CARD_SUBMIT`) a takt. Po `Esc` znovu `CARD_RESET`.
Nová hra: přidat ji do `games()` v `demo/build.cjs`.
