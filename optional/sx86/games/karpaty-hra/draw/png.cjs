'use strict';
/* KARPATY 1476: reading a PNG (8 bits, RGB or RGBA) and averaging a rectangle of it. GPL-3.0-only. */
const fs=require('fs'),zlib=require('zlib');
function png(file){const b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20),n=b[25]===6?4:3,idat=[];for(let a=8;a<b.length;){const l=b.readUInt32BE(a);if(b.toString('ascii',a+4,a+8)==='IDAT')idat.push(b.subarray(a+8,a+8+l));a+=12+l;}
 const raw=zlib.inflateSync(Buffer.concat(idat)),s=w*n,out=Buffer.alloc(s*h);
 for(let y=0;y<h;y++){const f=raw[y*(s+1)];for(let x=0;x<s;x++){let v=raw[y*(s+1)+1+x];const a=x>=n?out[y*s+x-n]:0,u=y?out[(y-1)*s+x]:0,c=x>=n&&y?out[(y-1)*s+x-n]:0;
   if(f===1)v+=a;else if(f===2)v+=u;else if(f===3)v+=(a+u)>>1;else if(f===4){const p=a+u-c,pa=Math.abs(p-a),pb=Math.abs(p-u),pc=Math.abs(p-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?u:c;}out[y*s+x]=v;}}
 return {w,h,n,data:out,at:(x,y)=>{const i=(Math.max(0,Math.min(h-1,y|0))*w+Math.max(0,Math.min(w-1,x|0)))*n;return [out[i],out[i+1],out[i+2]];}};}
/* a sprite as {w,h,p}, clear pixels null */
const load=file=>{const i=png(file);return {w:i.w,h:i.h,p:Array.from({length:i.w*i.h},(_,k)=>{const a=k*i.n;return i.n===4&&i.data[a+3]<128?null:[i.data[a],i.data[a+1],i.data[a+2]];})};};
const inside=(poly,x,y)=>{let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)r=!r;}return r;};
/* the rectangle x0,y0,x1,y1 of a PNG averaged into w x h; poly: what stays */
function cut(img,[x0,y0,x1,y1],w,h,poly){const p=[],dx=(x1-x0)/w,dy=(y1-y0)/h,N=3;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=[0,0,0];let n=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=x0+(x+(i+.5)/N)*dx,Y=y0+(y+(j+.5)/N)*dy;if(poly&&!inside(poly,X,Y))continue;const c=img.at(X,Y);s[0]+=c[0];s[1]+=c[1];s[2]+=c[2];n++;}
  p.push(n*2>=N*N?s.map(v=>v/n|0):null);}
 return {w,h,p};}
module.exports={png,load,cut,inside};
