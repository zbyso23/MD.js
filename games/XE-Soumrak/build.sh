#!/bin/sh
# XE-Soumrak: every program of this game from the sources in this folder, without any JavaScript but our own assembler. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
node $MD/tools/games/asm.cjs program.a65 build/program.bin SCENE=36868 TITLEDL=37475
sha256sum -c build.sha256
