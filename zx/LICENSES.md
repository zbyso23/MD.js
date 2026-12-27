# Third-party components and rights

**MinZX** by David Crespo Tascón — MIT. **Z80 interpreter** by Molly Howell — MIT. The original uploaded upstream JS files are in `zx/vendor/`, with copyright notices preserved; `zx/vendor/LICENSE` contains the MIT permission text. `MinZX-mdzx.js` is a derived copy created by our deterministic integration patch and carries original upstream notices.

**OpenSE BASIC 3.2.1 ROM** (`zx/roms/zx48.rom`, embedded in `zx/ZX-ROM-embedded.js`), sha256 `7038f98c22105a03d8416f213fab0b53a248405bbb7e351366f0a7158cae4815`. Copyright 1981 Nine Tiles Networks Ltd, 2011-2020 Source Solutions, Inc. Licensed **GPL-2.0-or-later or CC BY-SA 3.0**; it is not covered by the project's own licence.

The file is byte-identical to `opense.rom` in the Debian/Ubuntu package `opense-basic 3.2.1-1` (compared 2026-12-27). Source `seBasic321.asm`, upstream README, the package copyright file and the GPL-2 text are in `zx/roms/opense-basic/`. We have not rebuilt the ROM from that source.

For other ROMs, users supply their own 16 KiB image. No copyright checks are performed on user-selected media; technical validation only.
