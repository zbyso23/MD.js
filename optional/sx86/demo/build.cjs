'use strict';
/* node build.cjs: data.s from models.cjs, assembles demo.s, packs everything into sx86-demo.html. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),p=f=>path.join(__dirname,f),read=f=>fs.readFileSync(p(f),'utf8');
const {assemble}=require('../development/asm68k.js'),models=require('./models.cjs'),cc=require('../development/cc86.js'),{STEP,ADJUST}=require('../emu/card.js');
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
/* the road: C for M68000-D behind the vectors, vblank is one rte */
function race(){
 const built=require('../development/cc68k-dream.js').compile(read('race.c')),image=new Uint8Array(0x1000+built.image.length),long=(a,v)=>new DataView(image.buffer).setUint32(a,v);
 long(0,0x40000);long(4,0x1000);long(0x78,0x400);image.set([0x4e,0x73],0x400);image.set(built.image,0x1000);
 return {host:cc.compile(read('host.c')).image,image,rom:new Uint8Array(0)};
}
if(require.main===module){
 const {host,image,rom}=program(),b64=a=>Buffer.from(a).toString('base64');
 const libs=['development/isa.js','emu/packed.js','emu/sx86-core.js','emu/m68k-core.js','emu/pokey.js','emu/sid.js','emu/dma.js','emu/dcc.js','emu/video.js','emu/card.js','emu/bios.js','emu/machine.js'].map(f=>read('../'+f)).join('\n;\n');
 fs.writeFileSync(p('sx86-demo.html'),read('page.html').replace('/*LIBS*/',()=>libs).replace('HOST',b64(host)).replace('PROGRAM',b64(image)).replace('ROMDATA',b64(rom)));
 fs.writeFileSync(p('sx86-dos.html'),read('dos-page.html').replace('/*LIBS*/',()=>['development/isa.js','emu/packed.js','emu/m68k-core.js','emu/sx86-core.js','emu/pokey.js','emu/sid.js','emu/dma.js','emu/dcc.js','emu/video.js','emu/card.js','emu/bios.js','emu/machine.js'].map(f=>read('../'+f)).join('\n;\n')).replace('DISK',b64(fs.readFileSync(p('../disks/freedos-720k.img')))));
 const r=race();
 fs.writeFileSync(p('sx86-race.html'),read('page.html').replace('/*LIBS*/',()=>libs).replace('HOST',b64(r.host)).replace('PROGRAM',b64(r.image)).replace('ROMDATA','').replace('<title>SuperXT DREAM demo','<title>SuperXT DREAM road')
  .replace(/<button data-k="1">.*Overlay<\/button>/,'<button data-h="8">◀</button><button data-h="32">Plyn</button><button data-h="16">▶</button><button data-k="2">Mono</button>').replace("const bit={Space:1,KeyM:2,KeyO:4};","const bit={KeyM:2,ArrowLeft:8,ArrowRight:16,ArrowUp:32};\nfor(const b of document.querySelectorAll('[data-h]')){const k=+b.dataset.h;b.onpointerdown=()=>machine.keys|=k;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>machine.keys&=~k;b.style.touchAction='none';}")
  .replace(', trojúhelníků ${card.tris}',''));
 console.log('host',host.length,'program',image.length,'bytes, html',fs.statSync(p('sx86-demo.html')).size);
}
module.exports={program,race};
