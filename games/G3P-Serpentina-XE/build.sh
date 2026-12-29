#!/bin/sh
# G3P-Serpentina-XE: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
ca65 -I . -o build/xefirst.s.o xefirst.s
cc65 -t none -Oirs -Cl -I . -o build/load.c.s load.c
ca65 -I . -o build/load.c.o build/load.c.s
ca65 -D FIRST=1 -I . -o build/fast65.s1.o fast65.s
ld65 -C first.cfg -o build/first.out build/xefirst.s.o build/load.c.o build/fast65.s1.o none.lib
ca65 -I . -o build/xe.s.o xe.s
cc65 -t none -Oirs -Cl -I . -o build/game.c.s game.c
ca65 -I . -o build/game.c.o build/game.c.s
cc65 -t none -Oirs -Cl -I . -o build/extra.c.s extra.c
ca65 -I . -o build/extra.c.o build/extra.c.s
ca65 -I . -o build/fast65.s.o fast65.s
ca65 -I . -o build/road65.s.o road65.s
ld65 -C game.cfg -o build/game.out build/xe.s.o build/game.c.o build/extra.c.o build/fast65.s.o build/road65.s.o none.lib
sha256sum -c build.sha256
