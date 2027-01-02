'use strict';
/* KARPATY 1476 for sx86: pictures (assets/sprites/*.png, drawn by draw/all.cjs) to 255 colours and Game ROM, texts (text.cjs) to text.h, then sx86.c with the rules game.h.
 * Needs m68k-linux-gnu-gcc. Writes dist/karpaty.bin (program with vectors), dist/karpaty.rom
 * and dist/karpaty.dat (on the Game Disk as KARPATY2.DAT). GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),here=f=>path.join(__dirname,f);
const {load}=require('./draw/png.cjs'),Text=require('./text.cjs');
const S=name=>load(here('assets/sprites/'+name+'.png'));
/* ---- pictures of the card's textures (Fast RAM) and of BLIT (Game ROM) */
const paste=(d,s,X,Y)=>s.p.forEach((c,i)=>{const x=X+i%s.w,y=Y+(i/s.w|0);if(c&&x>=0&&y>=0&&x<d.w&&y<d.h)d.p[y*d.w+x]=c;});
const TEX=['stone','flag','vault','snow','fresco','niche','timber','window','door','forest','arch'].map(n=>[n,S('tex-'+n)]);
const PROPS=['tree','tomb','torch','brazier'].map(n=>[n,S('prop-'+n)]);
const PHASES={idle:2,walk:4,windup:2,attack:3,hurt:1,death:3},skel=Object.entries(PHASES).flatMap(([k,n])=>Array.from({length:n},(_,i)=>[`skel_${k}${i}`,S(`skeleton-${k}-${i}`)]));
/* the restless dead goes into the skeleton's places in Fast RAM when the wall opens; its two falls leave the last one, the bones, alone */
const RISEN=['idle-0','idle-1','walk-0','walk-0','walk-2','walk-2','windup-0','windup-1','attack-0','attack-1','attack-2','hurt-0','death-0','death-2'];
/* the will-o'-the-wisp of the small vault, in the same places */
const WISPS=['idle-0','idle-1','idle-0','idle-0','idle-1','idle-1','windup-0','windup-1','attack-1','attack-1','attack-2','hurt-0','death-0','death-2'];
/* the people of the valley stand where the foes' pictures are underground: on the surface there is no foe */
const FOLK=['knez','kovar','hostinsky','mlynar','bylinkarka','lovec','obchodnik','syn','kupec','marusa','ondrej','dorota','wagon'];
/* the HUD and the pack: the frames of the mock-ups with our own things in them */
const hud=S('frame-hud');paste(hud,S('portrait'),11,10);
const SLOT=[202,241,280,318,357,396,435,473];['sword','bow','shield','torch','band','salve','water','picks'].forEach((n,i)=>paste(hud,S('quick-'+n),SLOT[i],26));
[['pack',530,21],['head',585,21],['map',530,57],['book',585,57]].forEach(([n,x,y])=>paste(hud,S('button-'+n),x,y));
const screen=S('frame-inventory'),K=640/1672,sp=(x,y)=>[Math.round(x*K),Math.round((y-40)*K)];
paste(screen,S('hero'),58,42);
[['helmet','mail','belt','boots','ruby'],['cross','gloves','pouch',null,'emerald']].forEach((col,c)=>col.forEach((n,i)=>{if(!n)return;const [x,y]=sp([50,414][c],[125,232,340,449,560][i]);paste(screen,S('wear-'+n),x+6,y+2);}));
/* a hand: cut to what is painted, its place in the units of the drawing */
const crop=p=>{let x0=p.w,y0=p.h,x1=0,y1=0;p.p.forEach((c,i)=>{if(c){const x=i%p.w,y=i/p.w|0;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}});const w=x1-x0,h=y1-y0;return {w,h,x:x0,y:y0,p:Array.from({length:w*h},(_,i)=>p.p[(y0+(i/w|0))*p.w+x0+i%w])};};
const HANDS=['sword-rest','sword-charge','sword-cut-0','sword-cut-1','sword-cut-2','shield-rest','shield-block','bow-rest','bow-draw-0','bow-draw-1','bow-loose','torch-0','torch-1','torch-2','icesword-rest','icesword-charge','icesword-cut-0','icesword-cut-1','icesword-cut-2','magicsword-rest','magicsword-charge','magicsword-cut-0','magicsword-cut-1','magicsword-cut-2'].map(n=>[n.replace(/-/g,'_'),crop(S(n))]);
/* the left hand goes to Fast RAM and is packed in the ROM; the right one is still read raw */
const IN_RAM=n=>/^(shield|torch)/.test(n);
/* a picture cut to what is painted and shrunk into the box of another */
function small(from,box){let x0=from.w,y0=from.h,x1=0,y1=0;from.p.forEach((c,i)=>{if(c){const x=i%from.w,y=i/from.w|0;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}});
 const k=Math.max((x1-x0+1)/box.w,(y1-y0+1)/box.h);return {w:box.w,h:box.h,p:Array.from({length:box.w*box.h},(_,i)=>{const x=x0+((i%box.w)*k|0),y=y0+((i/box.w|0)*k|0);return x<=x1&&y<=y1?from.p[y*from.w+x]:null;})};}
const ICONS=['ring','bread','keys','apple','water','band','sword','shield','torch'];
const SWAP=[['sky',S('sky')],['screen',screen],['sky_mill',S('sky-mill')],['sky_night',S('sky-night')],['sky_ice',S('sky-ice')],['sky_cem',S('sky-cem')],['sky_moon',S('sky-moon')]];   /* packed, one of them unpacked at a time: the sky or the pack */
const ROM=[['hud',hud],['title',S('frame-title')],['compass',S('frame-compass')],...ICONS.map(n=>['icon_'+n,S('item-'+n)]),['quick_axe',S('quick-axe')],['quick_ice',small(S('icesword-rest'),S('quick-sword'))],['quick_magic',small(S('magicsword-rest'),S('quick-sword'))]];
const RAM=[...TEX,...PROPS,...skel,['axe',S('axe')],...HANDS.filter(([n])=>IN_RAM(n))];
/* ---- 255 colours by median cut; 0 is see-through */
const count=new Map(),key=c=>(c[0]>>2)<<12|(c[1]>>2)<<6|c[2]>>2,see=(c,n)=>{const k=key(c),e=count.get(k);if(e)e.n+=n;else count.set(k,{c,n});};
const INKS={black:[8,6,8],gold:[240,200,110],wood:[44,26,20],snow:[230,236,246],red:[196,36,30],green:[92,170,48],blue:[44,110,220],sky:[26,32,62],white:[236,232,220],brown:[52,30,16]};
/* at the mill these take the places of those in Fast RAM: [place in RAM, the mill's picture] */
const MILL=[['snow','tex-leaves'],['forest','tex-autumn'],['flag','tex-water'],['vault','tex-shingle'],['tree','prop-rowan'],['tomb','prop-reeds'],['brazier','prop-rock'],['torch','prop-peek']];
/* the cemetery takes these places, and also some that only the houses and the crypt use; null: as in the village */
const CEM={snow:'tex-leaves',forest:'tex-autumn',flag:'prop-carved',vault:'tex-shingle',tree:'prop-cross',tomb:'prop-star',brazier:null,torch:'prop-raven',stone:'tex-cem-wall',timber:'tex-cem-boards',window:'tex-cem-window',door:'prop-gatepillar',fresco:'prop-lime',niche:'tex-cem-pit'};
const EXTRA=['stone','timber','window','door','fresco','niche'];
const ICE={snow:'tex-ice-ground',forest:'tex-ice-wood',flag:'tex-ice',vault:'tex-ice-shingle',tree:'prop-ice-rowan',tomb:'prop-ice-reeds',brazier:'prop-ice-rock',torch:'prop-peek'};
/* the drowned man and the vodnik, halved into the skeleton's places */
const half=p=>({w:128,h:160,p:Array.from({length:128*160},(_,i)=>{const x=i%128,y=(i/128|0)-32;if(y<0)return null;for(const [a,b] of [[0,0],[1,1],[1,0],[0,1]]){const c=p.p[(y*2+b)*p.w+x*2+a];if(c)return c;}return null;})});
const MFOES=['utopenec','vodnik','striga'].map(w=>['idle-0','idle-1','walk-0','walk-1','walk-2','walk-3','windup-0','windup-1','attack-0','attack-1','attack-2','hurt-0','death-0','death-2'].map(n=>[w+n,half(S(w+'-'+n))]));
for(const [,p] of [...MFOES.flat(),...Object.values(ICE).map(n=>[n,S(n)]),...MILL.map(([,n])=>[n,S(n)]),...Object.values(CEM).filter(Boolean).map(n=>[n,S(n)]),...RAM,...ROM,...HANDS.filter(([n])=>!IN_RAM(n)),...SWAP,...RISEN.map(n=>[n,S('dead-'+n)]),...WISPS.map(n=>[n,S('wisp-'+n)]),...FOLK.map(n=>[n,S('folk-'+n)])])for(const c of p.p)if(c)see(c,1);for(const c of Object.values(INKS))see(c,4000);
const boxes=[[...count.values()]],spread=b=>{let best=[0,0];for(let k=0;k<3;k++){let lo=255,hi=0;for(const e of b){lo=Math.min(lo,e.c[k]);hi=Math.max(hi,e.c[k]);}const s=(hi-lo)*[2,3,1][k];if(s>best[0])best=[s,k];}return best;};
while(boxes.length<255){let at=-1,top=0,axis=0;boxes.forEach((b,i)=>{if(b.length<2)return;const [s,k]=b.s||(b.s=spread(b)),w=s*Math.sqrt(b.w||(b.w=b.reduce((a,e)=>a+e.n,0)));if(w>top){top=w;at=i;axis=k;}});if(at<0)break;
 const b=boxes[at].sort((x,y)=>x.c[axis]-y.c[axis]),half=b.reduce((a,e)=>a+e.n,0)/2;let n=0,cut=0;while(cut<b.length-1&&n<half)n+=b[cut++].n;boxes.splice(at,1,b.slice(0,cut||1),b.slice(cut||1));}
const palette=[[0,0,0],...boxes.map(b=>{const n=b.reduce((a,e)=>a+e.n,0);return [0,1,2].map(k=>Math.round(b.reduce((a,e)=>a+e.c[k]*e.n,0)/n));})];while(palette.length<256)palette.push([0,0,0]);
const memo=new Map(),nearest=c=>{const k=key(c);let v=memo.get(k);if(v===undefined){let e=1e9;for(let i=1;i<256;i++){const p=palette[i],d=2*(p[0]-c[0])**2+4*(p[1]-c[1])**2+3*(p[2]-c[2])**2;if(d<e){e=d;v=i;}}memo.set(k,v);}return v;};
/* ---- the font in five inks: 0 white, 1 gold, 2 brown, 3 red, 4 black (shadow) */
const inks=[INKS.white,INKS.gold,INKS.brown,INKS.red,INKS.black],FW=Text.CHARS.length*6;
const font=new Uint8Array(FW*50);inks.forEach((ink,n)=>Text.CHARS.forEach((c,i)=>Text.glyph(c).forEach((row,y)=>{for(let x=0;x<5;x++)if(row>>(4-x)&1)font[(n*10+y)*FW+i*6+x]=nearest(ink);})));
/* ---- LightCLUT banks 1 crypt (torch into cold dark), 2 night outside (into blue mist), 3 a blow that landed */
const light=new Uint8Array(12288);for(let b=0;b<3;b++)for(let l=0;l<16;l++)for(let i=0;i<256;i++){const c=palette[i],t=l/15;
 const out=b===0?[c[0]*(.08+.92*t**.9)+3*(1-t),c[1]*(.08+.88*t)+4*(1-t),c[2]*(.14+.8*t)+10*(1-t)]:b===1?[c[0]*t+38*(1-t),c[1]*t+48*(1-t),c[2]*t+76*(1-t)]:[c[0]*.5+150,c[1]*.5+90,c[2]*.5+70];
 light[b<<12|l<<8|i]=i?nearest(out.map(v=>Math.min(255,v|0))):0;}
/* ---- lay out: the textures are packed in Game ROM and unpacked into Fast RAM at the start (20000h-7BFFFh and from 80000h on);
 * what BLIT shows is read straight from Game ROM */
function pack(d){const out=[],head=new Map();let i=0,flags=0,bit=8,mark=0;
 while(i<d.length){if(bit===8){mark=out.length;out.push(0);bit=0;flags=0;}
  let len=0,off=0;const key=i+2<d.length?d[i]<<16|d[i+1]<<8|d[i+2]:-1,seen=key>=0?head.get(key)||[]:[];
  for(let k=seen.length-1,n=0;k>=0&&n<400;k--,n++){const j=seen[k];if(i-j>4095)break;let l=0;while(l<18&&i+l<d.length&&d[j+l]===d[i+l])l++;if(l>len){len=l;off=i-j;}}
  const take=len>=3?len:1;if(take>1){out.push(off&255,(off>>8)<<4|(len-3));}else{flags|=1<<bit;out.push(d[i]);}
  out[mark]=flags;bit++;
  for(let k=i;k<i+take;k++)if(k+2<d.length){const q=d[k]<<16|d[k+1]<<8|d[k+2];let a=head.get(q);if(!a)head.set(q,a=[]);a.push(k);if(a.length>800)a.splice(0,400);}
  i+=take;}
 return Uint8Array.from(out);}
const parts=[],at={};let size=0;const put=(bytes)=>{const a=0x200000+size;parts.push(bytes);size+=bytes.length;if(size&1){parts.push(new Uint8Array(1));size++;}return a;};
/* the Game Disk: what a single location needs goes to KARPATY2.DAT. Its places are written as 400000h + offset in the file;
 * the game finds where the file lies on the disk and adds that. The file starts with "KDAT" and a check word the program knows. */
const disk=[Buffer.alloc(8)];let dsize=8;const dput=bytes=>{const a=0x400000+dsize;disk.push(Buffer.from(bytes));dsize+=bytes.length;if(dsize&1){disk.push(Buffer.alloc(1));dsize++;}return a;};
const index=p=>Uint8Array.from(p.p,c=>c?nearest(c):0);
const LOW=[0x20000,0x7c000],HIGH=[0x80000,0x100000],where=[LOW[0],HIGH[0]],packs=[];
const swaps=[],buffer=HIGH[0],risen_={};
for(const [n,p] of SWAP){at[n]={at:buffer,w:p.w,h:p.h};swaps.push([(/^sky_/.test(n)?dput:put)(pack(index(p))),p.w*p.h]);}
where[1]=buffer+Math.max(...SWAP.map(([,p])=>p.w*p.h))+1&~1;
for(const [n,p] of RAM){const len=p.w*p.h,r=where[0]+len<=LOW[1]?0:1;if(r&&where[1]+len>HIGH[1])throw new Error('textures do not fit the Fast RAM at '+n);
 at[n]={at:where[r],w:p.w,h:p.h,x:p.x,y:p.y};where[r]+=len+1&~1;const data=index(p),z=pack(data);packs.push([put(z),at[n].at,len]);}
/* the right hand is read by BLIT as it lies in the ROM, so it cannot be packed: it is cut into strips of 8 rows and in each only
 * the painted runs are kept (a gap of 16 empty columns or more parts two runs). What is see-through costs almost nothing then. */
const STRIP=8,parted={};
const strips=p=>{const out=[];for(let y=0;y<p.h;y+=STRIP){const h=Math.min(STRIP,p.h-y),used=x=>{for(let j=0;j<h;j++)if(p.p[(y+j)*p.w+x])return true;return false;};
 let x=0;while(x<p.w){if(!used(x)){x++;continue;}let end=x+1;for(let k=x+1;k<p.w&&k-end<16;k++)if(used(k))end=k+1;const w=end-x,d=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=p.p[(y+j)*p.w+x+i];d[j*w+i]=c?nearest(c):0;}out.push([put(d),x,y,w,h]);x=end;}}return out;};
for(const [n,p] of HANDS)if(!IN_RAM(n))parted[n]=strips(p);
for(const [n,p] of ROM)at[n]={at:put(index(p)),w:p.w,h:p.h,x:p.x,y:p.y};
at.font={at:put(font),w:FW,h:50};at.light={at:put(light),w:4096,h:3};
const others=(who,list)=>list.map((n,i)=>{const q=S(who+'-'+n),to=at[skel[i][0]].at;if(q.w!==at[skel[i][0]].w||q.h!==at[skel[i][0]].h)throw new Error(who+'-'+n+' does not fit the skeleton');const k=who+n;risen_[k]=risen_[k]||put(pack(index(q)));return [risen_[k],to,q.w*q.h];});
const risen=others('dead',RISEN),wisps=others('wisp',WISPS),folk=others('folk',Array.from({length:RISEN.length},(_,i)=>FOLK[i<FOLK.length?i:0]));
const theme=[[],[],[],[]];
for(const [slot,name] of [...MILL,...EXTRA.map(s=>[s,null])]){const key=RAM.some(r=>r[0]===slot)?slot:'tx_'+slot,i=RAM.findIndex(r=>r[0]===slot),to=at[slot];if(i<0)throw new Error('no place '+slot);
 [name,name&&ICE[slot],CEM[slot]].forEach((n,k)=>{if(!n){theme[k+1].push(packs[i]);return;}let p=S(n);if(p.w!==to.w||p.h!==to.h){const q=p;p={w:to.w,h:to.h,p:Array.from({length:to.w*to.h},(_,j)=>q.p[((j/to.w|0)*q.h/to.h|0)*q.w+((j%to.w)*q.w/to.w|0)])};}theme[k+1].push([dput(pack(index(p))),to.at,p.w*p.h]);});theme[0].push(packs[i]);}
const mfoes=MFOES.map(l=>l.map(([n,p],i)=>{const to=at[skel[i][0]].at;return [dput(pack(index(p))),to,p.w*p.h];}));
const bones=skel.slice(0,14).map(([n])=>packs[RAM.findIndex(r=>r[0]===n)]);
const rom=Buffer.concat(parts.map(p=>Buffer.from(p)));if(rom.length>1<<20)throw new Error('Game ROM is full: '+rom.length);
const dat=Buffer.concat(disk);let check=2166136261;for(let i=8;i<dat.length;i++)check=Math.imul(check^dat[i],16777619)>>>0;dat.write('KDAT');dat.writeUInt32BE(check,4);
/* ---- assets.h */
const ref=n=>`{${at[n].at}UL,${at[n].w},${at[n].h}}`;
let h='struct pic{u32 at;u16 w,h;};\nstruct part{u32 at;s16 x,y;u16 w,h;};\nstruct hand{const struct part *part;u16 n;s16 x,y;};\n';
h+=`#define DAT_CHECK ${check}UL\n`;
h+=TEX.map(([n],i)=>`#define TX_${n.toUpperCase()} ${i}\n`).join('');
h+=`static const struct pic R_tex[]={${TEX.map(([n])=>ref(n))}};\n`;
h+=[...PROPS,['axe']].map(([n])=>`static const struct pic R_${n}=${ref(n)};\n`).join('');
h+=`static const struct pic R_skel[]={${skel.map(([n])=>ref(n))}};\n`;
{let k=0;for(const [name,n] of Object.entries(PHASES)){h+=`#define SKEL_${name.toUpperCase()} ${k}\n`;k+=n;}}
h+=`#define SWAP_AT ${buffer}UL\n`+swaps.map(([a,l],i)=>`#define SWAP_${SWAP[i][0].toUpperCase()} ${a}UL,${l}UL\n`).join('');
h+=[...SWAP,...ROM].filter(([n])=>!HANDS.some(([m])=>m===n)).map(([n])=>`static const struct pic P_${n}=${ref(n)};\n`).join('');
h+=HANDS.map(([n,p])=>{const list=parted[n]||[[at[n].at,0,0,p.w,p.h]];return `static const struct part Q_${n}[]={${list.map(([a,x,y,w,h])=>`{${a}UL,${x},${y},${w},${h}}`)}};\nstatic const struct hand H_${n}={Q_${n},${list.length},${p.x},${p.y}};\n`;}).join('');
h+=`static const struct{u32 from,to,len;}PACKS[]={${packs.map(([a,b,c])=>`{${a}UL,${b}UL,${c}UL}`)}};\n#define PACKS_N ${packs.length}\n`;
h+=`static const struct{u32 from,to,len;}FOES[7][${risen.length}]={${[bones,risen,wisps,folk,...mfoes].map(l=>`{${l.map(([a,b,c])=>`{${a}UL,${b}UL,${c}UL}`)}}`)}};\n#define FOES_N ${risen.length}\n`;
h+=`static const struct{u32 from,to,len;}THEME[4][${theme[0].length}]={${theme.map(l=>`{${l.map(([a,b,c])=>`{${a}UL,${b}UL,${c}UL}`)}}`)}};\n#define THEME_N ${theme[0].length}\n`;
h+=`static const struct pic P_font=${ref('font')},P_light=${ref('light')};\n`;
h+=`static const struct pic *const P_icon[]={${ICONS.map(n=>'&P_icon_'+n).join(',')}};\n`;
h+=Object.entries(INKS).map(([n,c])=>`#define ink_${n} ${nearest(c)}\n`).join('');
h+='static volatile u16 stick_;\n';
h+=`static const u16 palette_[256]={${palette.map(c=>(c[0]>>3)<<11|(c[1]>>2)<<5|c[2]>>3)}};\n`;
h+=`static const s16 sine[1024]={${Array.from({length:1024},(_,i)=>Math.round(Math.sin(i/512*Math.PI)*256))}};\n`;
const word=s=>[...s].map(c=>Text.CHARS.indexOf(c)).concat(255).join(',');
h+=[['L_N','N'],['L_E','E'],['L_S','S'],['L_W','W'],['L_EN','ENGLISH'],['L_CS','ČEŠTINA'],['L_BY','ZBYSO AND GAABA 2027']].map(([n,s])=>`static const u8 ${n}[]={${word(s)}};\n`).join('')+`#define L_KARPATY ${word('KARPATY 1476')}\n`;
/* ---- the program */
const t=fs.mkdtempSync(os.tmpdir()+'/sx86karpaty'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();
fs.writeFileSync(t+'/assets.h',h);fs.writeFileSync(t+'/text.h',Text.header());
run('m68k-linux-gnu-as','-m68000','-o',t+'/s.o',here('start.s'));
run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-strict-aliasing','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-Wall','-Wno-unused','-Wno-misleading-indentation','-Wno-parentheses','-Werror=implicit-function-declaration','-I',t,'-I',__dirname,'-c',here('sx86.c'),'-o',t+'/c.o');
run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-z','noexecstack','-T',here('l.ld'),'-o',t+'/e',t+'/s.o',t+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',t+'/e',t+'/b');
const names=run('m68k-linux-gnu-nm','-n',t+'/e'),code=fs.readFileSync(t+'/b'),end=parseInt(/(\w+) \w __bss_to/.exec(names)[1],16);if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,names);fs.rmSync(t,{recursive:true});
if(end>0x20000)throw new Error('the program ends at '+end.toString(16)+', the textures begin at 20000');
fs.mkdirSync(here('dist'),{recursive:true});fs.writeFileSync(here('dist/karpaty.bin'),code);fs.writeFileSync(here('dist/karpaty.rom'),rom);fs.writeFileSync(here('dist/karpaty.dat'),dat);
console.log('program',code.length,'ends',end.toString(16),'rom',rom.length,'disk',dat.length,'textures in RAM',where[0]-LOW[0],'+',where[1]-HIGH[0]);
