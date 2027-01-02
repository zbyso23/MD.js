#!/bin/sh
# G3P-Deluxe-ZX: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
sdasz80 -o build/fastz80.rel fastz80.s
sdasz80 -o build/zxfirst.rel zxfirst.s
sdcc -mz80 --sdcccall 0 --opt-code-speed --max-allocs-per-node 20000 --no-std-crt0 -I . -c load.c -o build/load.rel
sdldz80 -m -i build/first.ihx -b _LOWDATA=28672 -b _CODE=32768 -b _DATA=57344 -l /usr/share/sdcc/lib/z80/z80.lib build/zxfirst.rel build/load.rel build/fastz80.rel
sdasz80 -o build/zx.rel zx.s
sdcc -mz80 --sdcccall 0 --opt-code-speed --max-allocs-per-node 20000 --no-std-crt0 -I . -c game.c -o build/game.rel
sdcc -mz80 --sdcccall 0 --opt-code-speed --max-allocs-per-node 20000 --no-std-crt0 -I . -c extra.c -o build/extra.rel
sdcc -mz80 --sdcccall 0 --opt-code-speed --max-allocs-per-node 20000 --no-std-crt0 -I . -c track0.c -o build/track0.rel
sdcc -mz80 --sdcccall 0 --opt-code-speed --max-allocs-per-node 20000 --no-std-crt0 -I . -c track1.c -o build/track1.rel
sdcc -mz80 --sdcccall 0 --opt-code-speed --max-allocs-per-node 20000 --no-std-crt0 -I . -c track2.c -o build/track2.rel
sdasz80 -o build/piecez80.rel piecez80.s
sdasz80 -o build/fastdxz80.rel fastdxz80.s
sdldz80 -m -i build/game.ihx -b _LOWDATA=26116 -b _CODE=32768 -b _DATA=56789 -l /usr/share/sdcc/lib/z80/z80.lib build/zx.rel build/game.rel build/extra.rel build/track0.rel build/track1.rel build/track2.rel build/piecez80.rel build/fastdxz80.rel build/fastz80.rel
sha256sum -c build.sha256
