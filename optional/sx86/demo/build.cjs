'use strict';
/* node build.cjs: data.s from models.cjs, assembles demo.s, packs everything into sx86-demo.html. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),p=f=>path.join(__dirname,f),read=f=>fs.readFileSync(p(f),'utf8');
const {assemble}=require('../development/asm68k.js'),models=require('./models.cjs'),cc=require('../development/cc86.js'),{STEP,ADJUST}=require('../emu/card.js'),{assemble:assemble16}=require('../development/asm.js');
/* explosion: noise with a low rumble, 11025 Hz, IMA ADPCM */
function explosion(n){
 const out=new Uint8Array(n>>1);let pred=0,index=0,seed=1,low=0;
 for(let i=0;i<n;i++){seed=(seed*75+74)%65537;low+=((seed-32768)-low)*(.5-.42*i/n);const s=Math.max(-32767,Math.min(32767,low*1.6*Math.pow(1-i/n,2)))|0;
  let diff=s-pred,code=0,step=STEP[index],v=step>>3;if(diff<0){code=8;diff=-diff;}
  for(const [bit,k] of [[4,step],[2,step>>1],[1,step>>2]])if(diff>=k){code|=bit;diff-=k;v+=k;}
  pred=Math.max(-32768,Math.min(32767,pred+(code&8?-v:v)));index=Math.max(0,Math.min(88,index+ADJUST[code&7]));out[i>>1]|=code<<(i&1?4:0);}
 return out;
}
function program(){
 const data=models.source();fs.writeFileSync(p('data.s'),data);
 return {host:cc.compile(read('host.c')).image,image:assemble(read('demo.s').replace(/^ include_data$/m,data)).image,rom:explosion(5500)};
}
const race=()=>cardC('race.c'),sound=()=>cardC('sound.c'),dungeon=()=>cardC('dungeon.c');
/* any card program in C: vectors in front, vblank is one rte */
function cardC(file){
 const built=require('../development/cc68k-dream.js').compile(read(file)),image=new Uint8Array(0x1000+built.image.length),long=(a,v)=>new DataView(image.buffer).setUint32(a,v);
 long(0,0x40000);long(4,0x1000);long(0x70,0x400);long(0x78,0x400);image.set([0x4e,0x73],0x400);image.set(built.image,0x1000);
 return {host:cc.compile(read('host.c')).image,image,rom:new Uint8Array(0)};
}
/* a game file of the card: "SXDR", length of the program, length of the content for Game ROM (little-endian), 4 bytes free */
function drm(p){const h=Buffer.alloc(16);h.write('SXDR');h.writeUInt32LE(p.image.length,4);h.writeUInt32LE(p.rom.length,8);return Buffer.concat([h,Buffer.from(p.image),Buffer.from(p.rom)]);}
const README='SuperXT DREAM Game Disk\r\n\r\nType D: and then the name of a game: KARPATY, KARPATY2, BOXER, SERPENT, SUB87, DUNGEON, ROAD, SOUND or DEMO.\r\nEsc comes back to DOS, Ctrl+1 2 3 choose the clock.\r\n';
function games(){
 const files={'README.TXT':Buffer.from(README),'DREAM.COM':Buffer.from(assemble16(read('dream.asm')).image)};
 for(const [name,make] of [['DEMO',program],['ROAD',race],['SOUND',sound],['DUNGEON',dungeon],['SUB87',sub87],['BOXER',boxer],['SERPENT',serpent],['KARPATY',karpaty],['KARPATY2',karpaty2]]){files[name+'.DRM']=drm(make());files[name+'.BAT']=Buffer.from('@DREAM '+name+'\r\n');}
 files['KARPATY2.DAT']=fs.readFileSync(p('../games/karpaty-hra/dist/karpaty.dat'));   /* the places it loads from the disk */
 return files;
}
function sub87(){const d=f=>fs.readFileSync(p('../games/sub87/dist/'+f));return {image:d('sub87.bin'),rom:d('sub87.rom')};}   /* built by games/sub87/build.cjs */
function boxer(){return {image:fs.readFileSync(p('../games/boxer/dist/boxer.bin')),rom:Buffer.alloc(0)};}   /* built by games/boxer/build.cjs */
function serpent(){return {image:fs.readFileSync(p('../games/serpentine/dist/serpentine.bin')),rom:Buffer.alloc(0)};}   /* built by games/serpentine/build.cjs */
function karpaty(){const d=f=>fs.readFileSync(p('../games/karpaty/dist/'+f));return {image:d('karpaty.bin'),rom:d('karpaty.rom')};}   /* built by games/karpaty/build.cjs */
function karpaty2(){const d=f=>fs.readFileSync(p('../games/karpaty-hra/dist/'+f));return {image:d('karpaty.bin'),rom:d('karpaty.rom')};}   /* the full game in the making: games/karpaty-hra/build.cjs */
/* the template of a page is filled first, the libraries go in last: names such as HOST occur in their text too */
const LIBS=['development/isa.js','emu/disks.js','emu/ems.js','emu/packed.js','emu/sx86-core.js','emu/m68k-core.js','emu/pokey.js','emu/sid.js','emu/opl2.js','emu/dma.js','emu/dcc.js','emu/video.js','emu/g3p.js','emu/card.js','emu/bios.js','emu/machine.js'];
const b64=a=>Buffer.from(a).toString('base64');
function page(template,parts,edit=s=>s){let html=edit(read(template));for(const [name,value] of Object.entries(parts))html=html.replace(name,()=>value);return html.replace('/*LIBS*/',()=>LIBS.map(f=>read('../'+f)).join('\n;\n'));}
const cardParts=p=>({HOST:b64(p.host),PROGRAM:b64(p.image),ROMDATA:b64(p.rom)});
const controls=(title,buttons,keys,extra='')=>s=>s.replace('<title>SuperXT DREAM demo','<title>SuperXT DREAM '+title).replace(/<button data-k="1">.*Overlay<\/button>/,buttons).replace('const bit={Space:1,KeyM:2,KeyO:4};',()=>'const bit='+keys+';'+extra).replace(', trojúhelníků ${card.tris}','');
function pages(){
 const hold="\nfor(const b of document.querySelectorAll('[data-h]')){const k=+b.dataset.h;b.onpointerdown=()=>machine.keys|=k;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>machine.keys&=~k;b.style.touchAction='none';}";
 const chips=[[8,'OPL2'],[16,'POKEY 1'],[32,'POKEY 2'],[64,'SID 8580'],[128,'SID 6581']].map(([k,n])=>`<button data-k="${k}">${n}</button>`).join('');
 return {'sx86-demo.html':page('page.html',cardParts(program())),
  'sx86-race.html':page('page.html',cardParts(race()),controls('road','<button data-h="8">◀</button><button data-h="32">Plyn</button><button data-h="16">▶</button><button data-h="4">Menu</button><button data-h="1">Mezera</button><button data-k="2">Mono</button>','{Space:1,KeyM:2,ArrowDown:4,ArrowLeft:8,ArrowRight:16,ArrowUp:32}',hold)),
  'sx86-sound.html':page('page.html',cardParts(sound()),controls('sound',chips,'{Digit4:8,Digit5:16,Digit6:32,Digit7:64,Digit8:128}')),
  'sx86-dungeon.html':page('page.html',cardParts(dungeon()),controls('dungeon','<button data-h="8">◀</button><button data-h="32">Vpřed</button><button data-h="16">▶</button><button data-h="4">Menu</button><button data-h="1">Mezera</button>','{Space:1,ArrowDown:4,ArrowLeft:8,ArrowRight:16,ArrowUp:32}',hold)),
  'sx86-dos.html':page('dos-page.html',{DISK:b64(fs.readFileSync(p('../disks/freedos-720k.img'))),GAMES:JSON.stringify(Object.fromEntries(Object.entries(games()).map(([n,f])=>[n,b64(f)])))})};
}
/* the disks of the machine's page (../index.html): FreeDOS for A: and the games for D: */
function pack(){return "'use strict';\n/* built by demo/build.cjs */\nconst SX86_DISK='"+b64(fs.readFileSync(p('../disks/freedos-720k.img')))+"',SX86_GAMES="+JSON.stringify(Object.fromEntries(Object.entries(games()).map(([n,f])=>[n,b64(f)])))+';\n';}
if(require.main===module){
 fs.writeFileSync(p('pack.js'),pack());
 for(const [file,html] of Object.entries(pages())){fs.writeFileSync(p(file),html);console.log(file,html.length);}
}
module.exports={pack,LIBS,program,race,sound,dungeon,sub87,boxer,serpent,karpaty,games,drm,pages};
