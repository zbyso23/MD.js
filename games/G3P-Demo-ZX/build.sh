#!/bin/sh
# G3P-Demo-ZX: every program of this game from the sources in this folder, without any JavaScript but our own assembler. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
node $MD/tools/games/asm.cjs program.z80 build/program.bin FOCAL=110 GEM=480 PIECE=336 HL=96 HORIZON=42 ROWS=54 COLUMNS=32 STARTX=1 STARTY=1 VARS=127
sha256sum -c build.sha256
