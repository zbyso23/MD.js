# Disky a EMS

## Disky (`emu/disks.js`, INT 13h v `emu/bios.js`)

| Disk | Jednotka | Obsah |
|---|---|---|
| A:, B: | 00h, 01h | disketa 720K nebo 1,44M |
| C: | 80h | pevný disk 15,75 MiB, FAT16 (může být druhý) |
| D: | za pevnými disky | Game Disk 8 MiB, FAT12, clustery 4 KiB |

`format()` vytvoří disk s jednou oblastí a soubory v kořeni, i ze sestavovacích skriptů.
Karta vidí Game Disk na `$400000–$BFFFFF`. SuperDMA a DreamCodec mají prostory 1 EMS, 8 Game Disk, 9 disketa, 10 pevný disk.
Stránka `sx86-dos.html` ukládá zapsané bloky C: a D: do IndexedDB a umí obnovit tovární stav.

Zatím chybí: boot z pevného disku, INT 13h rozšíření, ochrana proti zápisu, výměna média, Disk Cache a časování mechanik.

## EMS (`emu/ems.js`)

4 MiB, 256 stránek po 16 KiB, okna `E0000h–EFFFFh`. Porty `0290h–0293h` stránka okna, `0294h` zapnutá okna.
INT 67h: funkce 40h–48h, 4Bh, 4Ch z LIM EMS 4.0. Kód se z okna spouštět nedá, data ano.
