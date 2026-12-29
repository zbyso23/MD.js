#!/bin/sh
# Apple2-Demo: every program of this game from the sources in this folder, without any JavaScript but our own assembler. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
node $MD/tools/games/asm.cjs program.a65 build/program.bin LEAD=4430
node $MD/tools/games/asm.cjs program-2.a65 build/program-2.bin FIRST=96 PAGES=49 ENTRY=24576
sha256sum -c build.sha256
