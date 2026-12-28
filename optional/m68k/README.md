# 68000 machines

Shared parts for the planned Atari ST/STE and Amiga 500 laboratories. Only the processor exists so far.

- `M68K-Core.js`: Motorola 68000 with prefetch, bus order and T-states. `node test/hw/m68k-sst.cjs /path/to/680x0` compares it with about one million cases from https://github.com/SingleStepTests/680x0 (clone it yourself, the repository states no licence, so nothing from it is included). All pass, apart from the groups named as test-set problems inside the script.

Plan:

1. Shared modules: video and audio output, floppy images, keyboard mapping, joysticks through the Gamepad API.
2. Atari ST/STE with EmuTOS (GPL-2.0): MFP, shifter, YM2149, WD1772, IKBD; STE blitter, palette, scrolling and DMA sound. MIDI through WebMIDI.
3. Amiga 500 with 512 KB or 1 MB, OCS chips (Agnus, Denise, Paula), floppy and hard disk, with a free AROS ROM.
