'use strict';
/* Pictures of the game HONZA Z BEROUNA: everything is drawn here from circles, sticks and poses. Original work, GPL-3.0-only. */
let windowTiles;const W=70,H=60,AX=34,GY=54; // canvas, the point between the feet
const K=1,WH=2,OR=3,BL=4;
class Canvas{
 constructor(){this.p=new Uint8Array(W*H);}
 shape(inside,c,line=1){const hit=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inside(x+.5,y+.5))hit[y*W+x]=1;if(line)for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(hit[y*W+x])for(const [i,j] of [[1,0],[-1,0],[2,0],[-2,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const X=x+i,Y=y+j;if(X>=0&&X<W&&Y>=0&&Y<H&&!hit[Y*W+X])this.p[Y*W+X]=K;}for(let i=0;i<W*H;i++)if(hit[i])this.p[i]=c;}
 oval(x,y,rx,ry,c,l,turn=0){const s=Math.sin(turn),q=Math.cos(turn);this.shape((X,Y)=>{const a=X-x-AX,b=Y-y-GY,u=a*q+b*s,v=b*q-a*s;return u*u/rx/rx+v*v/ry/ry<=1;},c,l);}
 stick(x1,y1,x2,y2,r1,r2,c,l){this.shape((X,Y)=>{X-=AX;Y-=GY;const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((X-x1)*dx+(Y-y1)*dy)/(dx*dx+dy*dy||1))),r=r1+(r2-r1)*t;return Math.hypot(X-x1-dx*t,Y-y1-dy*t)<=r;},c,l);}
 poly(pts,c,l){this.shape((X,Y)=>{X-=AX;Y-=GY;let w=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[d,e]=pts[j];if((b>Y)!==(e>Y)&&X<(d-a)*(Y-b)/(e-b)+a)w=!w;}return w;},c,l);}
 dot(x,y,c,w=2,h=1){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=Math.round(x)+AX+i,Y=Math.round(y)+GY+j;if(X>=0&&X<W&&Y>=0&&Y<H)this.p[Y*W+X]=c;}}
 // each row: empty bytes, bytes, masks, picture; orange lights the odd dots, blue the even ones
 pack(){
  let x0=W,x1=0,y0=H,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(this.p[y*W+x]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}x0&=~1;const w=Math.ceil((x1-x0+1)/7),h=y1-y0+1,out=[w,h,x0-AX&255,-(x0-AX+w*7-1)&255,GY-y0];
  for(let y=y0;y<=y1;y++){const m=[],b=[];for(let i=0;i<w;i++){let q=0,z=0;for(let k=0;k<7;k++){const x=x0+i*7+k,c=x<W?this.p[y*W+x]:0;if(c)q|=1<<k;if(c===WH||c===OR&&x&1||c===BL&&!(x&1))z|=1<<k;}m.push(q);b.push(z);}
   let f=0,l=w;while(f<w&&!m[f])f++;while(l>f&&!m[l-1])l--;if(l<=f)out.push(0,0);else out.push(f,l-f,...m.slice(f,l),...b.slice(f,l));}
  return out;
 }
}
const R=Math.PI/180,at=(x,y,a,l)=>[x+Math.sin(a*R)*l,y+Math.cos(a*R)*l];
/* Honza looks to the right. legs: [thigh, shin] from the vertical, arms the same, club: angle or null */
function honza(o={}){
 const c=new Canvas(),{legs=[[4,0],[-6,-6]],arm=[24,78],back=[-20,20],lean=0,lift=0,head=0,mouth='smile',eyes='open',club=158,blade}=o;
 const foot=l=>{const k=at(0,0,l[0],6);return at(k[0],k[1],l[1],6);},low=Math.max(foot(legs[0])[1],foot(legs[1])[1]),hy=-low-3-lift,sh=at(0,hy,180-lean,11);
 const leg=(l,dx)=>{const k=at(dx,hy,l[0],6),f=at(k[0],k[1],l[1],6);c.stick(dx,hy,k[0],k[1],4,3.4,BL);c.stick(k[0],k[1],f[0],f[1],3.2,2.4,BL);c.oval(f[0]+2,f[1]+1,4.6,2.4,WH,1,-(l[1]*.5)*R);};
 const hand=(a,dx)=>{const e=at(sh[0]+dx,sh[1]+2,a[0],5.5);return [e,at(e[0],e[1],a[1],5.5)];};
 const drawArm=(a,dx)=>{const [e,h]=hand(a,dx);c.stick(sh[0]+dx,sh[1]+2,e[0],e[1],2.4,2.2,WH);c.stick(e[0],e[1],h[0],h[1],2.2,1.9,WH);c.oval(h[0],h[1],2.8,2.5,WH);return h;};
 drawArm(back,-1);leg(legs[1],-1);leg(legs[0],1);
 if(club!==null){const [,h]=hand(arm,1),t=at(h[0],h[1],club,17);c.stick(h[0],h[1],t[0],t[1],1.3,1.3,OR);const s=club*R,ux=Math.sin(s),uy=Math.cos(s),v=blade===undefined?(ux>=0?1:-1):blade,nx=uy*v,ny=-ux*v,q=(k,n)=>[t[0]-ux*k+nx*n,t[1]-uy*k+ny*n];c.poly([q(5.5,-2.5),q(5.5,2),q(8.5,9),q(4,10.4),q(-.5,9),q(1,2),q(1,-2.5)],WH);c.stick(...q(3,-2),...q(3,2),.6,.6,K,0);} // an axe
 c.oval(sh[0]*.5,(hy+sh[1])/2,7,8,OR,1,lean*R);c.stick(sh[0]*.9+3,sh[1]+1,2,hy,1.6,1.6,WH,0); // the waistcoat, open on a shirt
 const hx=sh[0]+1+head,Y=sh[1]-7;
 c.oval(hx-5,Y+1,4,5.4,OR,1);c.oval(hx,Y,7.6,7.4,WH);
 if(eyes==='open'){c.dot(hx+1,Y-3,K,2,3);c.dot(hx+5,Y-3,K,2,3);}else if(eyes==='shut'){c.dot(hx,Y-1,K,3,1);c.dot(hx+5,Y-1,K,2,1);}else for(const e of [0,5])for(const d of [0,1,2]){c.dot(hx+e+d,Y-3+d,K,1);c.dot(hx+e+2-d,Y-3+d,K,1);}
 if(mouth==='smile'){c.dot(hx-1,Y+4,K,6);c.dot(hx-2,Y+3,K,1);}else if(mouth==='open')c.oval(hx+2,Y+4.6,3,1.9,K,0);else c.dot(hx,Y+4,K,4);
 c.oval(hx+8.4,Y+.8,3.2,2.6,WH);
 c.poly([[hx-9,Y-5],[hx-7,Y-11],[hx+3,Y-11.5],[hx+6,Y-7.5],[hx+11,Y-6],[hx+11,Y-4.6],[hx-8,Y-4.6]],BL);c.stick(hx-5,Y-10,hx-11,Y-16,1,1.7,WH); // a cap with a feather
 return c;
}
const run=[[[38,-12],[-30,-75]],[[28,8],[-8,-80]],[[4,-4],[22,-62]],[[-22,-34],[40,-10]],[[-32,-78],[32,6]],[[-6,-70],[8,-6]]];
function climber(k){const c=honza({legs:[[30-k*10,-40+k*10],[-5,-30]],arm:[[170,172],[120,160],[60,150],[20,60]][k],back:[[165,170],[115,150],[50,140],[0,40]][k],club:null,lean:k*8});return c;}
function ladder(k){const c=new Canvas(),s=k?1:-1; // from behind
 c.stick(-4,-13,-4,-5-(s>0?4:0),3.6,3,BL);c.stick(4,-13,4,-5-(s<0?4:0),3.6,3,BL);c.oval(-4,-2-(s>0?4:0),4,2.3,WH);c.oval(4,-2-(s<0?4:0),4,2.3,WH);c.stick(-6,-23,-8,-32-s*3,2.4,2.2,WH);c.stick(6,-23,8,-32+s*3,2.4,2.2,WH);c.oval(-8,-34-s*3,2.8,2.4,WH);c.oval(8,-34+s*3,2.8,2.4,WH);c.oval(0,-19,7.5,8,OR);c.oval(0,-29,7.4,6.4,OR);c.poly([[-8,-31],[-6,-39],[6,-39],[8,-31]],BL);c.stick(4,-38,9,-43,1,1.6,WH);return c;}
function lying(){const c=new Canvas();c.stick(-14,-4,-4,-4,3,4,BL);c.oval(-17,-5,2.6,4.4,WH);c.oval(1,-6,8,5,OR);c.oval(13,-7,7,6.4,WH);c.oval(13,-13,2.6,3.2,WH);c.dot(15,-8,K,4);c.dot(16,-9,K,2,3);c.oval(20,-8,2.4,5,BL);for(const [x,y] of [[4,-18],[13,-22],[22,-18]]){c.dot(x-2,y,WH,6);c.dot(x,y-2,WH,2,5);}return c;}
/* a little devil and the big one: horns, a tail and a pig's nose */
function devil(o={}){
 const {size=1,walk=0,arm=[30,80],back=[-30,-10],mood='bad',tool=null,squash=0}=o,c=new Canvas(),s=size,z=v=>v*s,hy=-z(8-squash*4);
 const t=at(-z(5),hy,-60,z(8));c.stick(-z(5),hy,t[0],t[1],1,1,WH);c.stick(t[0],t[1],t[0]-z(3),t[1]-z(6),1,1,WH);c.oval(t[0]-z(3),t[1]-z(7),2,2,OR);
 for(const [d,dx] of [[-1,-3],[1,3]]){const a=walk*d*28,f=at(z(dx),hy,a,z(7));c.stick(z(dx),hy,f[0],f[1],z(2.6),z(1.8),BL);c.oval(f[0]+1,f[1],z(2.4)+.6,z(1.4)+.5,WH);}
 const armAt=(a,dx)=>{const e=at(z(dx),hy-z(9),a[0],z(5.5)),h=at(e[0],e[1],a[1],z(5));c.stick(z(dx),hy-z(9),e[0],e[1],z(2),z(1.8),BL);c.stick(e[0],e[1],h[0],h[1],z(1.8),z(1.6),BL);c.oval(h[0],h[1],z(2)+.4,z(1.7)+.4,WH);return h;};
 armAt(back,-5);c.oval(0,hy-z(5),z(7),z(7.5-squash*3),BL);const h=armAt(arm,4);if(tool==='broom'){c.stick(h[0]-6,h[1]-12,h[0]+8,h[1]+10,1,1,OR);c.poly([[h[0]+5,h[1]+8],[h[0]+11,h[1]+6],[h[0]+16,h[1]+15],[h[0]+5,h[1]+17]],OR);}
 const Y=hy-z(16-squash*7),X=z(1);c.poly([[X-z(7),Y-z(3)],[X-z(9),Y-z(12)],[X-z(2),Y-z(6)]],WH);c.poly([[X+z(2),Y-z(6)],[X+z(8),Y-z(12)],[X+z(6),Y-z(3)]],WH);c.oval(X,Y,z(7.5),z(6.2),BL);c.oval(X+z(1),Y-z(1.5),z(4.6),z(2.8),WH,0);
 if(mood==='hit'){for(const e of [-1,4]){for(const d of [0,1,2]){c.dot(X+e+d-1,Y-z(1.5)-1+d,K,1);c.dot(X+e-d+1,Y-z(1.5)-1+d,K,1);}}}else{c.dot(X-1,Y-z(2),K,2,2);c.dot(X+z(3),Y-z(2),K,2,2);if(mood==='bad'){c.dot(X-z(4),Y-z(5),WH,3);c.dot(X-z(4)+3,Y-z(5)+1,WH,3);c.dot(X+z(4),Y-z(5)+1,WH,3);}}
 c.oval(X+z(6),Y+z(1.5),z(3),z(2),OR);if(mood==='sad')c.dot(X+1,Y+z(4),WH,4);else{c.dot(X-1,Y+z(3.6),OR,z(6)|0);c.dot(X+3,Y+z(3.6)+1,OR,3,z(2)|0);}
 return c;
}
function barca(o={}){
 const {arm=[30,60],back=[-30,-60],mood='smile',lift=0,tool=null,eyes='open'}=o,c=new Canvas(),b=-lift;
 c.oval(-3,-2+b,4,2.2,WH);c.oval(5,-2+b,4,2.2,WH);const A=(a,dx)=>{const e=at(dx,-23+b,a[0],5),h=at(e[0],e[1],a[1],5);c.stick(dx,-23+b,e[0],e[1],2.8,2.2,WH);c.stick(e[0],e[1],h[0],h[1],2,1.7,WH);c.oval(h[0],h[1],2.4,2.2,WH);return h;};
 A(back,-4);c.poly([[-5,-18+b],[5,-18+b],[11,-4+b],[-10,-4+b]],OR);c.oval(0,-20+b,5.6,6,BL);c.poly([[1,-16+b],[6,-16+b],[9,-6+b],[2,-6+b]],WH);
 c.stick(-5,-28+b,-11,-17+b,2.8,1.8,OR);c.oval(-11,-15+b,2,2,BL);c.oval(0,-31+b,8.2,7.4,OR);c.oval(2,-30+b,6.6,6,WH);c.poly([[-9,-32+b],[-5,-40+b],[4,-40+b],[9,-34+b],[2,-36+b]],BL);
 if(eyes==='open'){c.dot(3,-32+b,K,2,3);c.dot(7,-32+b,K,1,3);}else c.dot(2,-31+b,K,5);c.oval(9,-29+b,1.8,1.5,WH);if(mood==='smile'){c.dot(3,-26+b,K,4);c.dot(2,-27+b,K,1);}else if(mood==='shout')c.oval(5,-26+b,2.4,2,K,0);else c.dot(6,-26+b,K,3);
 const h=A(arm,6);if(tool==='pan'){c.stick(h[0],h[1],h[0]+4,h[1]-7,1.3,1.3,WH);c.oval(h[0]+7,h[1]-13,5.5,5.5,BL);c.oval(h[0]+7,h[1]-13,3,3,K,0);}return c;
}
function goose(k){const c=new Canvas(),ko=k===2;for(const d of [-1,1]){const x=d*3+(ko?0:(k?-d:d)*2);c.stick(d*2,-7,x,-1,1,1,OR);c.dot(x-1,-1,OR,5);}c.oval(-2,-12,9.5,6,WH);c.poly([[-9,-14],[-16,-20],[-11,-10]],WH);c.oval(-3,-12,5,2.6,K,0);c.oval(-3.5,-12.6,5,2.4,WH,0);
 if(ko){c.stick(5,-13,11,-8,2.2,2,WH);c.oval(12,-6,3.2,2.8,WH);c.poly([[14,-7],[19,-4],[13,-3]],OR);c.dot(11,-7,K,3);}else{c.stick(5,-14,9,-24,2.4,2,WH);c.oval(10,-26,3.6,3,WH);c.poly([[12,-29],[20,-27],[12,-26]],OR);c.poly([[12,-25.5],[18,-23],[11,-23]],OR);c.dot(10,-28,K,2,2);}return c;}
const plain=f=>{const c=new Canvas();f(c);return c;};
const SPRITES={
 stand:honza(),blink:honza({eyes:'shut'}),run0:0,run1:0,run2:0,run3:0,run4:0,run5:0,
 jump:honza({legs:[[62,-30],[-18,-60]],arm:[120,150],back:[-70,-110],club:165,mouth:'open',lean:8}),fall:honza({legs:[[30,-20],[-34,-20]],arm:[140,165],back:[-130,-160],club:150,mouth:'open'}),
 hang:honza({legs:[[8,-8],[-6,-16]],arm:[172,176],back:[165,172],club:null,mouth:'flat'}),climb1:climber(1),climb2:climber(2),climb3:climber(3),
 ladder0:ladder(0),ladder1:ladder(1),hit0:honza({arm:[150,190],club:230,mouth:'flat',lean:-10,legs:[[14,4],[-14,-14]]}),hit1:honza({arm:[95,100],club:105,mouth:'open',lean:12,legs:[[34,-6],[-24,-30]]}),hit2:honza({arm:[60,50],club:58,mouth:'open',lean:18,legs:[[34,-6],[-24,-30]]}),
 hurt:honza({legs:[[50,10],[-10,-40]],arm:[130,120],back:[-120,-100],club:null,eyes:'cross',mouth:'open',lean:-20}),lying:lying(),joy:honza({arm:[165,175],back:[-165,-175],club:null,mouth:'open',lift:4,legs:[[24,-34],[-20,-50]]}),

 goose0:goose(0),goose1:goose(1),gooseko:goose(2),board:plain(c=>{c.shape((X,Y)=>X>AX-7&&X<AX+7&&Y>GY-6&&Y<GY,OR);c.dot(-7,-6,WH,14);c.dot(-3,-3,K,3);c.dot(4,-4,K,2);}),bits:plain(c=>{c.stick(-8,-3,-3,-8,1.4,1.4,OR);c.stick(2,-9,8,-4,1.4,1.4,OR);c.stick(-1,-2,4,-2,1.2,1.2,WH);}),
 imp0:devil({size:.75,walk:1,arm:[60,100]}),imp1:devil({size:.75,walk:-.4,arm:[40,80]}),impko:devil({size:.75,mood:'hit',squash:1,arm:[90,60],back:[-90,-60]}),
 cert0:devil({size:1.3,walk:.7}),cert1:devil({size:1.3,walk:-.5}),certthrow:devil({size:1.3,walk:.6,arm:[120,140],back:[-60,-90]}),certko:devil({size:1.3,mood:'hit',walk:.8,arm:[130,150],back:[-130,-150]}),certsweep0:devil({size:1.3,mood:'sad',tool:'broom',arm:[40,70]}),certsweep1:devil({size:1.3,mood:'sad',tool:'broom',arm:[15,40]}),
 barca:barca(),barcawave:barca({arm:[105,165]}),barcaangry:barca({mood:'shout',arm:[100,140],back:[-60,30],tool:'pan'}),barcakiss:barca({eyes:'shut',mood:'flat',arm:[80,100]}),
 fireball0:plain(c=>{c.oval(0,-5,5,4.4,OR);c.oval(1,-5,2.6,2.2,WH,0);c.stick(-5,-6,-10,-8,1.6,.6,OR);}),fireball1:plain(c=>{c.oval(0,-5,4.4,5,OR);c.oval(1,-5,2.2,2.6,WH,0);c.stick(-5,-4,-10,-2,1.6,.6,OR);}),
 flame0:plain(c=>{c.poly([[-6,0],[-7,-10],[-3,-16],[-2,-24],[2,-31],[3,-20],[7,-12],[6,0]],OR);c.poly([[-3,0],[-3,-8],[0,-17],[3,-8],[3,0]],WH,0);}),flame1:plain(c=>{c.poly([[-6,0],[-6,-12],[-3,-20],[-4,-30],[1,-22],[4,-26],[7,-9],[6,0]],OR);c.poly([[-3,0],[-4,-10],[-1,-14],[2,-19],[3,-7],[3,0]],WH,0);}),puff:plain(c=>{c.oval(-2,-3,2.4,2,WH);c.oval(3,-6,2,1.6,WH);}),
 kettle:plain(c=>{c.oval(0,-8,9,7.5,BL);c.stick(-9,-14,9,-14,1.6,1.6,WH);c.dot(-5,-9,WH,2,4);}),link:plain(c=>{c.oval(0,-2,1.6,1.8,WH);}),
 bang:plain(c=>{const p=[];for(let i=0;i<16;i++){const r=i&1?6:12;p.push([Math.sin(i*Math.PI/8)*r,-12-Math.cos(i*Math.PI/8)*r]);}c.poly(p,WH);c.oval(0,-12,3.4,3.4,OR,0);}),heart:plain(c=>{c.shape((X,Y)=>{X-=AX;Y=GY-8-Y;const x=X/6.5,y=Y/6;return (x*x+y*y-.6)**3-x*x*y*y*y*1.6<=0;},OR);})
};
run.forEach((legs,i)=>{const s=Math.sin(i/6*2*Math.PI);SPRITES['run'+i]=honza({legs,lean:10,arm:[30+s*14,82+s*10],back:[-20-s*45,30-s*45],club:140+s*12,lift:[0,1,0,0,1,0][i]});});
/* Tiles: fourteen dots by sixteen lines. A letter is a colour: V violet and G green, O orange, B blue, W white; each half of a tile has one pair of colours. */
const tile=f=>{const out=[];for(let y=0;y<16;y++)for(let h=0;h<2;h++){let b=0,hi=0;for(let k=0;k<7;k++){const x=h*7+k,c=f(x,y);if(c==='W'||(c==='V'||c==='B')&&!(x&1)||(c==='G'||c==='O')&&x&1)b|=1<<k;if(c==='O'||c==='B')hi=128;}out.push(b|hi);}return out;};
const brick=(x,y)=>(y&7)===7||(x+(y&8?7:0))%14===0,noise=(x,y,n=1)=>{const v=Math.sin(x*12.9898+y*78.233+n*37.7)*43758.5453;return v-Math.floor(v);};
const inOval=(x,y,cx,cy,rx,ry)=>((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1;
const big=(w,h,f)=>{const o=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++)o.push(tile((x,y)=>f(i*14+x,j*16+y)));return o;};
const windowArt=(x,y)=>{const d=Math.hypot(x-13.5,Math.min(0,y-13)),f=d<=12&&y<30,i=d<=9&&y<28;if(!f)return y>29&&x>1&&x<26?'W':'K';if(!i)return 'W';if(Math.abs(x-13.5)<1||y===15)return 'W';if(Math.hypot(x-19,y-9)<3.4&&Math.hypot(x-17.4,y-8)>=3)return 'W';return noise(x>>1,y,3)>.965?'W':(x+y)&1||y<12?'B':'K';};
const banner=(x,y)=>x<2||x>11||y===0?'K':y>12&&Math.abs(x-6.5)>(15-y)*2.2?'K':inOval(x,y,6.8,6,3.4,3)&&!inOval(x,y,6.8,5.4,1.6,1.4)?'W':'O';
const barrel=(x,y)=>y<2?'K':x<1||x>12||y===2||y===15?'W':y===5||y===12?'W':(x&3)===0?'K':'O';
const food={
 bun:(x,y)=>inOval(x,y,7,11,6,4.4)?(y>13?'K':inOval(x,y,7,10,3,1.4)?'W':'O'):'K',
 sausage:(x,y)=>{const a=Math.hypot(x-7,(y-4)*1.1);return a>6&&a<9.6&&y>7?(noise(x,y)>.9?'W':'O'):'K';},
 beer:(x,y)=>x>1&&x<10&&y>3&&y<15?(y<7?'W':x===2||x===9||y===14?'W':'O'):inOval(x,y,10,10,3,3.6)&&!inOval(x,y,10,10,1.7,2)?'W':y===3&&x>2&&x<9?'W':'K',
 cake:(x,y)=>{const a=inOval(x,y,7,11,6.6,4),b=inOval(x,y,7,10.4,4.4,2.4);return b?(noise(x,y,9)>.5?'W':'K'):a?'O':'K';},
 key:(x,y)=>inOval(x,y,3.6,8,3.4,3.6)&&!inOval(x,y,3.6,8,1.6,1.8)?'W':y>6&&y<9&&x>5&&x<14?'W':y>8&&y<12&&(x===10||x===11||x===13)?'W':'K'
};
const wall=(x,y)=>brick(x,y)?'K':y===0||(y&7)===0?'W':noise(x>>1,y)>.86?'K':'V';
const top=(x,y)=>y<2?'W':y===2?'K':wall(x,y);
const plank=(x,y)=>y<1?'W':y>6?'K':y===6?'O':y===3&&noise(x>>2,3)>.4?'K':'O';
const loose=(x,y)=>y>5?'K':(x===4||x===9)&&y>0?'K':y<1?'W':y===3?'K':'O';
const TILES={
 night:tile(()=>'K'),dark:tile((x,y)=>y===3&&x<5||y===11&&x>7&&x<12?'V':'K'),dark2:tile((x,y)=>y===7&&x>3&&x<9?'V':'K'),lit:tile((x,y)=>(y&7)===7&&noise(x>>1,y,2)>.2||(x+(y&8?6:0))%14===1&&noise(x,y>>1,3)>.3?'O':'K'),
 wall:tile(wall),top:tile(top),plank:tile(plank),loose:tile(loose),ladder:tile((x,y)=>x===2||x===3||x===10||x===11?'O':x>3&&x<10&&(y&7)>3&&(y&7)<6?'O':'K'),
 bars:tile((x,y)=>[1,2,6,7,11,12].includes(x)?((y&7)===0?'K':'W'):(y&7)===4?'B':'K'),raised:tile((x,y)=>y<3&&[1,2,6,7,11,12].includes(x)?'W':'K'),hatch:tile((x,y)=>y<2||y>13||x<2||x>11?'W':(x+y)%4<2?'O':'K'),
 key:tile(food.key),bun:tile(food.bun),sausage:tile(food.sausage),beer:tile(food.beer),cake:tile(food.cake),
 ...Object.fromEntries([0,1].map(k=>['torch'+(k||''),tile((x,y)=>{const f=y<8&&Math.abs(x-6.5-(y<3?(k?1:-1):0))<(k?[0,1,1,2,2,3,2,2]:[1,1,2,2,3,3,3,2])[y];if(f)return y>3&&Math.abs(x-6.5)<1.2?'W':'O';return y>7&&y<10&&x>3&&x<10?'W':y>9&&y<16&&x>4+(y-10)/5&&x<9-(y-10)/5?'O':'K';})])),grate:tile((x,y)=>y>12?(x%4<2?'W':'K'):'K'),spikes:tile((x,y)=>{const q=Math.abs(x%7-3);return y>4+q*3.4?(q===0?'W':'B'):'K';}),
 banner:tile(banner),barrel:tile(barrel),chain:tile((x,y)=>inOval(x,y&7,7,4,2.4,3.6)&&!inOval(x,y&7,7,4,1,2)?'W':'K'),
 star:tile((x,y)=>x===6&&y>3&&y<9||y===6&&x>3&&x<9?'W':'K'),star2:tile((x,y)=>x===10&&y===3||x===3&&y===11?'W':'K'),grass:tile((x,y)=>y<3&&noise(x,1)>.4*y?'G':y>=3&&noise(x>>1,y)>.45?'G':'K'),
 dirt:tile((x,y)=>noise(x>>1,y,7)>.8?'O':'K'),stone:tile(wall),water:tile((x,y)=>{const d=y-3-Math.round(1.5*Math.sin(x/14*2*Math.PI));return d<0?'K':d<2?'W':(y&3)===1&&noise(x>>2,y)>.4?'K':'B';}),leaf:tile((x,y)=>noise(x>>1,y,5)>.72?'K':'G'),leafl:tile((x,y)=>inOval(x,y,14,9,13,9.5)?(noise(x>>1,y,6)>.72?'K':'G'):'K'),leafr:tile((x,y)=>inOval(x,y,0,9,13,9.5)?(noise(x>>1,y,6)>.72?'K':'G'):'K'),trunk:tile((x,y)=>x>4&&x<11?(x===7&&(y&7)<5?'K':'O'):'K'),shroom:tile((x,y)=>inOval(x,y,7,9,5.6,4)&&y<10?(x%4===1&&y%3===0?'W':'O'):y>9&&x>4&&x<9?'W':'K'),reed:tile((x,y)=>(x===3||x===9)&&y>2||x===6&&y>6?'G':'K'),
 thatch:tile((x,y)=>(y&3)===3?'K':noise(x,y>>2)>.15?'O':'K'),plaster:tile(()=>'W'),
 roofl:tile((x,y)=>x>13-y*.9?((y&3)===3?'K':'O'):'K'),roofr:tile((x,y)=>x<y*.9?((y&3)===3?'K':'O'):'K'),door:tile((x,y)=>x<1||x>12?'W':(x&3)===0?'K':'O'),pane:tile((x,y)=>x>2&&x<11&&y>2&&y<13?(x===6||x===7||y===7?'K':'O'):'W'),
 throne:tile((x,y)=>y<3?(x%5===2?'O':'K'):x<2||x>11?'O':(x+y&3)?'V':'K')
};
windowTiles=big(2,2,windowArt);windowTiles.forEach((t,i)=>{TILES['window'+i]=t;});
/* a big sign made of the letters of our font */
function sign(font,words){const w=21*7,rows=[];for(const [text,scale,x0] of words)for(let y=0;y<8*scale[1];y++){const r=new Uint8Array(w+7);[...text].forEach((ch,i)=>{const g=font(ch),gy=y/scale[1]|0;for(let x=0;x<7*scale[0];x++)if(g[gy]>>(x/scale[0]|0)&1)r[x0+i*7*scale[0]+x]=1;});rows.push(r);}return rows;}
module.exports={SPRITES,TILES,Canvas,sign,K,WH,OR,BL,W,H,AX,GY};
