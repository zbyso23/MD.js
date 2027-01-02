#!/bin/sh
# A7800-Soumrak: every program of this game from the sources in this folder, without any JavaScript but our own assembler. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
m68k-linux-gnu-gcc -m68000 -Os -ffreestanding -fomit-frame-pointer -fno-builtin -fno-tree-loop-distribute-patterns -fno-pic -mstrict-align -fno-store-merging -w -I . -c soumrak.c -o build/c.o
m68k-linux-gnu-as -m68000 start.s -o build/s.o
m68k-linux-gnu-ld --no-warnings --no-undefined -T l.ld -o build/e build/s.o build/c.o
m68k-linux-gnu-objcopy -O binary build/e build/bin
node $MD/tools/games/asm.cjs program.a65 build/program.bin PROGBANK=10 GFXBANK=13 LEGACYBANK=18 FONT=40960 SHAPES=40960 DIGIT=182 STAR=203
sha256sum -c build.sha256
