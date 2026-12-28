'use strict';
/* Builds SOUMRAK for the Atari 130XE as a program file. node build.cjs. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),G='../../a7800/soumrak/',{assemble}=require('../../m6502/MD-A65.js'),Art=require(G+'art.cjs'),M=require(G+'music.cjs'),{DAYS,sky}=require(G+'days.cjs');
const A=Art.all(),CLOCK=1773447;
/* --- landscape: 200 lines, five bands; every line has a page: 128 bytes and the first 48 once more */
/* the moon goes where the fewest clouds are */
const cover=x0=>{let n=0;for(let y=0;y<48;y++)for(let x=0;x<24;x++)if((y<32?A.cloudA.get(x0+x,y):A.cloudB.get(x0+x,y-32))&&A.moon.p[y*24+x])n++;return n;},MOON=Array.from({length:120},(_,i)=>90+i).reduce((a,b)=>cover(b)<cover(a)?b:a);
const cloud=Art.make(512,48,(x,y)=>{const c=y<32?A.cloudA.get(x,y):A.cloudB.get(x,y-32),mx=x-MOON,m=mx>=0&&mx<24?A.moon.p[y*24+mx]:0;return c||(m?m===1?2:3:0);});
const forest=Art.make(512,36,(x,y)=>A.forest.get(x,Math.floor((y+.5)*48/36)));
const ground=Art.make(256,44,(x,y)=>{const g=A.ground.get(x,y-4<0?-1:y-4);if(g)return g;return y<24?(A.meadow.get(x,y+44)===1&&(x+y)%3===0?1:2):0;});
const bands=[{m:cloud,h:48,bank:0,page:0},{m:A.peaks,h:44,bank:1,page:0},{m:forest,h:36,bank:2,page:0},{m:A.meadow,h:28,from:20,bank:2,page:36},{m:ground,h:44,bank:3,page:0}];
const banks=[0,1,2,3].map(()=>Buffer.alloc(16384)),lines=[];
bands.forEach((b,i)=>{for(let y=0;y<b.h;y++){const at=(b.page+y)*256;for(let c=0;c<176;c++){let v=0;for(let k=0;k<4;k++)v=v<<2|b.m.get((c&127)*4+k,y+(b.from||0));banks[b.bank][at+c]=v;}lines.push({band:i,hi:0x40+b.page+y});}});
/* --- display list: blank lines, a jump (to the title or right to the scene), 200 lines, the panel */
const DL=0x9000,dl=[0x70,0x01,0,0],SCENE=DL+dl.length;const edges=new Set([47,91,127,155,199]),dliAt=y=>edges.has(y)||edges.has(y+4)?0:edges.has(y+2)||edges.has(y+5)||(y&3)===3?0x80:0 /* a border needs two lines of preparation */;lines.forEach((l,y)=>dl.push(0x5e|dliAt(y),0,l.hi));const PANEL=dl.length;dl.push(0x20,0x42,0,0,0x41,DL&255,DL>>8);const TITLEDL=DL+dl.length;dl.push(0x47|0x80,0,0,0x01,(SCENE+51)&255,SCENE+51>>8);dl[2]=TITLEDL&255;dl[3]=TITLEDL>>8;
if(dl.length>1024)throw new Error('display list');
/* --- light: 64 rows, 40 colours of the sky and 5 x 3 of the bands */
const lerp=(a,b,k)=>{const l=(a&15)+(((b&15)-(a&15))*k+8>>4);return (k<8?a:b)&0xf0|l;},row=(d,s)=>[...s,...[0,1,2,3,4].flatMap(i=>d.c[i]),0,0,0,0,0,0,0,0,0],rows=[];
const skies=DAYS.map(d=>{const s=sky(d.s,160);return Array.from({length:40},(_,i)=>s[i===23?96:i*4+2]);}),full=DAYS.map((d,i)=>row(d,skies[i]));for(let p=0;p<4;p++)for(let k=0;k<16;k++)rows.push(...full[p].map((v,i)=>lerp(v,full[(p+1)%4][i],k)));
/* --- players: the fox 24 points wide and 28 lines high in three columns, others in one double-wide player */
const shrink=(m,w,h)=>Art.make(w,h,(x,y)=>m.p[Math.floor((y+.5)*m.h/h)*m.w+Math.floor((x+.5)*m.w/w)]),column=(m,x0,w=8)=>Array.from({length:m.h},(_,y)=>{let v=0;for(let x=0;x<8;x++)v=v<<1|(m.p[y*m.w+x0+Math.floor(x*w/8)]?1:0);return v;});
const eye=f=>{const m=shrink(f,24,28);for(let y=0;y<14;y++)for(let x=18;x<24;x++)if(m.p[y*24+x]===1&&m.p[y*24+x-1]>1&&m.p[y*24+x+1]>1)m.p[y*24+x]=0;return m;};
const foxes=A.fox.map(f=>{const m=eye(f);return [0,8,16].flatMap(x=>[0,0,0,0,0,0,...column(m,x),0,0,0,0,0,0]);});
const wide=(m,pad=0)=>{const q=Art.make(16,16,(x,y)=>x-pad>=0&&x-pad<m.w?m.p[y*m.w+x-pad]:0);return column(q,0,16);},enemies=[wide(A.hedgehog[0],2),wide(A.hedgehog[1],2),wide(A.bramble[0]),wide(A.bramble[0]),wide(A.crow[0]),wide(A.crow[2])];
/* --- music for POKEY, the same tune in the same pitch as on the 7800 */
const pair=n=>Math.round(CLOCK/2/M.hz(n))-7,one=n=>Math.max(1,Math.min(255,Math.round(CLOCK/56/M.hz(n))-1)),mel=[];
for(let b=0;b<16;b++){const r=new Array(16).fill(0);if(M.FLUTE[b].length)for(const [e,,n] of M.FLUTE[b])r[e*2]=pair(n);else M.CH[M.BARSEQ[b]][1].forEach((n,i)=>{r[i*4]=pair(n+12);});mel.push(...r);}
const bass=M.bass.map(n=>{if(n<0)return 0;while(M.hz(n)<125)n+=12;return one(n);}),beats=Array.from({length:256},(_,i)=>{const b=i>>4,e=i&15;if(e===0||e===(b&1?6:7))return 4;if(b>3&&(e===4||e===12))return 8;if(b>3&&(e&3)===2)return 12;return 0;});
const bytes=(n,v,per=24)=>{let s=n+':\n';for(let i=0;i<v.length;i+=per)s+='        .byte '+[...v].slice(i,i+per).join(',')+'\n';return s;},text=t=>{if(t.length!==40)throw new Error(t.length+' '+t);return [...t].map(c=>c.charCodeAt(0)-32);};
const start=[0,12,23,32,39,50],band=Array.from({length:50},(_,i)=>i===49?0:start.includes(i+1)?start.indexOf(i+1)*4:128),FOX=0xa000,ENEMY=0xa000+foxes.length*128,screenY=16;
let lms='lms:\n';let last=-1;lines.forEach((l,y)=>{if(l.band!==last){lms+='        lda off+'+l.band+'\n';last=l.band;}lms+='        sta '+(SCENE+y*3+1)+'\n';});lms+='        rts\n';
const tables=lms+bytes('band',band)+bytes('bankof',bands.flatMap(b=>[0x93|b.bank<<2,0,0,0]))+bytes('foxlo',foxes.map((_,i)=>i*128&255))+bytes('foxhi',foxes.map((_,i)=>FOX+i*128>>8))+bytes('enemylo',enemies.map((_,i)=>ENEMY+i*16&255))+bytes('enemyhi',enemies.map((_,i)=>ENEMY+i*16>>8))
 +bytes('enemyat',[0,2,4])+bytes('enemyc',[0x14,0x08,0x02])+bytes('extra',[6,0,15])+bytes('boxw',[14,15,14])+bytes('boxh',[8,8,4])+bytes('wavekind',[1,2,1,3,2,3,1,2])+bytes('wavey',[160,161,160,152,161,112,160,161].map(y=>y+screenY))+bytes('flyat',[214,204,194,184])+bytes('arcs',[116,122,122,116, 150,142,136,132, 110,118,126,134, 146,146,146,146].map(y=>y+screenY))
 +bytes('fxc',[0xa0,0xa0,0x80])+bytes('fxf',[60,18,40])+bytes('drumc',[0,0xc6,0xca,0xce, 0,0x84,0x88,0x8c, 0,0x00,0x82,0x85])+bytes('drumf',[0,120,90,60, 0,12,10,8, 0,1,1,1])
 +bytes('titletxt',text('PALBA = START                 REKORD 000'))+bytes('runtxt',text('SVETLUSKY 000    ZIVOTY ...   CESTA 0000'))+bytes('overtext',text('KONEC. SVETLUSKY 000          CESTA 0000'))+bytes('hud',new Array(40).fill(0))+bytes('logo',[...'     S O U M R A K      '].map(c=>c===' '?0:c.charCodeAt(0)-32|128))
 +'        .align 256\n'+bytes('mello',mel.map(v=>v&255),32)+bytes('melhi',mel.map(v=>v>>8),32)+bytes('arp',M.spark.map(n=>one(n-12)),32)+bytes('bassn',bass,32)+bytes('beats',beats,32);
const r=assemble(fs.readFileSync(__dirname+'/game.a65','utf8')+tables,{defines:{SCENE,TITLEDL}});if(r.origin+r.image.length>0x4000)throw new Error('kód končí na '+(r.origin+r.image.length).toString(16));
const hud=r.symbols.get('hud'),logo=r.symbols.get('logo');dl[PANEL+2]=hud&255;dl[PANEL+3]=hud>>8;dl[TITLEDL-DL+1]=logo&255;dl[TITLEDL-DL+2]=logo>>8;if((hud&0xf000)!==(hud+39&0xf000)||(logo&0xf000)!==(logo+23&0xf000))throw new Error('text přes hranici 4 KB');
const seg=(at,d)=>[Buffer.from([at&255,at>>8,at+d.length-1&255,at+d.length-1>>8]),Buffer.from(d)],out=[Buffer.from([255,255])],portb=v=>out.push(...seg(0x0600,[0xa9,v,0x8d,0x01,0xd3,0x60]),...seg(0x02e2,[0,6]));
banks.forEach((b,i)=>{portb(0xa3|i<<2);out.push(...seg(0x4000,b));});portb(0xb3);out.push(...seg(0x8000,rows),...seg(DL,dl),...seg(FOX,foxes.flatMap(f=>[...f,...new Array(8).fill(0)])),...seg(ENEMY,enemies.flat()),...seg(r.origin,r.image),...seg(0x02e0,[r.symbols.get('start')&255,r.symbols.get('start')>>8]));
const xex=Buffer.concat(out),z=zlib.gzipSync(xex,{level:9});fs.writeFileSync(path.join(__dirname,'../XE-Soumrak.js'),`/* soumrak/ and ../a7800/soumrak/, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDXESoumrak='${z.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDXESoumrak;\n`);
console.log('program',xex.length,'packed',z.length,'code ends',(r.origin+r.image.length).toString(16),'display list',dl.length);
