'use strict';
/* BOXER LEAGUE for the ZX Spectrum, C64 and Atari XE: smaller bodies of eleven bones, chosen poses, the ring, the gym and rows of colours as packets
 * for the card. Movements come from ../boxer. GPL-3.0-only. */
const B=require('../boxer/body.cjs'),{M}=require('../boxer/moves.cjs'),FONT=[...require('../dream/font.cjs')],{loft,tri,w16}=B;[4,4,8,0,0,0,0].forEach((v,i)=>{FONT[49+i]=v;});[0,4,4,31,4,4,0].forEach((v,i)=>{FONT[77+i]=v;});
const packet=(op,...d)=>[op,d.length,...d];
/* ---- people: a man and a woman without heads, four heads */
function body(f){
 const o=Array.from({length:11},()=>[]),k=f?.88:1;
 loft(o[0],[{y:-1.4,x:f?1.4:1.65,z:f?1:1.15},{y:.5,x:1.95,z:1.35},{y:1.3,x:1.8,z:1.2}],5,'shorts',.25,true);
 if(f)loft(o[1],[{y:-.6,x:1.25,z:.9},{y:-2.3,x:1.25,z:.92},{y:-3.8,x:1.75,z:1.4},{y:-5.5,x:1.15,z:.8}],5,r=>r?'shirt':'skin',.25);else loft(o[1],[{y:-.6,x:1.6,z:1.1},{y:-3.9,x:2.4,z:1.5},{y:-5.7,x:1.3,z:.9}],6,'shirt',0);
 loft(o[1],[{y:-5.3,x:.66*k},{y:-6.6,x:.6*k}],4,'skin',.5,true);
 for(const [u,l,s] of [[3,4,-1],[5,6,1]]){loft(o[u],[{y:-.6,x:.7*k},{y:.3,x:.9*k},{y:3.1,x:.55*k}],4,'skin',.5,true);tri(o[u],[-.5*k,-.6,-.5*k],[.5*k,-.6,-.5*k],[.5*k,-.6,.5*k],[0,0,0],'skin');loft(o[l],[{y:-.3,x:.55*k},{y:2.2,x:.55*k}],4,'skin',.5,true);loft(o[l],[{y:1.9,x:.7},{y:2.9,x:1.1,z:1.2,cz:.1},{y:4.3,x:.75,z:.85,cz:.1}],5,'glove');void s;}
 for(const [t,s] of [[7,8],[9,10]]){loft(o[t],[{y:-.3,x:1.05,z:1.15},{y:2.6,x:1.12,z:1.2}],4,'shorts',.5,true);loft(o[t],[{y:2.3,x:.8*k,z:.9*k},{y:4.65,x:.62*k}],4,'leg',.5,true);loft(o[s],[{y:-.3,x:.64*k},{y:1.3,x:.72*k,z:.78*k,cz:-.12},{y:2.7,x:.52*k}],4,'leg',.5,true);loft(o[s],[{y:2.5,x:.62},{y:4.3,x:.56}],4,'boot',.5,true);loft(o[s],[{y:4.1,x:.55,z:.7},{y:4.95,x:.72,z:1.5,cz:.6}],4,'boot',.5);}
 return o;
}
/* 0 short hair, 1 mohawk, 2 pony tail, 3 bob */
function head(n){
 const o=[],f=n>1,k=f?.94:1.02;loft(o,[{y:.4,x:.55*k,z:.6*k,cz:.3},{y:-.8,x:.98*k,z:1.1*k,cz:.08},{y:-1.7,x:1.02*k,z:1.15*k},{y:-2.45,x:.6*k,z:.75*k}],6,(r,i)=>r===-1?'skin':(n!==1&&(r===2||i>=3&&i<=5&&r>0))?'hair':'skin',0);
 loft(o,[{y:-1.2,x:.02,z:.02,cz:1.1*k},{y:-.7,x:.22,z:.3,cz:1.2*k}],3,'skin',.25);for(const s of [-1,1])for(const t of [[[-.24,-1.42],[.24,-1.42],[.24,-1.1]],[[-.24,-1.42],[.24,-1.1],[-.24,-1.1]]])tri(o,...t.map(([x,y])=>[s*.45+x,y,1.17*k]),[0,-1.2,0],'boot');
 if(n===1)loft(o,[{y:-1.4,x:.22,z:1.25,cz:-.1},{y:-3.3,x:.16,z:.95,cz:-.15}],4,'hair',.5);if(n===2)loft(o,[{y:-2.2,x:.5,z:.5,cz:-1.1},{y:-.8,x:.5,z:.45,cz:-1.6},{y:1.6,x:.1,z:.1,cz:-1.5}],4,'hair');if(n===3)loft(o,[{y:.3,x:1.1,z:.7,cz:-.6},{y:-1.4,x:1.2,z:.95,cz:-.4},{y:-2.7,x:.6,z:.7,cz:-.1}],5,'hair');
 return o;
}
/* ---- the poses that are kept */
const KEEP={guard:[0,3,5,8],step:[0,2,4,6],jab:[1,3,5,7,9],cross:[1,3,5,7,10],lhook:[1,3,5,7,9],rhook:[1,2,3,5,8],upper:[1,2,4,5,8],block:[4],slipl:[2,5],slipr:[2,5],lean:[2,5],hitl:[1,3,5],hitr:[1,3,5],hitup:[1,3,6],stun:[0,2,4,6],fall:[2,4,6,8,12],rise:[2,5,9,12],win:[1,4],stand:[0],raise:[2,5],raised:[2,5],lost:[5],count:[0,3],rope:[0,1,2,3,4,6],squat:[0,2,3,5],speed:[0,2,4,6],sit:[0]},TICKS={jab:2,cross:3,lhook:3,rhook:3,upper:3};
function poses(){
 const names=Object.keys(KEEP),frames=[],seq=[],moves=[];
 for(const n of names){const m=M[n],from=seq.length,first=frames.length,count=m.loop?m.frames.length-1:m.frames.length;for(const k of KEEP[n])frames.push(m.frames[k].slice(0,11));const mirror=n==='squat'; // up as down
  for(let f=0;f<count;f++){let b=0,e=99;KEEP[n].forEach((k,i)=>{let d=Math.abs(k-f);if(m.loop)d=Math.min(d,count-d);if(mirror)d=Math.min(d,Math.abs(k-(count-f)));if(d<e){e=d;b=i;}});const rest=!m.loop&&/^(jab|cross|lhook|rhook|upper|hit)/.test(n)&&(f===0||f===count-1);seq.push(rest?0:first+b);}
  const t=TICKS[n]||m.ticks;moves.push([from,Math.min(250,(m.loop?count:count-1)*t),t,m.loop,m.hit*t]);}
 /* order of the bones from the farthest for four directions of the camera; from behind it is the same order backwards */
 const order=frames.map(f=>Array.from({length:4},(_,d)=>{const a=d/8*2*Math.PI,p=0,z=f.map((m,i)=>{const c=B.CENTRE[i],P=[0,1,2].map(r=>m[r*4]*c[0]+m[r*4+1]*c[1]+m[r*4+2]*c[2]+m[r*4+3]);return (P[0]*Math.sin(a)+P[2]*Math.cos(a))*Math.cos(p)+P[1]*Math.sin(p);});return [...Array(11).keys()].sort((x,y)=>z[y]-z[x]);}));
 return {names,frames,seq,moves,order};
}
/* ---- scenes: a material is a name, the machine gives it colours */
function scenes(S){
 const id=n=>{const i=Object.keys(S).indexOf(n);if(i<0)throw new Error('materiál '+n);return 72+i;},blob=[],parts=[],put=(n,o)=>{parts.push([n,blob.length,o.length]);blob.push(...o);},list=()=>{const o=[];return {o,tri(m,a,b,c){o.push(...packet(0x22,...[a,b,c].flatMap(p=>p.flatMap(v=>w16(v*256))),id(m)));},quad(m,a,b,c,d){this.tri(m,a,b,c);this.tri(m,a,c,d);},floor(m,x0,z0,x1,z1,y=0){this.quad(m,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]);}};};
 let r=11;const rand=()=>{r=r*16807%2147483647;return r/2147483647;},pick=a=>a[Math.floor(rand()*a.length)];let l;
 /* two rows of people for one side, turned to the others */
 l=list();for(const q of [1,0]){const d=38+q*7,y=7-q*4.6,n=7+q;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*9+(rand()-.5)*2,h=7.5+rand()*1.5,v=(X,Y)=>[x+X,y-Y,d];l.quad(pick(['crowd1','crowd2','crowd3','crowd4']),v(-3,-2),v(3,-2),v(2,h),v(-2,h));l.quad('face',v(-1.1,h),v(1.1,h),v(1.2,h+2.6),v(-1.2,h+2.6));l.tri('black',v(-1.4,h+2),v(1.4,h+2),v(0,h+3.5));if(rand()<.35){const e=rand()<.5?-1:1;l.tri('face',v(e*1.7,h-1),v(e*2.7,h-1),v(e*3.2,h+4.4));}}}put('PEOPLE',l.o);
 l=list();l.quad('skirt',[-31,0,31],[31,0,31],[31,9,31],[-31,9,31]);l.quad('line',[-31,0,31],[31,0,31],[31,1.4,31],[-31,1.4,31]);put('SKIRT',l.o);
 l=list();l.floor('canvas',-31,-31,31,31);for(const [x0,z0,x1,z1] of [[-31,-31,31,-29.6],[-31,29.6,31,31],[-31,-30,-29.6,30],[29.6,-30,31,30]])l.floor('line',x0,z0,x1,z1);l.tri('corner1',[-26,0,26],[-15,0,26],[-26,0,15]);l.tri('corner2',[26,0,-26],[15,0,-26],[26,0,-15]);const N=12,p=(j,d)=>[Math.sin(j/N*2*Math.PI)*d,0,Math.cos(j/N*2*Math.PI)*d];for(let i=0;i<N;i++)l.quad('mark',p(i,15.5),p(i+1,15.5),p(i+1,13.6),p(i,13.6));
 const word=(t,z0,w,h,m)=>{const X0=-((t.length*6-1)*w)/2,on=(c,x,y)=>x>=0&&x<5&&y>=0&&y<7&&!!(FONT[(t.charCodeAt(c)-32)*7+y]>>4-x&1);for(let c=0;c<t.length;c++){const used=new Set();for(let x=0;x<5;x++)for(let y=0;y<7;y++){if(!on(c,x,y)||used.has(x*9+y))continue;let v=1,g=1;while(on(c,x,y+v)&&!used.has(x*9+y+v))v++;while(on(c,x+g,y)&&!used.has((x+g)*9+y))g++;const V=v>=g;for(let i=0;i<(V?v:g);i++)used.add(V?x*9+y+i:(x+i)*9+y);l.floor(m,X0+(c*6+x)*w,z0-y*h,X0+(c*6+x+(V?1:g))*w,z0-(y+(V?v:1))*h);}}};word('BOXER',5,.85,1.45,'logo');put('CANVAS',l.o);
 l=list();for(const [m,y] of [['rope1',12.6],['rope2',8.6],['rope3',4.6]])l.quad(m,[-26.6,-y-.45,27],[26.6,-y-.45,27],[26.6,-y+.45,27],[-26.6,-y+.45,27]);put('ROPES',l.o);
 [[-1,1,'corner1'],[1,1,'rope2'],[1,-1,'corner2'],[-1,-1,'rope2']].forEach(([x,z,m],i)=>{l=list();const X=x*27.3,Z=z*27.3,w=1.7;l.quad(m,[X-x*w*.7,-15,Z+z*w*.7],[X+x*w*.7,-15,Z-z*w*.7],[X+x*w*.7,2,Z-z*w*.7],[X-x*w*.7,2,Z+z*w*.7]);l.quad(m,[X-w,-15,Z],[X+w,-15,Z],[X+w,2,Z],[X-w,2,Z]);put('POST'+i,l.o);});
 l=list();for(let i=0;i<6;i++){const a=j=>[Math.sin(j*Math.PI/3)*2.9,0,Math.cos(j*Math.PI/3)*3.3];l.tri('shadow',[0,0,0],a(i),a(i+1));}put('SHADOW',l.o);
 l=list();l.quad('face',[-5,-.6,0],[5,-.6,0],[5,.6,0],[-5,.6,0]);l.quad('face',[-.6,-5,0],[.6,-5,0],[.6,5,0],[-.6,5,0]);put('SPARK',l.o);
 /* the gym: boards, a wall with windows and a poster, a bag, a small bag, a bar, a stool */
 l=list();for(let i=0;i<7;i++)l.floor(i&1?'board1':'board2',-35+i*10,-24,-25+i*10,30);l.floor('mat',-8,-7,8,9,-.02);const W=(m,x0,y0,x1,y1,z)=>l.quad(m,[x0,-y0,z],[x1,-y0,z],[x1,-y1,z],[x0,-y1,z]);W('wall1',-35,0,35,13,30);W('wall2',-35,13,35,34,29.9);W('line',-35,12.6,35,13.6,29.8);for(const x of [-22,22]){W('window',x-7,17,x+7,29,29.7);W('black',x-.6,17,x+.6,29,29.6);W('black',x-7,22.5,x+7,23.5,29.6);}W('corner1',-6,16,6,31,29.7);W('face',-2,24,2,28.5,29.6);W('black',-4.4,17,4.4,24,29.6);put('GYM',l.o);
 const pole=(m,rings,n)=>{for(let k=0;k+1<rings.length;k++)for(let i=0;i<n;i++){const q=(j,g)=>[Math.sin(j/n*2*Math.PI)*g[1],g[0],Math.cos(j/n*2*Math.PI)*g[1]];l.quad(m[(i*m.length/n)|0],q(i,rings[k]),q(i+1,rings[k]),q(i+1,rings[k+1]),q(i,rings[k+1]));}};
 l=list();l.quad('line',[-.3,0,0],[.3,0,0],[.3,9,0],[-.3,9,0]);l.quad('bag',[-2.4,9,0],[2.4,9,0],[2.4,21,0],[-2.4,21,0]);l.quad('bag',[0,9,-2.4],[0,9,2.4],[0,21,2.4],[0,21,-2.4]);l.quad('line',[-2.5,13,-.3],[2.5,13,-.3],[2.5,14,-.3],[-2.5,14,-.3]);put('BAG',l.o);
 l=list();l.quad('bag',[-.9,1,0],[.9,1,0],[1.3,3.4,0],[-1.3,3.4,0]);l.quad('bag',[0,1,-.9],[0,1,.9],[0,3.4,1.3],[0,3.4,-1.3]);put('SMALL',l.o);
 l=list();const by=-5.7,bz=-1.2;for(const x of [-7.5,7.5]){for(let i=0;i<6;i++){const a=j=>[x,Math.sin(j*Math.PI/3)*2.7+by,Math.cos(j*Math.PI/3)*2.7+bz];l.tri(i&1?'iron':'bag',[x,by,bz],a(i),a(i+1));}l.quad('bag',[x-.5,by-2.6,bz],[x+.5,by-2.6,bz],[x+.5,by+2.6,bz],[x-.5,by+2.6,bz]);}l.quad('line',[-9,by-.3,bz],[9,by-.3,bz],[9,by+.3,bz],[-9,by+.3,bz]);put('BAR',l.o);
 l=list();l.quad('corner1',[-2.2,-5,-2],[2.2,-5,-2],[2.2,-4,2],[-2.2,-4,2]);for(const x of [-1.8,1.8])l.quad('line',[x-.3,-4.6,0],[x+.3,-4.6,0],[x+.3,0,0],[x-.3,0,0]);put('STOOL',l.o);void pole;
 return {blob,parts,materials:Object.values(S)};
}
module.exports={B,body,head,poses,scenes,packet,w16,FONT};
if(require.main===module){const p=poses();console.log('póz',p.frames.length,'tělo',[0,1].map(f=>body(f).map(q=>q.length).join()+' = '+body(f).flat().length),'hlavy',[0,1,2,3].map(n=>head(n).length));}
