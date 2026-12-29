#!/bin/sh
# G3P-Sub87-C64: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
ca65 -I . -o build/c64.o c64.s
cc65 -t none -Or -Cl -I . -DSPRITES_ZP -o build/game.c.s game.c
ca65 -I . -o build/game.c.o build/game.c.s
cc65 -t none -Or -Cl -I . --rodata-name HIGH -DSPRITES_ZP -o build/tables.c.s tables.c
ca65 -I . -o build/tables.c.o build/tables.c.s
ca65 -I . -o build/card65.o card65.s
ca65 -I . -o build/data.o data.s
ld65 -C g.cfg -o build/out build/c64.o build/game.c.o build/tables.c.o build/card65.o build/data.o none.lib
ca65 -D SECOND=34948 -I . -o build/start.o start.s
cc65 -t none -Or -Cl -I . -DSPRITES_ZP -o build/load.c.s load.c
ca65 -I . -o build/load.c.o build/load.c.s
ca65 -D FIRST=1 -I . -o build/first651.o first65.s
ld65 -C f.cfg -o build/first.out build/start.o build/load.c.o build/first651.o none.lib
ca65 -o build/s.o s.s
ld65 -C s.cfg -o build/stub build/s.o
sha256sum -c build.sha256
