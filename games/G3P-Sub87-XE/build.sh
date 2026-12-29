#!/bin/sh
# G3P-Sub87-XE: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
ca65 -I . -o build/xefirst.o xefirst.s
cc65 -t none -Or -Cl -DSPRITES_ZP -DATARI -I . -o build/load.c.s load.c
ca65 -I . -o build/load.c.o build/load.c.s
ca65 -D FIRST=1 -I . -o build/first651.o first65.s
ld65 -C first.cfg -o build/first.out build/xefirst.o build/load.c.o build/first651.o none.lib
ca65 -I . -o build/move.o move.s
ld65 -C move.cfg -o build/move.out build/move.o none.lib
ca65 -I . -o build/xe.o xe.s
cc65 -t none -Or -Cl -DSPRITES_ZP -DATARI -I . --rodata-name HIGH -o build/game.c.s game.c
ca65 -I . -o build/game.c.o build/game.c.s
cc65 -t none -Or -Cl -DSPRITES_ZP -DATARI -I . --rodata-name HIGH -o build/tables.c.s tables.c
ca65 -I . -o build/tables.c.o build/tables.c.s
ca65 -I . -o build/card65.o card65.s
ca65 -I . -o build/data.o data.s
ld65 -C game.cfg -o build/game.out build/xe.o build/game.c.o build/tables.c.o build/card65.o build/data.o none.lib
sha256sum -c build.sha256
