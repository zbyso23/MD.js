// Run actual game logic on the host. Stub only hardware, font and m68k arithmetic.
const fs=require('fs'),os=require('os'),cp=require('child_process');
process.chdir(__dirname);
for(const [,line] of (fs.readFileSync('ridge.h','utf8')+fs.readFileSync('temple.h','utf8')+fs.readFileSync('yomi.h','utf8')+fs.readFileSync('inari.h','utf8')+fs.readFileSync('steps.h','utf8')+fs.readFileSync('crossing.h','utf8')).matchAll(/"([^"]+)"/g)){
 if(line.length>40||/[^A-Z0-9 .,!?'*/:+()=-]/.test(line))throw Error(line);
}
const tmp=fs.mkdtempSync(os.tmpdir()+'/dusk-');
try{
const b=fs.readFileSync("build.cjs","utf8").split("const tmp=")[0].replace(/,\{assemble\}=require\([^)]+\)/,"").replace(/^const chars=.*$/m,"const glyph=()=>new Uint8Array(8);");
new Function('require','tmp',b+'fs.writeFileSync(tmp+"/tables.h",h)')(require,tmp);
const src=fs.readFileSync('soumrak.c','utf8');
cp.execFileSync('gcc',['-I'+tmp,'-ffreestanding','-fsyntax-only','soumrak.c'],{stdio:'inherit'});
const core=src.slice(0,src.indexOf('void *memset'))+
`#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <assert.h>
#undef LISTS
static u8 ram[0x4000],scoreRequest;
#define LISTS ram
#undef HUD
#undef SKY
static u8 HUD[40],SKY[160],wanttrack;
static u32 mulu(u16 a,u16 b){return (u32)a*b;}
static s32 muls(s16 a,s16 b){return a*b;}
static u32 divu(u32 a,u16 b){return a/b+((a%b)<<16);}
static void effect(u8 n,u8 t){}
`+src.slice(src.indexOf('static u16 rnd'),src.indexOf('/* ---- the orchestra'))+
src.slice(src.indexOf('static volatile u8 scenery'),src.indexOf('enum{TITLE'))+
src.slice(src.indexOf('enum{TITLE'),src.indexOf('/* ---- interrupts'))+
src.slice(src.indexOf('static u8 savedHud'),src.indexOf('int main(void)'));
fs.writeFileSync(tmp+'/game.c',core+fs.readFileSync('checks.inc','utf8'));
cp.execFileSync('gcc',['-I.','-O1','-fsanitize=undefined,bounds','-fno-sanitize-recover=all',tmp+'/game.c','-o',tmp+'/test'],{stdio:'inherit'});
cp.execFileSync(tmp+'/test',[],{stdio:'inherit'});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
