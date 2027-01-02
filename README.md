# MD.js Ultra — offline Markdown, EDU and retro computing workbench

**Current branch: v5.4.6 / MiniChem Plus III.** A browser-first, no-build collection of learning tools, text rendering, diagrams, charts, mathematical and chemical notation, Micro R and optional hardware emulation labs. Open **`index.html`** for the hub or **`examples/index.html`** for the live Markdown editor. All current examples render locally from bundled JS/CSS/fonts; no runtime npm, CDN or server is required for the core viewer.

## Quick start for learners and teachers

**Sources of the games:** hand-written C and assembler are in `optional/g3p/demo/<game>/` and beside each machine; [`games/`](games/README.md) has the complete sources of every program for every machine with a plain `build.sh`. The `G3P-*.js` files are built games, not sources. `node tools/games.cjs` builds, verifies, tests, runs and exports them.

**Single file:** `index-ultra.html` contains every page, script, style, font and demo; copy it anywhere and open it. It includes the free OpenSE BASIC ROM; **↑ ROM** loads another one. After changing sources run `npm run build:ultra`.

1. Open `examples/index.html` in a browser, choose **∑ KaTeX Showcase**.
2. Edit text on the left and inspect the live Markdown + math/chemistry preview on the right.
3. Type `$E=mc^2$`, `$\ce{H2O}$`, or `$$\ce{N2 + 3H2 <=> 2NH3}$$`.
4. Use **F2 Encyclopedia** for searchable bilingual (CS/EN) reference cards. Use Reader, Projector or Print for presentation; inspect print preview before distribution.
5. For a separate educational statistics environment, open `optional/micror/index.html`.

## MiniChem scope

MiniChem Basic → Plus I → Plus II → **Plus III**: formula subscripts, ions, isotopes, hydrates, states `(s/l/g/aq)`, annotated arrows and nested bracket groups, with bounded input and a diagnostic API. Works inside inline and block KaTeX. **It formats notation only**: no chemistry validation or equation balancing, and **not full mhchem compatibility**. Details: [`docs/MINICHEM-PLUS-III.md`](docs/MINICHEM-PLUS-III.md).

## Accessibility and safety

The preview preserves KaTeX MathML for assistive technologies and visually hides its duplicate representation. Error markup remains visible; the MiniChem diagnostic API returns structured feedback. Do not rely on the page as an authoritative chemistry solver. Local/offline functionality can vary with browser `file://` policy; no data is intentionally transmitted by the core viewer.

## Development and tests

No build required. Node.js is needed **only to run automated tests** (`npm test`, `node --test optional/math/minichem-plus3.test.cjs`). Test passes do not replace verification in an actual browser, projection or print device.

## PC and ZX laboratories

- **ZX Spectrum 48K** starts with our own demo tape inserted: press **📼 Demo** or type `LOAD ""`. Source in `zx/demos/ultra/`. Sound is beeper plus AY-3-8912/YM2149 (Melodik ports). The screen and border are drawn along the beam, so border rasters work. Not emulated: contended memory and exact timing inside an instruction.
- **PC XT / 286 AT** boots FreeDOS. Demos: `HGCFRAC` (Hercules), `CGAFRAC` (CGA), `VGA13`, `VGA12` (VGA), `MANDEL` (VGA + FPU), `TUNE` (AdLib, turn the sound on). Games by Oscar Toledo G.: `ROGUE` (arrow keys) and `BRICKS` (left Shift starts the ball, left Ctrl and left Alt move the paddle), both need CGA or VGA. Each one says what it needs when the machine does not have it.
- **Atari ST / STE** (`optional/atari/`) runs the free EmuTOS 1.4 in Czech: YM2149 and STE DMA sound, blitter, ST/MSA/ZIP floppies, Gamepad API joysticks, WebMIDI. Not there yet: hard disk, border tricks inside a line.
- **Amiga 500** (`optional/amiga/`) with 512 KB or 1 MB runs a free AROS ROM: OCS chips stepped by bus cycles, ADF floppies with synthesised drive noise. Not there yet: hard disk. AROS is not the original Kickstart, so some games and demos will not start.
- **Commodore 64** (`optional/c64/`), PAL: VIC-II stepped by cycles with bad lines, sprite DMA and border flip-flops, SID 6581/8580, both CIAs, PRG, CRT and D64 files, free MEGA65 Open ROMs. The 6502 core passes all 2,560,000 SingleStepTests, bus cycles included. Not there: a real 1541, so fast loaders do not work, and the free BASIC has no floating point yet.
- **Atari 7800** (`optional/a7800/`), NTSC: MARIA with display lists, all read modes and DMA that stops the 6502, TIA sound, RIOT, POKEY cartridges, `.a78` files. No console ROM is needed or included. **Dream** is our own invented expansion for the side of the console: a 68000 at 14.318 MHz with direct access to the whole bus, 128 KB shared with the 6502 and MARIA, two POKEYs in stereo and an ADPCM voice. Specification in `optional/a7800/DREAM.md`. The demo cartridge contains both programs and starts with the plain console. **TUNEL** is our own 3D shooter for Dream: about 20 pictures a second, five looks, bosses, stereo music; sources in `optional/a7800/demo/`. **THE DUSK** (formerly SOUMRAK) is the story of a fox on one 512 KB cartridge for both machines. With Dream: cedars, wetlands, mountains, a temple, the underworld and Inari, forks, three masks, nine tails, four endings, eight-letter codes and music for a SID, two POKEYs and ADPCM drums behind a stereo mixer. The plain console keeps the endless run with one background and TIA music. Both run at 60 pictures a second. Pictures and music are made by code in `optional/a7800/soumrak/`; how, and what we learned, is in `docs/POSTUPY-A-TRIKY.md` (Czech). The button ● MOVIE prepares a full screen for recording.
- **Atari 130XE** (`optional/atari8/`), PAL: 6502C, ANTIC with all modes, scrolling and stolen cycles, GTIA priorities, collisions and its 16-shade modes, POKEY, 128 KB in banks (or a 65XE with 64 KB), XEX, CAR and ATR files, free AltirraOS and Altirra BASIC by Avery Lee. **SOUMRAK** is here too, rewritten for this machine: five layers scrolled by display list interrupts, scenery in the extended RAM, a fox made of players, 50 pictures a second. Sources in `optional/atari8/soumrak/`. Not there: a real 1050 drive, so own disk loaders do not work, and large banked cartridges.
- **G3P PICO V1** (`optional/g3p/`): a made-up graphics coprocessor for the ZX Spectrum, C64 and Atari XL/XE with 96 KB of its own memory. It draws spans, exact triangles, scaled pictures, layers, textured wall columns and since ABI 0.3 also bodies in space with light, the picture is still shown by the original video chip. Specification of the interface (ABI 0.3) in `SPEC.md`, one demo with four scenes for each machine, button 🧊 on their pages. The card is unplugged by default. Whether it would work in a real computer is not proven, open points are listed in the specification. Tests: `test/hw/g3p-*.test.cjs`, demos are built by `node optional/g3p/demo/build.cjs`.
- **G3P V2** for the Amiga 500: the same card with 256 KB, matrices, projection, light, stored command lists and bitplanes, found by AUTOCONFIG and writing to chip memory by DMA. With **BURST** (also on the C64 and ZX) the card sends only what has changed since the last picture, which lifts the Amiga games from 23–34 pictures a second to 30–50. It runs **STINY** (button 👻 on the Amiga page), a duel of two articulated 3D fighters in two prerendered rooms with six fixed cameras, for one or two players. Sources in `optional/g3p/demo/amiga/`, build with `node build.cjs` and gcc-m68k-linux-gnu. The same game runs on the ZX Spectrum, C64 and Atari XE with the V1 (`optional/g3p/demo/stiny8/`, cc65 and sdcc), at 31 to 50 pictures a second. **SERPENTINA** (button 🏁 on the same three pages) is our own race for the V1: twelve cars, four tracks from meadows to a city at night, a season with qualification; sources in `optional/g3p/demo/serpentina/`, 16 to 24 pictures a second. **SERPENTINE DELUXE** (button 🏎 on the 7800, ST and Amiga pages) is a real 3D stunt race with a loop, a corkscrew, humps and two jumps against six cars, with a garage (colours, a sports car or a formula), random tracks and a track editor, one source in `optional/g3p/demo/deluxe/` for all three, 30 to 60 pictures a second. A smaller one with three tracks, loops, a corkscrew and jumps against four cars runs on the ZX Spectrum, C64 and Atari XE with the V1 (`optional/g3p/demo/deluxe8/`), 12 to 18 pictures a second. **V2 Lite** (128 KB) sits in the Atari 7800 Dream, where MARIA reads its picture directly; the whole STINY runs there at 50 pictures a second (button 👻 on the 7800 page). The same card in the cartridge port of the **Atari ST and STE**, where every write is hidden in the address of a read, runs STINY in full 320 pixels at about 31 pictures a second (button 👻 on the ST page, `optional/g3p/demo/st/`). **`docs/TECH_SPEC.md`** describes all the cards exactly enough to build them in an FPGA: registers, bit-exact drawing, number widths, connectors, bus cycles, test vectors and a second model in C (`optional/g3p/model/`).
- **BOXER LEAGUE** (`optional/g3p/demo/boxer/`, button 🥊 on the pages of the 7800, ST and Amiga) for the Atari 7800 Dream, ST and STE with the G3P V2 Lite and the Amiga 500 with the G3P V2 (1 MB): a boxing career from the last place of a ladder of eleven to the first. Punches are motion capture of a real boxer, four exercises in a gym raise four stats, views from the eyes, from behind or cut by a television director, a referee who counts aloud, a full replay with other cameras, and opponents led by a small neural network that learns what works against the player. A code of 27 letters, valid on every machine, keeps the boxer, the ladder and the learned weights. Beside it, on all six machines, is a **demo** built from the same sources (`node build.cjs [machine] [full|demo]`, button 🥊 BOXER DEMO): one man, one woman, the last five of the ladder, no codes; the others are grey names without any data.
- **RACE SUB-87** (`optional/g3p/demo/sub87/`, button 🚀 on the pages of the 7800, ST and Amiga) for the Atari 7800 Dream, ST and STE (1 MB) with the G3P V2 Lite and the Amiga 500 with the G3P V2 (1 MB): a side-scrolling shooter under the sea. Five missions with their keepers, a pearl of twelve balls, a warship, a dragon that swims from pipe to pipe, an angler that has to be lured over a volcano and a rival with three lives, after a race with him through a 3D tunnel; each has a special attack that is announced and can be dodged: four guns that open mission by mission, rockets, a charged shot, bombs thrown by a loop, a shock wave for the winner of the race. Maps of all five missions are in `maps.cjs`. The ST also has a demo with the first two missions (button 🚀 SUB-87 DEMO).
- **RACE SUB-87 for 8 bits** (`optional/g3p/demo/sub8/`, button 🚀 on the pages of the C64, Atari 130XE and ZX Spectrum) with the G3P V1: the five missions and keepers with their special attacks in a smaller game that uses what each machine does best: raster shades of water, hardware sprites and the SID filter on the C64, 128 colours, a rainbow title and players of GTIA on the Atari, the fastest pictures and a painted loading screen on the Spectrum.
- **LOADING GAMES** (`optional/g3p/demo/loading/`, button 📼 on the ZX page): a tape with the loading pictures of STINY, SERPENTINA, SERPENTINE DELUXE, BOXER LEAGUE and RACE SUB-87 one after another. Each appears in black and white and gets its colours in its own way. It needs no card.
- **BOXER LEAGUE for 8 bits** (`optional/g3p/demo/boxer8/`, button 🥊 on the pages of the C64, Atari 130XE and ZX Spectrum) with the G3P V1: the same league with four boxers, five opponents, eight levels of four stats, a replay of a knock-out and a code of eleven letters. During a bout only two thin bars lie over the picture. On the Spectrum a loading picture grows from the centre in black and white and its colours come from the edges.
- **Apple IIe** (`optional/apple2/`), enhanced, NTSC: 65C02 (256,000 SingleStepTests pass), 128 KB with all switches, text, lo-res, hi-res and their double forms with artifact colours or on a mono monitor, two Disk II drives simulated bit by bit with writing, DSK, DO, PO, NIB and WOZ images, speaker, paddles, Mockingboard. Free OpenII firmware with BASIC (MIT); the ROM of the disk card is our own. The **ULTRA** demo makes its own raster interrupt from the timer of the Mockingboard: page flips on every line, lo-res plasma, a smooth scroller and six voices. Prince of Persia, built locally from the published source and not included here, boots, plays, asks for the other side of the disk, saves and loads a game; 3.5" and hard disks are not there.
- **HONZA Z BEROUNA** (`optional/apple2/honza/`): our own game for the Apple IIe, 18 screens. The Devil took Barča to his castle; Honza follows with an axe and a bag of buns. Running, jumping, pulling up on ledges, falling boards, keys, geese, small devils, a boss and a love story, polka on the Mockingboard, all texts in Czech. Pictures, music and code are original, GPL-3.0-only. The whole source opens and builds in the studio. `test/hw/honza.test.cjs` plays it from the village to the wedding.
- **Common studio** (`optional/studio/`): one editor, debugger and sprite tool for the ZX Spectrum, C64, Atari 130XE, Apple IIe, 7800, 7800 Dream, Atari ST/STE and Amiga 500. Assemblers for the 6502, Z80 (696 forms equal z80asm) and 68000 (1540 forms equal GNU as), C for the 68000, breakpoints and steps, variables, memory, bus time of every line, display lists of MARIA. On the ST and the Amiga C and assembler link into one program. Projects are JSON; output is `.tap`, `.prg`, `.xex`, `.dsk`, `.a78`, `.bin`, `.st` or `.adf`. The example *Chytej hvězdy* is the same game everywhere: the 6502 versions share the rules letter by letter, the 68000 versions share the rules in C. About 25 pictures a second on the ST, close to 50 on the STE with its blitter, 50 on the Amiga. Not there yet: C for the 6502 and Z80. A real 7800 checks a signature of the cartridge; the studio does not make one.
- **Snapshots**: every emulator saves its whole state as JSON and goes on from it, also on another computer (PC and ZX pages have their own format). The file holds the inserted media and, in the studio, the project; the ROM is only named by its hash. `test/hw/snapshot.test.cjs` checks that a restored machine gives the same picture and sound, frame by frame.
- **Built-in C** on both pages: editor, compiler written in JavaScript, line debugger with variables, boot disk with the result, projects saved as JSON. One source runs on the ST and on the Amiga. Source in `optional/m68k/c68/`; the compiler was compared with gcc on over a thousand random programs.
- Blank ST and ADF floppies can be created and files added to them.
- Both start our own boot disk **MD.js ULTRA**; source in `optional/m68k/demo/`.
- **Tests:** `npm run test:hw` compares the CPUs with samples captured on real 8088/286 chips and runs whole machines, `npm run test:lab:browser` opens the pages in Chromium. See `test/hw/README.md`.

## Licensing and redistribution

Project-authored code is intended for the **MIT License**; see [`LICENSE`](LICENSE), [`LICENSING.md`](LICENSING.md), and [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md). KaTeX is MIT licensed, bundled with its own license and fonts. The PC and ZX laboratories contain GPL parts, so `index-ultra.html` with both emulators is distributed as a whole under **GPL-3.0**. The ZX ROM, DEBUG.COM and FreeDOS come with licences and sources, see the notices.

---

## Historical release notes (preserved)

# MD.js Ultra — Phase 4A VGA preview (24. 10. 2026)

**Current working milestone:** XT still offers CGA/Hercules; AT/80286 additionally offers **VGA** with 320×200×256 (13h), 640×480×16 planar (12h), VGA 6-bit DAC and a bounded sequencer/graphics/attribute register subset. Browser runtime remains original unbundled HTML/CSS/JavaScript, no WASM, 386 or runtime npm; installed system RAM is at most 1 MiB. This is **Phase 4A preview**, not full Gate 4 (AT IDE remains unimplemented and VGA is not cycle accurate).

**Try it:** open `optional/pc/index.html`, select **AT · 80286**, then **VGA**. After FreeDOS boots, type `VGA13` or `VGA12`; press any key to return to the DOS text prompt. The two programs are genuine **39-byte** and **33-byte** guest DOS `.COM` binaries in the embedded 720KiB FAT12 image. `TUNE` still plays the Phase 3 AdLib melody. The CPU Test Lab drawer also contains isolated VGA 13h/12h demos. The display selector separates `Raw pixely` from opt-in `Historický CRT 4:3`, without mutating video RAM; 12h is 4:3 natively.

**Verification:** `npm run test:pc:phase4a` performs VGA unit, FAT12 preservation, two browser display modes, aspect and real FreeDOS VGA12/VGA13 execution. Previous Markdown/Blocks/ZX/PC/FreeDOS/TUNE/audio regression suites have separately passed; see [`PHASE4-VGA-4A-REPORT.md`](PHASE4-VGA-4A-REPORT.md). Source files from DOSBox-X are reference-only with checksums; exact original upstream revision remains **unverified**. The personal ZIP includes user-provided ROM/FreeDOS/DEBUG, with public redistribution rights not established.

**Next:** AT IDE/ATA source-first: need `src/hardware/ide.cpp` and matching headers/BIOS integration from an identifiable compatible-licensed upstream revision. After supplying those, the IDE gate can begin. VGA graphics registers, timers/scanout and historical hardware accuracy will also need additional compatibility work. No unsupported release gate is marked complete.

---

# MD.js Ultra v0.8.2 — aktuální stav (24. 10. 2026)

**Historický stav Phase 3A:** PC Speaker PIT2/port 61h → PCM → WebAudio opt-in now has real guest-x86 tests for XT/AT. This is a *limited mode2/mode3* implementation, not full audio compatibility or a released Gate 3. See [PHASE3-3A-PC-SPEAKER.md](PHASE3-3A-PC-SPEAKER.md). Supplied DOSBox-X C++ references are reference-only; the exact upstream commit and `8255.cpp` redistribution terms remain unverified.


Čistý browser JavaScript/HTML/CSS bez runtime npm, bundleru a WASM. Aktuální PC Workbench (XT/AT) startuje FreeDOS; DEBUG.COM je testován na XT, ne na AT. Součástí je UX Shell pro PC, ZX a Blocks Lite.

**Čerstvý audit stabilizace:** `npm run test:stabilize` (unit a browserový UX/runtime smoke). Celá regresní matice: `npm run test:release`. Testovací Node/Python/Playwright nejsou runtime závislosti. Běžný provoz má fungovat i z `file://`, ale přímé otevření v některých CI Chromium prostředích blokuje administrativní politika — samotné opaque-origin E2E není náhradou za certifikaci `file://`.

**Známé limity (dřívější v0.8.2):** HGC 720×348 `raw 1×` měl nekorigovaný poměr pixelů; ve Phase 4A je dostupná volitelná prezentační korekce CRT 4:3. CPU není cycle-accurate ani plný 286. Původní ROM/DEBUG/FreeDOS osobní binární podklady nejsou automaticky licencované pro veřejnou redistribuci. Viz `UX-SHELL-RELEASE-v0.8.2.md`, `PC-PHASE2-FREEDOS-DEBUG-GATE-v0.8.0.md` a `LICENSING.md`.

**Historické milníky níže jsou zachovány jako release notes své doby, nikoli jako tvrzení o současném stavu.**

---

> **Novinka v0.8.2:** UX Shell, přesné měřítko HGC/CGA a vysouvací panely. Viz [UX-SHELL-RELEASE-v0.8.2.md](UX-SHELL-RELEASE-v0.8.2.md).

# MD.js Ultra v0.8.0 — Phase 2 FreeDOS & DEBUG release (23 October 2026)

**New milestone:** Boot real FreeDOS 1.4 from an embedded 720 KiB FAT12 floppy on XT and 286 AT, with an amber Hercules CRT and actual executable DEBUG.COM on XT.

- Open `optional/pc/index.html` directly. The personal build includes `PC-EmbeddedAssets.js`, automatically mounts drive A: and boots FreeDOS without a server.
- Click the Hercules monitor or `Klávesnice → DOS` and type using the host keyboard. Or enter DOS commands in the text input and click `Odeslat + ENTER`.
- XT: `DEBUG`, then `R`, `A 100`, `U 100`, `G`, `Q` were executed by the real x86 guest interpreter.
- XT/AT: `DIR`, `COPY`, `DEL` and real FAT12 writes pass. `DEBUG.COM` on AT currently fails its CPU-detection attempt at 386 opcode 66h, correctly invalid on 286. See report; do not treat as full 286 application compatibility.
- A: is embedded 720 KiB; 1.44 MiB images remain import-only (File API, not Base64-embedded).
- Original 720 KiB image preserved (`x86BOOT-720K-DEBUG.img`); the dev variant bypasses the installer menu by modifying only FDCONFIG.SYS and FDAUTO.BAT and adds the user-supplied DEBUG.COM.
- Pure plain JavaScript; no build step, WASM, or 386 processor; strict ≤1 MiB installed system RAM.
- The personal build contains user-supplied ROM and DOS image: check redistribution rights before making this exact package public.

See `PC-PHASE2-FREEDOS-DEBUG-GATE-v0.8.0.md` for tests, scope and limitations.

---

# MD.js Ultra v0.7.8 — Phase 2 CGA/Hercules + FDD milestone

**Historický milník v0.7.8:** video and floppy hardware now work as native, readable JavaScript in the optional PC Workbench. Both XT and AT execute BIOS `INT 10h` text/graphics and can load/execute a real guest boot sector from a raw floppy image via `INT 13h` and `INT 19h`. **FreeDOS has NOT been booted yet; Gate 2 is open.**

- **Display:** `PC-Video.js` implements CGA text/4-color/mono graphics and Hercules 720×348 monochrome, mapped video RAM, video ports, and a Canvas screen reading the true VRAM buffer.
- **Floppy:** `PC-Floppy.js` implements A:/B:, image uploads, limited NEC 765 I/O, DMA2/IRQ6, CHS BIOS services, boot-sector execution and transferable JSON media snapshots. No copyright-protected disk images are bundled.
- **Testing:** 235 PC, 192 Markdown/runtime, 49 Blockly/Arduino, 31 ZX tests (**507 PASS**), plus real Chromium video/floppy/ZX/browser E2E. `npm run test:release` rechecks them. FreeDOS prompt remains an unpassed Gate 2 test.
- **Absolutely unchanged:** no build, WASM, ES modules or required web server; source-only JS. Max 80286, max 1 MiB system RAM; no 386. Original user's ZX ROM is included only in the personal ZIP, not the public clean-source ZIP.

Detailed report: [`PC-PHASE2-VIDEO-FDD-v0.7.8.md`](PC-PHASE2-VIDEO-FDD-v0.7.8.md). The historical release notes below are retained for provenance.

---

# MD.js Ultra v0.7.7 — PC Phase 1 foundation release

**Distribution:** This working directory is the *personal* build with the user's supplied ZX 16KiB SE Basic ROM and inline Base64 fallback. The ROM is OpenSE BASIC 3.2.1 (GPL-2.0-or-later or CC BY-SA 3.0) and may be redistributed.

**Phase 1 baseline:** XT/AT CPU instruction testbed, basic protected mode and LDT/TR registers, interrupt handlers, PIC/PIT/DMA register models, GPL BIOS adapter, strict max 1MiB RAM, and 207 PC tests. **Not a complete 80286:** unimplemented 16-bit TSS hardware task switching, ring stack transitions, full ISA decoding and accurate hardware timings are documented rather than silently declared complete. Real FreeDOS boot is a Phase-2 acceptance test, not claimed here.

**Runtime:** pure classic JavaScript + HTML/CSS, direct source, no WebAssembly/compilation/bundlers. fetch where supported, manual File API fallback; optional Blob Worker; always JSON import/export, browser localStorage optional. Personal ZX build uses embedded ROM on failed fetch.

More details: `PC-PHASE1-FOUNDATION-RELEASE-v0.7.7.md` and `ZX-ROM-PERSONAL-NOTICE.md`.

---

# MD.js Ultra v0.7.6 — Universal Runtime (Phase 1 Alpha)

One distribution, small optional labs. Pure vanilla JavaScript. No npm/CDN/browser runtime dependencies.

**Open `index.html`** (landing page) or run `./run-local.sh` and visit `http://127.0.0.1:8000`.

| Component | Path | Loaded with core? | Purpose |
|---|---|---|---|
| Markdown ES6 | `MD.js`, `MD.css` | **Yes — standard** | GFM-oriented text, safe HTML, H1–H6, extended features |
| Mermaid-like SVG | `MD-diagrams.js` | **Yes — standard** | Strict subset of Mermaid-like diagrams |
| Charts Mini | `MD-Charts.js` | **Yes — standard** | Bar/column, horizontal bar, line, pie |
| Document UI | `MD-docux.js`, `MD-UX.js` | **Yes — standard** | Sort/filter tables, zoom, theme, print, SVG save |
| Blocks Lite | `optional/blockly/` | **No** | Visual blocks, exports JS/Python/Arduino |
| Arduino Toy Lab | `optional/blockly/index.html?preset=playground` | **No** | Virtual LED, button, switch, pot, PWM, servo, stepper, synthetic mic |
| ZX Ultra | `zx/` + `zx-ultra.html` | **No** | Real 48K Z80/ROM emulator, BASIC/TAP/SNA/SCR, ASM Lite |
| PC/XT + PC/AT Phase 2 | `optional/pc/index.html` | **No** | 8086/partial 286, CGA/Hercules, VRAM + INT 10h, FDD + INT 13h, test boot sector; **NOT FreeDOS boot** |

Blockly and Arduino deliberately **share one optional environment**, not duplicate framework code. ZX is an independent optional environment. Markdown itself does not run source code or emulated binaries just because the document was opened.

## Charts Mini (`~~~chart`)

Using a simple strict line format, not JavaScript/JSON:

    ~~~chart
    type: bar
    title: Benchmarks
    x: Component
    y: MiB/s
    data:
    Parser: 12
    ZX: 9
    Blockly: 8
    ~~~

Change `type:` to `bar-horizontal`, `line`, or `pie`. Aliases `column`, `horizontal`, `barh`, `vertical` are accepted. `title`, `x`, `y`, `unit` are optional. Values are finite, nonnegative numbers; data has at most 24 rows. Unsupported/invalid chart syntax stays **escaped source**. Charts use SVG DOM with `textContent`, not dynamic HTML or eval.

**Standard document setup:** Load `MD.js`, `MD-diagrams.js`, `MD-Charts.js`, `MD-docux.js`, `MD-UX.js` in that order (classic script tags). These are standard MD.js Ultra modules, not opt-in labs. Then `new MD({mode:'extended'}).mount(article,markdown)`; `parse(markdown)` alone still returns safe text/HTML and chart source blocks.

A rendered chart has source/zoom buttons and an SVG export button when DocUX is loaded. The existing `mermaid` `pie` directive remains supported independently.

## GFM sortable table fix

Older versions required **at least three dashes** in the alignment separator, while the bundled examples used `:--` and `--:` — the parser therefore showed raw Markdown. Now one or more dashes are accepted as GFM permits:

    | Project | Tests | Time |
    |:--|--:|--:|
    | ZX | 31 | 12 |
    | Blocks | 49 | 3 |

The renderer creates a real `<table class="md-table">`; `MD-docux.js` adds stable ascending, descending, then original-order sorting and text filtering. CSS ensures filtered `<tr hidden>` are invisible even with third-party styling.

## Universal Runtime v0.7.6 — HTTP-first, file:// fallback

The shared `MD-Runtime.js` is a **classic JavaScript script**, not an ES module and not a compiled artifact. ZX and PC labs load it only when opened. All application code runs as plain JS/HTML/CSS: **no WASM, compilation, bundling, imports, runtime npm or CDN**.

- **Keep automatic loading:** attempt `fetch('./asset')` whenever allowed (including HTTP(S)); when it fails due to `file://`, missing file or security policy, expose manual loading through a file picker; allow Base64 paste for ZX ROM if File API is unavailable.
- **Workers:** a text-only worker source is embedded directly in each lab's HTML. `Blob` + `URL.createObjectURL()` creates the classic JS Worker. Snapshot JSON serialization falls back to main-thread JS if worker creation or execution fails. **The CPU core itself is still on the main thread** in this milestone; do not represent worker serialization as worker CPU emulation.
- **Persistence:** localStorage save/load is optional. Both PC and ZX offer **JSON export and import regardless of localStorage**; pasted JSON is available if file selection is not. No third-party ROM is bundled in exported ZX JSON. ZX import requires the same ROM fingerprint; it stores CPU registers, 48 KiB RAM, screen border and loaded TAP blocks/cursor. PC JSON captures 8086/286 guest state, conventional/extended RAM, available PIC/PIT/DMA/CMOS/BIOS state.
- **Format:** `mdjs-ultra-machine-state` version `1`, `machine` is `pc` or `zx`. JSON is user-controlled input and checked for machine/profile/sizes. Do not import unknown or oversized data. Data is kept client-side.
- **URL limitation:** this runner's Chromium blocks direct `file://` and `localhost` navigation by administrator policy, so we ran browser checks in an opaque-origin page with scripts injected as plain classic JS and unit tests for successful/failed `fetch`; **direct `file://` and actual HTTP navigation need a separate smoke test in an ordinary browser**. They are design targets, not externally certified across browsers.

See [`UNIVERSAL-RUNTIME-v0.7.6.md`](UNIVERSAL-RUNTIME-v0.7.6.md) for implementation details, browser restrictions and test steps.

## Tests

    npm test                 # Markdown, diagrams, docs, charts and table regression
    npm run test:blocks      # block/Arduino unit tests
    npm run test:zx:unit     # includes genuine Z80 unit tests
    npm run test:pc:phase1   # bounded 8086/286 CPU and chipset tests
    npm run test:pc:browser  # real CPU in Chromium (Playwright dev tool)
    npm run test:ultra:browser  # Chromium via Playwright (dev-only)
    npm run test:release
    npm run test:runtime:browser  # opaque-origin PC+ZX tests in real Chromium

Tests require Node.js; optional browser E2E requires Python Playwright and local Chromium. **No `npm install` required to use MD.js Ultra.**

## ZX ROM packaging

The repository bundles OpenSE BASIC 3.2.1 (GPL-2.0-or-later or CC BY-SA 3.0) with its source, see `zx/LICENSES.md`. Users can load another 16 KiB ROM with **↑ ROM**; loaded files get technical validation only.

## Roadmap, not bundled emulators

Micro JS-Torch remains roadmap-only. PC/XT + PC/AT are currently at **Phase 2 video/FDD milestone**: XT/AT CPU foundation, CGA/Hercules + FDD/boot-sector capability in `optional/pc/`. **Gate 2 remains open; no FreeDOS prompt is claimed.** The four-phase frozen implementation plan is [`PC-ENV-ROADMAP-v1.1-FROZEN.md`](PC-ENV-ROADMAP-v1.1-FROZEN.md). See [`PC-PHASE-1-ALPHA-REPORT.md`](PC-PHASE-1-ALPHA-REPORT.md). Optional 3D/CAD concepts remain deferred.

## Scope and security

Bounded chart DSL and nonnegative finite numbers. No direct HTML inserted from chart labels. Docs and labs share the **distribution** but not an execution context. License decision: GPLv3 accepted for MD.js Ultra original/project code; see [`LICENSE`](LICENSE) and [`LICENSING.md`](LICENSING.md). MinZX remains MIT with its existing copyright notices. The vendored DOSBox-X CPU/BIOS *reference snapshots* retain their GPL-2.0-or-later notices; selected BIOS/CPU behaviors are implemented in native GPLv3 JavaScript. The original C++ files never execute in the browser. Personal ZX ROM is still excluded from public builds.


## PC/XT + PC/AT environment — GPL accepted, scope frozen

See [PC-ENV-ROADMAP-v1.1-FROZEN.md](PC-ENV-ROADMAP-v1.1-FROZEN.md). The four mandatory test gates are:

1. **Both CPU platforms together (8086/8088 XT and 80286 AT)**, chipset and a DOSBox-style BIOS service layer. Authentic AMI/IBM ROMs are **not** bundled. A minimal original reset/ROM shim plus GPL BIOS callbacks is permitted. Test real CPU instructions, 286 protected mode, port/interrupt behavior and BIOS services.
2. **Hercules/CGA + FDD**; boot **real FreeDOS** from a floppy image on **both** XT and AT, run DOS programs and test framebuffer/input/BIOS disk services.
3. **Covox + Sound Blaster 2.0 (AdLib-compatible OPL2, DSP, PCM, DMA, IRQ)**; verify hardware-facing behavior and real sound on both configurations.
4. **VGA + AT IDE + compatibility/performance tuning**; retain CGA/Hercules and earlier test gates.

**Hard cap: maximum 1 MiB of installed system RAM, including extended RAM on the AT.** No 386, paging, V86, SB16, OPL3 or general DOSBox clone. Independent device/VRAM and ROM regions are not part of the system-RAM count; CPU address-space width is separate. PC is an optional lab, never auto-started by rendering Markdown. Embedded PC BLOB limit remains 128 KiB each, with disk images external.

### Copyright and source-code obligations

The project's acceptance of GPL is a product decision, **not** a claim that a future code import is compliant merely because a `LICENSE` exists. For each DOSBox / DOSBox-X / DOSBox Staging source file copied or adapted, preserve provenance, original authors/copyright headers, individual SPDX/version terms and modification notes; provide the corresponding source and license notices for redistributed/adapted code, and keep the resulting combined work compatible with GPLv3. MD.js Ultra expressly excludes WASM, C++ compilation and any runtime build requirement. Check each file — `GPL-2.0-only` is **not** interchangeable with `GPL-2.0-or-later`. DOSBox-X C++ reference snapshots are vendored with GPL notices but not executed; the initial firmware remains project-authored and explicitly incomplete. See [`LICENSING.md`](LICENSING.md).

## PC BIOS intake v0.7.1

Thirteen user-supplied DOSBox-X GPL-2.0-or-later C/C++ reference files are preserved unchanged under `optional/pc/vendor/dosbox-x-reference/`, with SHA-256 hashes. The running optional PC lab now uses `PC-BIOS.js` (a small GPLv3 JavaScript adaptation of BIOS BDA/callback/keyboard buffer concepts), **not** the full DOSBox-X binary. PC Gate 1 is **still open**. Read `PC-PHASE1-DOSBOX-IMPORT-v0.7.1.md`.

### PC Phase 1 CPU extension (v0.7.2 alpha)

Optional `optional/pc/index.html` now runs a broader **JavaScript** 8086/286 subset: ModR/M memory operands, segment overrides, REP string instructions and several additional 286 instructions. CPU source references from DOSBox-X commit `029bd65c5dcc7cdc7f2e14e35278620d9707d969` are vendored and checksummed separately under `optional/pc/vendor/dosbox-x-cpu/`, **not** compiled into a WASM runtime. This is incremental integration, not a full DOSBox-X CPU port; phase 1 acceptance gate remains open. Use `npm run test:pc` for Node and real Chromium tests.

### PC Phase 1 native JavaScript CPU upgrade (v0.7.3 alpha)

**Hard architecture contract:** the entire project remains uncompiled. Open `index.html` directly from disk. No transpilation, bundler, toolchain, Emscripten, WASM or compiled CPU artifacts. Node and Chromium are used **only to run optional tests**, not to build the application. The DOSBox-X files remain source references with upstream copyright and GPL-2.0-or-later notices.

`PC-Core.js` now executes additional 8086/286 instruction groups: `F6/F7` TEST/NOT/NEG/MUL/IMUL/DIV/IDIV, `FE/FF` INC/DEC/near and far CALL/JMP/PUSH, `D0..D3` shifts and rotates, 286-only `C0/C1` immediate shifts and `ENTER/LEAVE`. Important generation distinctions include the original 8086 `PUSH SP` behavior and 8086-versus-286 shift count masking. On the 286, protected-mode interrupts use an 8-byte IDT gate (with limited same-privilege interrupt/trap handling) rather than silently reading a real-mode IVT.

Workbench has runnable **ALU / SHIFT** and **286 IDT** buttons. The browser E2E exercises both with the **actual JS interpreter**, not mocked results. Unsupported opcodes, reserved subfunctions, unsupported ring transitions, zero-divisors and invalid IDT gates fail explicitly. The **Phase 1 acceptance gate is still OPEN**: missing many opcodes, 286 tasks/privileges, accurate faults and instruction timings, full BIOS and chipset fidelity.

See `PC-PHASE1-NATIVE-JS-CPU-v0.7.3.md` for precise limitations and reproducible tests.


### PC Phase 1 native JavaScript guest CPU exceptions (v0.7.4 alpha)

`optional/pc/PC-Core.js` now routes selected real x86 faults (`#DE` from `DIV/IDIV`, `#BR` from 286 `BOUND`) to actual guest interrupt handlers via real-mode IVT or the currently supported 286 protected-mode IDT. Unsupported/missing handlers still fail closed. Chromium PC Workbench has guest fault demo buttons and 8 diagnostic checks. **No WASM/compilation/bundling whatsoever.** Gate 1 remains open. Details: [`PC-PHASE1-CPU-EXCEPTIONS-v0.7.4.md`](PC-PHASE1-CPU-EXCEPTIONS-v0.7.4.md).

## v0.7.5 — PC native-JS hardening

Phase 1 remains **OPEN**, with real running improvements in `optional/pc/`: 8086 BCD/ASCII adjustments, `CBW/CWD`, `XLAT`, `INTO`, far `CALL`, `LES/LDS`, AAM/AAD, 286 immediate `IMUL`, `INS/OUTS`, `ARPL`, `VERR/VERW`; more faithful 286 descriptor cache/segment access checks; full 8259 ICW initialization and AT slave-PIC IRQ8–15 cascade (IRQ10 E2E). These are not a substitute for exhaustive CPU conformance tests.

The new Workbench **BCD** and **AT IRQ10** demos run machine instructions in the user's browser. The original project remains **uncompiled**: no transpilation, bundling, WebAssembly, or C++ runtime dependency. See [`PC-PHASE1-HARDENING-v0.7.5.md`](PC-PHASE1-HARDENING-v0.7.5.md) for verified tests and explicit unresolved Gate 1 blockers.

## Update v0.8.1 — PC/ZX/Blocks Lite UX stabilization

See [`UX-STABILIZATION-v0.8.1.md`](UX-STABILIZATION-v0.8.1.md) for a detailed changelog and verification status.

- PC Workbench CPU and video diagnostics use isolated temporary emulators instead of resetting live FreeDOS.
- ZX: physical key alias mapping, 40-key virtual keyboard and user-optional OpenSE BASIC keyword shortcuts.
- Blocks Lite: fully original Pointer Events drag-and-drop editor; **not embedded Google Blockly**.

Run `npm run test:ux:browser` for the added real Chromium checks. The existing `npm run test:release` retains all previous gates.


### Stabilization 2 — browser UX / Arduino teaching playback / AT boot (23 October 2026)

- Blocks Lite now **visibly replays** virtual I/O events instead of instantly showing the last state after three cycles. Default teaching pace: **2 seconds per virtual timestamp transition** (selectable 1.2 / 2 / 3.5s), deliberate slow presentation; immutable interpreter trace remains deterministic. Pause, step, input/preset timer cancellation added.
- The PC Workbench's XT/AT profile selector, Reset, and video adapter change now boot the embedded FreeDOS image automatically. The AT profile clearly notes that the provided DEBUG.COM uses an unsupported 386 detection path; 286 emulation is **not** upgraded to 386.
- New deterministic timing tests and a real Chromium LED timing gate; old tests adapted to the current UX. For details and limitations see `STABILIZATION-2-UX.md`.
- Caution: unrelated hard-gates still open, including authentic `file://` cross-browser certification, full 286 protected-mode/TSS semantics, and Hercules historical CRT aspect ratio.


## Phase 4O-A: F2 Encyclopedia (26 local chapters)

F2 or the fixed `📖 Encyklopedie` button opens a common overlay in the landing page, Markdown editor/reader, ZX workbench, PC Workbench and Blocks. Two top sections: **Markdown**, **Assembler**; each has categories and offline search. Source code is embedded as plain text, enhanced using the shipped `MD.js` / DocUX / Charts Mini / Mermaid subset. No runtime downloads or guest autorun.

Verified source transcriptions: `optional/pc/phase4/HGCFRAC.s`, `CGAFRAC.s`, `MANDEL.s` and `optional/pc/phase3/TUNE.s` are byte-identical to the 4O lessons; each has a source download button. Other hardware chapters explicitly state when they are reference-only rather than guest-tested.

`npm run test:encyclopedia:unit` covers structure and source provenance. `npm run test:encyclopedia:browser` checks F2/Esc, categories, search, guest focus restore and native host inputs on Chromium. This executor's administrator policies prohibit Chromium navigation to `file://` **and** localhost, so the browser test cannot certify UI here. The implementation uses classic `<script src>` and local embedded data, with no `fetch`, modules, WASM or bundling; test `file://` in an unrestricted user's browser. See `PHASE4O-F2-ENCYCLOPEDIA-SPEC.md` for the gap list.

## Phase 4P — PC Paste Code (XT/286)

A browser textarea in the PC **Developer Workbench** now simulates paced BIOS
keyboard input into the **real DOS IDE.COM**. Requires the editor to be visibly
running; offers progress, speed, pause/resume/cancel, explicit ASCII/diacritic
handling. Save with F3 on the optional writable B: copy. Offline `file://` script,
no WASM or external API. See `PHASE4P-PASTE-CODE.md` and run `npm run test:pc:paste`.
