'use strict';
/* RACE SUB-87 for sx86: the rules and pictures of the game (game.h, view.h, race.h, maps.h, from games/G3P-Sub87-XT-Demo, unchanged) with
 * the layer sx86.c. The art is drawn again from its generators: 256 colours, sprites, town and letters in twice the resolution.
 * Needs m68k-linux-gnu-gcc. Writes dist/sub87.bin (program with vectors) and dist/sub87.rom (pictures, Game ROM). GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),here=f=>path.join(__dirname,f);
const A=require('./art.cjs'),D=require('./models.cjs'),Songs=require('./music.cjs').songs,Snd=require('./sound.cjs').load();
const table=A.table,arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,arr2=(t,n,k,v)=>`static const ${t} ${n}[][${k}]={${v.map(r=>'{'+[...r].join(',')+'}').join(',')}};\n`;
const SCENES=3,DEMO=['TITLE','HARBOUR','GRAVEYARD','BOSS1','BOSS2','FANFARE','VICTORY'];
/* ---- colours: a value of art.cjs is an index of 16 (4 is the key) or a blend of two; the scene gives it RGB */
const base=(m,i)=>({...A.WATER[m],...A.FIXED}[i]||[0,0,0]);
const colour=(m,v)=>{if(v===4)return null;if(v<A.BLEND)return base(m,v);const q=v-A.BLEND,a=q>>16&255,b=q>>8&255,t=(q&255)/255;if((a===4||b===4))return base(m,a===4?b:a);const p=base(m,a),r=base(m,b);return p.map((c,i)=>Math.round(c+(r[i]-c)*t));};
const draw2=(w,h,f,m)=>{const W=w*2,H=h*2,p=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=f((x+.5)/2-w/2,(y+.5)/2-h/2,x,y);p.push(v===null||v===undefined?null:colour(m,v));}return {W,H,p};};
const pictures={},add=(name,img)=>pictures[name]=img;
/* the small pictures are painted again for this machine (sprites.cjs), twice the game's points, into one sheet */
const HI=require('./sprites.cjs'),placed=[];
{const W=1024,img=[];let x=0,y=0,row=0;for(const q of A.SPRITES){const s=HI.paint(q.name,q.w,q.h);if(!s)throw new Error('no picture for '+q.name);if(x+s.W>W){x=0;y+=row+2;row=0;}placed.push([x>>1,y>>1,q.w,q.h,s,x,y]);x+=s.W+2;x+=x&1;row=Math.max(row,s.H+(s.H&1));}
 const H=y+row;for(let i=0;i<W*H;i++)img.push(null);for(const [,,,,s,X,Y] of placed)for(let j=0;j<s.H;j++)for(let i=0;i<s.W;i++)img[(Y+j)*W+X+i]=s.p[j*s.W+i];add('sheet0',{W,H,p:img});add('sheet1',{W:1,H:1,p:[null]});add('sheet2',{W:1,H:1,p:[null]});}
for(let m=0;m<2;m++){const b=[];for(let y=0;y<176;y++)for(let x=0;x<320;x++)b.push(colour(m,A.back[m](x,y,x,y)??4)||base(m,1));add('back'+m,{W:320,H:176,p:b});
 const t=[];for(let y=0;y<192;y++)for(let x=0;x<640;x++){const v=A.middle[m](x/2,y/2,x,y);t.push(v===null?null:colour(m,v));}add('town'+m,{W:640,H:192,p:t});}
/* the logo as build.cjs of the game draws it */
const LOGO=(x,y,X,Y)=>{const S='RACE SUB-87',w=23,on=(a,b)=>{a+=(17-b)>>3;const n=Math.floor(a/w),u=Math.floor((a-n*w)/4),v=Math.floor(b/5);return n>=0&&n<S.length&&u>=0&&u<5&&v>=0&&v<7&&S[n]!==' '&&!!(A.FONT[(S.charCodeAt(n)-32)*7+v]>>4-u&1);},a=Math.floor(x+128)-1,b=Math.floor(y+21)-2;if(on(a,b)){const t=b/35;return t<.1||!on(a-1,b)||!on(a,b-1)?11:b%6===5&&t>.5?0:A.pick(a<w*4.6?[11,14,13,13]:[11,15,3,2],t);}for(const [i,j] of [[1,0],[2,1],[3,2],[-1,0],[0,-1],[0,1],[2,2],[1,2]])if(on(a-i,b-j))return 0;return null;};
add('logo',draw2(256,42,LOGO,0));
for(const [n,ink] of [['font',11],['yellow',14]]){const g=A.small(ink,true),W=59*12,p=[];for(let y=0;y<16;y++)for(let x=0;x<W;x++){const v=g(Math.floor(x/12),Math.floor(x%12/2),y>>1);p.push(v===null?null:colour(0,v));}add(n,{W,H:16,p});}
/* ---- 255 colours for everything, by cutting the box with the largest spread; index 0 stays see-through */
const count=new Map(),key=c=>(c[0]>>2)<<12|(c[1]>>2)<<6|c[2]>>2;
const see=c=>{if(c){const k=key(c),e=count.get(k);if(e)e.n++;else count.set(k,{c,n:1});}};
for(const img of Object.values(pictures))img.p.forEach(see);for(let m=0;m<5;m++)for(let i=0;i<16;i++)for(let n=0;n<400;n++)see(base(m,i));
const boxes=[[...count.values()]],spread=b=>{let best=[0,0];for(let k=0;k<3;k++){let lo=255,hi=0;for(const e of b){lo=Math.min(lo,e.c[k]);hi=Math.max(hi,e.c[k]);}const s=(hi-lo)*[2,3,1][k];if(s>best[0])best=[s,k];}return best;};
while(boxes.length<255){let at=-1,top=0,axis=0;boxes.forEach((b,i)=>{if(b.length<2)return;const [s,k]=spread(b),w=s*Math.sqrt(b.reduce((a,e)=>a+e.n,0));if(w>top){top=w;at=i;axis=k;}});if(at<0)break;
 const b=boxes[at].sort((x,y)=>x.c[axis]-y.c[axis]),half=b.reduce((a,e)=>a+e.n,0)/2;let n=0,cut=0;while(cut<b.length-1&&n<half)n+=b[cut++].n;boxes.splice(at,1,b.slice(0,cut||1),b.slice(cut||1));}
const palette=[[0,0,0],...boxes.map(b=>{const n=b.reduce((a,e)=>a+e.n,0);return [0,1,2].map(k=>Math.round(b.reduce((a,e)=>a+e.c[k]*e.n,0)/n));})];
const memo=new Map(),nearest=c=>{const k=key(c);let v=memo.get(k);if(v===undefined){let e=1e9;for(let i=1;i<palette.length;i++){const p=palette[i],d=2*(p[0]-c[0])**2+4*(p[1]-c[1])**2+3*(p[2]-c[2])**2;if(d<e){e=d;v=i;}}memo.set(k,v);}return v;};
/* ---- Game ROM and where each picture is */
const parts=[],at={};let size=0;for(const [name,img] of Object.entries(pictures)){at[name]={at:0x200000+size,w:img.W,h:img.H};const b=Uint8Array.from(img.p,c=>c?nearest(c):0);parts.push(b);size+=b.length+1&~1;if(b.length&1)parts.push(new Uint8Array(1));}
if(size>1<<20)throw new Error('Game ROM is full: '+size);
const rom=Buffer.concat(parts.map(p=>Buffer.from(p)));
/* ---- tables for the game */
const ball12=(()=>{const g=(1+Math.sqrt(5))/2,l=Math.hypot(1,g),o=[];for(const s of [-1,1])for(const t of [-g,g])o.push([0,s,t],[s,t,0],[t,0,s]);return o.map(v=>v.map(c=>Math.round(c/l*127)));})();
const freq=n=>16.3516*2**((n-1)/12),RATES=[6000,8000,11000,16000];
const sprite=placed.map(([x,y,w,h])=>[x,y,w,h,2]);   /* 2: A_SHEET */
let h='extern u8 bss_from,bss_to;\nenum{A_MODELS=1,A_SHEET,A_FONT,A_YELLOW,A_BACK,A_TOWN,A_LOGO,A_EYE,A_KEEPER,A_SCALES};\n#define A_COLUMNS 32\n#define SHEETS 0\n';
h+=`#define MAT_FLAT ${D.FLAT}\n${D.NAMES.map((n,i)=>`#define ROW_${n.toUpperCase()} ${i}\n`).join('')}enum{${A.SPRITES.map(s=>s.name==='SHIELD'?'SHIELD_':s.name).join(',')}};struct sprite{u16 x,y,w,h;u8 sheet;};static const struct sprite sprites[]={${sprite.map(s=>`{${s}}`).join(',')}};\n`;
h+=`enum{${D.parts.map(p=>p[0]).join(',')}};\nenum{${D.KEEPER.map(p=>p[0]).join(',')}};\n`+arr2('u16','keeper_parts',2,D.KEEPER.map(p=>[p[1],p[2]]))+arr2('u16','parts',2,D.parts.map(p=>[p[1],p[2]]))+arr2('u8','materials_',6,D.materials)+arr2('u8','dress_',5,D.DRESS)+arr2('s8','ball12',3,ball12)+arr('u8','rock_tex',A.rockTex(1))+arr('u8','ground_',A.ground)+arr('u8','roof_',A.roof)+arr('u8','plate_',A.plate(1));
h+=`enum{${Snd.map(v=>v.n.toUpperCase()).join(',')}};\nenum{${Songs.map(s=>'SONG_'+s.name)}};\n`+Songs.map((s,i)=>arr('u8','song'+i,DEMO.includes(s.name)?s.steps.flat():[0,0,0,0])).join('')+`static const struct{const u8 *at;u16 size;}songs[]={${Songs.map((s,i)=>`{song${i},${DEMO.includes(s.name)?s.steps.length*4:4}}`)}};\n`;
h+=arr('s16','sine',table(1024,i=>Math.round(Math.sin(i/512*Math.PI)*16384)))+arr('u8','arc',table(65,i=>Math.round(Math.atan(i/64)/(2*Math.PI)*1024)));
h+='#define DEMO_ 1\nstruct sheet{u8 id,when;u16 w,h;u32 at;u16 from,size;};static const struct sheet sheets[1]={{0}};\n';
const voices=Snd.map(v=>{const d=[...v.data.slice(0,v.l)];while(d.length&3)d.push(0);return {d,size:v.l,rate:RATES[v.r]};});
h+=voices.map((v,i)=>arr('u8 __attribute__((aligned(4)))','voice'+i,v.d)).join('')+`struct voice{const u8 *at;u16 size,rate;};static const struct voice voices[]={${voices.map((v,i)=>`{voice${i},${v.size},${v.rate}}`).join(',')}};\n`+arr('u16','notes',[0,...table(107,i=>Math.min(65535,Math.max(0,Math.round(1789773/2/freq(i+1))-7)))]);
/* the pictures, the palette, the 16 colours of every scene as numbers of it, their mixtures, and the triangles of the models */
h+=`struct picture{u32 at;u16 w,h;};\n`+Object.entries(at).map(([n,p])=>`static const struct picture P_${n}={${p.at},${p.w},${p.h}};\n`).join('');
/* LightCLUT bank 1: every colour at sixteen brightnesses; two rows of the BlendCLUT: what is under a ray of light gets brighter */
const tint=(c,k,add)=>nearest(c.map((v,i)=>Math.min(255,Math.round(v*k+add[i]))));
h+=arr('u8','lit_',table(4096,i=>i&255?tint(palette[i&255]||[0,0,0],.45+(i>>8)/15*.75,[0,0,0]):0))+arr('u8','rays_',table(512,i=>tint(palette[i&255]||[0,0,0],1,i>>8?[14,34,40]:[8,20,26])));
h+=arr('u16','palette_',palette.map(c=>(c[0]>>3)<<11|(c[1]>>2)<<5|c[2]>>3));
const scene=n=>n?n-1:0;
h+=arr2('u8','inks',16,table(SCENES,s=>table(16,i=>nearest(base(scene(s),i)))));
h+=`static const u8 mixes[${SCENES}][16][16]={${table(SCENES,s=>'{'+table(16,a=>'{'+table(16,b=>nearest(base(scene(s),a).map((c,k)=>(c+base(scene(s),b)[k])>>1)))+'}')+'}')}};\n`;
/* the triangles stay as the packets they are (G3P MESH reads them); the material loses its low bits, the card adds the shade there */
const recs=blob=>{const o=[...blob];for(let i=0;i<o.length;i+=24)o[i+20]&=0xf8;return o;};
h+=arr('u8 __attribute__((aligned(4)))','mesh',recs(D.blob))+arr('u8 __attribute__((aligned(4)))','mesh1',recs(D.keepers[0]));
/* ---- the program */
const t=fs.mkdtempSync(os.tmpdir()+'/sx86sub87'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();
fs.writeFileSync(t+'/tables.h',h);
run('m68k-linux-gnu-as','-m68000','-o',t+'/s.o',here('start.s'));
run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-strict-aliasing','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-w','-Werror=implicit-function-declaration','-I',t,'-I',__dirname,'-c',here('sx86.c'),'-o',t+'/c.o');
run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-z','noexecstack','-T',here('l.ld'),'-o',t+'/e',t+'/s.o',t+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',t+'/e',t+'/b');
const code=fs.readFileSync(t+'/b'),end=parseInt(/(\w+) \w bss_to/.exec(run('m68k-linux-gnu-nm','-n',t+'/e'))[1],16);if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,run('m68k-linux-gnu-nm','-n',t+'/e'));fs.rmSync(t,{recursive:true});
if(end>0x7e000)throw new Error('the program ends at '+end.toString(16));
fs.mkdirSync(here('dist'),{recursive:true});fs.writeFileSync(here('dist/sub87.bin'),code);fs.writeFileSync(here('dist/sub87.rom'),rom);
console.log('program',code.length,'ends',end.toString(16),'rom',rom.length,'colours',palette.length);
