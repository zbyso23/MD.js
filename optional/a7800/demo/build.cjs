'use strict';
/* Builds the demo cartridge of the Atari 7800. node build.cjs. The 68000 part needs gcc-m68k-linux-gnu. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{assemble}=require('../../m6502/MD-A65.js'),here=__dirname;
const chars=new Uint8Array(zlib.gunzipSync(Buffer.from(require('../../c64/C64-ROM.js'),'base64'))).subarray(16384);
const glyph=c=>{const v=c.charCodeAt(0);return chars.subarray(((v>=64&&v<96)?v-64:v)*8,((v>=64&&v<96)?v-64:v)*8+8);};
const list=(a,per=16)=>{let s='';for(let i=0;i<a.length;i+=per)s+='        .byte '+a.slice(i,i+per).join(',')+'\n';return s;},gen=(n,f)=>[...Array(n)].map((_,i)=>f(i)&255);
// --- font page set: 16 lines, two bytes per character (every pixel doubled in height), codes 0 to 252 step 2; 248-254 are the blocks of the logo
const SET=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-+:/'()*=",font=new Uint8Array(4096),wide=b=>{let v=0;for(let i=0;i<8;i++)if(b>>7-i&1)v|=3<<14-i*2;return v;};
[...SET].forEach((c,n)=>{const g=glyph(c);for(let l=0;l<16;l++){const v=wide(g[l>>1]),shade=l<5?0xffff:l<10?0xaaaa:0x5555,p=(15-l)*256+n*2;font[p]=(v&shade)>>8;font[p+1]=v&shade;}});
for(let l=0;l<16;l++)for(let k=0;k<4;k++){font[l*256+248+k*2]=k&2?255:0;font[l*256+249+k*2]=k&1?255:0;}
const text=s=>[...s].map(c=>{const i=SET.indexOf(c);if(i<0)throw new Error('Znak '+c);return i*2;});
let maps='',lows=[],highs=[];['MD.JS','ULTRA'].forEach((w,n)=>{for(let r=0;r<8;r++){maps+='map'+(n*8+r)+':\n'+list([...w].flatMap(c=>{const b=glyph(c)[r];return [6,4,2,0].map(s=>248+(b>>s&3)*2);}),20);lows.push('<map'+(n*8+r));highs.push('>map'+(n*8+r));}});
const ball=new Uint8Array(4096);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const dx=(x-5)/4.1,dy=(y-7.5)/7.6,r=dx*dx+dy*dy;if(r>1)continue;const z=Math.sqrt(1-r),l=-dx*0.5-dy*0.62+z*0.6;const c=l>0.72?3:l>0.18?2:1;ball[(15-y)*256+(x>>2)]|=c<<6-(x&3)*2;}
// --- TIA notes: the nearest pair of waveform and divider
const tia=hz=>{let best=[0,0,1e9];for(const [c,d] of [[4,2],[12,6],[6,31],[14,93]])for(let f=0;f<32;f++){const e=Math.abs(Math.log2(31399.5/d/(f+1)/hz));if(e<best[2])best=[c,f,e];}return best;},note=n=>55*2**(n/12);
const bass=[0,0,12,0,0,12,0,12,-4,-4,8,-4,-4,8,-4,8,3,3,15,3,3,15,3,15,-2,-2,10,-2,-2,10,-2,10],mel=[24,27,31,36,31,27,24,0,24,27,32,36,32,27,24,20,27,31,34,39,34,31,27,0,26,29,34,38,34,29,26,22];
const B=gen(64,i=>0).map((_,i)=>i&1?null:tia(note(bass[i/2])*2)),M=[...Array(64)].map((_,i)=>i&1||!mel[i/2]?null:tia(note(mel[i/2])));
const hues=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,1],P=(h,l)=>h<<4|l;
const zone=(o,at,flags=0)=>`        .byte ${flags|o-1},>(${at}),<(${at})\n`;
let dll=[...Array(8)].map((_,i)=>zone(4,'LOGO+'+i*8)).join('')+zone(8,'EMPTY')+[...Array(8)].map((_,i)=>zone(4,'LOGO+'+(64+i*8))).join('')+zone(8,'EMPTY')+[0,1,2,3,4].map(i=>zone(16,'LINES+'+i*64,0x40)).join('')+zone(8,'EMPTY')+zone(16,'STRIP')+zone(16,'EMPTY')+zone(16,'EMPTY')+zone(16,'EMPTY');
const pal=new Array(32).fill(0);pal[5]=0x93;pal[6]=0x9a;pal[7]=0x9f;[[4,4],[8,8],[12,1],[5,12],[9,6]].forEach(([a],i)=>{const h=[4,1,12,8,6][i],r=(i+2)*4;pal[r+1]=P(h,4);pal[r+2]=P(h,8);pal[r+3]=P(h,14);});
const tables=dll+'dllend:\nlogolo: .byte '+lows.join()+'\nlogohi: .byte '+highs.join()+'\npalette:\n'+list(pal)+'rainbow:\n'+list(gen(256,i=>P(hues[i>>3&15],[6,8,10,12,13,12,10,8][i&7])))+'sinx:\n'+list(gen(256,i=>Math.round(72+71*Math.sin(i/128*Math.PI))))+'siny:\n'+list(gen(256,i=>Math.round(31.5+31.5*Math.sin(i/128*Math.PI))))
 +'ballpx:\n'+list(gen(16,i=>i*21))+'ballpy:\n'+list(gen(16,i=>i*37))+'ballpal:\n'+list(gen(16,i=>(i%5+2)<<5|28))+maps+'bassc:\n'+list(B.map(n=>n?n[0]:0))+'bassf:\n'+list(B.map(n=>n?n[1]:0))+'melc:\n'+list(M.map(n=>n?n[0]:0))+'melf:\n'+list(M.map(n=>n?n[1]:0))
 +'heaven:\n'+list(gen(192,i=>{const d=(i&1)*0.5;return i<112?P(8,Math.floor(i/112*9+d)):P(i<138?5:i<164?4:3,Math.max(0,Math.floor((192-i)/80*11+d)));}))+'text:\n'+list(text("                     AHOJ! TOHLE JE ATARI 7800 V MD.JS ULTRA. OBRAZ SKLADA MARIA, HRAJE TIA A NA VSECHNO STACI 6502 A 4 KB RAM ...      "),32)+'        .byte 255\n';
buildDream();
const main=fs.readFileSync(here+'/legacy.a65','utf8')+tables,dream=fs.existsSync(here+'/dream.a65')?fs.readFileSync(here+'/dream.a65','utf8'):'detect: rts\nleave:  rts\n';
const r=assemble(main+dream+'*= $fffa\n        .word nmi,start,none\n*= $fff0\nnmi:    jmp (handler)\nnone:   rti\n',{defines:{FONT:0x8000,BALL:0xa000,DREAMPROG:0x4000}});
if(r.image.length>16384)throw new Error('Program je moc dlouhý');
const cartridge=(name,title,parts,file,global,note)=>{
 const rom=Buffer.alloc(49152,0xff);for(const [at,data,max] of parts){if(data.length>max)throw new Error(title+': '+data.length+' B, místo jen pro '+max);rom.set(data,at-0x4000);}
 const head=Buffer.alloc(128);head[0]=3;head.write('ATARI7800',1);head.write(title,17);head.writeUInt32BE(rom.length,49);head[55]=1;head[56]=1;head[63]=1;head.write('ACTUAL CART DATA STARTS HERE',100);const a78=Buffer.concat([head,rom]);
 fs.writeFileSync(path.join(here,'..',file),`/* demo/: ${note}, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).${global}='${zlib.gzipSync(a78,{level:9}).toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.${global};\n`);console.log(name,a78.length);
};
cartridge('demo','MD.js ULTRA',[[r.origin,r.image,16384],[0x8000,font,4096],[0xa000,ball,4096],[0x4000,fs.readFileSync(here+'/dream.bin'),16384]],'A7800-Demo.js','MDA7800Demo','legacy.a65, dream.a65, dream.c, engine.h');
buildDream(true);
const needs=s=>text(s.padStart(10+s.length/2|0).padEnd(20)),g=assemble(fs.readFileSync(here+'/game.a65','utf8')+'needs:\n'+list(needs('TUHLE HRU UMI JEN'),20)+list(needs('ATARI 7800 DREAM'),20)+'*= $fffa\n        .word switch,start,none\n');
cartridge('game','TUNEL',[[g.origin,g.image,16384],[0xa000,font,4096],[0x4000,fs.readFileSync(here+'/game.bin'),24576]],'A7800-Game.js','MDA7800Game','game.a65, game.c, engine.h');
console.log('worst note error',Math.max(...[...B,...M].filter(Boolean).map(n=>Math.round(n[2]*1200))),'cents');

/* ---- tables and program of the 68000 */
function buildDream(game){
 const os=require('os'),{execFileSync}=require('child_process'),{encode}=require('../Dream.js');
 const arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,arr2=(t,n,k,v)=>`static const ${t} ${n}[][${k}]={${v.map(r=>'{'+r.join(',')+'}').join(',')}};\n`;
 const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>Math.round(x/l*120));},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const model=(name,at,faces,out)=>{ // every face turned outwards; out gives the inner point of a face
  const fixed=[],norm=[];for(let f of faces){const [a,b,c]=f.map(i=>at[i]),mid=f.reduce((s,i)=>s.map((x,k)=>x+at[i][k]/f.length),[0,0,0]);let n=cross(sub(b,a),sub(c,a));if(n.reduce((s,x,k)=>s+x*(mid[k]-out(mid)[k]),0)<0){f=[...f].reverse();n=n.map(x=>-x);}norm.push(unit(n));fixed.push(f.length===4?f:[...f,f[2]]);}
  const U=name.toUpperCase();return `#define ${U}_P ${at.length}\n#define ${U}_F ${fixed.length}\n`+arr2('s8',name+'_at',3,at.map(p=>p.map(Math.round)))+arr2('u8',name+'_face',4,fixed)+arr2('s8',name+'_normal',3,norm);};
 const T=[],TF=[],A=12,B=6;for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i/A*2*Math.PI,b=j/B*2*Math.PI,r=76+34*Math.cos(b);T.push([r*Math.cos(a),r*Math.sin(a),34*Math.sin(b)]);TF.push([i*B+j,(i+1)%A*B+j,(i+1)%A*B+(j+1)%B,i*B+(j+1)%B]);}
 const ring=p=>{const l=Math.hypot(p[0],p[1])||1;return [p[0]/l*76,p[1]/l*76,0];},zero=()=>[0,0,0];
 const g=(1+Math.sqrt(5))/2,ico=[];for(const a of [-1,1])for(const b of [-g,g])ico.push([0,a,b],[a,b,0],[b,0,a]);const near=(a,b)=>Math.hypot(...sub(a,b))<2.1,IF=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(near(ico[i],ico[j])&&near(ico[j],ico[k])&&near(ico[i],ico[k]))IF.push([i,j,k]);
 const G=ico.map(p=>p.map(x=>x*100/Math.hypot(1,g))),GF=[],mids=new Map(),mid=(i,j)=>{const k=Math.min(i,j)+','+Math.max(i,j);if(!mids.has(k)){const m=G[i].map((x,q)=>x+G[j][q]),l=Math.hypot(...m);mids.set(k,G.length);G.push(m.map(x=>x*100/l));}return mids.get(k);};for(const [a,b,c] of IF){const x=mid(a,b),y=mid(b,c),z=mid(c,a);GF.push([a,x,z],[x,b,y],[z,y,c],[x,y,z]);}
 const S=ico.map(p=>p.map(x=>x*52/Math.hypot(1,g))),SF=[];for(const f of IF){const m=f.reduce((s,i)=>s.map((x,k)=>x+S[i][k]),[0,0,0]),l=Math.hypot(...m),n=S.length;S.push(m.map(x=>x*118/l));for(let k=0;k<3;k++)SF.push([f[k],f[(k+1)%3],n]);}
 let h=arr('s16','sine',Array.from({length:256},(_,i)=>Math.round(256*Math.sin(i/128*Math.PI))))+'#define SIN(a) sine[(u8)(a)]\n';
 if(!game)h+=model('torus',T,TF,ring)+model('gem',G,GF,zero);h+=model('star',S,SF,zero);
 if(game){
  h+=model('ship',[[0,-1,32],[-20,5,-14],[20,5,-14],[0,-9,-13],[0,6,-11]],[[0,1,3],[0,3,2],[0,4,1],[0,2,4],[1,4,3],[2,3,4]],zero)+model('crystal',[[24,0,0],[-24,0,0],[0,32,0],[0,-32,0],[0,0,24],[0,0,-24]],[0,1].flatMap(a=>[2,3].flatMap(b=>[4,5].map(c=>[a,b,c]))),zero)
   +model('drone',[[-36,0,6],[36,0,6],[0,-14,0],[0,14,0],[0,0,-30],[0,0,26]],[0,1].flatMap(a=>[2,3].flatMap(b=>[4,5].map(c=>[a,b,c]))),zero)+model('energy',[...Array(8)].map((_,i)=>[i&1?15:-15,i&2?15:-15,i&4?15:-15]),[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]],zero);
  h+=arr2('s16','wall',2,Array.from({length:8},(_,i)=>[104,104].map((q,k)=>Math.round(q*(k?Math.sin((i+.5)/4*Math.PI):Math.cos((i+.5)/4*Math.PI))))))+arr('u8','lower',Array.from({length:8},(_,j)=>{const a=(j+1)/4*Math.PI;return Math.round(0.9-Math.sin(a)*0.9);}));
  h+=arr2('u8','levels',1,[[8],[12],[5],[2],[9]]);const look=(t,e)=>{const p=new Array(32).fill(0);[1,2,4,6,7,9].forEach((l,i)=>{p[(i/3|0)*4+1+i%3]=P(t,l);});[4,8,13].forEach((l,i)=>{p[9+i]=P(e,l);});[6,10,15].forEach((l,i)=>{p[13+i]=i<2?P(0,l):0x0f;});[[1,[8,12,15]],[4,[5,9,14]],[11,[5,10,15]]].forEach(([c,l],i)=>l.forEach((v,k)=>{p[17+i*4+k]=P(c,v);}));p[29]=0x94;p[30]=0x0f;p[31]=0x9f;return p;};
  h+=arr2('u8','looks',32,[look(6,1),look(9,4),look(3,11),look(11,5),look(5,12)])+arr('u8','half',[5,3,1])+arr('u8','column',[0,4,6])+arr('u8','width',[3,2,1]);
 }
 h+=arr('u8','fills',Array.from({length:12},(_,s)=>(1+s%3)*0x50|(s/3|0)*5));
 const ramp=(a,b)=>Array.from({length:12},(_,s)=>P(s<5?a:s<9?b:b,Math.min(15,1+Math.round(s*1.28)))),pal=(r,n)=>{const p=new Array(32).fill(0);r.forEach((c,s)=>{p[(s/3|0)*4+1+s%3]=c;});n.forEach((c,i)=>{p[17+i*4]=P(c,4);p[18+i*4]=P(c,9);p[19+i*4]=P(c,15);});p[29]=0x94;p[30]=0x0f;p[31]=0x9f;return p;};
 if(!game)h+=arr2('u8','palettes',32,[pal(ramp(6,7),[1,12,4]),pal(ramp(3,1),[8,12,6]),pal(ramp(11,10),[4,1,6])]);
 { // shapes for MARIA: big ball, middle, small, cross
  const px=(w,f)=>Array.from({length:16},(_,y)=>Array.from({length:w},(_,b)=>[0,1,2,3].reduce((v,i)=>v<<2|f(b*4+i,y),0))),disc=(cx,rx,ry)=>(x,y)=>{const dx=(x-cx)/rx,dy=(y-7.5)/ry,q=dx*dx+dy*dy;if(q>1)return 0;const l=-dx*0.5-dy*0.62+Math.sqrt(1-q)*0.6;return l>0.72?3:l>0.18?2:1;};
  const S=[px(3,disc(5,4.1,7.6)),game?px(1,()=>0):px(1,()=>0),px(2,disc(3,2.6,4.7)),px(1,disc(1,1.4,2.6)),px(1,()=>0),px(2,(x,y)=>(x===4&&(y<5||y>10)&&y>1&&y<14)||(y===7&&(x<3||x>5)&&x>0)?3:0)];h+=arr('u8','shapes',Array.from({length:16},(_,y)=>S.flatMap(s=>s[y])).flat());}
 h+=`static const char letters[]="${SET}%";\n`+arr('u8','font',[...SET+'%'].flatMap(c=>[...glyph(c)]));
 h+=arr('u8','message',text(game?`${' '.repeat(42)}JOYSTICK RIDI LOD, PALBA STRILI. NIC KRYSTALY A DRONY, SBIREJ KOSTKY ENERGIE A NA KONCI UROVNE ZNIC HVEZDU! KRESLI 68000, OBLOHU MALUJE 6502 ...${' '.repeat(46)}`:`${' '.repeat(42)}DVIRKA NA BOKU SE OTEVRELA! TADY JE ATARI 7800 DREAM: K 6502 PRIBYLA 68000 NA 14 MHZ A 128 KB RAM. 68000 KRESLI ROVNOU PRO MARII, 6502 MALUJE OBLOHU A PREPINA REZIMY. HRAJI DVA POKEY VE STEREU, BASY MA TIA A BICI JDOU Z ADPCM ...${' '.repeat(46)}`).map(v=>64+v/2));
 // --- music: note 0 is C2
 const f=n=>65.406*2**(n/12);h+=arr('u16','pokeynote',Array.from({length:64},(_,n)=>Math.min(65535,Math.round(1789773/2/f(n))-7)));
 const Am=[21,24,28,33],F=[17,21,24,29],C=[24,28,31,36],GM=[19,23,26,31],Dm=[14,17,21,26],E=[16,20,23,28],D=[14,18,21,26],Em=[16,19,23,28],Gx=[19,23,26,31],Bx=[11,15,18,23],prog=game?[Em,Em,C,D,Em,Gx,Am,Bx]:[Am,Am,F,F,C,C,GM,E];h+=arr2('u8','chords',4,prog);
 h+=arr('u8','arps',[4,6,7,6,5,7,6,5,4,6,7,6,7,6,5,6, 4,6,7,6,5,7,6,5,8,7,6,7,6,5,6,5]);const N=0,ld=game?[40,N,43,N,47,N,N,45,43,N,42,N,40,N,N,N, 40,N,43,N,47,N,N,50,52,N,50,N,47,N,N,N, 48,N,N,47,48,N,52,N,55,N,N,52,48,N,N,N, 50,N,N,49,50,N,54,N,57,N,N,54,50,N,N,N, 52,N,52,55,N,52,N,47,N,52,N,55,59,N,55,N, 50,N,50,55,N,50,N,47,N,50,N,55,59,N,N,N, 57,N,55,N,52,N,48,N,45,N,48,N,52,N,55,N, 54,N,51,N,47,N,51,N,54,N,57,N,59,N,N,N]:[45,N,N,48,N,N,52,N,50,N,48,N,47,N,48,N,45,N,N,40,N,N,45,N,47,N,48,N,50,N,47,N, 45,N,N,48,N,N,53,N,52,N,50,N,48,N,50,N,48,N,N,45,N,N,41,N,45,N,48,N,53,N,52,N, 55,N,N,52,N,N,48,N,52,N,55,N,60,N,59,N,55,N,N,52,N,N,55,N,57,N,55,N,52,N,48,N, 50,N,N,55,N,N,59,N,57,N,55,N,50,N,47,N,52,N,N,56,N,N,59,N,56,N,52,N,50,N,47,N];h+=arr('u8','lead',ld);
 h+=arr('u8','bassline',game?[1,0,1,2,0,1,1,0,1,0,1,2,0,1,3,2]:[1,0,0,1,0,0,2,0,1,0,0,1,0,3,2,0])+`static const u8 bassnote[][3][2]={${prog.map(c=>'{'+[0,12,7].map(d=>{const [a,b]=tia(f(c[0]-12+d)*(c[0]<17?2:1));return `{${a},${b}}`;}).join()+'}').join()}};\n`+arr('u8','drums',[1,0,3,0,2,0,3,1,1,0,3,0,2,0,3,3,1,0,3,0,2,0,3,1,1,1,3,0,2,0,2,3]);
 let q=1;const noise=()=>{q=q*16807%2147483647;return q/1073741823.5-1;},snd=(n,fn)=>{const a=Array.from({length:n},(_,i)=>Math.max(-0.98,Math.min(0.98,fn(i/16016,i/n))));const b=encode(a);const pad=Buffer.alloc(b.length+3&~3);pad.set(b);return pad;};let ph=0,lp=0;
 h+='#define ALIGNED __attribute__((aligned(4)))\n'+[['kick',snd(2600,(t,x)=>{ph+=(42+190*Math.exp(-t*38))/16016;return Math.sin(ph*2*Math.PI)*0.97*(1-x)**1.3+(t<0.004?noise()*0.4:0);})],['snare',snd(2400,(t,x)=>{const n=noise();lp+=(n-lp)*0.55;return (lp*0.95*Math.exp(-t*17)+Math.sin(t*2*Math.PI*190)*0.5*Math.exp(-t*26))*(1-x);})],['hat',snd(700,(t,x)=>{const n=noise(),v=n-lp;lp=n;return v*0.33*Math.exp(-t*60)*(1-x);})],...(game?[['explosion',(()=>{let a=0,b=0;return snd(4000,(t,x)=>{const f=0.42*(1-x)**2+0.04;a+=(noise()-a)*f;b+=(a-b)*f;return Math.max(-0.95,Math.min(0.95,(a*0.6+b*1.6)*2.1))*(1-x)**1.2;});})()]]:[])].map(([n,b])=>`static const u8 ${n}[] ALIGNED={${[...b].join()}};\n`).join('');
 const out=game?'/game.bin':'/dream.bin',t=fs.mkdtempSync(os.tmpdir()+'/dream');fs.writeFileSync(t+'/tables.h',h);const run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();
 run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fomit-frame-pointer','-fno-builtin','-fno-tree-loop-distribute-patterns','-fno-pic','-mstrict-align','-fno-store-merging','-w','-I',t,'-I',here,'-c',here+(game?'/game.c':'/dream.c'),'-o',t+'/c.o');run('m68k-linux-gnu-as','-m68000',here+'/start.s','-o',t+'/s.o');
 fs.writeFileSync(t+'/l.ld','SECTIONS{. = 0;.text :{*(.vectors)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_start = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);_end = .;}');run('m68k-linux-gnu-ld','--no-warnings','-T',t+'/l.ld','-o',t+'/e',t+'/s.o',t+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary',t+'/e',here+out);
 console.log('68000 program',fs.statSync(here+out).size,'end of memory',run('m68k-linux-gnu-nm',t+'/e').match(/(\w+) \w _end/)[1]);if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,run('m68k-linux-gnu-nm',t+'/e'));fs.rmSync(t,{recursive:true});
}
