'use strict';
/* SOUMRAK: all pictures of the game, painted by code. A picture is {w,h,p}: cells 0 (clear) to 3; one cell is two screen points wide. GPL-3.0-only. */
let seed=11;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;},rs=s=>{seed=s;};
const make=(w,h,f)=>{const p=new Uint8Array(w*h);if(f)for(let y=0;y<h;y++)for(let x=0;x<w;x++)p[y*w+x]=f(x,y);return {w,h,p,set(x,y,c){x=((x%w)+w)%w;x|=0;y|=0;if(y>=0&&y<h)p[y*w+x]=c;},get(x,y){x=((x%w)+w)%w;return y<0||y>=h?0:p[(y|0)*w+(x|0)];}};};
const hash=(x,y,s)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296;};
const smooth=t=>t*t*(3-2*t);
/* value noise that repeats after `wrap` lattice steps in x */
const noise=(x,y,s,wrap=1e9)=>{const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j),q=a=>((a%wrap)+wrap)%wrap,a=hash(q(i),j,s),b=hash(q(i+1),j,s),c=hash(q(i),j+1,s),d=hash(q(i+1),j+1,s);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],dither=(x,y,v)=>v>(BAYER[(y&3)*4+(x&3)]+0.5)/16;
const between=(x,y,v)=>{const b=Math.floor(v);return b+(dither(x,y,v-b)?1:0);}; // 1.4 -> mostly 1, some 2
const near=(x,c,w)=>{let d=x-c;d-=Math.round(d/w)*w;return d;};

/* clouds: long flat banks, light on the top edge */
function clouds(w,h,s,thick){const m=make(w,h),step=w/16;for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const n=noise(x/step,y/9,s,16)*0.6+noise(x/step*2,y/5,s+1,32)*0.28+noise(x/step*4,y/3,s+2,64)*0.12,edge=Math.sin(Math.PI*(y+0.5)/h),v=n*1.05+edge*0.42-1.0+thick;if(v<=0)continue;
 const up=noise(x/step,(y-3)/9,s,16)*0.6+noise(x/step*2,(y-3)/5,s+1,32)*0.28+noise(x/step*4,(y-3)/3,s+2,64)*0.12+Math.sin(Math.PI*(y-2.5)/h)*0.4-0.95+thick;
 m.p[y*w+x]=v<0.05?(dither(x,y,v*14)?1:0):up<0.02?3:between(x,y,1+Math.max(0,Math.min(1,1.1-up*5)));}return m;}

/* peaks: overlapping mountains, each with a lit and a dark flank and snow */
function peaks(w,h){const m=make(w,h);rs(41);const list=[];for(const [x,top,k,snow] of [[6,29,.92,3],[40,13,.82,8],[64,4,.86,13],[89,22,.95,6],[114,31,1,2],[140,27,1,3],[180,23,1.3,4],[214,16,.91,9],[227,19,.78,6],[250,31,.99,3],[269,33,1,2],[319,1,1.19,17],[357,26,.76,4],[380,31,.9,1],[407,21,.78,6],[424,14,.62,8],[446,10,.64,10],[458,16,.85,9],[485,28,1,3],[507,31,.95,1]])list.push({x,top,k,s:x*7+3,snow,o:top>18?1:0});list.sort((a,b)=>a.o-b.o||a.top-b.top);
 for(const q of list)for(let y=0;y<h;y++){const d=y-q.top;if(d<0)continue;for(let dx=-90;dx<=90;dx++){
  const rough=(noise(dx/5+50,q.s,q.s)-0.5)*5+(noise(dx/2+50,q.s+9,q.s)-0.5)*2;if(Math.abs(dx)>d*q.k+rough*0.5)continue;const x=Math.floor(q.x+dx);
  const crest=(noise(d/6,1,q.s+20)-0.5)*d*0.35+(noise(d/2.3,2,q.s+21)-0.5)*4,rib=noise((dx-crest)/3.4+d*0.16+40,d/9,q.s+30),lit=dx<crest,line=q.snow+(noise(dx/2.5+60,3,q.s)-0.5)*15;
  let c=lit?(rib>0.66?1:2):(rib>0.74?2:1);if(d<line)c=lit?3:(rib>0.6?3:2);const low=(y-h+20)/20;if(low>0&&dither(x,y,low*0.8))c=c===1?2:c; /* haze at the foot */m.set(x,y,c);}}
 return m;}

/* a pine: tiers with a lit left side */
function pine(m,cx,base,height,width,s,dark){for(let i=0;i<height;i++){const y=base-height+i,t=i/height,tier=(i%5)/5,half=Math.max(0.4,(t*0.86+0.06)*width*(0.62+tier*0.55));for(let dx=-Math.ceil(half);dx<=Math.ceil(half);dx++){const e=half+(hash(dx,i,s)-0.5)*1.1;if(Math.abs(dx)>e)continue;let c=1;if(!dark){if(dx<-half*0.25&&tier<0.55&&hash(dx,i,s+5)>0.35)c=2;if(dx<-half*0.5&&tier<0.25&&hash(dx,i,s+6)>0.45)c=3;}m.set(cx+dx,y,c);}}}
/* forest: two rows of pines rising from the mist */
function forest(w,h){const m=make(w,h);rs(77);for(let x=3;x<w;x+=5+R()*9){
  let swell=.5+.5*Math.sin(x*.036+Math.sin(x*.057)*1.8);
  if((x%128)>8&&(x%128)<120)pine(m,x,h-7,9+swell*19+R()*7,4+R()*4,x|0,true);
 }
 for(let y=h-24;y<h;y++)for(let x=0;x<w;x++)if(m.get(x,y)&&dither(x,y,0.12+(y-h+24)/60))m.set(x,y,2);
 for(const [cx,count,size] of [[25,4,34],[71,2,23],[102,3,41],[166,2,19],[215,5,39],[280,1,30],[344,3,24],[416,4,43],[466,2,31]]){
  for(let i=0;i<count;i++){const height=size*(1-Math.abs(i-(count-1)*.5)*.16)+R()*4;
   pine(m,cx+(i-(count-1)*.5)*(9+R()*4),h+2,height,4+height*.09,100+cx+i,false);}
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=(y-h+15+noise(x/8,1,5,w/8)*9-4)/15;if(v>0&&dither(x,y,v*1.05))m.set(x,y,v>0.72&&dither(x+2,y+1,(v-0.6)*1.1)?3:2);}
 return m;}

/* meadow with old standing stones */
function meadow(w,h){const m=make(w,h),top=x=>28+Math.sin(Math.PI*(x%64)/64)*(5*Math.sin(x*.062)+3*Math.cos(x*.113)+noise(x/3,1,9)*2);
 const stone=(cx,wd,ht,lean,s)=>{const b=top(cx)+5;for(let y=Math.floor(b-ht);y<b;y++)for(let dx=-wd;dx<=wd;dx++){const t=(b-y)/ht,half=wd*(1-0.22*t*t)-(t>0.93?1.2:0)+(noise(y/3,dx>0?1:2,s)-0.5)*1;if(Math.abs(dx)>half)continue;const x=cx+dx+lean*t*5,l=-dx/wd+noise(dx/1.7+9,y/2.6,s+3)*1.1;m.set(x,y,l>0.95?3:l>0.05?2:1);}};
 stone(26,3,17,0.3,1);stone(36,3.4,21,-0.1,2);for(let x=24;x<40;x++)for(let y=0;y<4;y++)m.set(x,top(30)+5-22+y+(noise(x/3,2,4)-0.5)*1.5,y===0?3:y<2?2:1);stone(47,2.6,12,0.6,3);// A little wayside shrine, curved tiled roof and a single lit window.
 for(let x=-13;x<=13;x++){
  const u=Math.abs(x),e=14+Math.floor(u*.48-u*u*.027);
  if(u<8)for(let y=e;y<=34;y++)m.set(94+x,y,u===6?2:u<3&&y>=20&&y<=23?3:1);
  for(let y=e;y<=e+3;y++)m.set(94+x,y,y===e?3:y===e+1?2:1);
 }
 for(let y=8;y<16;y++)m.set(94,y,y===8?3:1);
 stone(171,3.2,19,-0.5,4);stone(182,2.4,11,0.2,5);
 for(let x=0;x<w;x++){const t=top(x);for(let y=Math.floor(t);y<h;y++){const d=y-t,v=2.35-d/13+(noise(x/4,y/2.2,12,Math.round(w/4))-0.5)*1.3;m.set(x,y,Math.max(1,Math.min(3,between(x,y,v))));}if(hash(x,3,8)>0.45){const n=1+Math.floor(hash(x,4,8)*3);for(let k=1;k<=n;k++)m.set(x,t-k,k===n?3:2);}}
 return m;}

/* ground: 48 lines, grass from line 10, soil with stones below; the fox runs on line 18 */
function ground(w,h){const m=make(w,h),top=x=>15+Math.sin(x/w*4*Math.PI)*0.8;for(let x=0;x<w;x++){const t=top(x);for(let y=Math.floor(t);y<h;y++){const d=y-t;let v;if(d<5)v=3.0-d*0.32+(hash(x,y,4)-0.5)*0.9;else v=1.35+(noise(x/3,y/2,31,Math.round(w/3))-0.45)*1.7-(d-5)/60;m.set(x,y,Math.max(1,Math.min(3,between(x,y,v))));}
  const n=Math.floor(hash(x,1,40)*6);for(let k=1;k<=n;k++)m.set(x+(k>3?(hash(x,2,40)>0.5?1:-1):0),t-k,k>=n-1?3:2);const drop=5+Math.floor(noise(x/2,7,3,w/2)*5);for(let k=4;k<drop;k++)m.set(x,t+k,2);m.set(x,t+drop,1);m.set(x,t+drop+1,1);}
 rs(5);for(let i=0;i<9;i++){const cx=R()*w,cy=29+R()*15,a=2+R()*3.4,b=1.6+R()*2;for(let y=-4;y<=4;y++)for(let x=-6;x<=6;x++){const q=(x/a)**2+(y/b)**2;if(q>1)continue;m.set(cx+x,cy+y,-x/a-y/b>0.55?3:-x/a-y/b>-0.5?2:1);}}
 return m;}

/* a big old tree, 176 lines: crown, trunk with bark, roots */
function tree(w,h,s){const m=make(w,h),c=w/2;const leaf=(cx,cy,r)=>{for(let y=-r*1.3;y<=r*1.3;y++)for(let x=-r;x<=r;x++){const q=(x/r)**2+(y/r/1.25)**2+(hash(x+99,y+99,s)-0.5)*0.55;if(q>1)continue;const X=Math.floor(cx+x),Y=Math.floor(cy+y);if(X<0||X>=w)continue;const l=-x/r*0.6-y/r*0.8+(hash(X,Y,s+2)-0.5)*1.2;m.set(X,Y,l>0.72?3:l>-0.1?2:1);}};
 for(let y=26;y<h;y++){const flare=y>h-22?((y-h+22)/22)**2*7:0,up=y<48?(48-y)/22*2:0,half=(s===8?3.5:5.7)+flare+up+(noise(y/9,1,s)-0.5)*1.6,bend=s===8?Math.sin(y/28)*3.9-1:Math.sin(y/38+s)*1.6;for(let dx=-Math.ceil(half);dx<=half;dx++){const x=Math.floor(c+bend+dx);if(x<0||x>=w)continue;const bark=noise(dx/1.15+40+Math.sin(y/13)*0.6,y/11,s+4),l=2.15-(dx/half+0.35)*1.25+(bark-0.5)*2.1;m.set(x,y,Math.max(1,Math.min(3,Math.round(l))));}}
 for(const [x,y,r] of s===8?[[.55,9,10],[.8,24,7],[.3,32,8],[.72,38,7],[.17,44,5],[.55,49,6],[.76,59,5]]:[[0.24,20,7],[0.74,18,7],[0.5,12,9],[0.16,33,5],[0.85,32,5],[0.36,32,6],[0.64,31,6],[0.3,8,6],[0.7,7,6]])leaf(x*w,y,Math.min(r,w*0.24));return m;}

const moon=()=>make(24,48,(x,y)=>{const dx=(x-11.5)/11.6,dy=(y-23.5)/23.2,q=dx*dx+dy*dy;if(q>1)return 0;const spot=noise(x/3.4,y/6.6,3)*0.75+noise(x/1.6,y/3.1,4)*0.25,l=2.75-Math.max(0,dx*0.75+dy*0.55+q*0.35)*1.1-(spot>0.56?1:0);return Math.max(1,Math.min(3,between(x,y,l)));});

/* --- figures: drawn as shapes on a fine grid, then reduced to cells */
function figure(w,h,draw){const S=4,big=new Uint8Array(w*S*2*h*S),W=w*S*2,H=h*S,put=(x,y,c)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<W&&y<H)big[y*W+x]=c;};
 const g={ellipse(cx,cy,rx,ry,c,a=0){const ca=Math.cos(a),sa=Math.sin(a);for(let y=-ry-rx;y<=ry+rx;y+=0.2)for(let x=-rx-ry;x<=rx+ry;x+=0.2){const u=x*ca+y*sa,v=-x*sa+y*ca;if((u/rx)**2+(v/ry)**2<=1)put((cx+x)*S,(cy+y)*S,c);}},line(x1,y1,x2,y2,r1,r2,c){const n=Math.hypot(x2-x1,y2-y1)*5+1;for(let i=0;i<=n;i++){const t=i/n;g.ellipse(x1+(x2-x1)*t,y1+(y2-y1)*t,r1+(r2-r1)*t,r1+(r2-r1)*t,c);}},poly(pts,c){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [x,y] of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}for(let y=y0;y<=y1;y+=0.2)for(let x=x0;x<=x1;x+=0.2){let k=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[p,q]=pts[j];if((b>y)!==(q>y)&&x<(p-a)*(y-b)/(q-b)+a)k=!k;}if(k)put(x*S,y*S,c);}}};
 draw(g);return make(w,h,(x,y)=>{const n=[0,0,0,0];for(let j=0;j<S;j++)for(let i=0;i<S*2;i++)n[big[(y*S+j)*W+x*S*2+i]]++;if(n[0]>S*S*2*0.55)return 0;let b=1;for(const c of [2,3])if(n[c]*(c===3?1.25:1)>n[b])b=c;return b;});}
/* fox, 28 cells (56 points) by 32 lines, feet on line 30; f 0-5 run, 6 up, 7 down */
const fox=f=>figure(28,32,g=>{
 const air=f>5,t=f/6*2*Math.PI,bob=air?0:Math.sin(t*2)*0.9,y0=17+bob,stretch=air?1:0.5+0.5*Math.cos(t),pitch=f===6?-0.22:f===7?0.2:Math.sin(t)*0.08,at=(x,y)=>[28+x*Math.cos(pitch)-y*Math.sin(pitch),y0+x*Math.sin(pitch)+y*Math.cos(pitch)];
 const leg=(x,y,a,b,c)=>{const [hx,hy]=at(x,y),kx=hx+Math.sin(a)*6,ky=hy+Math.cos(a)*6,fx=kx+Math.sin(b)*6.5,fy=ky+Math.cos(b)*6.5;g.line(hx,hy,kx,ky,2.1,1.5,c);g.line(kx,ky,fx,fy,1.4,1,1);g.line(fx,fy,fx+2,fy,1,0.9,1);};
 const gait=o=>{if(air)return f===6?[0.9,1.2]:[0.5,0.1];const p=t+o,a=Math.sin(p)*0.95;return [a,a-0.55-0.75*Math.max(0,Math.cos(p))];},gb=o=>{if(air)return f===6?[-0.9,-1.2]:[-0.5,-0.9];const p=t+o,a=Math.sin(p)*0.95;return [a,a-0.35-0.9*Math.max(0,Math.cos(p))];};
 leg(8,3,...gait(2.6),1);leg(-9,3,...gb(5.4),1); // far legs
 // tail
 const w=air?-0.25:Math.sin(t+1)*0.35;let [tx,ty]=at(-12,-1);for(let i=0;i<=16;i++){const k=i/16,x=tx-k*15,y=ty-Math.sin(k*2.2+w)*4.5*k-k*1+w*3*k,r=1.4+Math.sin(k*Math.PI*0.95)*2.7;g.ellipse(x,y,r,r*0.95,k>0.72?3:2);if(k<0.7)g.ellipse(x,y+r*0.62,r*0.75,r*0.35,1);}
 let [x,y]=at(0,0);g.ellipse(x,y,12.5,4.6,2,pitch);[x,y]=at(-8,0.3);g.ellipse(x,y,5.6,5.1,2,pitch);[x,y]=at(8,0);g.ellipse(x,y,5.8,5.3,2,pitch);[x,y]=at(1,3.6);g.ellipse(x,y,9,1.5,1,pitch);[x,y]=at(11,3);g.ellipse(x,y,3.2,3.2,3,pitch);
 // head
 const [nx,ny]=at(11,-3),hx=nx+6,hy=ny-4.5;g.line(nx,ny,hx,hy,4,3.6,2);g.ellipse(hx,hy,4.6,4,2);g.poly([[hx+1,hy-2.4],[hx+10.5,hy+1.8],[hx+9,hy+3.3],[hx,hy+4]],2);g.poly([[hx+0.5,hy+2],[hx+9.5,hy+2.6],[hx+7,hy+3.9],[hx-1,hy+4.4]],3);g.ellipse(hx+10,hy+1.9,1.1,1,1);
 g.poly([[hx-3.6,hy-2],[hx-4,hy-9.5],[hx+0.6,hy-3]],2);g.poly([[hx-0.6,hy-2.5],[hx+1,hy-9.5],[hx+3.4,hy-2.4]],2);g.poly([[hx+0.4,hy-4],[hx+1.1,hy-9.5],[hx+2,hy-6]],1);g.ellipse(hx+3,hy-0.3,1,1,1);
 leg(9,3,...gait(3.3),2);leg(-8,3,...gb(6.1),2);
});
const hedgehog=f=>figure(12,16,g=>{const b=f?0.5:0;for(let i=0;i<13;i++){const a=Math.PI*(1.02+i/12*0.96);g.line(13,12-b,13+Math.cos(a)*10.5,12-b+Math.sin(a)*10,1.5,0.45,i%2?3:1);}g.ellipse(13,11-b,8,5.6,1);for(let i=0;i<9;i++)g.ellipse(8+i*1.4,8.4-b+(i%3)*1.6,0.7,0.9,2);g.poly([[7,8-b],[0.8,12.6-b],[7,14-b]],2);g.ellipse(1.3,12.5-b,0.9,0.9,1);g.ellipse(5,10.6-b,0.7,0.8,1);for(const x of f?[8,12,17]:[7,14,18])g.line(x,14,x-0.5,15.3,1,0.8,2);});
const bramble=()=>figure(16,16,g=>{for(let i=0;i<15;i++){const a=Math.PI*(1.03+i/14*0.94),r=1+0.18*Math.sin(i*2.7);g.line(16,14,16+Math.cos(a)*15*r,15.5+Math.sin(a)*14*r,1.7,0.45,i%2?3:2);}g.ellipse(16,12.5,11,7,1);g.ellipse(9,13,6,4.5,1);g.ellipse(23,13,6,4.5,1);g.ellipse(13,8.4,4.6,2.3,2,-0.3);g.ellipse(7,11,2.8,1.6,2,-0.5);g.ellipse(21,10,3.4,1.7,2,0.3);for(const [x,y] of [[11,12],[19,8],[25,13],[16,13]])g.ellipse(x,y,1.1,1.1,3);});
const crow=f=>figure(16,16,g=>{const t=[-7.4,-1.2,6.2][f],y=[10.5,8,6][f];g.poly([[20,y-1.8],[30,y-1.6],[31,y+2.6],[20,y+2]],1);g.ellipse(16,y,8,2.9,1,0.05);g.ellipse(8.6,y-1.4,3.2,2.8,1);g.poly([[6.4,y-2.6],[1.2,y-0.2],[6.6,y+0.6]],3);g.ellipse(7.8,y-2,0.8,0.7,3);g.poly([[11,y-1],[20,y-1],[27,y+t],[22,y+t*1.05],[17,y+t*0.8]],2);g.poly([[13,y],[20,y],[24,y+t*0.62],[17,y+t*0.55]],1);});
const bird=f=>figure(8,16,g=>{const a=[-3.4,0,3][f];g.line(8,8,2,8+a,1,0.5,1);g.line(8,8,14,8+a,1,0.5,1);g.ellipse(8,8,1.9,1.1,2);});
const firefly=f=>figure(4,16,g=>{const r=[3.4,2.6,1.7][f];g.ellipse(4,8,r,r,1);g.ellipse(4,8,r*0.72,r*0.72,2);g.ellipse(4,8,r*0.42,r*0.45,3);});
const leafs=f=>figure(4,16,g=>g.ellipse(4,8,3,[1.3,2.2,1.1,2][f],f&1?2:3,[0.4,1.1,2.4,2][f]));
const butterfly=f=>figure(4,16,g=>{const w=f?1:2.6;g.ellipse(4-w*0.7,6.4,w,2.2,3,-0.4);g.ellipse(4+w*0.7,6.4,w,2.2,3,0.4);g.ellipse(4-w*0.5,9.4,w*0.7,1.5,2);g.ellipse(4+w*0.5,9.4,w*0.7,1.5,2);g.line(4,5.5,4,10.5,0.6,0.5,1);});
const heart=()=>figure(8,16,g=>{g.ellipse(5.2,6,3.5,3.4,2);g.ellipse(10.8,6,3.5,3.4,2);g.poly([[1.9,7],[14.1,7],[8,14.4]],2);g.ellipse(5,5,1.3,1.1,3);g.line(8,13.4,13,8,0.6,0.7,1);});
/* foreground: big dark blades and leaves, bent outwards */
const fern=(w,h,s)=>{const m=make(w,h);rs(s);for(let i=0;i<19;i++){const k=(i-9)/9,len=h*(0.55+R()*0.42)*(1-Math.abs(k)*0.32);let x=w/2+k*w*0.24+(R()-0.5)*3,y=h,a=k*0.42+(R()-0.5)*0.22;const bend=(k+(R()-0.5)*0.5)*0.032;for(let n=0;n<len;n++){const t=n/len,half=(1-t)*1.9*Math.min(1,0.45+t*3);for(let d=-Math.ceil(half);d<=half;d+=0.5){const X=Math.round(x+d);if(X>=0&&X<w)m.set(X,y,d<-half*0.35&&t>0.25&&i%2?2:1);}x+=Math.sin(a)*0.75;y-=Math.max(0.25,Math.cos(a));a+=bend;}}return m;};
const all=()=>({cloudA:clouds(256,32,21,0.12),cloudB:clouds(256,16,51,0.1),peaks:peaks(512,48),forest:forest(512,48),meadow:meadow(256,64),ground:ground(256,48),treeA:tree(40,176,3),treeB:tree(40,176,8),moon:moon(),fern:fern(40,32,3),fox:[0,1,2,3,4,5,6,7].map(fox),hedgehog:[0,1].map(hedgehog),bramble:[bramble()],crow:[0,1,2].map(crow),bird:[0,1,2].map(bird),firefly:[0,1,2].map(firefly),leaf:[0,1,2,3].map(leafs),butterfly:[0,1].map(butterfly),heart:[heart()]});
module.exports={all,make,BAYER};
