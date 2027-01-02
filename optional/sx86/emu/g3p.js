/* SuperXT DREAM: G3P V3, the drawing commands of SPEC 9 (state, primitives, textured triangles, sprites, tilemaps, SPAN and
 * COLUMN for 2.5D, LightCLUT, BlendCLUT, command lists) and the collision unit COL.* of SPEC 13. docs/G3P.md. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{ALINE}=node?require('../development/isa.js'):root.SX86ISA;
const W=640,H=360;
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const signed=v=>v<<16>>16;
class G3P{
 constructor(card){
  this.card=card;
  /* LightCLUT[bank 16][level 16][colour] and BlendCLUT[source][destination]; a program may write both */
  this.light=new Uint8Array(65536);this.blend=new Uint8Array(65536);
  for(let b=0;b<16;b++)for(let l=0;l<16;l++)for(let c=0;c<256;c++)this.light[b<<12|l<<8|c]=(c&0xf0)|((c&15)*l/15+.5|0);
  for(let s=0;s<256;s++)for(let d=0;d<256;d++)this.blend[s<<8|d]=(s&0xf0)===(d&0xf0)?(s&0xf0)|((s&15)+(d&15)+1>>1):(s&0xf0)|Math.min(15,((s&15)+(d&15)+1>>1));
  this.reset();
 }
 reset(){this.target=0;this.view=[0,0,W,H];this.scissor=[0,0,W,H];this.tex={at:0,fmt:0,ws:6,hs:6,add:0,persp:false};this.bank=0;this.level=255;this.dither=false;this.mode=0;this.depth=1;this.stencil=0;this.st=null;this.fence=0;}
 /* the buffer drawn into, its scale and the clip rectangle in its pixels */
 frame(){
  const over=this.target===1,m=this.card.screen(),s=over?1:m.w/W,[vx,vy,vw,vh]=this.view,[cx,cy,cw,ch]=this.scissor;
  return {buf:over?this.card.over:this.card.fb[this.card.back],s,z:!over&&this.depth?this.card.z:null,
   x0:Math.max(0,Math.max(vx,cx)*s|0),y0:Math.max(0,Math.max(vy,cy)*s|0),x1:Math.min(over?W:m.w,(Math.min(vx+vw,cx+cw))*s|0),y1:Math.min(over?H:m.h,(Math.min(vy+vh,cy+ch))*s|0),ox:vx,oy:vy};
 }
 shade(c,level,x,y){
  if(this.dither)level=Math.min(255,level+BAYER[(y&3)<<2|x&3]);
  return level>=255&&!this.bank?c:this.light[this.bank<<12|(level>>4)<<8|c];
 }
 put(f,i,x,y,c,z){
  if(this.stencil){const st=this.st||(this.st=new Uint8Array(W*H));if(this.stencil===1){st[i]=1;return;}if(st[i]!==(this.stencil===2?1:0))return;}
  if(f.z){if(z>=f.z[i])return;if(this.depth===1)f.z[i]=z;}
  f.buf[i]=this.mode===2?this.blend[c<<8|f.buf[i]]:c;
 }
 texel(u,v){const t=this.tex;return this.card.video.texel(t.fmt,t.at,1<<t.ws,u&(1<<t.ws)-1,v&(1<<t.hs)-1);}
 /* v: three of {x,y,z,u,v,l}; colour or, when it is null, the texture */
 triangle(v,colour){
  const f=this.frame(),[A,B,C]=v.map(p=>({...p,x:(p.x+f.ox)*f.s,y:(p.y+f.oy)*f.s}));
  const area=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);if(!area)return;
  const x0=Math.max(f.x0,Math.floor(Math.min(A.x,B.x,C.x))),x1=Math.min(f.x1,Math.ceil(Math.max(A.x,B.x,C.x))),y0=Math.max(f.y0,Math.floor(Math.min(A.y,B.y,C.y))),y1=Math.min(f.y1,Math.ceil(Math.max(A.y,B.y,C.y)));
  const persp=this.tex.persp&&colour===null&&A.z&&B.z&&C.z,q=[A,B,C].map(p=>persp?1/p.z:1),inv=1/area;
  for(let y=y0;y<y1;y++)for(let x=x0,i=y*W+x0;x<x1;x++,i++){
   const px=x+.5,py=y+.5,a=((B.x-px)*(C.y-py)-(B.y-py)*(C.x-px))*inv,b=((C.x-px)*(A.y-py)-(C.y-py)*(A.x-px))*inv,c=1-a-b;
   if(a<0||b<0||c<0)continue;
   let k=colour;
   if(k===null){let wa=a*q[0],wb=b*q[1],wc=c*q[2];if(persp){const s=wa+wb+wc;wa/=s;wb/=s;wc/=s;}
    k=this.texel(wa*A.u+wb*B.u+wc*C.u|0,wa*A.v+wb*B.v+wc*C.v|0);if(!k&&this.mode)continue;k=(k+this.tex.add)&255;}
   this.put(f,i,x,y,this.shade(k,a*A.l+b*B.l+c*C.l|0,x,y),a*A.z+b*B.z+c*C.z|0);
  }
 }
 /* a rectangle x,y,w,h of the 640×360 space in pixels of the target, clipped */
 rect(f,x,y,w,h){return [Math.max(f.x0,(x+f.ox)*f.s|0),Math.max(f.y0,(y+f.oy)*f.s|0),Math.min(f.x1,(x+f.ox+w)*f.s|0),Math.min(f.y1,(y+f.oy+h)*f.s|0)];}
 fill(x,y,w,h,c,z){const f=this.frame(),[a,b,d,e]=this.rect(f,x,y,w,h);for(let Y=b;Y<e;Y++)for(let X=a;X<d;X++)this.put(f,Y*W+X,X,Y,this.shade(c,this.level,X,Y),z);}
 line(x0,y0,x1,y1,c){
  const f=this.frame();let x=(x0+f.ox)*f.s|0,y=(y0+f.oy)*f.s|0;const tx=(x1+f.ox)*f.s|0,ty=(y1+f.oy)*f.s|0,dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1;
  for(let err=dx+dy,n=0;n<4096;n++){if(x>=f.x0&&x<f.x1&&y>=f.y0&&y<f.y1)this.put(f,y*W+x,x,y,c,0);if(x===tx&&y===ty)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
 }
 /* one row of a floor: u,v at x0 and their steps a pixel of the 640 space, 16.16 */
 span(x0,y,x1,u,v,du,dv,level,z,height){
  const f=this.frame(),[a,b,d,e]=this.rect(f,x0,y,x1-x0,height||1),step=65536*f.s;
  for(let Y=b;Y<e;Y++){let U=u+du*(a/f.s-x0-f.ox),V=v+dv*(a/f.s-x0-f.ox);
   for(let X=a;X<d;X++,U+=du/f.s,V+=dv/f.s){let c=this.texel(Math.floor(U/65536),Math.floor(V/65536));if(!c&&this.mode)continue;this.put(f,Y*W+X,X,Y,this.shade((c+this.tex.add)&255,level,X,Y),z);}}
 }
 /* one stripe of a wall: v at y0 and its step a line, 16.16 */
 column(x,y0,y1,u,v,dv,level,z,width){
  const f=this.frame(),[a,b,d,e]=this.rect(f,x,y0,width||1,y1-y0);
  for(let Y=b;Y<e;Y++){const c=this.texel(u,Math.floor((v+dv*(Y/f.s-y0-f.oy))/65536));if(!c&&this.mode)continue;const k=(c+this.tex.add)&255;
   for(let X=a;X<d;X++)this.put(f,Y*W+X,X,Y,this.shade(k,level,X,Y),z);}
 }
 sprite(x,y,z,w,h,at,fmt,add,scale,angle){
  const old=this.tex,mode=this.mode,log=n=>31-Math.clz32(n);
  this.tex={at,fmt,ws:log(w),hs:log(h),add,persp:false};if(!this.mode)this.mode=1;
  const k=(scale||256)/256,co=Math.cos(angle*Math.PI/32768),si=Math.sin(angle*Math.PI/32768),cx=x+w*k/2,cy=y+h*k/2;
  const q=[[-1,-1,0,0],[1,-1,w,0],[1,1,w,h],[-1,1,0,h]].map(([i,j,u,v])=>{const dx=i*w*k/2,dy=j*h*k/2;return {x:cx+dx*co-dy*si,y:cy+dx*si+dy*co,z,u,v,l:this.level};});
  this.triangle([q[0],q[1],q[2]],null);this.triangle([q[0],q[2],q[3]],null);this.tex=old;this.mode=mode;
 }
 tilemap(map,gfx,shift,sizes,sx,sy,x,y,w,h){
  const f=this.frame(),[a,b,d,e]=this.rect(f,x,y,w,h),m=this.card.ram,size=1<<shift,wide=sizes&31,mx=(size<<wide)-1,my=(size<<(sizes>>8&31))-1;
  for(let Y=b;Y<e;Y++){const v=((Y/f.s-y-f.oy|0)+sy)&my;
   for(let X=a;X<d;X++){const u=((X/f.s-x-f.ox|0)+sx)&mx,at=(map+(((v>>shift)<<wide)+(u>>shift))*2)&0xffffe,t=m[at]<<8|m[at+1];
    const tu=t&0x4000?size-1-(u&size-1):u&size-1,tv=t&0x8000?size-1-(v&size-1):v&size-1,c=m[(gfx+(t&1023)*size*size+tv*size+tu)&0xfffff];
    if(!c&&this.mode)continue;this.put(f,Y*W+X,X,Y,this.shade(c,this.level,X,Y),0);}}
 }
 warp(x,y,w,h,amp,length,phase){
  const f=this.frame(),[a,b,d,e]=this.rect(f,x,y,w,h);if(d<=a)return;
  for(let Y=b;Y<e;Y++){const shift=Math.round(Math.sin((Y/f.s+phase)*2*Math.PI/(length||64))*amp*f.s),row=f.buf.slice(Y*W+a,Y*W+d),n=row.length;for(let X=0;X<n;X++)f.buf[Y*W+a+X]=row[((X+shift)%n+n)%n];}
 }
 copy(sx,sy,dx,dy,w,h){
  const f=this.frame(),s=f.s,n=w*s|0,rows=h*s|0,part=[];for(let y=0;y<rows;y++)part.push(f.buf.slice(((sy*s|0)+y)*W+(sx*s|0),((sy*s|0)+y)*W+(sx*s|0)+n));
  const [a,b,d,e]=this.rect(f,dx,dy,w,h),left=(dx+f.ox)*s|0,top=(dy+f.oy)*s|0;for(let Y=b;Y<e;Y++)for(let X=a;X<d;X++){const v=part[Y-top]?.[X-left];if(v!==undefined)f.buf[Y*W+X]=v;}
 }
 /* BLIT: a rectangle of a RAW8 picture with any length of line, scaled into the target; with key, colour 0 is left out */
 blit(x,y,w,h,at,stride,sx,sy,sw,sh,key){
  const f=this.frame(),[a,b,d,e]=this.rect(f,x,y,w,h),bx=(x+f.ox)*f.s,by=(y+f.oy)*f.s,du=sw/(w*f.s),dv=sh/(h*f.s),card=this.card;
  for(let Y=b;Y<e;Y++){const row=at+(sy+((Y+.5-by)*dv|0))*stride+sx;for(let X=a;X<d;X++){const c=card.read8(row+((X+.5-bx)*du|0));if(c||!key)f.buf[Y*W+X]=c;}}
 }
 /* MESH: the geometry is done by the card. A run of records [op][length][3 corners x,y,z as 8.8, low byte first][material], op 28h with a normal
  * of three signed bytes behind it (such a face is culled and lit: 8 shades from the material on). Parameters: L address, bytes, centre x, y,
  * focal x, y, near, light x, y, z, ambient 0-7, L table of material -> colour, flags (1 = smooth shading by screen height, bits 8-11 the LightCLUT bank of it;
  * 2 = fog, bits 12-15 its bank, then words 27-29: the metres where it begins and is full, the lowest level), 12 words of matrix 8.8. */
 mesh(p){
  const card=this.card,m=card.ram,s=i=>signed(p[i]),long=i=>p[i]*65536+p[i+1],at=long(0),len=p[2],cx=s(3),cy=s(4),fx=p[5],fy=p[6],near=p[7]||1,L=[s(8),s(9),s(10)],amb=p[11],table=long(12),smooth=p[14]&1,M=Array.from({length:12},(_,i)=>s(15+i));
  const byte=a=>m[a&0xfffff],word=a=>(byte(a)|byte(a+1)<<8)<<16>>16,char=a=>byte(a)<<24>>24,clamp=v=>v<-12000?-12000:v>12000?12000:v;let faces=0;
  for(let a=at;a<at+len;){
   const op=byte(a),n=byte(a+1),d=a+2;a=d+n;if(op!==0x22&&op!==0x28)continue;faces++;
   const cam=[0,6,12].map(o=>{const x=word(d+o),y=word(d+o+2),z=word(d+o+4);return [0,4,8].map(r=>Math.floor((M[r]*x+M[r+1]*y+M[r+2]*z)/256)+M[r+3]);});
   const q=[];for(let i=0;i<3;i++){const u=cam[i],v=cam[(i+1)%3],iu=u[2]>=near,iv=v[2]>=near;if(iu)q.push(u);if(iu!==iv){const [i0,o0]=iu?[u,v]:[v,u],t=(near-i0[2])/(o0[2]-i0[2]);q.push([i0[0]+(o0[0]-i0[0])*t,i0[1]+(o0[1]-i0[1])*t,near]);}}
   if(q.length<3)continue;const pt=q.map(([x,y,z])=>[clamp(cx+Math.floor(x*fx/z)),clamp(cy+Math.floor(y*fy/z))]);
   if(pt.every(v=>v[0]<0)||pt.every(v=>v[0]>=W)||pt.every(v=>v[1]<0)||pt.every(v=>v[1]>=H))continue;
   let mat=byte(d+18);
   if(op===0x28){let area=0;for(let i=0;i<pt.length;i++){const u=pt[i],v=pt[(i+1)%pt.length];area+=u[0]*v[1]-v[0]*u[1];}if(area<=0)continue;
    const nx=char(d+19),ny=char(d+20),nz=char(d+21);let lit=0;for(let r=0;r<3;r++)lit+=((M[r*4]*nx+M[r*4+1]*ny+M[r*4+2]*nz)>>8)*L[r];mat+=Math.min(7,(lit>0?lit>>11:0)+amb);}
   const colour=m[(table+mat)&0xfffff],mid=(pt[0][1]+pt[1][1]+pt[2][1])/3,bank=this.bank;
   /* fog: the farther the face, the lower its level in the fog's bank; 255 is clear */
   let fog=255;if(p[14]&2){const z=(cam[0][2]+cam[1][2]+cam[2][2])/768,a=p[27],b=p[28];if(z>a)fog=Math.max(p[29]|0,255-(255-(p[29]|0))*(z-a)/(b-a)|0);}
   const shaded=fog===255&&smooth&&op===0x28;if(shaded)this.bank=p[14]>>8&15;else if(fog<255)this.bank=p[14]>>12&15;
   /* flag 4: the corners keep their distance for the depth test; flag 8: smooth shading about the screen line in word 27 */
   for(let i=1;i+1<pt.length;i++){const v=[0,i,i+1].map(k=>{const [x,y]=pt[k];return {x,y,z:p[14]&4?Math.max(0,Math.min(65535,q[k][2]|0)):0,u:0,v:0,l:shaded?(p[14]&8?Math.max(56,Math.min(255,170+(s(27)-y)*3)):Math.max(80,Math.min(255,200+(mid-y)*5))):fog<255?fog:this.level};});this.triangle(v,colour);}
   this.bank=bank;
  }
  card.cpu.cycles+=16+faces*24;card.tris+=faces;
 }
 /* one command with its parameter words; true ends a list */
 exec(op,p){
  const s=i=>signed(p[i]),long=i=>p[i]*65536+p[i+1],s32=i=>long(i)|0,card=this.card;
  const vertices=(n,size)=>Array.from({length:n},(_,k)=>{const i=k*size;return {x:s(i),y:s(i+1),z:p[i+2],u:size>4?s(i+3):0,v:size>4?s(i+4):0,l:size===4?p[i+3]:size===6?p[i+5]:this.level};});
  switch(op){
   case 0x10:this.target=p[0]&1;break;
   case 0x11:this.view=[s(0),s(1),p[2],p[3]];break;
   case 0x12:this.scissor=[s(0),s(1),p[2],p[3]];break;
   case 0x13:this.tex={at:long(0),fmt:p[2]&3,ws:p[3]&15,hs:p[4]&15,add:p[5]&255,persp:!!(p[6]&1)};break;
   case 0x14:this.bank=p[0]&15;this.level=Math.min(255,p[1]);this.dither=!!p[2];break;
   case 0x15:this.mode=p[0]%3;break;
   case 0x16:this.depth=p[0]%3;break;
   case 0x17:this.stencil=p[0]&3;if(p[0]&4&&this.st)this.st.fill(0);break;
   case 0x18:card.z.fill(0xffff);break;
   case 0x19:this.fill(s(0),s(1),p[2],p[3],p[4]&255,p[5]||0);break;
   case 0x1a:this.line(s(0),s(1),s(2),s(3),p[4]&255);break;
   case 0x1b:this.triangle(vertices(3,3).map(v=>({...v,l:this.level})),p[9]&255);break;
   case 0x1c:this.triangle(vertices(3,4),p[12]&255);break;
   case 0x1d:this.triangle(vertices(3,5),null);break;
   case 0x1e:this.triangle(vertices(3,6),null);break;
   case 0x1f:{const old=this.mode;this.mode=2;this.triangle(vertices(3,5),null);this.mode=old;break;}
   case 0x20:{const v=vertices(4,5);this.triangle([v[0],v[1],v[2]],null);this.triangle([v[0],v[2],v[3]],null);break;}
   case 0x21:case 0x22:case 0x23:this.sprite(s(0),s(1),p[2],p[3],p[4],long(5),p[7]&3,p[8]&255,op>0x21?p[9]:256,op>0x22?p[10]:0);break;
   case 0x24:{const m=card.ram;for(let n=0,a=long(0);n<Math.min(p[2],1024);n++,a+=22){const q=Array.from({length:11},(_,i)=>m[(a+i*2)&0xfffff]<<8|m[(a+i*2+1)&0xfffff]);this.exec(0x23,q);}break;}
   case 0x25:this.tilemap(long(0),long(2),p[4]&7,p[5],s(6),s(7),s(8),s(9),p[10],p[11]);break;
   case 0x26:this.span(s(1),s(0),s(2),s32(3),s32(5),s32(7),s32(9),Math.min(255,p[11]),p[12],p[13]);break;
   case 0x27:this.column(s(0),s(1),s(2),p[3],s32(4),s32(6),Math.min(255,p[8]),p[9],p[10]);break;
   case 0x28:this.warp(s(0),s(1),p[2],p[3],s(4),p[5],p[6]);break;
   case 0x29:this.copy(s(0),s(1),s(2),s(3),p[4],p[5]);break;
   case 0x30:this.mesh(p);break;
   case 0x2f:this.blit(s(0),s(1),p[2],p[3],long(4),p[6],p[7],p[8],p[9],p[10],p[11]&1);break;
   case 0x2a:{const v=p[1],r=(v>>11)*255/31|0,g=(v>>5&63)*255/63|0,b=(v&31)*255/31|0;card.pal[p[0]&255]=(0xff000000|b<<16|g<<8|r)>>>0;card.lutKey=null;break;}
   case 0x2b:card.fade={colour:p[0],amount:Math.min(256,p[1])};card.lutKey=null;break;
   case 0x2c:this.fence=p[0];break;
   case 0x2d:card.flip=true;break;
   case 0x05:{const q=card.port;for(let i=0;i<6;i++)q[16+i]=p[i];card.command(5);break;}
   default:return true;
  }
  return false;
 }
 /* a command list in Fast RAM: words op, n, n parameters; 2Eh (or anything unknown) ends it */
 list(at){
  const m=this.card.ram,word=a=>m[a&0xfffff]<<8|m[(a+1)&0xfffff];
  for(let k=0;k<8192;k++){const op=word(at),n=word(at+2);if(n>48)return;const p=Array.from({length:n},(_,i)=>word(at+4+i*2));at+=4+n*2;if(this.exec(op,p))return;}
 }
 /* ---- COL.*: A0 the first object, A1 the second (words), D0 the answer; docs/G3P.md */
 collide(op,cpu){
  const d=cpu.d,a=cpu.a,card=this.card,words=(at,n)=>Array.from({length:n},(_,i)=>signed(card.read16(at+i*2)));
  const box=(p,q,dim)=>{for(let k=0;k<dim;k++)if(!(p[k]<q[k]+q[k+dim]&&q[k]<p[k]+p[k+dim]))return false;return true;};
  const slab=(o,dir,b,dim)=>{let near=0,far=Infinity;for(let k=0;k<dim;k++){const lo=b[k],hi=b[k]+b[k+dim];if(!dir[k]){if(o[k]<lo||o[k]>hi)return null;continue;}let t1=(lo-o[k])/dir[k],t2=(hi-o[k])/dir[k];if(t1>t2)[t1,t2]=[t2,t1];near=Math.max(near,t1);far=Math.min(far,t2);if(near>far)return null;}return near;};
  const hit=(t)=>{d[0]=t===null?0:1;if(t!==null)d[1]=Math.min(0x7fffffff,Math.round(t*65536));};
  const round=dim=>{const p=words(a[0],dim+1),q=words(a[1],dim+1);let s=0;for(let k=0;k<dim;k++)s+=(p[k]-q[k])**2;d[0]=s<(p[dim]+q[dim])**2?1:0;d[1]=s|0;};
  cpu.cycles+=24;
  switch(op){
   case ALINE['col.aabb2']:d[0]=box(words(a[0],4),words(a[1],4),2)?1:0;break;
   case ALINE['col.aabb3']:d[0]=box(words(a[0],6),words(a[1],6),3)?1:0;break;
   case ALINE['col.circle']:round(2);break;
   case ALINE['col.sphere']:round(3);break;
   case ALINE['col.ray2']:{const r=words(a[0],4);hit(slab(r.slice(0,2),r.slice(2),words(a[1],4),2));break;}
   case ALINE['col.ray3']:{const r=words(a[0],6);hit(slab(r.slice(0,3),r.slice(3),words(a[1],6),3));break;}
   case ALINE['col.segment']:{const [ax,ay,bx,by]=words(a[0],4),[cx,cy,ex,ey]=words(a[1],4),rx=bx-ax,ry=by-ay,sx=ex-cx,sy=ey-cy,den=rx*sy-ry*sx;d[0]=0;
    if(den){const t=((cx-ax)*sy-(cy-ay)*sx)/den,u=((cx-ax)*ry-(cy-ay)*rx)/den;if(t>=0&&t<=1&&u>=0&&u<=1){d[0]=1;d[1]=Math.round(ax+rx*t);d[2]=Math.round(ay+ry*t);}}break;}
   case ALINE['col.tri']:{const r=words(a[0],6),t=words(a[1],9),o=r.slice(0,3),dir=r.slice(3),sub=(p,q)=>p.map((v,i)=>v-q[i]),cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
    const v0=t.slice(0,3),e1=sub(t.slice(3,6),v0),e2=sub(t.slice(6),v0),h=cross(dir,e2),det=dot(e1,h);let found=null;
    if(det){const s=sub(o,v0),u=dot(s,h)/det,q=cross(s,e1),v=dot(dir,q)/det,k=dot(e2,q)/det;if(u>=0&&v>=0&&u+v<=1&&k>=0)found=k;}hit(found);break;}
   case ALINE['col.mask']:{ /* x,y,w,h and the address of the picture, RAW8 with 0 empty */
    const get=at=>{const [x,y,w,h]=words(at,4);return {x,y,w,h,at:card.read16(at+8)*65536+card.read16(at+10)};},p=get(a[0]),q=get(a[1]);d[0]=0;
    for(let y=Math.max(p.y,q.y);y<Math.min(p.y+p.h,q.y+q.h)&&!d[0];y++)for(let x=Math.max(p.x,q.x);x<Math.min(p.x+p.w,q.x+q.w);x++){cpu.cycles++;if(card.read8(p.at+(y-p.y)*p.w+x-p.x)&&card.read8(q.at+(y-q.y)*q.w+x-q.x)){d[0]=1;break;}}break;}
   case ALINE['col.batch']:{ /* box A0 against D0 boxes at A1; hit indices to A2 unless it is 0 */
    const one=words(a[0],4),n=d[0]&0xffff;let hits=0,first=-1;for(let i=0;i<n;i++)if(box(one,words(a[1]+i*8,4),2)){if(first<0)first=i;if(a[2])card.write16(a[2]+hits*2,i);hits++;}d[0]=hits;d[1]=first;cpu.cycles+=n*6;break;}
   case ALINE['col.grid']:{ /* A0: from x,y to x,y in cells 8.8; A1: the bytes of the map; D0 width | height<<16.
      Answer D0 the cell hit (0 none), D1 its index, D2 where on the way (16.16), D3 the place on the wall 0-255, +256 for a wall running north-south */
    const [x0,y0,x1,y1]=words(a[0],4).map(v=>v/256),width=d[0]&0xffff,height=d[0]>>>16,dx=x1-x0,dy=y1-y0;let cx=Math.floor(x0),cy=Math.floor(y0),t=0,side=0;
    const sx=dx<0?-1:1,sy=dy<0?-1:1,gx=dx?Math.abs(1/dx):Infinity,gy=dy?Math.abs(1/dy):Infinity;let nx=dx?(dx<0?x0-cx:cx+1-x0)*gx:Infinity,ny=dy?(dy<0?y0-cy:cy+1-y0)*gy:Infinity;
    d[0]=0;
    for(let n=0;n<512;n++){
     if(nx<ny){t=nx;nx+=gx;cx+=sx;side=1;}else{t=ny;ny+=gy;cy+=sy;side=0;}
     if(t>1||cx<0||cy<0||cx>=width||cy>=height)break;cpu.cycles+=4;
     const c=card.read8(a[1]+cy*width+cx);
     if(c){const along=side?y0+dy*t:x0+dx*t;d[0]=c;d[1]=cy*width+cx;d[2]=Math.round(t*65536);d[3]=(along-Math.floor(along))*256&255|side<<8;break;}
    }
    break;}
   default:return false;
  }
  return true;
 }
}
const api={G3P};if(node)module.exports=api;else root.SX86G3P=api;
})(typeof globalThis!=='undefined'?globalThis:this);
