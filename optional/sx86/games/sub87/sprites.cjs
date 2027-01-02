'use strict';
// Race Sub-87 on sx86: the small pictures, painted again for 640 x 360 — lit bodies with highlights and dark rims, anti-aliased by
// sampling 4 x 4, glows thinned by an ordered dither (index 0 is see-through, there is no half transparency in a blit). GPL-3.0-only.
const hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
const mix=(a,b,t)=>{t=Math.max(0,Math.min(1,t));return a.map((v,i)=>v+(b[i]-v)*t);};
const ramp=(cols,t)=>{t=Math.max(0,Math.min(.999,t))*(cols.length-1);const i=t|0;return mix(cols[i],cols[i+1],t-i);};
const R=(...s)=>s.map(hex);
const BLUE=R('061030','123a80','1f7ad0','59c8f0','d8fbff'),RED=R('3a0508','90140c','e2461a','ff9a24','ffe867'),STEEL=R('0b0f18','2a3444','55657a','93a6bc','e8f2ff'),
 GOLD=R('3c1e04','8a4e08','d6901a','ffd23a','fffbd0'),GREEN=R('04220e','0d5a26','259a3c','6fdc58','e2ffc0'),VIOLET=R('1c0730','4d1a72','8a3cb4','d372e0','ffd8fb'),
 CYAN=R('03283c','0a6d8c','17b7cc','7ff2ee','ffffff'),PINK=R('3a0a26','8c2457','d24a86','ff8ec0','ffe6f2'),BROWN=R('1a0d05','44240e','76441c','a96b30','dca362');
const L=(()=>{const v=[-.55,-.65,.52],n=Math.hypot(...v);return v.map(c=>c/n);})();
/* a body whose normal is (nx,ny,nz): diffuse, highlight, and a cold light from the water on the lower rim */
const lit=(cols,nx,ny,nz)=>{const d=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2]),s=Math.pow(Math.max(0,(2*d*nz)-L[2]),18);let c=ramp(cols,.12+d*.68);
 c=mix(c,[255,255,255],s*.85);return mix(c,[40,150,190],Math.max(0,ny)*Math.pow(1-nz,2)*.7);};
const ball=(x,y,r,cols,ry=r)=>{const u=x/r,v=y/ry,q=u*u+v*v;return q>1?null:lit(cols,u,v,Math.sqrt(1-q));};
const rim=(c,x,y,r,ry=r)=>c&&(Math.hypot(x/r,y/ry)>1-1.6/Math.min(r,ry)?mix(c,[2,6,16],.55):c);
/* a rod from a to b with round ends */
const rod=(x,y,ax,ay,bx,by,r0,r1,cols)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),r=r0+(r1-r0)*t,px=x-ax-dx*t,py=y-ay-dy*t,d=Math.hypot(px,py);
 return d>r?null:lit(cols,px/r,py/r,Math.sqrt(1-(d/r)**2));};
const first=(...a)=>{for(const f of a){const v=typeof f==='function'?f():f;if(v)return v;}return null;};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const glow=(x,y,r,cols,i,j,power=1.6)=>{const d=Math.hypot(x,y)/r;if(d>=1)return null;const a=Math.pow(1-d,power)*1.7;return a<BAYER[(j&3)*4+(i&3)]?null:ramp(cols,1-d*.9);};
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5;return s-Math.floor(s);};
/* facets of a crystal: the angle is cut into n flat faces */
const gem=(x,y,rx,ry,n,cols,turn)=>{const a=Math.atan2(y/ry,x/rx)-turn,s=Math.PI*2/n,k=Math.round(a/s),mid=k*s+turn,q=Math.hypot(x/rx,y/ry)*Math.cos(a-k*s);if(q>Math.cos(s/2))return null;
 const inner=q<.5,c=inner?lit(cols,-.25,-.3,.92):lit(cols,Math.cos(mid)*.72,Math.sin(mid)*.72,.69);return Math.abs(a-k*s)>s/2-.07||Math.abs(q-.5)<.04?mix(c,[255,255,255],.35):c;};
const orb=(cols,hot)=>(x,y,W,H,i,j)=>{const r=Math.min(W,H)/2-(hot?3:.5);return first(rim(ball(x,y,r,cols),x,y,r),hot&&glow(x,y,r+3,cols,i,j,.7));};
const core=kind=>(x,y,W,H,i,j)=>{const a=Math.atan2(y,x),d=Math.hypot(x,y),R0=W/2-2;if(d>R0)return null;
 const eye=R0*(kind?.52:.34);
 if(kind&&d<eye){const slit=Math.abs(x)<eye*.16*(1-(y/eye)**2)&&Math.abs(y)<eye*.9;if(slit)return [12,2,8];
  const c=ball(x,y,eye,kind>1?RED:CYAN);return mix(c,(Math.floor((a+Math.PI)*9)&1)?[0,0,0]:c,.18);}
 if(d<eye+4)return lit(GOLD,x/d*.7,y/d*.7,.7);
 const seg=((a+Math.PI)/(Math.PI*2)*8)%1,plate=Math.abs(seg-.5)>.46||Math.abs(d-R0*.76)<1.2;
 let c=ball(x,y,R0,kind>1?R('240408','5c1012','8c2a20','b85a44','f0c0a0'):STEEL);if(plate)c=mix(c,[3,6,14],.65);
 if(Math.abs(d-R0*.88)<2.6&&Math.abs(seg-.5)<.07)return ball(x-Math.cos(a)*R0*.88,y-Math.sin(a)*R0*.88,2.8,kind?RED:GOLD)||c;
 if(!kind&&Math.abs(y)<1.6&&Math.abs(x)<eye)return [255,70,40];
 return rim(c,x,y,R0);};
const mine=lamp=>(x,y,W)=>{const r=W/2;for(let k=0;k<8;k++){const a=k*Math.PI/4+.2,c=Math.cos(a),s=Math.sin(a),tip=rod(x,y,c*r*.5,s*r*.5,c*(r-2.5),s*(r-2.5),3,1.4,STEEL)||ball(x-c*(r-3),y-s*(r-3),2.6,STEEL);if(tip&&Math.hypot(x,y)>r*.62)return tip;}
 return first(ball(x,y,r*.22,lamp),()=>{const c=rim(ball(x,y,r*.66,STEEL),x,y,r*.66);return c&&(Math.abs(y-x*.12)<1.3||Math.abs(Math.hypot(x,y)-r*.4)<1?mix(c,[0,0,0],.45):c);});};
const jelly=k=>(x,y,W,H,i,j)=>{const rx=W/2-3-(2-k)*2.5,ry=H*.3+(2-k)*2,cy=-H*.16;
 for(let t=-2;t<=2;t++){const bx=t*rx*.34,len=H*.48-Math.abs(t)*3,v=(y-cy-3)/len;if(v>0&&v<1){const wx=bx+Math.sin(v*6+k*2.1+t)*3.4*v;if(Math.abs(x-wx)<1.7*(1-v*.6))return mix(ramp(PINK,.75-v*.35),[120,60,160],v*.5);}}
 if(y<cy+4){const c=ball(x,y-cy,rx,VIOLET,ry);if(c){if(y>cy-1&&Math.sin(x*.9)>0.2)return mix(c,PINK[3],.7);if(y<cy&&Math.hypot(x/rx*2.4,(y-cy+ry*.35)/ry*3)<1)return ramp(PINK,.65);
   return (BAYER[(j&3)*4+(i&3)]>.82&&Math.hypot(x/rx,(y-cy)/ry)<.6)?null:rim(c,x,y-cy,rx,ry);}}return null;};
const capsule=(x,y,W,H,i,j)=>first(()=>{const c=rod(x,y,-W*.24,0,W*.24,0,H*.3,H*.3,STEEL);if(!c)return null;return Math.abs(x)<W*.14?lit(GOLD,0,y/(H*.3),Math.sqrt(Math.max(0,1-(y/(H*.3))**2))):Math.abs(Math.abs(x)-W*.17)<1.2?mix(c,[0,0,0],.5):c;},glow(x,y*1.25,W/2,CYAN,i,j,1.1));
const bolt=(cols,core2)=>(x,y,W,H,i,j)=>{const a=W/2,b=H/2,u=x/a,body=(u*u)+(y/(b*.6))**2;if(body<1){const d=Math.hypot(Math.max(0,(x-a*.15)/a*1.3),y/(b*.6));return d<.45?core2:ramp(cols,1-d*.75+Math.max(0,u)*.15);}
 return u<.4&&Math.abs(y)<b*(.9+u*.4)&&hash(Math.floor(x/3),Math.floor(y/2))>.72?ramp(cols,.6):null;};
const rocket=f=>(x,y,W,H)=>{const a=W/2,r=H*.24;return first(
 ()=>x>a*.35&&x<a-1&&Math.abs(y)<r*(1-((x-a*.35)/(a*.65-1))**2)?lit(RED,(x-a*.35)/a,y/r*.8,.6):null,
 ()=>{const c=x>-a*.45&&x<=a*.35?lit(STEEL,0,y/r,Math.sqrt(Math.max(0,1-(y/r)**2))):null;if(!c||Math.abs(y)>r)return null;return Math.abs(x-a*.05)<1.4?RED[2]:c;},
 ()=>x>-a*.5&&x<-a*.18&&Math.abs(y)<r+(-a*.18-x)*.75&&Math.abs(y)<H/2?lit(RED,-.2,y<0?-.6:.6,.7):null,
 ()=>{const u=(-a*.45-x)/(a*(f?.55:.4));return u>0&&u<1&&Math.abs(y)<r*.9*(1-u)*(1+.3*Math.sin(x*.8+f*2))?ramp(RED,1-u*.7-Math.abs(y)/r*.25):null;});};
const charge=f=>(x,y,W,H,i,j)=>{const a=W/2,b=H/2;for(const [cx,s] of [[a*.28,.92],[-a*.18,.72],[-a*.58,.5]]){const q=Math.hypot((x-cx)/(b*.55),y/(b*s));if(Math.abs(q-1)<.17&&x>cx-b*.15)return ramp(CYAN,.95-(q-1)*2);}
 return first(()=>{const q=Math.hypot((x-a*.35)/(a*.5),y/(b*.38));return q<1?ramp(CYAN,1.15-q*.7):null;},
  ()=>x<a*.35&&Math.abs(y-Math.sin(x*.23+f*3)*b*.28)<1.3||x<a*.35&&Math.abs(y+Math.sin(x*.31+f)*b*.22)<1?ramp(CYAN,.75):null,glow(x,y*1.9,a,BLUE,i,j,1.2));};
const boom=k=>(x,y,W,H,i,j)=>{const d=Math.hypot(x,y),a=Math.atan2(y,x),R0=W/2-1,n=hash(Math.round(a*7),k),r=R0*(.42+k*.13)*(.8+.34*Math.sin(a*5+k)*Math.sin(a*3-k*2)+.12*n);
 if(k<3){if(d<r*.35*(1-k*.25))return [255,255,240];if(d<r){const puff=.5+.5*Math.sin(x*.34+k*3)*Math.sin(y*.4-k);return ramp(RED,1.05-d/r*.75-puff*.22);}
  if(d<R0&&hash(Math.round(a*22),3+k)>.82&&d<r*1.5)return ramp(GOLD,.9-(d-r)/R0);return glow(x,y,Math.min(R0,r*1.5),RED,i,j,1);}
 for(let p=0;p<9;p++){const q=p*2.39+k*.21,rr=R0*(.3+.55*hash(p,1))*(.7+(k-3)*.17),s=R0*(.3-(k-3)*.065)*(.6+hash(p,2)*.6),c=ball(x-Math.cos(q)*rr,y-Math.sin(q)*rr,s,k===3?R('241008','5a2410','8c4a20','c07a3a','f0b060'):R('0a0e18','1a2438','2c3a54','475a78','8aa0c0'));
  if(c&&BAYER[(j&3)*4+(i&3)]<1.15-(k-3)*.33)return c;}
 return k===3&&Math.abs(d-R0*.9)<1.5?ramp(GOLD,.5):null;};
const spark=k=>(x,y,W)=>{const r=(W/2-1)*(1-k*.22),u=Math.abs(x),v=Math.abs(y),m=Math.min(u,v),M=Math.max(u,v),p=Math.abs(u-v);if(M<r&&m<2.4*(1-M/r))return ramp(CYAN,1.1-M/r*.6);const d=Math.hypot(x,y);return d<r*.72&&p<1.9*(1-d/(r*.72))?ramp(GOLD,.8):null;};
const bubble=(x,y,W,H,i,j)=>{const r=W/2-.3,d=Math.hypot(x,y);if(d>r)return null;if(Math.hypot(x+r*.38,y+r*.4)<r*.24)return [255,255,255];if(d>r-1.6)return ramp(CYAN,.55+(x-y)/r*-.2);if(Math.hypot(x-r*.35,y-r*.42)<r*.2)return CYAN[2];return BAYER[(j&3)*4+(i&3)]<.16?CYAN[1]:null;};
const gate=front=>(x,y,W,H)=>{const rx=W/2-1,ry=H/2-1,q=Math.hypot(x/rx,y/ry),in_=Math.hypot(x/(rx-9),y/(ry-11));if((front?x<-1:x>1)||q>1||in_<1)return null;
 const t=(q-1)/(1-1/in_*q||1),a=Math.atan2(y/ry,x/rx),mid=(q+q/in_)/2,s=Math.max(-1,Math.min(1,(q-mid)/(q-mid>0?1-mid+.001:mid-q/in_+.001)));
 let c=lit(front?GOLD:BROWN,Math.cos(a)*s*.9,Math.sin(a)*s*.9,Math.sqrt(Math.max(0,1-s*s*.81)));if(Math.abs(((a*8/Math.PI)%1+1)%1-.5)<.1)c=mix(c,front?[120,40,10]:[0,0,0],.6);return c;};
const shield=(x,y,W,H,i,j)=>{const rx=W/2-1,ry=H/2-1,q=Math.hypot(x/rx,y/ry);if(q>1)return null;if(q>.955)return ramp(CYAN,.65+(-x/rx-y/ry)*.25);
 const hx=x/9,hy=y/10.4,odd=Math.floor(hx)&1,fx=Math.abs(hx-Math.floor(hx)-.5),fy=Math.abs(hy+odd*.5-Math.floor(hy+odd*.5)-.5);
 if(q>.72&&(fx>.43||fy>.43)&&BAYER[(j&3)*4+(i&3)]<(q-.66)*2.4)return ramp(CYAN,.55);return x<-rx*.35&&y<-ry*.3&&Math.abs(q-.84)<.025?[255,255,255]:null;};
const helper=(x,y,W,H,i,j)=>first(ball(x+3,y,W*.12,RED),rim(ball(x,y,W*.34,CYAN),x,y,W*.34),()=>Math.abs(Math.hypot(x/(W/2-1),(y-x*.25)/(H*.17))-1)<.12?ramp(GOLD,.85):null,glow(x,y,W/2,CYAN,i,j,1.4));
const weed=f=>(x,y,W,H)=>{for(const [off,h,cols,ph] of [[0,1,GREEN,0],[-W*.27,.72,R('03180c','08421e','13682c','2c9a40','8ad870'),2],[W*.27,.6,GREEN,4]]){const v=(H/2-y)/(H*h);if(v<0||v>1)continue;
 const cx=off+Math.sin(v*5.2+ph+f*1.4)*W*.13*v,w=5.2*(1-v*.75)+1.4*Math.max(0,Math.sin(v*22+ph))*(1-v),u=(x-cx)/w;if(Math.abs(u)<=1){const c=lit(cols,u*.8,-.1,Math.sqrt(1-u*u*.64));return Math.abs(u)<.16?mix(c,cols[3],.5):c;}}return null;};
const lamp=(x,y,W,H,i,j)=>{const top=-H/2+13;return first(ball(x,y-top,7.5,GOLD),()=>Math.abs(y-top+9)<2.6&&Math.abs(x)<10-(top-9-y)?lit(STEEL,x/12,-.7,.7):null,rod(x,y,0,top+8,0,H/2-5,2.6,3.4,STEEL),()=>y>H/2-8&&Math.abs(x)<5+(y-H/2+8)*.8?lit(STEEL,x/10,-.3,.9):null,glow(x,y-top,W/2,GOLD,i,j,1.1));};
const barrel=(x,y,W,H)=>{const rx=W*.4*(1-(y/(H*.75))**2*.5),top=-H*.38,bot=H*.44;if(Math.hypot(x/(W*.34),(y-top)/(H*.09))<1)return Math.hypot(x/(W*.22),(y-top)/(H*.055))<1?BROWN[1]:lit(BROWN,-.2,-.8,.55);
 if(y<top||y>bot||Math.abs(x)>rx)return null;const u=x/rx,band=Math.abs(y+H*.18)<2.4||Math.abs(y-H*.24)<2.4;let c=lit(band?STEEL:BROWN,u,0,Math.sqrt(1-u*u*.94));if(!band&&Math.abs(((u*3.2)%1+1)%1-.5)<.07)c=mix(c,[0,0,0],.5);return c;};
const coral=(x,y,W,H)=>{const b=H/2;const limb=[[0,b,-2,-2,5,3.4],[-2,-2,-9,-b+6,3.4,2.2],[-2,4,-19,-6,3.4,2],[-19,-6,-26,-13,2,1.6],[1,2,11,-b+4,3.4,2],[3,8,19,-2,3.2,2],[19,-2,25,-11,2,1.5],[11,-8,17,-14,2,1.4],[-12,-3,-15,-13,2,1.4],[-1,b,-17,6,4,2.4],[1,b,20,8,3.6,2]];
 for(const [ax,ay,cx,cy,r0,r1] of limb){const c=rod(x,y,ax,ay,cx,cy,r0,r1,PINK)||ball(x-cx,y-cy,r1*1.35,PINK);if(c)return hash(Math.floor(x/2),Math.floor(y/2))>.9?PINK[4]:c;}return null;};
const anchor=(x,y,W,H)=>first(()=>{const d=Math.hypot(x,y+H/2-8);return d<7&&d>3?lit(STEEL,x/9,(y+H/2-8)/9,.7):null;},rod(x,y,0,-H/2+14,0,H/2-7,3.6,4.2,STEEL),rod(x,y,-16,-H/2+20,16,-H/2+20,3,3,STEEL),
 ()=>{const d=Math.hypot(x/(W/2-7),(y-2)/(H/2-8));return y>8&&d>.78&&d<1.02?lit(STEEL,x/W,(d-.9)*5,.7):null;},
 ()=>{for(const s of [-1,1]){const u=x*s-(W/2-10),v=y-8;if(v>-9&&v<6&&Math.abs(u)<(v+9)*.55)return lit(STEEL,s*.3,-.5,.8);}return null;});
const scale=cols=>(x,y,W,H)=>{const r=Math.min(W,H)/2-.5;const c=rim(ball(x,y,r,cols),x,y,r);if(!c)return null;const rows=(y+r)/8,u=(x+r)/9+(Math.floor(rows)&1)*.5,d=Math.hypot((u-Math.floor(u)-.5)*9,(rows-Math.floor(rows))*8);return Math.abs(d-5)<.9?mix(c,[0,0,0],.4):c;};
const PAINT={CORE_SHUT:core(0),CORE_OPEN:core(1),CORE_HURT:core(2),MINE0:mine(RED),MINE1:mine(GOLD),JELLY0:jelly(0),JELLY1:jelly(1),JELLY2:jelly(2),CAPSULE:capsule,
 BULLET0:(x,y,W,H,i,j)=>first(ball(x,y,W*.28,RED),glow(x,y,W/2,RED,i,j,.8)),BULLET1:(x,y,W,H,i,j)=>first(ball(x,y,W*.34,GOLD),glow(x,y,W/2,RED,i,j,.8)),
 BOMB:(x,y,W,H)=>{const r=H*.34;return first(rim(ball(x+2,y-1.5,r,STEEL),x+2,y-1.5,r),rod(x,y,r*.4,-r,W/2-3,-H/2+3,1.3,1,BROWN),ball(x-W/2+3,y+H/2-3,2.6,GOLD));},
 PULSE:bolt(CYAN,[255,255,255]),PULSE2:bolt(CYAN,[255,255,255]),SPREAD:(x,y,W,H)=>gem(x,y,W/2,H/2,6,GREEN,0),BOUNCE:(x,y,W,H)=>rim(ball(x,y,H/2-.3,GOLD),x,y,H/2-.3),
 ROCKET0:rocket(0),ROCKET1:rocket(1),GLOW0:(x,y,W,H,i,j)=>first(ball(x,y,3.2,CYAN),glow(x,y,W/2,CYAN,i,j,1)),GLOW1:(x,y,W,H,i,j)=>first(ball(x,y,5.5,CYAN),glow(x,y,W/2,CYAN,i,j,1.2)),
 GLOW2:(x,y,W,H,i,j)=>first(ball(x,y,7,CYAN),()=>Math.min(Math.abs(x),Math.abs(y))<1&&Math.hypot(x,y)<W/2-2?ramp(CYAN,.9):null,glow(x,y,W/2,CYAN,i,j,1.5)),CHARGE0:charge(0),CHARGE1:charge(1),
 BOOM0:boom(0),BOOM1:boom(1),BOOM2:boom(2),BOOM3:boom(3),BOOM4:boom(4),BOOM5:boom(5),SPARK0:spark(0),SPARK1:spark(1),SPARK2:spark(2),BUBBLE0:bubble,BUBBLE1:bubble,
 GATE_BACK:gate(false),GATE_FRONT:gate(true),WEED0:weed(0),WEED1:weed(1),LAMP:lamp,BARREL:barrel,CORAL:coral,ANCHOR:anchor,SCALE0:scale(GREEN),SCALE1:scale(GREEN),SCALE2:scale(GREEN),SCALE3:scale(GREEN)};
PAINT.SHIELD=shield;PAINT.HELPER=helper;
for(let k=0;k<5;k++){PAINT['ORB'+k]=orb(BLUE,false);PAINT['HOT'+k]=orb(RED,true);}
/* a picture of W x H points, 4 x 4 samples a point; null where less than half of them are covered */
function paint(name,w,h){const f=PAINT[name];if(!f)return null;const W=w*2,H=h*2,p=[];
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let n=0;const c=[0,0,0];for(let b=0;b<4;b++)for(let a=0;a<4;a++){const v=f(i+(a+.5)/4-W/2,j+(b+.5)/4-H/2,W,H,i,j);if(v){n++;v.forEach((q,k)=>c[k]+=q);}}p.push(n<8?null:c.map(q=>Math.round(q/n)));}
 return {W,H,p};}
module.exports={paint};
