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
function blob(vm,ink=()=>null){
 const out=[];MATERIALS.forEach((m,id)=>{if(!m)return;const map=ink('material'+id)||[0,1,2,3];out.push(...packet(2,id,m[0],map[m[1]],map[m[2]||0],m[3]||1,m[4]||0));});
 PICTURES.forEach(([name,p],id)=>{if(!p)return;const map=ink(name)||[0,1,2,3],data=[];for(let y=0;y<p.h*vm;y++)for(let x=0;x<p.w;x+=2){const c=i=>{const v=p.p[Math.floor(y/vm)*p.w+i];return v===A.T?A.T:map[v];};data.push(c(x)<<4|c(x+1));}
  out.push(...packet(7,id,...w(p.w),...w(p.h*vm)));for(let i=0;i<data.length;i+=128)out.push(...packet(8,id,...w(i),...data.slice(i,i+128)));});return out;
}
/* --- numbers for the scenes */
const sin=(i,n)=>Math.sin(i/n*2*Math.PI),SIN=table(256,i=>Math.round(127*sin(i,256))),HK=110,S=42,LOG=d=>clamp(S*(Math.log2(Math.max(d,1e-3))+1.3),0,240);
const FACES=()=>{ // corners in the order that is positive when the side is turned to us
 const cube=[],octa=[],axis=[[1,0,0],[0,1,0],[0,0,1]],cross=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]);return [u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];},dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),V=i=>[i&1?1:-1,i&2?1:-1,i&4?1:-1];
 for(const k of [0,1,2])for(const sgn of [1,-1]){const n=axis[k].map(v=>v*sgn),[a,b]=[0,1,2].filter(i=>i!==k),c=(p,q)=>(sgn>0?1<<k:0)|(p?1<<a:0)|(q?1<<b:0);let f=[c(0,0),c(1,0),c(1,1),c(0,1)];if(dot(cross(V(f[0]),V(f[1]),V(f[2])),n)>0)f=f.reverse();cube.push(...f);}
 const O=i=>axis[i%3].map(v=>i<3?v:-v);for(let m=0;m<8;m++){let f=[0,1,2].map(k=>m>>k&1?k+3:k);const n=f.map(O).reduce((a,b)=>a.map((v,i)=>v+b[i]));if(dot(cross(...f.map(O)),n)>0)f=f.reverse();octa.push(...f);}return {cube,octa};};
function numbers({W,HL,CW,HORIZON,R}){
 const ROWS=HL-HORIZON,k=50/ROWS,scale=W/160,C=W/CW,fan=table(C,i=>Math.round(Math.atan((i+.5-C/2)/(C/2)*Math.tan(Math.PI/6))/(2*Math.PI)*1024)),route=A.route(),hk=HK*HL/100,h=table(256,i=>clamp(hk/2**((i-9)/S-1.3),3,255)),f=FACES();
 return {ROWS,C,route,fan,h,f,depth:table(ROWS,i=>clamp(250/((i+1)*k),0,255)),bend:table(ROWS,i=>clamp(((ROWS-i)/ROWS)**2*118*scale,0,255)),wide:table(ROWS,i=>clamp((2+i*k*1.25)*scale,1,80)),kerb:table(ROWS,i=>clamp((2+i*k*1.25)*scale,1,80)+1+(i*scale>>3)),dash:table(ROWS,i=>i*scale>>5),
  rowof:table(256,z=>clamp(250/Math.max(z,5)/k-1,0,ROWS-1)),treew:table(ROWS,i=>clamp((i+1)*k*.95*scale+2,2,60)),treeh:table(ROWS,i=>clamp((i+1)*k*1.25*scale+2,2,80)),invl:table(256,i=>clamp(256/Math.sin((i+.5)*Math.PI/512),256,65535)),sin8:table(256,i=>clamp(256*Math.sin((i+.5)*Math.PI/512),0,255)),move:table(256,i=>Math.round(16*Math.sin(i/255*Math.PI/2))),
  log1:table(256,i=>LOG(i/256)),log2:table(256,i=>LOG(i/64)),log3:table(256,i=>LOG(i/16)),logcos:fan.map(a=>Math.round(9+S*Math.log2(Math.cos(a/1024*2*Math.PI)))),persp:table(128,i=>clamp(128*150/(150+i-64),0,255)),cosr:table(256,i=>Math.round(R*sin(i+64,256))),sinr:table(256,i=>Math.round(R*sin(i,256))),
  map:[...A.MAP.join('')].map(Number)};
}
const SHADE=[4,4,4,1,1,5,5,2,2,6,6,3],SMALL=[5,5,2,2,6,6,3,3],GLYPHS=[...'0123456789'].map(d=>A.text(FONT,d));
/* --- 6502 */
function expand(source,vm){
 let zp=0x80;return source.split('\n').map(l=>{let m;if((m=/^\s+zp (\w+) (\d+)/.exec(l))){const s=m[1]+' = '+zp;zp+=+m[2];if(zp>256)throw new Error('zp');return s;}if(/^\s+times\b/.test(l))return vm===2?'        asl':'';
  if((m=/^(\S+:)?\s+put ([^;]+)/.exec(l))){const items=m[2].trim().split('|'),at=items.indexOf('a');return (m[1]?m[1]+'\n':'')+(at>0?'        sta keep\n':'')+items.map((i,n)=>(i==='a'?(n?'        lda keep\n':''):n&&items[n-1]===i&&i[0]==='#'?'':'        lda '+i+'\n')+'        sta DATA').join('\n');}return l;}).join('\n');
}
function tables6502(o,vm){
 const n=numbers(o),b=blob(vm),lohi=(name,v)=>bytes(name+'l',v.map(x=>x&255))+bytes(name+'h',v.map(x=>x>>8&255)),y=v=>v*vm;let s='        .align 256\n';
 const sq=table(512,i=>i*i>>2),nq=table(512,i=>(i-255)**2>>2);s+=bytes('sql',sq.map(v=>v&255))+bytes('sqh',sq.map(v=>v>>8))+bytes('nql',nq.map(v=>v&255))+bytes('nqh',nq.map(v=>v>>8))+bytes('map',n.map)+bytes('sine',SIN);
 s+=lohi('inv',n.invl)+['sin8','move','log1','log2','log3','rowof','cosr','sinr'].map(k=>bytes(k,n[k])).join('')+bytes('expo',n.h);
 const top=table(256,h=>y((o.HL>>1)-(h>>1))),bot=table(256,h=>y((o.HL>>1)+h-(h>>1)));s+=bytes('topl',top.map(v=>v&255))+bytes('toph',top.map(v=>v>>8&255))+bytes('botl',bot.map(v=>v&255))+bytes('both',bot.map(v=>v>>8&255))+lohi('dv',table(256,h=>h?clamp(16384/(h*vm),0,65535):0));
 s+=['depth','bend','wide','kerb','dash','treew','logcos','persp'].map(k=>bytes(k,n[k])).join('')+bytes('treeh',n.treeh.map(y))+bytes('wide2',n.wide.map(v=>v*2))+bytes('kerb2',n.kerb.map(v=>v*2))+bytes('dash2',n.dash.map(v=>v*2+1))+bytes('rowy',table(n.ROWS,i=>y(o.HORIZON+i)));
 s+=bytes('fanl',n.fan.map(v=>v&255))+bytes('fanh',n.fan.map(v=>v>>8&3))+bytes('colx',table(n.C,i=>i*o.CW))+bytes('wallmat',[7,8,7,8,9,10])+bytes('shade',[...SHADE,...SMALL])+bytes('cubef',[...n.f.cube,255])+bytes('octaf',[...n.f.octa,255])+bytes('umask',table(256,i=>[63,62,60,56][Math.min(i,3)]))+bytes('script',[...n.route.script,0]);
 for(let k=0;k<4;k++)s+=bytes('glyph'+k,GLYPHS.flatMap(g=>table(8,r=>g.p[r*8+k*2]<<4|g.p[r*8+k*2+1])));s+=bytes('melody',A.MELODY)+bytes('bass',A.BASS)+bytes('blob',b)+'blobend:\n';
 const bss=[['keep',1],['vx',8],['vy',8],['vz',8],['qx',8],['qy',8],['m0',3],['m1',3],['m2',3],['px0',1],['py0',1],['px1',1],['py1',1],['mid',80],['steer',1]];s+='bss = *\n';let at=0;for(const [k,l] of bss){s+=k+' = bss+'+at+'\n';at+=l;}
 return {source:s,defines:{W:o.W,HL:o.HL,VM:vm,CW:o.CW,COLUMNS:n.C,HORIZON:o.HORIZON,ROWS:n.ROWS,STARTX:n.route.start[0],STARTY:n.route.start[1]},bss:at,blob:b};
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
const api={c64,numbers,blob,expand,tables6502};
if(require.main===module){c64();for(const f of ['xe','zx'])if(api[f])api[f]();}else module.exports=api;
