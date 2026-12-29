#!/bin/sh
# G3P-Boxer-Dream-Demo: every program of this game from the sources in this folder, without any JavaScript but our own assembler. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
m68k-linux-gnu-as -m68000 -o build/s.o start.s
m68k-linux-gnu-gcc -m68000 -O2 -ffreestanding -fno-pic -fomit-frame-pointer -fno-builtin -fno-strict-aliasing -fno-toplevel-reorder -fno-tree-loop-distribute-patterns -mstrict-align -fno-store-merging -w -Werror=implicit-function-declaration -I . -c dream.c -o build/c.o
m68k-linux-gnu-ld --no-warnings --no-undefined -z noexecstack -T l.ld -o build/e build/s.o build/c.o
m68k-linux-gnu-objcopy -O binary -j .text build/e build/b
node $MD/tools/games/asm.cjs program.a65 build/program.bin PAGES=38
sha256sum -c build.sha256
