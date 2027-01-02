#!/bin/sh
# G3P-Boxer-Apple2-Demo: every program of this game from the sources in this folder, without any JavaScript but our own assembler. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
m68k-linux-gnu-as -m68000 -o build/s.o start.s
m68k-linux-gnu-gcc -m68000 -O2 -ffreestanding -fno-pic -fomit-frame-pointer -fno-builtin -fno-strict-aliasing -fno-toplevel-reorder -fno-tree-loop-distribute-patterns -mstrict-align -fno-store-merging -w -Werror=implicit-function-declaration -I . -c apple.c -o build/c.o
m68k-linux-gnu-ld --no-warnings --no-undefined -z noexecstack -T l.ld -o build/e build/s.o build/c.o
m68k-linux-gnu-objcopy -O binary -j .text build/e build/b
node $MD/tools/games/asm.cjs program.a65 build/program.bin
m68k-linux-gnu-gcc -m68000 -O2 -ffreestanding -fno-pic -fomit-frame-pointer -fno-builtin -fno-tree-loop-distribute-patterns -mstrict-align -w -c unpack.c -o build/u.o
m68k-linux-gnu-as -m68000 -I . -o build/d.o d.s
m68k-linux-gnu-ld --no-warnings --no-undefined -T l-2.ld -o build/u build/u.o build/d.o
m68k-linux-gnu-objcopy -O binary -j .text build/u build/u.bin
m68k-linux-gnu-as -m68000 --defsym LENGTH=136684 -o build/h.o pack.s
m68k-linux-gnu-ld -Ttext=0 -e 0 -o build/h build/h.o
m68k-linux-gnu-objcopy -O binary -j .text build/h build/h.bin
node $MD/tools/games/asm.cjs program-2.a65 build/program-2.bin MAIN=1 TOTAL=536
sha256sum -c build.sha256
