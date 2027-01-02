'use strict';
/* A small painter for the sprites of KARPATY: solids (tapered capsules, ellipsoids, flat plates) with depth, lit from the upper left,
 * shaded in the steps of a material's ramp with ordered dither, outlined. Drawn three times as large and averaged down. PNG out. GPL-3.0-only. */
const zlib=require('zlib'),fs=require('fs');
const S=3,L=(v=>{const n=Math.hypot(...v);return v.map(x=>x/n);})([-.55,-.65,.62]),BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const hash=(x,y,s=0)=>{let n=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s,982451653))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const noise=(x,y,s=0)=>{const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,a=hash(X,Y,s)+(hash(X+1,Y,s)-hash(X,Y,s))*fx,b=hash(X,Y+1,s)+(hash(X+1,Y+1,s)-hash(X,Y+1,s))*fx;return a+(b-a)*fy;};
/* a material: ramp from shadow to light; tex(x,y) shifts the step; shine adds a highlight */
const mat=(ramp,o={})=>({ramp:ramp.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))),shine:o.shine||0,tex:o.tex||null});
const M={
 bone:mat(['#2a2018','#5a4630','#8d7450','#bda578','#e0cda0','#f6ecc8'],{tex:(x,y)=>(noise(x/3,y/3,1)-.5)*.28}),
 dark:mat(['#08060a','#100c10','#181218']),
 mail:mat(['#0c0d12','#1c1e27','#30333f','#4a4e5c','#6e7382','#9a9eac'],{shine:.45,tex:(x,y)=>{const r=(y/2.2|0),u=((x+(r&1)*1.4)%2.8)/2.8,v=(y%2.2)/2.2;return Math.hypot(u-.5,v-.5)<.22?-.32:v<.35?.16:-.04;}}),
 steel:mat(['#12141c','#282d3a','#454d5e','#6c768a','#9ca6b8','#dce4f0'],{shine:.7,tex:(x,y)=>(noise(x/9,y/2,3)-.5)*.16}),
 rust:mat(['#150c0a','#2e1c16','#4a342c','#685650','#8a7c76','#b8b0aa'],{shine:.5,tex:(x,y)=>noise(x/3,y/3,5)>.62?-.25:(noise(x/6,y/6,6)-.5)*.2}),
 red:mat(['#1c0608','#3e0c10','#681416','#922018','#b83624','#d65c3c'],{tex:(x,y)=>(noise(x/6,y/18,7)-.5)*.5+(noise(x/1.5,y/1.5,8)-.5)*.14}),
 gold:mat(['#3a2408','#6e4a10','#a87818','#d8a828','#f4d458','#fff0a0'],{shine:.6}),
 leather:mat(['#140a06','#2c180c','#4a2a14','#6a401e','#8c5a2c','#b07c44'],{shine:.25,tex:(x,y)=>(noise(x/2,y/2,9)-.5)*.3}),
 wood:mat(['#160c06','#33200e','#55361a','#7a5028','#9e6e3a','#c49456'],{tex:(x,y)=>(noise(x/1.6,y/14,10)-.5)*.6}),
 wrap:mat(['#1a0806','#3c120c','#601e12','#86301c','#a84a2c'],{tex:(x,y)=>((x+y)%6<1.4?-.35:0)}),
};
class Canvas{
 constructor(w,h,k=1,dx=0){this.dx=dx;this.w=Math.round(w*k);this.h=Math.round(h*k);this.k=S*k;const n=this.w*S*this.h*S;this.z=new Float32Array(n).fill(-1e9);this.c=new Int32Array(n).fill(-1);}
 /* l: light 0..1 */
 set(i,X,Y,z,m,nx,ny,nz){
  if(z<=this.z[i])return;const x=X/S,y=Y/S,d=nx*L[0]+ny*L[1]+nz*L[2];
  let l=.2+.68*Math.max(0,d)+.08*nz+(m.tex?m.tex(x,y):0)+m.shine*Math.max(0,d)**8*.55;
  const n=m.ramp.length-1,v=Math.max(0,Math.min(1,l))*n,k=Math.min(n,Math.floor(v+(BAYER[((y|0)&3)<<2|((x|0)&3)]+.5)/16)),c=m.ramp[k];
  this.z[i]=z;this.c[i]=c[0]<<16|c[1]<<8|c[2];
 }
 each(x0,y0,x1,y1,f){const W=this.w*S,k=this.k,dx=this.dx;x0+=dx;x1+=dx;for(let Y=Math.max(0,y0*k|0);Y<Math.min(this.h*S,Math.ceil(y1*k));Y++)for(let X=Math.max(0,x0*k|0);X<Math.min(W,Math.ceil(x1*k));X++)f(Y*W+X,X,Y,(X+.5)/k-dx,(Y+.5)/k);}
 /* from a=[x,y,z] to b, radius ra to rb */
 capsule(a,b,ra,rb,m){const r=Math.max(ra,rb),dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy||1e-6;
  this.each(Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r,(i,X,Y,x,y)=>{
   const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/len)),R=ra+(rb-ra)*t,px=x-a[0]-dx*t,py=y-a[1]-dy*t,d=px*px+py*py;if(d>R*R)return;const h=Math.sqrt(R*R-d);this.set(i,X,Y,a[2]+(b[2]-a[2])*t+h,m,px/R,py/R,h/R);});}
 /* centre, radii, turned by ang */
 ball([cx,cy,cz],rx,ry,m,ang=0){const co=Math.cos(ang),si=Math.sin(ang),r=Math.max(rx,ry);
  this.each(cx-r,cy-r,cx+r,cy+r,(i,X,Y,x,y)=>{const u=((x-cx)*co+(y-cy)*si)/rx,v=(-(x-cx)*si+(y-cy)*co)/ry,d=u*u+v*v;if(d>1)return;const h=Math.sqrt(1-d),nx=u*co-v*si,ny=u*si+v*co;this.set(i,X,Y,cz+h*Math.min(rx,ry),m,nx,ny,h);});}
 /* a flat polygon at depth z, facing n (turned to the eye), its rim bevelled */
 plate(pts,z,m,n=[0,0,1],bevel=1.6){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),ln=Math.hypot(...n),nn=n.map(v=>v/ln);
  this.each(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),(i,X,Y,x,y)=>{let inside=false,near=1e9,ex=0,ey=0;
   for(let k=0,j=pts.length-1;k<pts.length;j=k++){const [ax,ay]=pts[j],[bx,by]=pts[k];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),px=x-ax-dx*t,py=y-ay-dy*t,d=Math.hypot(px,py);if(d<near){near=d;ex=-px/(d||1);ey=-py/(d||1);}}
   if(!inside)return;const e=bevel&&near<bevel?1-near/bevel:0;this.set(i,X,Y,z,m,nn[0]+ex*e*.8,nn[1]+ey*e*.8,nn[2]);});}
 /* down to w x h: a pixel is there when half of it is; outline of dark around the figure */
 image(outline=true){const {w,h}=this,p=Array(w*h).fill(null),depth=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const got=new Map();let n=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=(y*S+j)*w*S+x*S+i,c=this.c[k];if(c<0)continue;n++;got.set(c,(got.get(c)||0)+1);depth[y*w+x]=Math.max(n===1?-1e9:depth[y*w+x],this.z[k]);}
   if(n*2>=S*S){let best,top=0;for(const [c,k] of got)if(k>top){top=k;best=c;}p[y*w+x]=[best>>16,best>>8&255,best&255];}}
  if(outline){const q=p.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;
       if(!p[i]&&p[j]){q[i]=[12,8,10];break;}if(p[i]&&p[j]&&depth[j]-depth[i]>7){q[i]=p[i].map(v=>v*.45|0);break;}}}return {w,h,p:q};}
  return {w,h,p};}
}
const crc=(()=>{const t=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0;});return b=>{let c=0xffffffff;for(const v of b)c=t[(c^v)&255]^c>>>8;return (c^0xffffffff)>>>0;};})();
/* RGBA PNG */
function save(file,{w,h,p}){const raw=Buffer.alloc((w*4+1)*h);p.forEach((c,i)=>{if(c){const a=(i/w|0)*(w*4+1)+1+(i%w)*4;raw[a]=c[0];raw[a+1]=c[1];raw[a+2]=c[2];raw[a+3]=255;}});
 const chunk=(t,d)=>{const b=Buffer.alloc(d.length+12);b.writeUInt32BE(d.length);b.write(t,4);d.copy(b,8);b.writeUInt32BE(crc(b.subarray(4,8+d.length)),8+d.length);return b;};
 const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;
 fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
module.exports={Canvas,M,mat,save,hash,noise};
