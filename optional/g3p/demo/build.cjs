'use strict';
/* Builds the demo G3P ULTRA for the C64, the Atari XE and the ZX Spectrum. node build.cjs. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),A=require('./art.cjs'),{G3P}=require('../G3P-Core.js'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const FONT=(()=>{const rom=fs.readFileSync(path.join(__dirname,'../../../zx/roms/zx48.rom'));return rom.subarray(0x3d00,0x4000);})(); // letters of OpenSE BASIC
const w=v=>[v&255,v>>8&255],packet=(op,...d)=>[op,d.length,...d],bytes=(n,v)=>{let s=n+':\n';for(let i=0;i<v.length;i+=24)s+='        .byte '+[...v].slice(i,i+24).map(x=>{if(!Number.isInteger(x)||x<-128||x>255)throw new Error(n+' '+x);return x&255;}).join(',')+'\n';return s;};
const table=(n,f)=>Array.from({length:n},(_,i)=>f(i)),clamp=(v,a,b)=>Math.max(a,Math.min(b,Math.round(v)));
/* --- pictures and materials as one block of commands; vm: lines of the canvas for a logical line, ink(name): colours of a host */
const CAPTIONS=A.NAMES.map(n=>A.text(FONT,n)),FLOOR=A.make(32,28,(x,y)=>y<1?3:(y%7===0||(x+(y>>2)*8&31)<1)?1:0);
const PICTURES=[['mountains',A.mountains],['trees',A.trees],['tree',A.tree],['car',A.car],['cloud',A.cloud],['ground',A.ground],['balloon',A.balloon],['fps',A.text(FONT,'00 FPS')],...CAPTIONS.map((c,i)=>['caption'+i,c]),['roadtree',A.recolour(A.tree,{2:1})],['floor',FLOOR],['stars',A.stars]];
const MATERIALS=[null,[0,1],[0,2],[0,3],[1,1,0,1],[1,2,1,1],[1,3,2,1],[5,2,0,8],[5,1,0,8],[4,3,1,16],[4,2,0,16],null,null,[2,0,3,1,77],[2,0,1,2,5],[1,1,0,4]];
function blob(vm,ink=()=>null,key=A.T){
 const out=[];MATERIALS.forEach((m,id)=>{if(!m)return;const map=ink('material'+id)||[0,1,2,3];out.push(...packet(2,id,m[0],map[m[1]],map[m[2]||0],m[3]||1,m[4]||0));});
 PICTURES.forEach(([name,p],id)=>{if(!p)return;const map=ink(name)||[0,1,2,3],data=[];for(let y=0;y<p.h*vm;y++)for(let x=0;x<p.w;x+=2){const c=i=>{const v=p.p[Math.floor(y/vm)*p.w+i];return v===A.T?key:map[v];};data.push(c(x)<<4|c(x+1));}
  out.push(...packet(7,id,...w(p.w),...w(p.h*vm)));for(let i=0;i<data.length;i+=128)out.push(...packet(8,id,...w(i),...data.slice(i,i+128)));});return out;
}
/* --- numbers for the scenes */
const sin=(i,n)=>Math.sin(i/n*2*Math.PI),SIN=table(256,i=>Math.round(127*sin(i,256))),HK=110,S=42,LOG=d=>clamp(S*(Math.log2(Math.max(d,1e-3))+1.3),0,240);
/* bodies of the last scene for the 3D commands: a ring of twelve pieces and a gem; corners go round so that the side turned to us is seen */
const FOCAL=o=>Math.round(o.W*.86),SEGMENTS=12,AROUND=7;
const triangle=(a,b,c,n,m)=>{const u=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]),x=[u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];if(x[0]*n[0]+x[1]*n[1]+x[2]*n[2]>0)[b,c]=[c,b];const l=Math.hypot(...n);return packet(0x28,...[a,b,c].flatMap(p=>p.flatMap(v=>w(Math.round(v*256)&65535))),m,...n.map(v=>Math.round(v/l*127)&255));};
const RING=table(SEGMENTS,k=>{const at=(i,j)=>{const a=i/SEGMENTS*2*Math.PI,b=j/AROUND*2*Math.PI,q=1.55+.62*Math.cos(b);return [q*Math.cos(a),q*Math.sin(a),.62*Math.sin(b)];},o=[];for(let j=0;j<AROUND;j++){const a=(k+.5)/SEGMENTS*2*Math.PI,b=(j+.5)/AROUND*2*Math.PI,n=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)],[p,q,x,y]=[at(k,j),at(k+1,j),at(k+1,j+1),at(k,j+1)];o.push(...triangle(p,q,x,n,64),...triangle(p,x,y,n,64));}return o;});
const GEM=(()=>{const g=(1+Math.sqrt(5))/2,V=[];for(const a of [-1,1])for(const b of [-g,g])V.push([0,a,b],[a,b,0],[b,0,a]);const near=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))<2.1,o=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(near(V[i],V[j])&&near(V[j],V[k])&&near(V[i],V[k])){const p=[V[i],V[j],V[k]].map(v=>v.map(x=>x*.36));o.push(...triangle(...p,p[0].map((x,q)=>x+p[1][q]+p[2][q]),72));}return o;})();
const asset=(id,d)=>{const o=packet(7,id,...w(d.length*2),...w(1));for(let i=0;i<d.length;i+=240)o.push(...packet(8,id,...w(i),...d.slice(i,i+240)));return o;},ramp=(at,list)=>list.flatMap(([a,b],i)=>packet(2,at+i,a===b?0:1,a,b,1,0)),bodies=(ring,gem)=>[...ramp(64,ring),...ramp(72,gem),...asset(40,RING.flat()),...asset(41,GEM)];
const PIECES=table(SEGMENTS,k=>[Math.round(120*Math.cos((k+.5)/SEGMENTS*2*Math.PI)),Math.round(120*Math.sin((k+.5)/SEGMENTS*2*Math.PI))]);
function numbers({W,HL,CW,HORIZON,R}){
 const ROWS=HL-HORIZON,k=50/ROWS,scale=W/160,C=W/CW,fan=table(C,i=>Math.round(Math.atan((i+.5-C/2)/(C/2)*Math.tan(Math.PI/6))/(2*Math.PI)*1024)),route=A.route(),hk=HK*HL/100,h=table(256,i=>clamp(hk/2**((i-9)/S-1.3),3,255));
 return {ROWS,C,route,fan,h,depth:table(ROWS,i=>clamp(250/((i+1)*k),0,255)),bend:table(ROWS,i=>clamp(((ROWS-i)/ROWS)**2*118*scale,0,255)),wide:table(ROWS,i=>clamp((2+i*k*1.25)*scale,1,80)),kerb:table(ROWS,i=>clamp((2+i*k*1.25)*scale,1,80)+1+(i*scale>>3)),dash:table(ROWS,i=>i*scale>>5),
  rowof:table(256,z=>clamp(250/Math.max(z,5)/k-1,0,ROWS-1)),treew:table(ROWS,i=>clamp((i+1)*k*.95*scale+2,2,60)),treeh:table(ROWS,i=>clamp((i+1)*k*1.25*scale+2,2,80)),invl:table(256,i=>clamp(256/Math.sin((i+.5)*Math.PI/512),256,65535)),sin8:table(256,i=>clamp(256*Math.sin((i+.5)*Math.PI/512),0,255)),move:table(256,i=>Math.round(16*Math.sin(i/255*Math.PI/2))),
  log1:table(256,i=>LOG(i/256)),log2:table(256,i=>LOG(i/64)),log3:table(256,i=>LOG(i/16)),logcos:fan.map(a=>Math.round(9+S*Math.log2(Math.cos(a/1024*2*Math.PI)))),
  map:[...A.MAP.join('')].map(Number)};
}
const DARK=[[0,1],[1,1],[1,1],[1,2],[2,2],[2,3],[2,3],[3,3]],BRIGHT=[[1,1],[1,2],[1,2],[2,2],[2,2],[2,3],[3,3],[3,3]],GLYPHS=[...'0123456789'].map(d=>A.text(FONT,d));
/* --- 6502 */
function expand(source,vm){
 let zp=0x80;return source.split('\n').map(l=>{let m;if((m=/^\s+zp (\w+) (\d+)/.exec(l))){const s=m[1]+' = '+zp;zp+=+m[2];if(zp>256)throw new Error('zp');return s;}if(/^\s+times\b/.test(l))return vm===2?'        asl':'';
  if((m=/^(\S+:)?\s+put ([^;]+)/.exec(l))){const items=m[2].trim().split('|'),at=items.indexOf('a');return (m[1]?m[1]+'\n':'')+(at>0?'        sta keep\n':'')+items.map((i,n)=>(i==='a'?(n?'        lda keep\n':''):n&&items[n-1]===i&&i[0]==='#'?'':'        lda '+i+'\n')+'        sta DATA').join('\n');}return l;}).join('\n');
}
function tables6502(o,vm){
 const n=numbers(o),b=[...blob(vm),...bodies(DARK,BRIGHT)],lohi=(name,v)=>bytes(name+'l',v.map(x=>x&255))+bytes(name+'h',v.map(x=>x>>8&255)),y=v=>v*vm;let s='        .align 256\n';
 const sq=table(512,i=>i*i>>2),nq=table(512,i=>(i-255)**2>>2);s+=bytes('sql',sq.map(v=>v&255))+bytes('sqh',sq.map(v=>v>>8))+bytes('nql',nq.map(v=>v&255))+bytes('nqh',nq.map(v=>v>>8))+bytes('map',n.map)+bytes('sine',SIN);
 s+=lohi('inv',n.invl)+['sin8','move','log1','log2','log3','rowof'].map(k=>bytes(k,n[k])).join('')+bytes('expo',n.h);
 const top=table(256,h=>y((o.HL>>1)-(h>>1))),bot=table(256,h=>y((o.HL>>1)+h-(h>>1)));s+=bytes('topl',top.map(v=>v&255))+bytes('toph',top.map(v=>v>>8&255))+bytes('botl',bot.map(v=>v&255))+bytes('both',bot.map(v=>v>>8&255))+lohi('dv',table(256,h=>h?clamp(16384/(h*vm),0,65535):0));
 s+=['depth','bend','wide','kerb','dash','treew','logcos'].map(k=>bytes(k,n[k])).join('')+bytes('treeh',n.treeh.map(y))+bytes('wide2',n.wide.map(v=>v*2))+bytes('kerb2',n.kerb.map(v=>v*2))+bytes('dash2',n.dash.map(v=>v*2+1))+bytes('rowy',table(n.ROWS,i=>y(o.HORIZON+i)));
 s+=bytes('fanl',n.fan.map(v=>v&255))+bytes('fanh',n.fan.map(v=>v>>8&3))+bytes('colx',table(n.C,i=>i*o.CW))+bytes('wallmat',[7,8,7,8,9,10])+bytes('piecex',PIECES.map(p=>p[0]))+bytes('piecey',PIECES.map(p=>p[1]))+bytes('piecel',PIECES.map((_,i)=>i*RING[0].length&255))+bytes('pieceh',PIECES.map((_,i)=>i*RING[0].length>>8))+bytes('umask',table(256,i=>[63,62,60,56][Math.min(i,3)]))+bytes('script',[...n.route.script,0]);
 for(let k=0;k<4;k++)s+=bytes('glyph'+k,GLYPHS.flatMap(g=>table(8,r=>g.p[r*8+k*2]<<4|g.p[r*8+k*2+1])));s+=bytes('melody',A.MELODY)+bytes('bass',A.BASS)+bytes('blob',b)+'blobend:\n';
 const bss=[['keep',1],['m0',3],['m1',3],['m2',3],['px0',1],['py0',1],['px1',1],['py1',1],['mid',80],['steer',1]];s+='bss = *\n';let at=0;for(const [k,l] of bss){s+=k+' = bss+'+at+'\n';at+=l;}
 return {source:s,defines:{W:o.W,HL:o.HL,VM:vm,FOCAL:FOCAL(o),GEM:GEM.length,PIECE:RING[0].length,CW:o.CW,COLUMNS:n.C,HORIZON:o.HORIZON,ROWS:n.ROWS,STARTX:n.route.start[0],STARTY:n.route.start[1]},bss:at,blob:b};
}
/* colours 1, 2, 3 of every row of cells, by numbers of the C64 */
const span=(...a)=>a.flatMap(([n,c])=>Array.from({length:n},()=>c));
const ROWS64=[
 span([1,[6,2,1]],[2,[6,2,7]],[2,[14,2,15]],[2,[14,12,1]],[2,[3,11,1]],[2,[3,11,15]],[2,[3,5,15]],[5,[13,5,11]],[1,[5,13,15]],[3,[9,8,7]],[3,[9,2,7]]),
 span([1,[6,4,1]],[2,[4,11,15]],[2,[4,11,1]],[2,[10,12,1]],[2,[8,11,15]],[2,[7,9,15]],[2,[5,2,15]],[12,[5,2,1]]),
 span([1,[9,8,15]],[7,[9,8,7]],[2,[9,2,8]],[5,[11,9,2]],[2,[9,2,8]],[8,[9,8,7]]),
 span([1,[6,14,7]],[24,[6,14,1]])];
ROWS64.forEach((r,i)=>{if(r.length!==25)throw new Error('palette '+i+' '+r.length);});
const pack=(name,b)=>`(typeof window!=='undefined'?window:globalThis).${name}='${zlib.gzipSync(Buffer.from(b),{level:9}).toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.${name};\n`,write=(f,name,b)=>{fs.writeFileSync(path.join(__dirname,'..',f),'/* G3P ULTRA, optional/g3p/demo, GPL-3.0-only */\n'+pack(name,b));console.log(f,b.length);};
const A65=require('../../m6502/MD-A65.js'),TURN={bne:'beq',beq:'bne',bcc:'bcs',bcs:'bcc',bmi:'bpl',bpl:'bmi',bvc:'bvs',bvs:'bvc'};
function assemble(source,o){ // a branch too far becomes a jump behind the opposite branch
 const lines=source.split('\n');for(;;){try{return A65.assemble(lines.join('\n'),o);}catch(e){const m=/moc daleko/.test(e.message)&&/^(\S+:)?\s+(b\w\w)\s+(\S+)/.exec(lines[e.line-1]);if(!m)throw new Error(e.message+': '+lines[e.line-1]);lines[e.line-1]=(m[1]||'')+' '+TURN[m[2]]+' *+5';lines.splice(e.line,0,' jmp '+m[3]);}}
}
function c64(){
 const o={W:160,HL:100,CW:4,HORIZON:44,R:21},t=tables6502(o,1),freq=table(64,i=>i?clamp(A.hz(i)*16777216/985248,0,65535):0);
 const src=expand(read('c64.a65')+read('scenes.a65'),1)+t.source+'';const pal=ROWS64.map((r,i)=>bytes('pal'+i,r.flatMap(c=>[c[0]<<4|c[1],c[2]]))).join('')+bytes('freqlo',freq.map(v=>v&255))+bytes('freqhi',freq.map(v=>v>>8));
 const r=assemble(src.replace('bss = *\n',pal+'bss = *\n'),{defines:t.defines});if(r.origin+r.image.length+t.bss>0xd000)throw new Error('C64: moc dlouhé '+(r.origin+r.image.length).toString(16));write('G3P-Demo-C64.js','MDG3PDemoC64',[1,8,...r.image]);return r;
}
/* --- Z80: colours of the Spectrum for the pictures, own materials; 16 to 22 are the ramp of light */
const INK={mountains:[0,0,1,7],trees:[0,0,4,0],tree:[0,0,12,14],car:[0,0,10,15],cloud:[0,0,0,15],ground:[0,6,4,14],balloon:[0,0,10,14],roadtree:[0,12,12,14],floor:[0,1,0,13],stars:[0,0,13,15],fps:[0,0,0,15]};
const ZXMAT=[null,[0,12],[0,10],[0,15],[0,4],null,null,[5,2,0,8],[5,10,0,8],[4,6,0,16],[4,14,0,16],null,null,null,[2,0,1,2,5],[1,1,0,4],[1,1,0,1],[0,1],[1,1,5,1],[0,5],[1,5,7,1],[0,7],[0,15]];
function expandZ80(source){
 return source.split('\n').map(l=>{const m=/^(\S+:)?\s+put ([^;]+)/.exec(l);if(!m)return l;let held=null;return (m[1]?m[1]+'\n':'')+m[2].trim().split('|').map((i,n)=>{let s='';if(i==='a'){if(n)throw new Error(l);held=null;}else if(i[0]==='#'){if(i!==held)s=i==='#0'?'        xor a\n':'        ld a,0+'+i.slice(1)+'\n';held=i;}else{s='        ld a,'+i+'\n';held=null;}return s+'        out ($7f),a';}).join('\n');}).join('\n');
}
function assembleZ80(source,o){ // jr too far becomes jp
 const Z=require('../../m6502/MD-AZ80.js'),lines=source.split('\n');for(;;){try{return Z.assemble(lines.join('\n'),o);}catch(e){const l=lines[e.line-1]||'';if(!/moc daleko/.test(e.message)||!/\bjr\b/.test(l))throw new Error(e.message+': '+l);lines[e.line-1]=l.replace(/\bjr\b/,'jp');}}
}
function zx(){
 const o={W:128,HL:96,CW:4,HORIZON:42,R:17},n=numbers(o),b=[];for(const [id,m] of ZXMAT.entries())if(m)b.push(...packet(2,id,m[0],m[1],m[2]||0,m[3]||1,m[4]||0));b.push(...blob(1,k=>k.startsWith('caption')?INK.fps:INK[k],8).slice(MATERIALS.filter(Boolean).length*8),...bodies([[0,1],[1,1],[1,5],[5,5],[5,5],[5,7],[7,7],[7,15]],[[2,2],[2,6],[6,6],[6,6],[6,14],[14,14],[14,15],[15,15]]));
 const B=(k,v)=>bytes(k,v).replaceAll('.byte','db'),words=(k,v)=>k+':\n        dw '+v.join(',')+'\n',page=(k,v)=>'        .align 256\n'+B(k,v),sq=table(512,i=>i*i>>2),h=table(256,i=>i),top=h.map(v=>(o.HL>>1)-(v>>1)),bot=h.map(v=>(o.HL>>1)+v-(v>>1)),dv=h.map(v=>v?clamp(16384/v,0,65535):0);
 const lo=v=>v.map(x=>x&255),hi=v=>v.map(x=>x>>8&255);
 let s=page('sq',[...lo(sq),...hi(sq)])+page('sine',SIN)+page('map',n.map)+page('invl',[...lo(n.invl),...hi(n.invl)])+['sin8','move','log1','log2','log3','rowof'].map(k=>page(k,n[k])).join('')+page('expo',n.h)+page('topl',[...lo(top),...hi(top),...lo(bot),...hi(bot),...lo(dv),...hi(dv)]);
 s+=B('logcos',n.logcos)+B('pieces',PIECES.flatMap((p,i)=>[p[0]&255,p[1]&255,i*RING[0].length&255,i*RING[0].length>>8]))+B('wallmat',[7,8,7,8,9,10])+B('umask',table(16,i=>[63,62,60,56][Math.min(i,3)]));
 s+=words('fan',n.fan)+B('script',[...n.route.script,0])+B('depth',n.depth)+B('rows',table(n.ROWS,i=>[n.bend[i],n.wide[i],n.kerb[i],n.dash[i],o.HORIZON+i,n.depth[i],n.treew[i],n.treeh[i]]).flat())+B('glyphs',GLYPHS.flatMap(g=>table(32,i=>(g.p[i*2]?15:0)<<4|(g.p[i*2+1]?15:0))));
 s+=words('periods',table(64,i=>i?clamp(1773400/16/A.hz(i),1,4095):0))+B('melody',A.MELODY)+B('bass',A.BASS)+B('blob',b)+'blobend:\n';
 const v=[['tick',2],['pend',1],['scene',1],['timer',2],['last',1],['dt',1],['frames',1],['second',1],['joy',1],['fired',1],['ma',1],['mb',1],['t2',2],['t3',1],['t4',1],['t5',1],['pos',1],['cx',1],['steer',1],['ang',2],['px',2],['py',2],['stx',1],['sty',1],['sx',1],['sy',1],['sdx',2],['dist',2],['tile',1],['col',1],['steps',2],['auto',1],['order',2],['what',1],['ox',1],['oy',1],['area',2],['light',1],['m0',3],['m1',3],['m2',3],['vols',3],['beat',1],['step',1],['mid',64]];
 s+='        .align 256\nvars = *\n';let at=0;for(const [k,l] of v){s+=k+' = vars+'+at+'\n';at+=l;}if(at>256)throw new Error('ZX proměnné '+at);
 const r=assembleZ80(expandZ80(read('scenes.z80'))+'\n'+s,{defines:{FOCAL:FOCAL(o),GEM:GEM.length,PIECE:RING[0].length,HL:o.HL,HORIZON:o.HORIZON,ROWS:n.ROWS,COLUMNS:n.C,STARTX:n.route.start[0],STARTY:n.route.start[1],VARS:at}}),end=r.symbols.get('vars')+at;if(end>0xfc00)throw new Error('ZX: moc dlouhé '+end.toString(16));
 for(const k of ['logcos','wallmat','umask'])if((r.symbols.get(k)&255)>220)throw new Error('ZX: '+k+' přes hranici stránky');
 const {makeTape}=require('../../studio/ZX-Machine.js');write('G3P-Demo-ZX.js','MDG3PDemoZX',makeTape('G3P ULTRA',r.origin,r.image,r.symbols.get('start')));return r;
}
/* --- Atari: 24 rows of three colours, changed by an interrupt every eight lines */
const rowsXE=f=>Array.from({length:24},(_,r)=>f(r)),mix=(list,r)=>{for(const [to,c] of list)if(r<=to)return c;return list[list.length-1][1];};
const FOG=r=>Math.abs(r-11.5)-.5|0,ROWSXE=[
 rowsXE(r=>[r<18?0x80+2*Math.min(7,1+(r>>1)):r===18?0xc4:0x22+2*(r&1),r<9?mix([[4,0x34],[8,0x06]],r):r<13?0x74-((r-9)&2):r<19?0xc4+(r>16?2:0):0x34,r<3?0x0e:r<12?0x0c:r<19?0xcc:0x18]),
 rowsXE(r=>[r<11?[0x52,0x52,0x54,0x44,0x46,0x36,0x38,0x28,0x2a,0x1c,0x1e][r]:0xb2+2*Math.min(3,(r-11)>>2),r<11?0x62+(r>8?0:2):0x36,r<11?0x0c:0x0e]),
 rowsXE(r=>[0x20|2+(FOG(r)>>2)*2,0x20|2+2*Math.min(4,FOG(r)>>1),0x10|4+2*Math.min(4,(FOG(r)+1)>>1)]),
 rowsXE(r=>[r<17?0x82:0x72+2*Math.min(3,r-17>>1),0x88,0x9e])];
function xe(){
 const o={W:160,HL:96,CW:4,HORIZON:44,R:20},t=tables6502(o,2),one=n=>n?clamp(1773447/56/A.hz(n)-1,1,255):0;
 const dl=[0x70,0x70,0x70];for(let y=0;y<192;y++){const q=y%8===7&&y<191?0x80:0;if(y===0||y===100)dl.push(0x4e|q,0,y?0xb0:0xa0);else dl.push(0x0e|q);}
 const extra=ROWSXE.map((r,i)=>bytes('pal'+i,[0,1,2].flatMap(k=>r.map(c=>c[k])))).join('')+bytes('mel',A.MELODY.map(n=>one(n)))+bytes('bas',A.BASS.map(n=>one(n+12)))+'        .align 1024\n'+bytes('dlist',dl)+'        .byte $41\n        .word dlist\n';
 const r=assemble(expand(read('xe.a65')+read('scenes.a65'),2)+t.source.replace('bss = *\n',extra+'bss = *\n'),{defines:t.defines}),end=r.origin+r.image.length+t.bss;if(end>0xa000)throw new Error('XE: moc dlouhé '+end.toString(16));
 const last=r.origin+r.image.length-1;write('G3P-Demo-XE.js','MDG3PDemoXE',[255,255,...w(r.origin),...w(last),...r.image,...w(0x2e0),...w(0x2e1),...w(r.symbols.get('start'))]);return r;
}
const api={c64,zx,xe,numbers,blob,expand,tables6502};
if(require.main===module){c64();for(const f of ['xe','zx'])if(api[f])api[f]();}else module.exports=api;
