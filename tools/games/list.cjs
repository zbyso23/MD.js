'use strict';
/* Every game and demo of this repository: where its hand-written sources are, how it is built, what comes out and what tests it. GPL-3.0-only. */
const G='optional/g3p/demo/',g=(name,...machines)=>machines.map(m=>`optional/g3p/G3P-${name}-${m}.js`),SIXTEEN=['Dream','ST','Amiga'],EIGHT=['C64','XE','ZX'],demo=l=>l.flatMap(m=>[m,m+'-Demo']);
module.exports={
 boxer:{title:'BOXER LEAGUE (68000)',src:G+'boxer',also:[G+'apple',G+'xt',G+'amiga/boot.s',G+'st/boot.s',G+'dream/start.s',G+'dream/loader.a65',G+'dream/font.cjs'],build:G+'boxer/build.cjs',out:g('Boxer',...demo(SIXTEEN),'Apple2','Apple2-Demo','XT','XT-Demo'),tests:['g3p-boxer','g3p-boxer-demo','g3p-boxer-xt'],needs:['m68k']},
 boxer8:{title:'BOXER LEAGUE (8 bitů)',src:G+'boxer8',also:[G+'stiny8',G+'boxer'],build:G+'boxer8/build.cjs',out:g('Boxer',...demo(EIGHT)),tests:['g3p-boxer8','g3p-boxer-demo'],needs:['cc65','sdcc']},
 sub87:{title:'RACE SUB-87 (68000)',src:G+'sub87',also:[G+'amiga/boot.s',G+'st/boot.s',G+'apple',G+'amiga',G+'xt'],build:G+'sub87/build.cjs',out:g('Sub87',...SIXTEEN,'ST-Demo','Apple2','Apple2-Demo','XT','XT-Demo'),tests:['g3p-sub87','g3p-sub87-xt'],needs:['m68k']},
 sub8:{title:'RACE SUB-87 (8 bitů)',src:G+'sub8',also:[G+'stiny8',G+'sub87',G+'loading'],build:G+'sub8/build.cjs',out:g('Sub87',...EIGHT),tests:['g3p-sub8'],needs:['cc65','sdcc']},
 deluxe:{title:'SERPENTINE DELUXE (68000)',src:G+'deluxe',also:[G+'amiga/boot.s',G+'st/boot.s',G+'apple'],build:G+'deluxe/build.cjs',out:g('Deluxe',...demo([...SIXTEEN,'Apple2'])),tests:['g3p-deluxe','g3p-deluxe-apple2'],needs:['m68k']},
 deluxe8:{title:'SERPENTINE DELUXE (8 bitů)',src:G+'deluxe8',also:[G+'serpentina',G+'stiny8'],build:G+'deluxe8/build.cjs',out:g('Deluxe',...EIGHT),tests:['g3p-deluxe8'],needs:['cc65','sdcc']},
 serpentina:{title:'SERPENTINA',src:G+'serpentina',also:[G+'stiny8'],build:G+'serpentina/build.cjs',out:g('Serpentina',...EIGHT),tests:['g3p-serpentina'],needs:['cc65','sdcc']},
 stiny:{title:'STINY pro Amigu',src:G+'amiga',build:G+'amiga/build.cjs',out:g('Demo','Amiga'),tests:['g3p-stiny'],needs:['m68k']},
 'stiny-st':{title:'STINY pro Atari ST',src:G+'st',also:[G+'amiga'],build:G+'st/build.cjs',out:g('Demo','ST'),tests:['g3p-st'],needs:['m68k']},
 'stiny-dream':{title:'STINY pro Atari 7800 Dream',src:G+'dream',also:[G+'amiga'],build:G+'dream/build.cjs',out:g('Demo','Dream'),tests:['g3p-dream'],needs:['m68k']},
'shadow-apple2':{title:'THE SHADOW CASE pro Apple IIe s Dream G3P',src:G+'apple',also:[G+'amiga'],build:G+'apple/build.cjs',out:['optional/g3p/G3P-ShadowCase-Apple2.js'],tests:['g3p-shadow-apple2'],needs:['m68k']},
 'shadow-xt':{title:'THE SHADOW CASE pro PC/XT s Dream G3P',src:G+'shadowxt',also:[G+'amiga',G+'dream/picture.cjs',G+'dream/font.cjs',G+'apple/start.s',G+'xt'],build:G+'shadowxt/build.cjs',out:['optional/g3p/G3P-ShadowCase-XT.js'],tests:['g3p-shadow-xt'],needs:['m68k']},
 shadows:{title:'SHADOWS, Case I, pro Amigu 500',src:G+'shadows',also:[G+'amiga'],build:G+'shadows/build.cjs',out:['optional/g3p/G3P-Shadows-Amiga.js'],tests:['g3p-shadows'],needs:['m68k']},
 'shadows-st':{title:'SHADOWS, Case I, pro Atari ST a STE',src:G+'shadows/st',also:[G+'shadows',G+'st',G+'amiga'],build:G+'shadows/st/build.cjs',out:['optional/g3p/G3P-Shadows-ST.js'],tests:['g3p-shadows'],needs:['m68k']},
 stiny8:{title:'STINY (8 bitů)',src:G+'stiny8',also:[G+'amiga'],build:G+'stiny8/build.cjs',out:g('Stiny',...EIGHT),tests:['g3p-stiny8'],needs:['cc65','sdcc']},
 loading:{title:'LOADING GAMES, kazeta pro ZX',src:G+'loading',also:[G+'boxer8/loading.cjs'],build:G+'loading/intro.cjs',out:g('LoadingGames','ZX'),tests:['g3p-sub8'],needs:['sdcc']},
 g3p:{title:'demo G3P ULTRA (8 bitů)',src:'optional/g3p/demo',build:G+'build.cjs',out:g('Demo',...EIGHT),tests:['g3p-hosts'],needs:[]},
 soumrak:{title:'THE DUSK pro Atari 7800',src:'optional/a7800/soumrak',build:'optional/a7800/soumrak/build.cjs',out:['optional/a7800/A7800-Soumrak.js'],tests:['a7800','dusk'],needs:['m68k']},
 'soumrak-xe':{title:'SOUMRAK pro Atari 130XE',src:'optional/atari8/soumrak',also:['optional/a7800/soumrak/days.cjs'],build:'optional/atari8/soumrak/build.cjs',out:['optional/atari8/XE-Soumrak.js'],tests:['atari8'],needs:[]},
 'a7800-demo':{title:'demo a hra pro Atari 7800',src:'optional/a7800/demo',build:'optional/a7800/demo/build.cjs',out:['optional/a7800/A7800-Demo.js','optional/a7800/A7800-Game.js'],tests:['a7800'],needs:['m68k']},
 'c64-demo':{title:'demo pro C64',src:'optional/c64/demo',build:'optional/c64/demo/build.cjs',out:['optional/c64/C64-Demo.js'],tests:['c64'],needs:[]},
 'apple2-demo':{title:'demo pro Apple IIe',src:'optional/apple2/demo',also:['optional/atari8/soumrak/music.cjs'],build:'optional/apple2/demo/build.cjs',out:['optional/apple2/Apple2-Demo.js'],tests:['apple2'],needs:[]},
 honza:{title:'HONZA Z BEROUNA pro Apple IIe',src:'optional/apple2/honza',build:'optional/apple2/honza/build.cjs',out:['optional/apple2/Apple2-Honza.js'],tests:['honza'],needs:[]},
 'm68k-demo':{title:'demo MD.js ULTRA pro Amigu a ST',src:'optional/m68k/demo',build:'optional/m68k/demo/build.py',plain:true,out:['optional/m68k/demo/MDJS-ULTRA.ADF.gz','optional/m68k/demo/MDJS-ULTRA.ST.gz'],tests:['amiga-machine','st-machine'],needs:['m68k','pillow']},
 'zx-demo':{title:'demo MD.js ULTRA pro ZX Spectrum',src:'zx/demos/ultra',build:'zx/demos/ultra/build.py',plain:true,out:['zx/demos/MDJS-ULTRA.TAP','zx/demos/MDJS-ULTRA.SCR'],tests:['studio8'],needs:['pillow']}};
