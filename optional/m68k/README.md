# 68000 machines

Shared parts for the Atari ST/STE and Amiga 500 laboratories. The processor, the Atari ST/STE and the Amiga 500 share these files.

- `M68K-Core.js`: Motorola 68000 with prefetch, bus order and T-states. `node test/hw/m68k-sst.cjs /path/to/680x0` compares it with about one million cases from https://github.com/SingleStepTests/680x0 (clone it yourself, the repository states no licence, so nothing from it is included). All pass, apart from the groups named as test-set problems inside the script.
- `../atari/ST-Machine.js`: ST and STE: memory controller, shifter by lines, MFP, keyboard, mouse, joystick, MIDI ports, floppies with DMA, blitter, sound.
- `../amiga/Amiga-Machine.js`: OCS Amiga: copper, blitter, bitplanes, sprites, Paula, CIAs, MFM floppies.
- `Machine-IO.js`, `Machine-Page.js`, `Machine.css`: sound, drive noise, keyboard, mouse, gamepads, WebMIDI, disk files and the page itself.
- `c68/`: built-in C. `MD-C68.js` compiler, `Studio.js` editor and debugger, `Disk-Images.js` FAT12 and OFS floppies, `runtime.c` and `table.s` the library (rebuild with `python3 optional/m68k/c68/build.py`), `examples/`.
- `demo/`: source of both boot disks, build with `python3 optional/m68k/demo/build.py`.

See `../../ROADMAP-EMULATORS.md` for the plan.

