#!/bin/sh
# G3P-Sub87-ZX: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
sdasz80 -o build/fastz80.rel fastz80.s
sdasz80 -o build/zxfirst.rel zxfirst.s
sdcc -mz80 --sdcccall 0 --opt-code-speed --max-allocs-per-node 3000 --no-std-crt0 -I . -c load.c -o build/load.rel
sdldz80 -m -i build/first.ihx -b _CODE=32768 -b _DATA=57344 -l /usr/share/sdcc/lib/z80/z80.lib build/zxfirst.rel build/load.rel build/fastz80.rel
sdasz80 -o build/zx.rel zx.s
sdcc -mz80 --sdcccall 1 --opt-code-size --max-allocs-per-node 20000 --no-std-crt0 -I . -c game.c -o build/game.rel
sdcc -mz80 --sdcccall 0 --opt-code-size --max-allocs-per-node 3000 --no-std-crt0 -I . -c tables.c -o build/tables.rel
sdcc -mz80 --sdcccall 0 --opt-code-size --max-allocs-per-node 3000 --no-std-crt0 -I . --constseg COLD -c events.c -o build/events.rel
sdcc -mz80 --sdcccall 0 --opt-code-size --max-allocs-per-node 3000 --no-std-crt0 -I . --constseg TOP -c top.c -o build/top.rel
sdasz80 -o build/cardz80.rel cardz80.s
sdasz80 -o build/data.rel data.s
sdldz80 -m -i build/game.ihx -b _CODE=24456 -b _DATA=61133 -b _COLD=23328 -b _TOP=65026 -l /usr/share/sdcc/lib/z80/z80.lib build/zx.rel build/game.rel build/tables.rel build/events.rel build/top.rel build/fastz80.rel build/cardz80.rel build/data.rel
sdasz80 -o build/intro-sub87.rel intro-sub87.s
sdldz80 -m -i build/intro-sub87.ihx -b _CODE=32768 build/intro-sub87.rel
sha256sum -c build.sha256
