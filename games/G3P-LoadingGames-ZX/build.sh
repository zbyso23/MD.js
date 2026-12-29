#!/bin/sh
# G3P-LoadingGames-ZX: every program of this game from the sources in this folder, without any JavaScript. Results are in build/ and are compared
# with what the published game is made of. Written by tools/games.cjs export.
set -e
cd "$(dirname "$0")"
MD=../../..
mkdir -p build
sdasz80 -o build/intro-stiny.rel intro-stiny.s
sdldz80 -m -i build/intro-stiny.ihx -b _CODE=32768 build/intro-stiny.rel
sdasz80 -o build/intro-serpentina.rel intro-serpentina.s
sdldz80 -m -i build/intro-serpentina.ihx -b _CODE=32768 build/intro-serpentina.rel
sdasz80 -o build/intro-deluxe.rel intro-deluxe.s
sdldz80 -m -i build/intro-deluxe.ihx -b _CODE=32768 build/intro-deluxe.rel
sdasz80 -o build/intro-boxer.rel intro-boxer.s
sdldz80 -m -i build/intro-boxer.ihx -b _CODE=32768 build/intro-boxer.rel
sdasz80 -o build/intro-sub87.rel intro-sub87.s
sdldz80 -m -i build/intro-sub87.ihx -b _CODE=32768 build/intro-sub87.rel
sha256sum -c build.sha256
