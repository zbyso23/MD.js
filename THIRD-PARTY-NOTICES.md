# Third-party notices — review for MD.js Ultra v5.4.6

**Project source:** the maintainer's own code is MIT (root `LICENSE`). The PC and ZX laboratories contain GPL parts (`PC-BIOS.js` is derived from DOSBox-X), so `index-ultra.html` as a whole is distributed under **GPL-3.0** (`optional/pc/licenses/GPL-3.0.txt`). The upstream legacy code and third-party reference trees retain their original notices. This inventory is a preliminary assessment, **not legal clearance**.

**KaTeX:** bundled KaTeX 0.16.27 JS/CSS/fonts under `optional/math/vendor/`, MIT licensed by Khan Academy and contributors. License text: `optional/math/vendor/KATEX-LICENSE.txt`. Preserve copyright/license with redistribution; do not delete it.

**ZX vendor:** upstream MIT materials by David Crespo Tascón and Molly Howell; preserve `zx/vendor/LICENSE` and `zx/LICENSES.md`.

**DOSBox-X reference snapshot:** GPL-2.0-or-later headers in `optional/pc/vendor/`; verify precise source revision and GPL obligations before public release. See `LICENSING.md`. Sources are retained as reference, not necessarily executing browser code.

**ZX ROM:** OpenSE BASIC 3.2.1, GPL-2.0-or-later or CC BY-SA 3.0; source and licence texts in `zx/roms/opense-basic/`.

**DEBUG.COM 2.50** (on both embedded floppies): MIT, copyright Paul Vojta, extensions by Japheth in the public domain. Byte-identical to the official v2.50 release; licence text in `optional/pc/licenses/DEBUG-LICENSE.txt`.

**FreeDOS 1.4** (embedded floppies): kernel 2043 and FreeCOM 0.86, GPL-2.0-or-later. Matching source archives are in `optional/pc/licenses/freedos-src/`, the licence in `optional/pc/licenses/GPL-2.0.txt`, the file-by-file inventory in `optional/pc/licenses/FREEDOS.md`. The nine FDOS utilities on the disk come with their upstream source as of the FreeDOS 1.4 release date; the binaries were not rebuilt to prove an exact match. Installer leftovers were removed from the disk.

**ROGUE.COM and BRICKS.COM** (boot floppy): bootRogue and bricks, copyright 2019 Oscar Toledo G., BSD-2-Clause; source, change note and licence in `optional/pc/phase4/games/`.

**EmuTOS 1.4** (Atari ST/STE ROMs): GPL-2.0-or-later, unchanged; source and licence in `optional/atari/licenses/`.

**AROS Universal Kickstart r6** (Amiga ROM): AROS Public License 1.1, unchanged; licence, notices, patches and source links in `optional/amiga/licenses/`.

**Developer disk:** Small-C 2.5, Small Assembler, YLink and CLIB: public domain notice by James E. Hendrix and Zane Wagner, see `optional/pc/devtools/upstream/SMALL-C-LICENSE.txt`.

**SingleStepTests samples** (`test/hw/*.json.gz`, tests only): MIT, see `test/hw/README.md`.

**ZX demo tape** (`zx/demos/ultra/`): original code, picture and tune, GPL-3.0-only. The picture letters are drawn with the Poppins font (SIL OFL 1.1); the font itself is not included.

**BOXER LEAGUE, movements** (`optional/g3p/demo/boxer/mocap.json`): five punches and the guard come from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, free for all uses; created with funding from NSF EIA-0196217), trials 14_01, 14_02, 17_10 and 79_08 in the BVH conversion of Bruce Hahne, moved to our own skeleton.

**BOXER LEAGUE, sounds** (`optional/g3p/demo/boxer/sound.bin.gz`): CC0 recordings from freesound.org: glove punches by kyles (637255), bell by Mateusz_Chenc (520998), crowds by craigsmith (438404, 675066), fall by genel (395025), clapping by jasinski (18364), as cut by github.com/thegabster00/1---7; punches of Kenney Impact Sounds (CC0). The referee's voice was made with espeak-ng (the program is not included).

**Third-party review follow-ups:** verify every vendored source file/header and associated fonts/assets, version provenance, modified-file indicators, and any additional third-party code before external release. No suggestion that all bundled assets are GPL is intended.
