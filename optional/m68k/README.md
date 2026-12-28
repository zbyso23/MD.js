# 68000 machines

Shared parts for the planned Atari ST/STE and Amiga 500 laboratories. The processor and a first Atari ST/STE machine exist; there is no page for them yet.

- `M68K-Core.js`: Motorola 68000 with prefetch, bus order and T-states. `node test/hw/m68k-sst.cjs /path/to/680x0` compares it with about one million cases from https://github.com/SingleStepTests/680x0 (clone it yourself, the repository states no licence, so nothing from it is included). All pass, apart from the groups named as test-set problems inside the script.
- `../atari/ST-Machine.js`: ST and STE: memory controller, shifter by lines, MFP, keyboard, mouse, joystick, MIDI ports, floppies with DMA, blitter. EmuTOS 1.4 (192 KB on ST, 256 KB on STE) boots to its desktop. No sound output, no STE DMA sound, no hard disk yet. Test: `EMUTOS=/path/to/etos192cz.img npm run test:hw`; the ROM is not in the repository yet.

Plan:

1. Shared modules: video and audio output, floppy images, keyboard mapping, joysticks through the Gamepad API.
2. Atari ST/STE page with EmuTOS (GPL-2.0): YM2149 and STE DMA sound, MIDI through WebMIDI.
3. Amiga 500 with 512 KB or 1 MB RAM, OCS chips (Agnus, Denise, Paula), floppy and hard disk, with a free AROS ROM.
4. Fine tuning of the ST/STE and Amiga chips.
