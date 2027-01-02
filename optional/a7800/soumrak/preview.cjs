'use strict';
// Compile the game's actual vblank routine, trace its register writes and play them.
const fs=require('fs'),vm=require('vm'),os=require('os'),cp=require('child_process'),assert=require('assert');
process.chdir(__dirname);
const tmp=fs.mkdtempSync(os.tmpdir()+'/orchestra-'),bank=require('./score.cjs');
const rate=44100,CLOCK=7159090,legacy=process.argv.includes('--legacy');
function trace(){
 const b=fs.readFileSync('build.cjs','utf8').split('const tmp=')[0].replace(/,\{assemble\}=require\([^)]+\)/,'').replace(/^const chars=.*$/m,'const glyph=()=>new Uint8Array(8);');
 new Function('require','tmp',b+'fs.writeFileSync(tmp+"/tables.h",h)')(require,tmp);
 const s=fs.readFileSync('soumrak.c','utf8');
 fs.writeFileSync(tmp+'/play.c',`
 #include <stdio.h>
 #include <assert.h>
 typedef unsigned char u8;typedef unsigned short u16;typedef unsigned int u32;typedef short s16;typedef signed char s8;
 #include "tables.h"
 static u8 rom[16384],io[384],sample[4096] __attribute__((aligned(4)));static u16 frames;
 #define CON(a) rom[(a)-32768]
 #define VOICE sample
 #define REG(n) io[1+2*(n)]
 #define MIX(a) io[a]
 #define LEFT(n) io[257+2*(n)]
 #define RIGHT(n) io[289+2*(n)]
 ${s.slice(s.indexOf('static void tone'),s.indexOf('static u8 fx,'))}
 int main(void){
   assert(fread(rom,1,sizeof rom,stdin)==sizeof rom);
   REG(23)=225;MIX(129)=${legacy?0:17};MIX(131)=5;
   const u8 saved=rom[0];LEFT(8)=RIGHT(8)=0x78;LEFT(15)=RIGHT(15)=3;soundInit();rom[0]=saved;assert(enh==${legacy?0:1});
   for(int i=0;i<2560;i++){assert(sample[512+i]==rom[8192+i]);rom[8192+i]^=255;}
   for(int f=0;f<4500;f++){
    wanttrack=f>=2400;
    scoreRequest=f>=3200?4:f>=2400?0:f>=1500?2:f>=800?1:0;
    frames++;REG(16)=0;music();
    if(f==0||f==2400)assert(beat==1);
    if(f==2399)assert(beat>=10&&beat<=12);
    if(f==4499)assert(beat>=47&&beat<=50);
    fwrite(io,1,sizeof io,stdout);
    if(REG(16))fwrite(sample,1,512,stdout);
   }
 }`);
 cp.execFileSync('gcc',['-O2','-I.',tmp+'/play.c','-o',tmp+'/play'],{stdio:'inherit'});
 return cp.execFileSync(tmp+'/play',{input:bank,maxBuffer:8e6});
}
let data;try{data=trace()}finally{fs.rmSync(tmp,{recursive:true,force:true})}
if(process.argv.includes('--test')){console.log('PASS',legacy?'LEGACY':'ENH',data.length);process.exit(0)}
const ctx=vm.createContext({MDM68K:{M68000:class{}},MDA7800:{CLOCK}});
for(const f of ['../../m6502/POKEY.js','../../c64/SID.js','../Mixer.js','../Dream.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const d=new ctx.MDDream.Dream({cpu:{},sampleRate:rate,audioSync(){}}),w=(a,v)=>d.write8(0x200000+a,v);
let old=Buffer.alloc(384),ptr=0,last=0;
const pcm=Buffer.alloc(4500*735*4);
for(let f=0;f<4500;f++){
 const io=data.subarray(ptr,ptr+384);ptr+=384;
 for(let a=1;a<384;a+=2){
  if(a<128||a===129||a===131)continue;
  if(io[a]!==old[a]||(!legacy&&f===0&&[149,151,157,159,165,167,173,175,177,179,189,191,193,195,197,199,201,203].includes(a)))w(a,io[a]);
 }
 if(io[33]){
  w(33,0);d.voice.ram.set(data.subarray(ptr,ptr+512));ptr+=512;
  w(35,2);w(37,2);w(39,0);w(45,48);w(33,1);
 }
 const total=Math.ceil((f+1)*CLOCK/60);
 d.audio(total-last,Math.floor(total/4)-Math.floor(last/4));last=total;
 const out=d.takeAudio(735);old=io;
 for(let i=0;i<735;i++)for(let ch=0;ch<2;ch++){
  const v=out[ch][i];assert(Number.isFinite(v));
  pcm.writeInt16LE(Math.round(32000*Math.min(1,Math.max(-1,v))),4*(735*f+i)+2*ch);
 }
}
assert.equal(ptr,data.length);process.stdout.write(pcm);
