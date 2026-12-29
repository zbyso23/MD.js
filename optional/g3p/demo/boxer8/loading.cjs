'use strict';
/* BOXER LEAGUE: the loading picture of the Spectrum: a boxer behind his gloves, made here from spheres and capsules by marching rays; then dots and two colours for a cell. GPL-3.0-only. */
const W=256,H=192,V=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),unit=a=>{const l=len(a);return a.map(v=>v/l);},clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ball=(p,c,r)=>{const q=V(p,c,-1),k=len(q.map((v,i)=>v/r[i])),g=len(q.map((v,i)=>v/r[i]/r[i]));return g?k*(k-1)/g:-Math.min(...r);},cap=(p,a,b,r,s=r)=>{const d=V(b,a,-1),q=V(p,a,-1),t=clamp(dot(q,d)/dot(d,d));return len(V(q,d,-t))-(r+(s-r)*t);},join=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h);},cutOut=(a,b,k)=>-join(-a,b,k);
/* x to the right, y down, z away; the head around zero */
function scene(p){
 const m=[Math.abs(p[0]),p[1],p[2]];let skin=ball(p,[0,-.12,0],[.82,1.0,.95]);skin=join(skin,ball(p,[0,.5,-.18],[.6,.62,.68]),.25);skin=join(skin,ball(m,[.42,.28,-.5],[.3,.22,.25]),.2);
 skin=join(skin,cap(m,[.12,-.27,-.9],[.55,-.36,-.68],.115,.09),.12);                          /* brows */
 skin=join(skin,cap(p,[0,-.15,-.92],[.03,.2,-1.1],.085,.14),.09);skin=join(skin,ball(m,[.13,.24,-1.0],[.1,.08,.1]),.06); /* a nose that has seen a few punches */
 skin=cutOut(skin,ball(m,[.33,-.1,-.95],[.2,.1,.2]),.09);skin=join(skin,ball(p,[0,.56,-.83],[.27,.07,.12]),.06);skin=cutOut(skin,cap(m,[0,.555,-.98],[.22,.575,-.9],.022),.02);skin=join(skin,ball(p,[0,.88,-.62],[.27,.2,.2]),.15);
 skin=join(skin,ball(m,[.86,-.02,.12],[.12,.27,.19]),.06);skin=join(skin,cap(p,[0,.7,.25],[0,1.7,.4],.55,.7),.25);skin=join(skin,cap(m,[.3,1.65,.45],[1.75,2.05,.4],.5,.62),.35);
 skin=join(skin,cap(m,[1.95,2.1,.25],[1.72,3.1,-.7],.5,.36),.2);skin=join(skin,cap(m,[1.72,3.1,-.7],[1.2,1.75,-1.75],.35,.28),.1);
 const eye=len(V(m,[.33,-.1,-.71],-1))-.17,hair=Math.max(ball(p,[0,-.2,.06],[.87,1.03,.98]),-(p[1]*-1-.38-(p[2]+.8)*-.35)),dx=p[0]<0?0:.16;
 const g=[m[0],m[1]-dx,m[2]];let glove=join(ball(g,[.86,1.02,-2.02],[.56,.64,.55]),ball(g,[.98,1.4,-1.9],[.44,.42,.44]),.2);glove=join(glove,cap(g,[.42,1.2,-2.35],[.42,.85,-2.42],.17,.16),.05);glove=Math.min(glove,cap(g,[1.06,1.78,-1.8],[1.14,2.1,-1.68],.37,.42)-.02);
 let shirt=cap(m,[.35,2.75,.35],[.95,2.6,.35],.95,.8);shirt=Math.max(shirt,-(p[1]-1.95-Math.abs(Math.abs(p[0])-.95)*.2));shirt=Math.min(shirt,9);
 const l=[[skin,'skin'],[eye,'eye'],[hair,'hair'],[glove,'glove'],[shirt,'shirt']];let b=l[0];for(const q of l)if(q[0]<b[0])b=q;return b;
}
const EYE=[0,.5,-9.2],SCALE=.0029;
function render(){const L=unit([-.62,-.75,-.72]),R=unit([.95,-.15,.35]),grey=new Float32Array(W*H),mat=new Array(W*H).fill('');for(let y=0;y<152;y++)for(let x=0;x<W;x++){const d=unit([(x-127.5)*SCALE,(y-76)*SCALE,1]);let t=5,h;for(let i=0;i<110&&t<14;i++){h=scene(V(EYE,d,t));if(h[0]<.002)break;t+=h[0]*.8;}
  const i=y*W+x;if(!(h[0]<.01)){const r=Math.hypot((x-150)/1.25,y-52);grey[i]=x<4||x>251?0:clamp(.5-r/150)*.95+(r>60&&((Math.atan2(y-52,x-150)*9/Math.PI+99)%1)<.5?.1*clamp(1.6-r/90):0);if(grey[i]<.07)grey[i]=0;mat[i]='sky';continue;}
  const p=V(EYE,d,t),e=.004,n=unit([0,1,2].map(k=>{const q=[0,0,0];q[k]=e;return scene(V(p,q))[0]-scene(V(p,q,-1))[0];}));let shade=1,s=.05;for(let k=0;k<26&&s<4;k++){const q=scene(V(p,L,s))[0];shade=Math.min(shade,7*q/s);s+=clamp(q,.03,.3);if(shade<0)break;}shade=clamp(shade);let ao=1;for(const k of [.08,.2,.4])ao-=(k-scene(V(p,n,k))[0])*.55;ao=clamp(ao);
  const di=clamp(dot(n,L))*shade,rim=clamp(dot(n,R))*.55,half=unit(V(L,d,-1)),sp=clamp(dot(n,half))**(h[1]==='glove'?38:22)*shade,base={skin:.86,eye:1,hair:.16,glove:.74,shirt:.8}[h[1]];let v=base*(.13*ao+.95*di+rim*ao)+sp*(h[1]==='glove'?.75:h[1]==='hair'?.25:.28);
  if(h[1]==='eye'){const q=[Math.abs(p[0])-.315,p[1]+.075];v=Math.hypot(...q)<.075?.02:.85*(.35+.65*ao);if(p[1]<-.165)v=.05;}grey[i]=v;mat[i]=h[1];}
 return {grey,mat};}
const LETTERS={B:['11110','10001','10001','11110','10001','10001','11110'],O:['01110','10001','10001','10001','10001','10001','01110'],X:['10001','10001','01010','00100','01010','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],R:['11110','10001','10001','11110','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],G:['01110','10001','10000','10111','10001','10001','01110'],U:['10001','10001','10001','10001','10001','10001','01110']};
module.exports=()=>{
 const {grey,mat}=render(),bit=new Uint8Array(W*H),B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 /* light goes to neighbours that have not been drawn yet, a little of a fixed pattern keeps flat places quiet */
 const g=Float32Array.from(grey,v=>clamp(v)**.92);for(let y=0;y<152;y++)for(let k=0;k<W;k++){const x=y&1?W-1-k:k,i=y*W+x,s=y&1?-1:1,o=grey[i]>0&&g[i]>.5+(B4[(y&3)*4+(x&3)]/16-.47)*.35?1:0,e=grey[i]>0?(g[i]-o)*.92:0;bit[i]=o;const to=(dx,dy,w)=>{const X=x+dx*s;if(X>=0&&X<W&&y+dy<152)g[(y+dy)*W+X]+=e*w;};to(1,0,7/16);to(-1,1,3/16);to(0,1,5/16);to(1,1,1/16);}
 /* the name: letters of 16 x 28 points, slanted, with a line below */
 const word='BOXER LEAGUE',w=20,x0=(W-word.length*w)/2+3|0;for(let y=152;y<H;y++)for(let x=0;x<W;x++)bit[y*W+x]=0;
 for(let y=0;y<28;y++)for(let x=0;x<W;x++){const on=(X,Y)=>{if(Y<0||Y>=28)return 0;const q=X-x0+((14-Y)>>2),n=Math.floor(q/w),c=Math.floor((q-n*w)/3.3);return n>=0&&n<word.length&&word[n]!==' '&&c<5&&LETTERS[word[n]][Y>>2][c]==='1';};if(on(x,y)&&!(y>13&&y<16))bit[(156+y)*W+x]=1;}
 for(let x=8;x<248;x++)for(const y of [187,188,190])if(y<190||x&1)bit[y*W+x]=1;
 const attr=[],COLOUR={skin:0x46,eye:0x47,hair:0x02,glove:0x42,shirt:0x45,sky:0x01};for(let r=0;r<24;r++)for(let c=0;c<32;c++){if(r>18){attr.push(r===23?0x42:r<21?0x46:0x44+(r>21?1:1));continue;}const v={};for(let y=0;y<8;y++)for(let x=0;x<8;x++){const i=(r*8+y)*W+c*8+x,m=mat[i];v[m]=(v[m]||0)+(m==='sky'?.45:m==='eye'?2.5:1)*(.15+grey[i]);}attr.push(COLOUR[Object.entries(v).sort((a,b)=>b[1]-a[1])[0][0]]);}
 const screen=new Uint8Array(6144);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(bit[y*W+x])screen[(y&0xc0)<<5|(y&7)<<8|(y&0x38)<<2|x>>3]|=128>>(x&7);
 return {screen,attr,bit};
};
if(require.main===module){const zlib=require('zlib'),fs=require('fs'),{bit,attr}=module.exports(),P=[[0,0,0],[0,0,205],[205,0,0],[205,0,205],[0,205,0],[0,205,205],[205,205,0],[205,205,205],[0,0,0],[0,0,255],[255,0,0],[255,0,255],[0,255,0],[0,255,255],[255,255,0],[255,255,255]],b=Buffer.alloc((W*2*3*2+1)*H*2);for(let y=0;y<H*2;y++)for(let x=0;x<W*4;x++){const bw=x>=W*2,X=(x%(W*2))>>1,Y=y>>1,a=attr[(Y>>3)*32+(X>>3)],c=bw?(bit[Y*W+X]?[215,215,215]:[0,0,0]):P[(bit[Y*W+X]?a&7:a>>3&7)|(a&64?8:0)];b.set(c,y*(W*4*3+1)+1+x*3);}
 const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0;}),crc=d=>{let c=~0;for(const v of d)c=T[(c^v)&255]^c>>>8;return ~c>>>0;},ch=(t,d)=>{const l=Buffer.alloc(4),c=Buffer.alloc(4),q=Buffer.concat([Buffer.from(t),d]);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(q));return Buffer.concat([l,q,c]);},I=Buffer.alloc(13);I.writeUInt32BE(W*4);I.writeUInt32BE(H*2,4);I[8]=8;I[9]=2;fs.writeFileSync(process.argv[2],Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',I),ch('IDAT',zlib.deflateSync(b)),ch('IEND',Buffer.alloc(0))]));}
