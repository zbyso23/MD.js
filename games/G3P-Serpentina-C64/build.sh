#!/bin/sh
# G3P-Serpentina-C64: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
cc65 -t none -Oirs -Cl -I . -o build/game.c.s game.c
ca65 -I . -o build/game.c.o build/game.c.s
cc65 -t none -Oirs -Cl -I . -o build/extra.c.s extra.c
ca65 -I . -o build/extra.c.o build/extra.c.s
cc65 -t none -Oirs -Cl -I . --code-name FIRSTCODE --rodata-name FIRSTA --bss-name FIRSTBSS -o build/load.c.s load.c
ca65 -I . -o build/load.c.o build/load.c.s
ca65 -I . -o build/fast65.s.o fast65.s
ca65 -I . -o build/road65.s.o road65.s
ca65 -I . -o build/c64.s.o c64.s
ld65 -C l.cfg -o build/out build/game.c.o build/extra.c.o build/load.c.o build/fast65.s.o build/road65.s.o build/c64.s.o none.lib
sha256sum -c build.sha256
