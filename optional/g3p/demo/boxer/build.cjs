'use strict';
/* Builds BOXER LEAGUE for the Atari 7800 with Dream (cartridge of 512 KB), Atari ST and STE (disk) and Amiga 500 (disk). node build.cjs [dream|st|amiga] [full|demo];
 * the demo comes from the same sources: a man and a woman, the last five rivals, no codes; what it does not show is not in its data.
 * needs gcc-m68k-linux-gnu. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process'),here=f=>path.join(__dirname,f),O=here('../../../');
const B=require('./body.cjs'),{M,ORDER}=require('./moves.cjs'),S=require('./scene.cjs'),D=require('./data.cjs'),Snd=require('./sound.cjs').load(),FONT=[...require('../dream/font.cjs')],{adpcm}=require(O+'a7800/Dream.js'),Old=require('../amiga/sound.cjs'),{assemble}=require(O+'m6502/MD-A65.js'),{arr,arr2,table}=D;
[0,4,4,31,4,4,0]
 .forEach((v,i)=>{FONT[('+'.charCodeAt(0)-32)*7+i]=v;});[4,4,8,0,0,0,0].forEach((v,i)=>{FONT[("'".charCodeAt(0)-32)*7+i]=v;});
const frames=ORDER.flatMap(n=>M[n].frames),big=v=>Math.max(-32768,Math.min(32767,Math.round(v*256)));
/* models, scenes, letters: pieces in this order on every machine; wide: letters for 320 points */
const bodies=[B.body(0,0),B.body(1,0),B.body(0,1)].map(p=>{p[2]=[];return p.map(t=>B.packets(t));}),at=bodies.map(p=>{const a=[0];p.forEach(q=>a.push(a[a.length-1]+q.length));return a;}),heads=table(7,i=>B.packets(B.head(i===6?0:i)));
const BODY=Math.max(at[0][13],at[1][13]),PERSON=BODY+Math.max(...heads.map(h=>h.length)),REF=at[2][13],HALL=9,GYM=10,FONTS=11;if(S.gym.length>PERSON)throw new Error('gym '+S.gym.length+' > '+PERSON);
const sheet=(w,h,large,ink,wide,to=v=>v)=>{const W=59*w,p=new Uint8Array(W*h).fill(4);for(let c=0;c<59;c++){const on=(x,y)=>{if(large){x=Math.floor(x/(7/5)*1.0001);y>>=1;}return x>=0&&x<5&&y>=0&&y<7&&!!(FONT[c*7+y]>>4-x&1);};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=large?1:0,v=on(x,y);if(v)p[y*W+c*w+x]=to(ink(y));else if(on(x-1,y-1)||large&&on(x-1,y))p[y*W+c*w+x]=0;}}return wide?[...p].map(v=>v<<4|v):table(W*h/2,i=>p[i*2]<<4|p[i*2+1]);};
const pieces=(wide,to)=>[...bodies.map(p=>p.flat()),...heads.slice(0,6).map((h,i)=>HEADS.has(i)?[...h]:[]),[...S.blob],[...S.gym],sheet(6,8,0,()=>S.K.white,wide,to),sheet(6,8,0,()=>S.K.yellow,wide,to),sheet(6,8,0,()=>S.K.light,wide,to),sheet(8,16,1,y=>y<6?S.K.white:S.K.yellow,wide,to)].map(d=>{while(d.length&3)d.push(0);return d;});
const NAMES={fall:'FALL_',bell:'BELL_'};
/* people: name, skin, shirt, shorts, gloves, hair, head, woman, wide, high */
const person=(name,...v)=>`{"${name}",${v}}`,ALL_PEOPLE=[['TOMMY',0,0,1,0,0,0,0,64,64],['BRUNO',0,5,0,0,1,1,0,75,66],['MARCUS',2,3,4,1,1,2,0,60,65],['ZOE',0,6,1,0,2,3,1,61,61],['GRACE',1,1,4,0,3,4,1,64,62],['DANA',0,4,5,1,0,5,1,68,64]],ALL_STAT=[[7,7,7,7],[11,4,5,9],[7,10,6,5],[5,11,9,4],[7,7,10,5],[9,6,6,8]];
const ALL_FOES=[['THUNDER JOE',2,5,2,2,1,1,0,78,68,[26,21,22,25],15],['CARMEN',1,0,5,1,1,3,1,62,64,[19,26,22,19],15],['SHADOW KING',0,1,2,0,2,2,0,66,68,[21,20,20,20],13],['STEEL EVA',0,4,1,0,3,5,1,72,66,[19,16,18,21],12],['QUICK JIM',2,2,0,1,1,0,0,58,66,[13,23,17,12],10],['THORNY ROSE',0,7,6,0,3,4,1,66,61,[16,12,15,14],9],['BAKER LOU',0,4,1,0,0,0,0,80,62,[14,7,10,15],6],['MILA FLASH',0,2,0,1,0,3,1,58,60,[8,15,11,7],5],['OTTO GLASS',1,3,5,0,0,1,0,66,64,[9,8,9,6],3],['LAZY LARRY',0,6,4,0,2,0,0,70,60,[6,5,5,7],1]];
/* the demo: who stays, how many of the ladder are only grey names */
const DEMO=process.argv.includes('demo'),LOCKED=DEMO?5:0,KEPT=DEMO?[0,3]:ALL_PEOPLE.map((_,i)=>i),PEOPLE=KEPT.map(i=>ALL_PEOPLE[i]),PSTAT=KEPT.map(i=>ALL_STAT[i]),FOES=ALL_FOES.slice(LOCKED),HEADS=new Set([0,...PEOPLE,...FOES].map(p=>p?p[6]:0));
const N=v=>({C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11})[v.slice(0,-1)]+12*v.slice(-1)+1,tune=t=>t.trim().split(/\s+/).map(q=>q==='-'?0:N(q)),pokey=n=>n?Math.min(65535,Math.round(1789773/2/(16.3516*2**((n-1)/12)))-7):0;
/* a stubborn march in D minor: training before dawn */
const LEAD=tune('D4 - D4 F4 - D4 G4 - A4 - G4 F4 - D4 C4 -  D4 - D4 F4 - D4 G4 - A4 - C5 A4 - G4 F4 -  A#3 - D4 F4 - A#4 A4 - F4 - G4 A4 - F4 D4 -  C4 - E4 G4 - C5 A4 - G4 - E4 G4 - E4 C4 -  D5 - A4 D5 - C5 A4 - F4 - A4 G4 - F4 D4 -  D5 - A4 D5 - F5 E5 - D5 - C5 A4 - G4 A4 -  A#4 - D5 A#4 - F4 G4 - A4 - C5 G4 - E4 C4 -  D4 - F4 A4 - D5 - - A4 - - - D4 - - -'),LOW=tune('D2 - D2 D2 - D2 C2 - D2 - D2 D2 - F2 E2 -  A#1 - A#1 A#1 - A#1 A1 - C2 - C2 C2 - C2 C2 -  D2 - D2 D2 - D2 C2 - D2 - D2 D2 - F2 A2 -  A#1 - A#1 A#1 C2 - C2 C2 D2 - D2 - D2 - - -');if(LEAD.length!==128||LOW.length!==64)throw new Error('hudba '+LEAD.length+' '+LOW.length);
const pairs=l=>l.map(r=>r.flat());
let h=D.rules()+`#define CELLS_ 156\n#define BODY_SIZE ${BODY}\n#define PERSON_SIZE ${PERSON}\n#define REF_BODY ${REF}\n#define REF_SIZE ${REF+heads[0].length}\n#define HALL_SIZE ${S.blob.length}\n#define CHUNK_HALL ${HALL}\n#define CHUNK_GYM ${GYM}\n#define CHUNK_FONT ${FONTS}\n#define PEOPLE ${PEOPLE.length}\n#define FOES ${LOCKED+FOES.length}\n#define LOCKED ${LOCKED}\n#define FLATS ${S.FLAT.length}\n`+Object.entries(S.flat).map(([n,v])=>`#define MAT_${n.toUpperCase()} ${v}\n`).join('');
h+=arr2('u16','part_at',14,at)+arr('u16','head_size',heads.map(q=>q.length))+arr2('s8','middle',3,B.CENTRE.map(c=>c.map(v=>Math.round(v*8))));
h+=`enum{${S.parts.map(p=>p[0]).join(',')}};static const struct{u8 gym;u16 at,size;}scene[]={${S.parts.map((p,i)=>`{${i>=S.parts.findIndex(q=>q[0]==='GYM')?1:0},${p[1]},${p[2]}}`).join(',')}};\n`;
const colours=(ink=v=>v,blend)=>arr2('u8','skins',16,pairs(S.SKINS).map(r=>r.map((v,i)=>blend&&v===S.K.brown&&r[i^1]===v?blend[i&1]:ink(v))))+arr2('u8','paints',16,pairs(S.PAINTS).map(r=>r.map(ink)))+arr2('u8','hairs',16,pairs(S.HAIRS).map(r=>r.map(ink)))+arr2('u8','flats',5,S.FLAT.map(([t,a,b,...v])=>[t,ink(a),ink(b),...v]))+arr2('u8','rounds_',2,S.ROUND.flat().map(r=>r.map(ink)));
h+=colours();
h+=`enum{${Snd.map(v=>NAMES[v.n]||v.n.toUpperCase()).join(',')}};\n`;
h+=`struct person{char name[12];u8 skin,paint,shorts,glove,hair,head,female;s16 w,h;};static const struct person people_[]={${PEOPLE.map(p=>person(...p)).join(',')}},judge_={"REFEREE",0,4,5,4,4,6,0,62,62};\n`+arr2('u8','people_stat',4,PSTAT)+`static const struct{struct person who;u8 stat[4],level;}foes[]={${FOES.map(f=>`{${person(...f.slice(0,10))},{${f[10]}},${f[11]}}`).join(',')}};\n${LOCKED?`static const char *const locked_[]={${ALL_FOES.slice(0,LOCKED).map(f=>`"${f[0]}"`)}};\n`:''}`;
const COMMON=h,music=f=>arr('u16','box_',LEAD.map(f))+arr('u16','deep',LOW.map(f)),freq=n=>16.3516*2**((n-1)/12);
function compile(name,h,ld,extra){
 const t=fs.mkdtempSync(os.tmpdir()+'/boxer'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString(),o=[];fs.writeFileSync(t+'/tables.h',h);fs.writeFileSync(t+'/l.ld',ld);if(extra){run('m68k-linux-gnu-as','-m68000','-o',t+'/s.o',extra);o.push(t+'/s.o');}
 run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-strict-aliasing','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-w','-Werror=implicit-function-declaration','-I',t,'-I',__dirname,'-c',here(name+'.c'),'-o',t+'/c.o');o.push(t+'/c.o');
 run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-z','noexecstack','-T',t+'/l.ld','-o',t+'/e',...o);run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',t+'/e',t+'/b');const code=fs.readFileSync(t+'/b'),names=run('m68k-linux-gnu-nm','-n',t+'/e'),end=parseInt(/(\w+) \w (?:__)?bss_to/.exec(names)[1],16);fs.rmSync(t,{recursive:true});if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS+'-'+name,names);return {code,end};
}
const write=(file,name,data,text,packed)=>{if(DEMO){file=file.replace('.js','-Demo.js');name+='Demo';}const z=packed||zlib.gzipSync(data,{level:9});fs.writeFileSync(here('../../'+file),`/* BOXER LEAGUE for the ${text}, optional/g3p/demo/boxer, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).${name}='${z.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.${name};\n`);return z.length;};
/* ST and Amiga keep everything in memory; the samples come back from ADPCM at the rate of the machine */
const RATES=[6000,8000,11000,16000],pcm=v=>{const s={value:0,index:0},o=[];for(const b of v.data.slice(0,v.l)){o.push(adpcm(s,b&15)/32768);o.push(adpcm(s,b>>4)/32768);}return o;};
const resample=(v,hz)=>{const s=pcm(v),r=RATES[v.r],n=Math.floor(s.length*hz/r)&~1,k=r/hz;return table(n,i=>{let q=0;const a=i*k,m=Math.max(1,Math.round(k));for(let j=0;j<m;j++)q+=s[Math.floor(a)+j]||0;return Math.max(-127,Math.min(127,Math.round(q/m*127)));});};
function memory(rate,code,ink){
 const list=pieces(!ink,ink),all=[],places=[];for(const d of list){places.push([all.length,d.length]);all.push(...d);}const snd=[],where=Snd.map(v=>{const hz=rate(v.n),d=resample(v,hz),a=snd.length;snd.push(...d);return [a,d.length,code(hz)];});
 return {pool:PERSON*2+REF+heads[0].length+S.blob.length+(ink?1416*3+3776:2832*3+7552),h:'extern u8 __bss_from,__bss_to;\n'+COMMON+`struct chunk{u32 at;u16 size;};static const struct chunk chunks[]={${places.map(c=>`{${c}}`).join(',')}};\n`+arr('u8 __attribute__((aligned(4)))','models',all)+arr('s16 __attribute__((aligned(4)))','frames_',frames.flat(2).map(big))+`struct voice{u32 at;u16 size,rate;};static const struct voice voices[]={${where.map(v=>`{${v}}`).join(',')}};\n`+arr('s8 __attribute__((aligned(2)))','samples',snd)+arr('u8','font8',[...fs.readFileSync(here('../../../../zx/roms/zx48.rom')).subarray(0x3d00,0x4000)]),sounds:snd.length};
}
const fast=n=>/^(light|heavy|knock|block)/.test(n),RGB=S.RGB,disk_ld=at=>`SECTIONS{. = ${at};.text :{*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);__bss_to = .;}`,boot=(file,def)=>{const t=fs.mkdtempSync(os.tmpdir()+'/boxer');execFileSync('m68k-linux-gnu-as',['-m68000','--defsym',def,'-o',t+'/s.o',here(file)]);execFileSync('m68k-linux-gnu-objcopy',['-O','binary',t+'/s.o',t+'/s']);const b=fs.readFileSync(t+'/s');fs.rmSync(t,{recursive:true});return b;};
const MAKE={
 dream(){
  const BANK=16384,BANKS=32,FRAME_BANK=6,rom=Buffer.alloc(BANKS*BANK,0xff);let bank=FRAME_BANK,used=0;frames.forEach((f,i)=>{const at=(FRAME_BANK+Math.floor(i/52))*BANK+i%52*312;f.flat().forEach((v,k)=>rom.writeInt16BE(big(v),at+k*2));});bank+=Math.ceil(frames.length/52);
  const chunks=pieces(false).map(d=>{if(used+d.length>BANK){bank++;used=0;}rom.set(d,bank*BANK+used);const c=[bank,used,d.length];used+=d.length;return c;});bank++;const VOICE=bank;used=0;const voices=Snd.map(v=>{if(used+v.data.length>BANK){bank++;used=0;}rom.set(v.data,bank*BANK+used);const o=[bank-VOICE,used,v.l,v.r];used+=v.data.length;return o;});if(bank>=BANKS-1)throw new Error('the cartridge is full '+bank);
  const h='extern u8 bss_from,bss_to;\n'+COMMON+`#define FRAME_BANK ${FRAME_BANK}\n#define VOICE_BANK ${VOICE}\nstruct chunk{u8 bank;u16 at,size;};static const struct chunk chunks[]={${chunks.map(c=>`{${c}}`).join(',')}};\nstruct voice{u8 bank;u16 at,size;u8 rate;};static const struct voice voices[]={${voices.map(v=>`{${v}}`).join(',')}};\n`+arr('u8','palette',S.PALETTE)+arr('u8','palette_flash',S.FLASH)+music(pokey);
  const {code,end}=compile('dream',h,'SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);bss_from = .;.bss :{*(.bss*)*(COMMON)} bss_to = .;}',here('../dream/start.s'));if(end>0x1ec00||code.length>FRAME_BANK*BANK)throw new Error('program '+code.length+' ends at '+end.toString(16));
  /* the 6502 only looks for Dream and the card and copies the program; the same loader as STINY */
  const chars=new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'c64/C64-ROM.js'),'base64'))).subarray(16384),SET=' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+',page=new Uint8Array(4096);[...SET].forEach((c,n)=>{const v=c.charCodeAt(0),g=chars.subarray((v>=64?v-64:v)*8);for(let l=0;l<16;l++){let q=0;for(let i=0;i<8;i++)if(g[l>>1]>>7-i&1)q|=3<<14-i*2;q&=l<5?0xffff:l<10?0xaaaa:0x5555;page[(15-l)*256+n*2]=q>>8;page[(15-l)*256+n*2+1]=q;}});const line=s=>[...s.padStart(10+(s.length>>1)).padEnd(20)].map(c=>SET.indexOf(c)*2).join();
  const loader=assemble(fs.readFileSync(here('../dream/loader.a65'),'utf8')+`first:  .byte ${line('THIS GAME NEEDS')}\nsecond: .byte ${line('DREAM WITH G3P CARD')}\n*= $fffa\n        .word none,start,none\n`,{defines:{PAGES:Math.ceil(code.length/2048)}});
  rom.set(code);rom.set(loader.image,(BANKS-1)*BANK);rom.set(page,(BANKS-1)*BANK+0x1000);const head=Buffer.alloc(128);head[0]=3;head.write('ATARI7800',1);head.write('BOXER LEAGUE',17);head.writeUInt32BE(rom.length,49);head[54]=2;head[55]=1;head[56]=1;head[63]=1;head.write('ACTUAL CART DATA STARTS HERE',100);
  const pool=PERSON*2+REF+heads[0].length+S.blob.length+1416*3+3776;if(pool>73728)throw new Error('memory of the card '+pool);console.log('dream',code.length,end.toString(16),'card',pool,'banks to',bank,'packed',write('G3P-Boxer-Dream.js','MDG3PBoxerDream',Buffer.concat([head,rom]),'Atari 7800 with Dream and the G3P V2 Lite'));
 },
 xt(){
  /* numbers of colours stay those of the game: VGA gets them as they are; CGA and Hercules through two small tables */
  const m=memory(()=>6000,()=>0,v=>v),voices=Snd.map(v=>{const d=[...v.data.slice(0,v.l)];while(d.length&3)d.push(0);return {d,size:v.l,rate:v.r};});
  const a=m.h.indexOf('struct voice{'),head=m.h.slice(0,a)+voices.map((v,i)=>arr('u8 __attribute__((aligned(4)))','voice'+i,v.d)).join('')+`struct voice{const u8 *at;u16 size;u8 rate;};static const struct voice voices[]={${voices.map((v,i)=>`{voice${i},${v.size},${v.rate}}`).join(',')}};\n`;
  const {code,end}=compile('xt',head+music(pokey)+arr('u8','fm_lead',LEAD)+arr('u8','fm_low',LOW),'SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} __bss_to = .;}',here('../apple/start.s'));if(end>0x7c000||m.pool>75776)throw new Error('ends at '+end.toString(16)+' card '+m.pool);
  /* black dark grey light key maroon red brown - skin navy blue - green yellow white */
  const cga=[0,1,6,7,0,8,10,9,0,11,1,5,0,4,13,15],luma=[0,4,7,11,0,3,6,5,0,10,3,7,0,6,13,16];
  /* the same sounds for a Sound Blaster: 8000 samples a second, unsigned */
  const blaster=Snd.map(v=>Uint8Array.from(resample(v,8000),q=>q+128));
  console.log('xt',code.length,end.toString(16),'card',m.pool,'packed',write('G3P-Boxer-XT.js','MDG3PBoxerXT',require('../xt/disk.cjs')(code,[{rgb:S.RGB,cga,luma},{rgb:S.RGB_FLASH,cga,luma}],blaster),'PC/XT with the Dream and G3P card'));
 },
 apple(){
  /* the sixteen colours of the game as numbers of the Apple, chosen by hand; four is the see-through key. Colour tables and letters are turned before
   * they go into the program */
  const INK=[0,5,10,7,4,1,1,8,0,9,2,6,0,12,13,15],ink=v=>INK[v];
  const m=memory(()=>6000,()=>0,ink),voices=Snd.map(v=>{const d=[...v.data.slice(0,v.l)];while(d.length&3)d.push(0);return {d,size:v.l,rate:v.r};});
  const a=m.h.indexOf('struct voice{'),head=m.h.slice(0,a).replace(colours(),colours(ink,[8,1]))+ /* the brown of the Apple is olive: skin of one brown is mixed with magenta */
  voices.map((v,i)=>arr('u8 __attribute__((aligned(4)))','voice'+i,v.d)).join('')+`struct voice{const u8 *at;u16 size;u8 rate;};static const struct voice voices[]={${voices.map((v,i)=>`{voice${i},${v.size},${v.rate}}`).join(',')}};\n`;
  /* the movements would not fit the disk as they are: kept by number (all frames of one number after each other), as differences with the sign in the lowest
   * bit, high bytes before low ones; that packs a third better and the program turns it back at the start (apple.c) */
  const flat=frames.flat(2).map(big),count=flat.length/156,hi=[],lo=[];for(let c=0;c<156;c++)for(let i=0,was=0;i<count;i++){const d=flat[i*156+c]-was<<16>>16,z=(d<<1^d>>15)&0xffff;was=flat[i*156+c];hi.push(z>>8);lo.push(z&255);}
  const moved=head.replace(arr('s16 __attribute__((aligned(4)))','frames_',flat),`#define FRAMES ${count}\nstatic s16 frames_[FRAMES*156] __attribute__((aligned(4)));\n`+arr('u8','motion',[...hi,...lo]));if(moved.includes('frames_[]'))throw new Error('frames');
  const {code,end}=compile('apple',moved+music(pokey),'SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} __bss_to = .;}',here('../apple/start.s'));if(end>0x7c000||m.pool>75776)throw new Error('ends at '+end.toString(16)+' card '+m.pool);
  console.log('apple',code.length,end.toString(16),'card',m.pool);const d=require('../apple/disk.cjs')(code);
  console.log('sectors packed',write('G3P-Boxer-Apple2.js','MDG3PBoxerApple2',null,'Apple IIe with the Dream and G3P card',d.gz));
 },
 st(){
  const m=memory(n=>fast(n)?12517:6258,hz=>hz>7000?1:0),st=v=>[8,4,0].reduce((a,s)=>a<<4|Math.round((v>>s&15)*7/15),0),ste=v=>[8,4,0].reduce((a,s)=>{const c=v>>s&15;return a<<4|(c&1)<<3|c>>1;},0),both=p=>[...p.map(st),...p.map(st),...p.map(ste)],W4='u16 __attribute__((aligned(4)))',ym=n=>n?Math.min(4095,Math.round(125000/freq(n))):0;
  const h=m.h.replace('static const s8 __attribute__((aligned(2))) samples','static s8 __attribute__((aligned(2))) samples')+arr(W4,'palette',both(S.RGB))+arr(W4,'palette_flash',both(S.RGB_FLASH))+arr('u8','steps',table(256,i=>Math.max(0,Math.min(15,Math.round(15+2*Math.log2((i+.5)/256))))))+music(ym);
  const {code,end}=compile('st',h,disk_ld('0x20000'));if(end>0xdf000||m.pool>75776)throw new Error('ends at '+end.toString(16)+' card '+m.pool);
  const reserved=1+Math.ceil(code.length/512),b=boot('../st/boot.s','RESERVED='+reserved),disk=Buffer.alloc(737280);b.copy(disk);let sum=0;for(let i=0;i<510;i+=2)sum+=disk.readUInt16BE(i);disk.writeUInt16BE(0x1234-sum&0xffff,510);code.copy(disk,512);for(const f of [reserved,reserved+3])disk.set([0xf9,0xff,0xff],f*512);disk.write('BOXER      ',(reserved+6)*512);disk[(reserved+6)*512+11]=8;
  console.log('st',code.length,end.toString(16),'card',m.pool,'sounds',m.sounds,'packed',write('G3P-Boxer-ST.js','MDG3PBoxerST',disk,'Atari ST and STE with the G3P V2 Lite'));
 },
 amiga(){
  const m=memory(n=>fast(n)?11025:/^(crowd|n\d)/.test(n)?6000:7000,hz=>Math.round(3546895/hz)),{code,end}=compile('amiga',m.h+arr('u16','palette',S.RGB)+arr('u16','palette_flash',S.RGB_FLASH)+music(n=>n?Math.round(3546895/32/freq(n)):0)+arr('s8 __attribute__((aligned(2)))','waves',Old.WAVES.flat()),disk_ld('0x10000'));if(end>0x68000)throw new Error('ends at '+end.toString(16)+' sounds '+m.sounds);
  const size=Math.ceil(code.length/512)*512,b=boot('../amiga/boot.s','SIZE='+size),adf=Buffer.alloc(901120);b.copy(adf);let s=0;for(let i=0;i<1024;i+=4){s+=adf.readUInt32BE(i);if(s>0xffffffff)s=s-4294967296+1;}adf.writeUInt32BE(~s>>>0,4);code.copy(adf,1024);
  console.log('amiga',code.length,end.toString(16),'card',m.pool,'sounds',m.sounds,'packed',write('G3P-Boxer-Amiga.js','MDG3PBoxerAmiga',adf,'Amiga 500 with the G3P V2'));
 }};
{const l=process.argv.slice(2).filter(v=>MAKE[v]);if(!process.argv.includes('demo')&&!process.argv.includes('full'))for(const v of ['full','demo'])process.stdout.write(execFileSync(process.execPath,[__filename,v,...l],{env:process.env,stdio:['ignore','pipe','inherit']}));else for(const n of l.length?l:Object.keys(MAKE))MAKE[n]();}
