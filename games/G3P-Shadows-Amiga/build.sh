#!/bin/sh
# G3P-Shadows-Amiga: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
m68k-linux-gnu-gcc -m68000 -O2 -ffreestanding -fno-pic -fomit-frame-pointer -fno-builtin -fno-toplevel-reorder -fno-tree-loop-distribute-patterns -mstrict-align -fno-store-merging -w -Werror=implicit-function-declaration -I . -c game.c -o build/o.o
m68k-linux-gnu-ld --no-warnings --no-undefined -T l.ld -o build/e build/o.o
m68k-linux-gnu-objcopy -O binary -j .text -j .packs build/e build/b
m68k-linux-gnu-as -m68000 --defsym SIZE=398336 -o build/s.o boot.s
m68k-linux-gnu-objcopy -O binary build/s.o build/s
sha256sum -c build.sha256
