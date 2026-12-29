#!/bin/sh
# G3P-Demo-C64: every program of this game from the sources in this folder, without any JavaScript but our own assembler. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
node $MD/tools/games/asm.cjs program.a65 build/program.bin W=160 HL=100 VM=1 FOCAL=138 GEM=480 PIECE=336 CW=4 COLUMNS=40 HORIZON=44 ROWS=56 STARTX=1 STARTY=1
sha256sum -c build.sha256
