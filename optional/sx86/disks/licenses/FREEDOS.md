# FreeDOS na přiložených disketách

Diskety `x86BOOT-720K-DEBUG.img` a `x86BOOT-720K-DEBUG-DEV.img` (a jejich kopie v `PC-EmbeddedAssets.js` a `index-ultra.html`) vycházejí z FreeDOS 1.4 (2025-04-02). Binárky jsou beze změn. Zbytky instalátoru (V8Power, SLICER, `SETUP.BAT`, překlady) odstranil `clean-floppy.py`.

| Soubor | Verze | Licence | Zdroják |
|---|---|---|---|
| `KERNEL.SYS`, `KERNL386.SYS`, `COUNTRY.SYS`, `SYS.COM` | kernel 2043 | GPL-2.0-or-later | `freedos-src/kernel-ke2043.tar.xz`, tag `ke2043`, commit `4f7bdda`, https://github.com/FDOS/kernel |
| `COMMAND.COM` | FreeCOM 0.86 | GPL-2.0-or-later | `freedos-src/freecom-com086.tar.xz`, tag `com086`, commit `f1b8f4f`, https://github.com/FDOS/freecom |
| `ATTRIB.COM` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/attrib-f670ebb.tar.xz`, https://github.com/FDOS/attrib |
| `DELTREE.COM` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/deltree-ed47278.tar.xz`, https://github.com/FDOS/deltree |
| `FC.EXE` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/fc-5591875.tar.xz`, https://github.com/FDOS/fc |
| `FDAPM.COM` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/fdapm-61bf590.tar.xz`, https://github.com/FDOS/fdapm |
| `FDISK.EXE`, `FDISK.INI` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/fdisk-b4e302f.tar.xz`, https://github.com/FDOS/fdisk |
| `FORMAT.EXE` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/format-8071c20.tar.xz`, https://github.com/FDOS/format |
| `MEM.EXE` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/mem-2b2c833.tar.xz`, https://github.com/FDOS/mem |
| `MORE.EXE` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/more-a071c3b.tar.xz`, https://github.com/FDOS/more |
| `XCOPY.EXE` | z FreeDOS 1.4 | GPL (text v archivu) | `freedos-src/xcopy-401d49f.tar.xz`, https://github.com/FDOS/xcopy |
| `DEBUG.COM` | 2.50 | MIT | `DEBUG-LICENSE.txt` |
| `ROGUE.COM`, `BRICKS.COM` | bootRogue, bricks; (c) 2019 Oscar Toledo G. | BSD-2-Clause, `../phase4/games/LICENSE-nanochess.txt` | `../phase4/games/*.ASM` |
| `CGAFRAC`, `HGCFRAC`, `VGA12`, `VGA13`, `MANDEL`, `TUNE`, `FPUCHECK` | MD.js Ultra | GPL-3.0-only | `optional/pc/phase3/`, `optional/pc/phase4/` |

Text GPL verze 2 je v `GPL-2.0.txt`. Otisky archivů jsou v `freedos-src/SHA256SUMS`.

**Přesnost verzí:** u jádra a FreeCOM jde o značky vydání, které hlásí samotné binárky. U pomocných programů je přiložen stav repozitáře FDOS ke dni vydání FreeDOS 1.4 (2025-04-02); shoda binárky s tímto zdrojákem nebyla ověřena překladem.
