'use strict';
/* Builds SHADOWS, a boot disk for the Amiga 500 with 1 MB and the G3P V2. node build.cjs; needs gcc-m68k-linux-gnu. node scene.cjs renders rooms.bin.gz
 * before, only when a room changes. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process');
const here=f=>path.join(__dirname,f),am=f=>here('../amiga/'+f),{basis}=require('../amiga/scene.cjs'),{ROOMS}=require('./scene.cjs'),A=require('../amiga/actor.cjs'),Pic=require('../amiga/picture.cjs'),Snd=require('../amiga/sound.cjs'),TEXT=require('./texts.cjs');
const FONT=fs.readFileSync(here('../../../../zx/roms/zx48.rom')).subarray(0x3d00,0x4000),FULL=Pic.rooms(here('rooms.bin.gz'),ROOMS);
/* the Atari ST: the card draws 160 lines, every camera keeps the part where people are most of the time (as STINY does) */
const ST=process.env.SHADOWS_TARGET==='st',A78=process.env.SHADOWS_TARGET==='a7800',XT=process.env.SHADOWS_TARGET==='xt',APL=process.env.SHADOWS_TARGET==='apple',NARROW=XT||A78||APL,VIEW=A78||APL?152:160;
const SEVEN=A78?require('./a7800/colours.cjs'):null;
const TOPS=ROOMS.flatMap(Q=>Q.cameras.map(c=>{const {r,d,f}=basis(c),lost=new Float64Array(41);for(let x=3;x<Q.size[0]-3;x++)for(let z=3;z<Q.size[1]-3;z++){if(!Pic.free(Q,x,z))continue;const p=y=>{const v=[x-c.eye[0],y-c.eye[1],z-c.eye[2]],q=a=>v[0]*a[0]+v[1]*a[1]+v[2]*a[2],Z=q(f);return Z<14?null:[160+200*q(r)/Z,100+200*q(d)/Z];},a=p(-20.5),b=p(1);if(!a||!b||a[0]<30||a[0]>290)continue;for(let t=0;t<=40;t++)lost[t]+=Math.min(60,Math.max(0,t-a[1]))*1.5+Math.min(60,Math.max(0,b[1]-t-VIEW));}let k=0;lost.forEach((v,t)=>{if(v<lost[k])k=t;});return k;}));
let R=!ST&&!NARROW?FULL:FULL.map((r,n)=>{const TOP=TOPS[n];return {px:r.px.subarray(TOP*960,(TOP+VIEW)*960),pal:r.pal,pic:r.pic.slice(TOP*320,(TOP+VIEW)*320),masks:r.masks.map(m=>{const a=Math.max(m.y,TOP),b=Math.min(m.y+m.h,TOP+VIEW);return b>a?{...m,y:a-TOP,h:b-a,p:m.p.slice((a-m.y)*m.w,(b-m.y)*m.w)}:null;}).filter(Boolean)};});
/* the PC/XT: the card is 160 across. The picture is made again from the colours of the ray tracer, two dots into one; the places stay in dots of 320 */
if(APL)R=R.map(require('./apple/art.cjs').room(VIEW));else if(NARROW)R=R.map(r=>{const half=Buffer.alloc(160*VIEW*3);for(let i=0;i<160*VIEW*3;i++){const x=(i/3|0)%160,y=i/480|0,at=(y*320+2*x)*3+i%3;half[i]=r.px[at]+r.px[at+3]+1>>1;}
 const C=A78?SEVEN.camera(half,160,VIEW):null,pic=A78?C.pic:Pic.reduce(half,r.pal,160,VIEW),KEY=A78?SEVEN.KEY:Pic.KEY;return {pal:A78?C.pal:r.pal,maria:C&&C.maria,pic,masks:r.masks.map(m=>{const x0=m.x&~1,w=(m.x+m.w+1&~1)-x0;return {id:m.id,x:x0,y:m.y,w,h:m.h,p:Uint8Array.from({length:(w>>1)*m.h},(_,i)=>{const X=i%(w>>1),y=i/(w>>1)|0,on=k=>{const a=x0+2*X+k-m.x;return a>=0&&a<m.w&&m.p[y*m.w+a]!==Pic.KEY;};return on(0)||on(1)?pic[(m.y+y)*160+(x0>>1)+X]:KEY;})};})};});
const arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,arr2=(t,n,k,v)=>`static const ${t} ${n}[][${k}]={${v.map(r=>'{'+[...r].join(',')+'}').join(',')}};\n`,q8=v=>Math.round(v*256),q14=v=>Math.round(v*16384),table=(n,f)=>Array.from({length:n},(_,i)=>f(i)),pad=(v,n)=>[...v,...new Array(n).fill(0)].slice(0,n);
let h='extern u8 __bss_from,__bss_to,__packs_from,__packs_to;\n';
h+=arr('s16','sine',table(1024,i=>q14(Math.sin(i/512*Math.PI))))+arr('u8','arc',table(65,i=>Math.round(Math.atan(i/64)/(2*Math.PI)*1024)))+arr('u8','font',FONT);
/* the man: standing and walking only */
const D=require('./dog.cjs'),body=A.human(),man=require('./man.cjs')(),dog=D.frames(),frames=[...man.frames,...dog.frames],lists=[...man.lists,...dog.lists.map(l=>({...l,first:l.first+man.frames.length}))];
lists.forEach(l=>{if(l.count<2)throw new Error('pohyb '+l.name);});
h+=`static const struct frame_list lists[]={${lists.map(l=>`{${l.first},${l.count},${l.ticks},${l.loop},0}`)}};\n`+lists.map((l,i)=>`#define ${i<man.lists.length?'MAN':'DOG'}_${l.name.toUpperCase()} ${i}\n`).join('');
const at=[0],mesh=[];for(const p of [...body,D.poker(),...D.door(),...D.hound(),D.chair(),...D.stranger(),...D.watcher()]){mesh.push(...A.packets(p));at.push(mesh.length);}/* the man, his poker and the door are on the card in every room, the rest only where it is needed */
const cut=at[14],extra=[[14,25],[25,26],[26,37],[37,48]].map(([a,b])=>[a,mesh.slice(at[a],at[b])]),biggest=Math.max(...extra.map(e=>e[1].length));if(cut>32000||biggest>32000)throw new Error('těla '+cut+' '+biggest);h+=arr('u16','part_at',at)+`#define body_size ${cut}\n`;h+=arr2('s8','middle',3,[...A.CENTRE,...D.CENTRE].map(c=>c.map(v=>Math.round(v*8))));
const matrices=Buffer.alloc(frames.length*264);frames.flat(2).forEach((v,i)=>matrices.writeInt16BE(Math.max(-32768,Math.min(32767,q8(v))),i*2));
h+=arr2('u8','ramps',16,A.NAMES.map(n=>A.RAMPS[n].flat().map(v=>A78?SEVEN.OF_AMIGA[v]:APL?require('./apple/art.cjs').OF_AMIGA[v]:v)))+`#define RAMPS ${A.NAMES.length}\n`;
/* rooms */
const cameras=ROOMS.flatMap(r=>r.cameras),from0=ROOMS.map((_,i)=>ROOMS.slice(0,i).reduce((s,r)=>s+r.cameras.length,0));
h+=`#define CAMERAS ${cameras.length}\n`+arr('u8','cam0',from0)+arr('u8','ncam',ROOMS.map(r=>r.cameras.length));
h+=`static const struct view views[]={${cameras.map(c=>{const b=basis(c);return `{{${[...b.r,...b.d,...b.f].map(q14)}},{${c.eye.map(q8)}}}`;}).join(',')}};\n`;
if(ROOMS.some(r=>r.obstacles.length>8))throw new Error('překážek víc než 8');
h+=arr2('s16','bodies_floor',32,ROOMS.map(r=>pad(r.obstacles.flat().map(q8),32)))+arr2('s16','solids',32,ROOMS.map(r=>pad(r.solid.flat().map(q8),32)))+arr('s16','solid_count',ROOMS.map(r=>r.solid.length))+arr2('s16','sizes',2,ROOMS.map(r=>r.size.map(q8)))+arr2('s16','lamps',3,ROOMS.map(r=>r.lamp.map(q8)));
let from=[0];const all=[];for(const r of R){all.push(...r.masks);from.push(all.length);}h+=arr('u16','mask_from',from)+`static const struct mask masks[]={${all.map(m=>`{${m.id-1},${m.w},${m.h},${m.x},${m.y},${((APL?m.w:NARROW?m.w>>1:m.w)+1>>1)*m.h}}`).join(',')}};\n`;
h+=arr2('u16','palettes',16,R.map(r=>r.pal))+arr('u16','black',new Array(16).fill(0))+arr('u16','panel_colours',[0,0xfff,0x889,0x667,0xe32,0x712,0x6c4,0x263,0x222,0xd93,0xfc9,0xa53,0x79c,0x311,0x7c5,0xccd])+'static u16 page_colours[16];\n';
const wide=w=>APL?w:NARROW?w>>1:w,pool=ROOMS.map((r,n)=>(ST?VIEW*160:NARROW?(APL?192*70+3360:A78?192*80+3200:200*80+3200):0)+R.slice(from0[n],from0[n]+r.cameras.length).reduce((s,c)=>s+(ST||NARROW?0:32000)+c.masks.reduce((q,m)=>q+(wide(m.w)+1>>1)*m.h,0),0)+at[14]+[0,at[25]-at[14],at[26]-at[25],at[37]-at[26],at[48]-at[37]][n]+256),count=ROOMS.map((r,n)=>from[from0[n]+r.cameras.length]-from[from0[n]]);if(pool.some(p=>p>(ST||NARROW?0x12800:0x24000))||count.some(c=>c>37))throw new Error('paměť karty '+pool+' masky '+count);
const shadow=[];for(let y=0;y<16;y++)for(let x=0;x<32;x++){const d=Math.hypot((x-15.5)/15.5,(y-7.5)/7.5);shadow.push(d<.62||d<1&&(x+y)&1?0:APL?3:A78?SEVEN.KEY:15);}h+=arr('u8 __attribute__((aligned(2)))','shadow',Pic.pack4(shadow,32));
/* texts */
const keys=Object.keys(TEXT);h+=keys.map((k,i)=>`#define T_${k} ${i}\n`).join('')+`static const char *const text_of[2][${keys.length}]={${[0,1].map(l=>'{'+keys.map(k=>JSON.stringify(TEXT[k][l])).join(',')+'}').join(',')}};\n`;
/* things: room, where the thing is (x,y,z), where to stand (x,z), name, what he says, which thing it gives; a door: the room it leads to (+1) and where he comes out */
const ITEMS=[null,'MAGNIFIER','WRECK','LAMP','POKER','KNIFE','MEAT','KEY','COMPASS','PHOTO','NOTE2','LETTER3','BANDAGES','IRONKEY','FILTER','LOCKET','GEAR','LETTER4','LETTER5','LEDGER','NEGATIVE'],THINGS=9;
const SPOTS=[
 [0,[71,-9,13],[71,23],'DESK','D_DESK'],[0,[65,-5,7],[53,23],'DRAWER','D_DRAWER'],[0,[60,-10,16],[62,23],'MAGNIFIER','G_MAGNIFIER',1],
 [0,[19,-14,54],[19,48],'SHELF','D_SHELF'],[0,[68,-14,54],[70,37],'WRECK','G_WRECK',2],[0,[1,-17,11],[15,19],'CHART','D_CHART'],
 [0,[3,-13,50],[14,49],'LAMP','G_LAMP',3],[0,[75,-20,43],[69,37],'CLOCK','D_CLOCK'],[0,[46,-17,59],[46,48],'WINDOW','D_WINDOW'],[0,[79,-10,28],[75,29],'HALLDOOR',null,0,2,[9,26,256]],
 [1,[11,-15,47],[19,44],'COATS','D_COATS'],[1,[12,-2,3],[12,10],'BOOTS','D_BOOTS'],[1,[35,0,40],[35,40],'PRINTS','D_PRINTS'],
 [1,[56,-6,15],[52,20],'POKER','G_POKER',4],[1,[36,-12,59],[36,52],'FRONT','D_FRONT'],[1,[53,-6,53],[53,45],'BENCH','D_BENCH'],[1,[71,-17,30],[67,30],'WALLLAMP','D_WALLLAMP'],[1,[1,-10,26],[5,26],'STUDYDOOR',null,0,1,[72,29,768]],
 [1,[71,-10,45],[67,45],'DININGDOOR',null,0,3,[9,26,256]],[1,[58,-5,14],[52,12],'CRATE','D_CRATE'],[1,[42,-2,49],[42,43],'DOG','D_COLLAR'],
 [2,[28,-9,29],[28,18],'KNIFE','G_KNIFE',5],[2,[38,-9,26],[38,18],'PLATES','D_PLATES'],[2,[48,-9,26],[49,18],'OLDCUP','D_CUP'],[2,[49,-8,34],[50,42],'BOARD','D_BOARD'],
 [2,[33,-8,34],[33,42],'NOTE2','LETTERB',10],[2,[43,-11,31],[42,42],'WHISKY','D_WHISKY'],[2,[21,-4,55],[21,48],'FIRE','D_FIRE'],[2,[57,-10,54],[57,48],'CABINET','G_MEAT',6],
 [2,[60,-7,30],[69,30],'CHAIR','D_CHAIR'],[2,[71,-16,26],[68,19],'WINDOW2','D_WINDOW2'],[2,[1,-10,26],[5,26],'HALLDOOR2',null,0,2,[65,45,768]],
 [1,[1,-10,38],[5,37],'BEDDOOR',null,0,4,[9,22,256]],
 [3,[15,-6,44],[15,37],'BEDA','D_BEDA'],[3,[35,-6,44],[35,37],'BEDB','D_KERCHIEF'],[3,[55,-6,44],[55,37],'BEDC','D_BEDC'],[3,[36,-6,4],[36,13],'BLANKET','D_BLANKET'],
 [3,[71,-14,37],[67,37],'MIRROR','D_MIRROR'],[3,[7,-12,49],[5,37],'WARDROBE','D_WARDROBE'],[3,[63,-7,21],[58,21],'CHEST','D_CHEST'],[3,[24,-8,55],[25,37],'MEDICINE','G_BANDAGES',12],
 [3,[71,-11,51],[66,51],'STAIRS','D_STAIRS',0,5,[48,55,768]],[3,[1,-10,21],[5,22],'HALLDOOR3',null,0,2,[9,37,256]],
 [4,[36,-12,36],[36,50],'LENS','D_LENS'],[4,[55,-7,23],[54,33],'GEARBOX','D_NOGEAR'],[4,[45,-14,36],[48,36],'HOLDER','D_HOLDER'],[4,[36,-1,21],[36,22],'DIAL','D_LENS'],[4,[47,-8,51],[47,48],'LEVER','D_STUCK'],
 [4,[13,-12,44],[20,44],'TELESCOPE','D_TELE'],[4,[22,-9,12],[23,19],'RAIL','D_RAIL'],[4,[36,-5,28],[24,27],'SLOT','D_ORNAMENT'],[4,[50,-1,57],[50,56],'EXIT',null,0,4,[65,51,768]]];
/* every place to stand must be free floor */
for(const [r,,[x,z],name] of SPOTS){const q=ROOMS[r];if(x<3||z<3||x>q.size[0]-3||z>q.size[1]-3||q.solid.some(o=>x>o[0]-2.6&&x<o[2]+2.6&&z>o[1]-2.6&&z<o[3]+2.6))throw new Error('u věci '+name+' se nedá stát');}
const spots=`#define SPOTS ${SPOTS.length}\n#define DOOR_SPOT ${SPOTS.findIndex(s=>s[3]==='HALLDOOR')}\n#define THINGS ${THINGS}\n`+ITEMS.slice(1).map((n,i)=>`#define ITEM_${n} ${i+1}\n`).join('')+
 `static const struct spot spots[]={${SPOTS.map(([r,p,s,n,d,item=0,door=0,e=[0,0,0]])=>`{${r},${p.map(q8)},${s.map(q8)},T_${n},${d?'T_'+d:0},${item},${door},${q8(e[0])},${q8(e[1])},${e[2]}}`).join(',')}};\n`+
 `static const u8 item_name[]={0,${ITEMS.slice(1,THINGS+1).map(n=>'T_'+n)}};\n`;
h+=`#define START_X ${q8(30)}\n#define START_Z ${q8(30)}\n`;
/* sound */
const fx=Object.values(Snd.SFX),fat=[0];fx.forEach(f=>fat.push(fat[fat.length-1]+f.length));h+=arr('s8 __attribute__((aligned(2)))','effects',fx.flat())+arr('u16','effect_at',fat)+arr('s8 __attribute__((aligned(2)))','waves',Snd.WAVES.flat())+`#define EFFECT_RATE ${Snd.rate}\n#define EFFECT_HZ ${Snd.RATE}\n`+arr('u16','box',Snd.BOX.map(Snd.period))+arr('u16','deep',Snd.LOW.map(Snd.period));
if(ST){ /* samples for the STE at 6258 Hz; the tune for the YM2149 */
 const HZ=6258,low=Object.values(Snd.SFX).map(s=>{const n=Math.floor(s.length*HZ/Snd.RATE)&~1;return Array.from({length:n},(_,i)=>{const x=i*Snd.RATE/HZ,k=Math.floor(x),f=x-k;return Math.round((s[k]*(1-f)+(s[k+1]||0)*f)*.8);});}),lat=[0];low.forEach(f=>lat.push(lat[lat.length-1]+f.length));
 const ym=n=>n?Math.min(4095,Math.round(2000000/16/(16.3516*2**((n-1)/12)))):0;
 h=h.slice(0,h.indexOf('static const s8 __attribute__((aligned(2))) effects'))+arr('s8 __attribute__((aligned(2)))','effects',low.flat())+arr('u16','effect_at',lat)+arr('u16','box',Snd.BOX.map(ym))+arr('u16','deep',Snd.LOW.map(ym));
 h+=arr('s16','top_of',TOPS)+`#define VIEW ${VIEW}\n#define PICTURE ${VIEW*160}\n`;}
if(A78){require('./a7800/cart.cjs')({h,R,mesh,at,matrices,shadow:Pic.pack4(shadow,32),Snd,TEXT,TOPS,VIEW,pool,count,spots,SEVEN});process.exit(0);}
if(APL){require('./apple/out.cjs')({h,R,mesh,at,matrices,shadow:Pic.pack4(shadow,32),Snd,TEXT,TOPS,VIEW,count,spots});process.exit(0);}
let pcm=[],xtfont;
if(XT){ /* ADPCM for the card, plain bytes for a Sound Blaster; the tune for the POKEYs and AdLib */
 const {encode}=require(here('../../../a7800/Dream.js')),F=require('./xt/font.cjs'),fx=Object.values(Snd.SFX).map(s=>{const d=[...encode(s.slice(0,8184).map(v=>v/128))];while(d.length&3)d.push(0);return d;});
 for(const t of Object.values(TEXT))for(const s of t)for(const c of s)if(c!=='|'&&!F.has(c))throw new Error('písmo nemá '+c);
 const pokey=n=>n?Math.round(1789773/(2*16.3516*2**((n-1)/12)))-7:0;pcm=Object.values(Snd.SFX).map(s=>Buffer.from(s.map(v=>v+128)));
 h=h.slice(0,h.indexOf('static const s8 __attribute__((aligned(2))) effects'))+fx.map((f,i)=>arr('u8 __attribute__((aligned(4)))','effect'+i,f)).join('')+`static const u8 *const effects_at[]={${fx.map((_,i)=>'effect'+i)}};\n`+arr('u16','effect_size',fx.map(f=>f.length))+
  arr('u16','box',Snd.BOX.map(pokey))+arr('u16','deep',Snd.LOW.map(pokey))+arr('u8','box_note',Snd.BOX)+arr('u8','deep_note',Snd.LOW)+
  arr('s16','top_of',TOPS)+`#define VIEW ${VIEW}\n#define PICTURE ${VIEW*80}\n`+arr('u8','dac',table(16,v=>v*63/15+.5|0))+arr('u8','lighter',table(16,v=>Math.round((v/15)**.7*15)));
 h=h.replace(/static const u8 font\[\]=\{[^}]*\};/,arr('u8','font',F()));}
const packs=[...R.map(r=>Pic.pack4(r.pic,wide(320))),...R.map(r=>r.masks.flatMap(m=>{const d=Pic.pack4(m.p,wide(m.w));if(d.length&1)d.push(0);return d;})),mesh.slice(0,at[14]),...[[14,25],[25,26],[26,37],[37,48]].map(([a,b])=>mesh.slice(at[a],at[b])),[...matrices]].map(d=>({raw:d.length,data:Pic.squeeze(d.length?d:[0])}));
packs.forEach((p,i)=>{h+=arr('u8 __attribute__((aligned(2),section(".packs")))','pack'+i,p.data);});h+=`#define PACKS ${packs.length}\nstatic const struct source packs[]={${packs.map((p,i)=>`{pack${i},${p.data.length}}`).join(',')}};\n`;
const tmp=fs.mkdtempSync(os.tmpdir()+'/shadows'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();fs.writeFileSync(tmp+'/tables.h',h);fs.writeFileSync(tmp+'/spots.h',spots);
fs.writeFileSync(tmp+'/l.ld',XT?'SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4); .packs : {__packs_from = .;*(.packs)__packs_to = .;} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);__bss_to = .;}':ST?'SECTIONS{. = 0x20000;.text :{*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4); .packs : {__packs_from = .;*(.packs)__packs_to = .;} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);__bss_to = .;}':'SECTIONS{. = 0x10000;.text :{*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);__bss_to = .; .packs : {__packs_from = .;*(.packs)__packs_to = .;} }');
run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-w','-Werror=implicit-function-declaration','-I',tmp,'-c',here(XT?'xt/game.c':ST?'st/game.c':'game.c'),'-o',tmp+'/o.o');
if(XT)run('m68k-linux-gnu-as','-m68000','-o',tmp+'/s.o',here('../apple/start.s'));
run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-T',tmp+'/l.ld','-o',tmp+'/e',...(XT?[tmp+'/s.o']:[]),tmp+'/o.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text','-j','.packs',tmp+'/e',tmp+'/b');const code=fs.readFileSync(tmp+'/b'),names=run('m68k-linux-gnu-nm',tmp+'/e'),end=parseInt(/(\w+) \w __bss_to/.exec(names)[1],16);if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,names);const last=parseInt(/(\w+) \w __packs_to/.exec(names)[1],16);if(XT?end+0x20000>0x7c000:ST?end+0x50000>0xe8000:end>0x30000||last>0x78000)throw new Error('program končí na '+end.toString(16)+', zabalená data na '+last.toString(16));
if(XT){ /* the program goes to the card, the loader of the PC is ../../xt */
 fs.rmSync(tmp,{recursive:true});const disk=require('../xt/disk.cjs')(code,[{rgb:new Array(16).fill(0)}],pcm),z=zlib.gzipSync(disk,{level:9});fs.writeFileSync(here('../../G3P-Shadows-XT.js'),`/* SHADOWS for a PC/XT with the Dream and G3P card, optional/g3p/demo/shadows/xt, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDG3PShadowsXT='${z.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDG3PShadowsXT;\n`);
 console.log('program a data',code.length,'konec',end.toString(16),'paměť karty',pool,'z',0x12800,'masek',count,'disketa',z.length);process.exit(0);}
if(ST){ /* a boot disk for the ST: the program behind the boot sector, an empty file system after it */
 const reserved=1+Math.ceil(code.length/512);run('m68k-linux-gnu-as','-m68000','--defsym','RESERVED='+reserved,'-o',tmp+'/s.o',here('../st/boot.s'));run('m68k-linux-gnu-objcopy','-O','binary',tmp+'/s.o',tmp+'/s');
 const disk=Buffer.alloc(737280),sec=fs.readFileSync(tmp+'/s');fs.rmSync(tmp,{recursive:true});if(sec.length>510||(reserved+14)*512>disk.length)throw new Error('boot');
 sec.copy(disk);let sum=0;for(let i=0;i<510;i+=2)sum+=disk.readUInt16BE(i);disk.writeUInt16BE(0x1234-sum&0xffff,510);code.copy(disk,512);for(const f of [reserved,reserved+3])disk.set([0xf9,0xff,0xff],f*512);disk.write('SHADOWS    ',(reserved+6)*512);disk[(reserved+6)*512+11]=8;
 const z=zlib.gzipSync(disk,{level:9});fs.writeFileSync(here('../../G3P-Shadows-ST.js'),`/* SHADOWS for the Atari ST and STE with 1 MB and the G3P V2 Lite, optional/g3p/demo/shadows/st, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDG3PShadowsST='${z.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDG3PShadowsST;\n`);
 console.log('výřezy',TOPS.join(),'program a data',code.length,'konec',end.toString(16),'paměť karty',pool,'z',0x12800,'masek',count,'disketa',z.length);process.exit(0);}
const size=Math.ceil(code.length/512)*512;run('m68k-linux-gnu-as','-m68000','--defsym','SIZE='+size,'-o',tmp+'/s.o',am('boot.s'));run('m68k-linux-gnu-objcopy','-O','binary',tmp+'/s.o',tmp+'/s');
const adf=Buffer.alloc(901120),boot=fs.readFileSync(tmp+'/s');if(boot.length>1024)throw new Error('boot');boot.copy(adf);let s=0;for(let i=0;i<1024;i+=4){s+=adf.readUInt32BE(i);if(s>0xffffffff)s=s-4294967296+1;}adf.writeUInt32BE(~s>>>0,4);code.copy(adf,1024);fs.rmSync(tmp,{recursive:true});
const zipped=zlib.gzipSync(adf,{level:9});fs.writeFileSync(here('../../G3P-Shadows-Amiga.js'),`/* SHADOWS, optional/g3p/demo/shadows, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDG3PShadowsAmiga='${zipped.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDG3PShadowsAmiga;\n`);
console.log('program a data',code.length,'konec',end.toString(16),'/',last.toString(16),'paměť karty',pool,'masek',count,'disketa',zipped.length);
