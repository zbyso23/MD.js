'use strict';
/* RACE SUB-87: colours, sprites, backgrounds and the surface of rocks, all made here. Everything is a function of a point of a picture 320 wide; the 7800 takes every second column. GPL-3.0-only. */
const {COLOURS}=require('../../../a7800/A7800-Machine.js'),FONT=[...require('../dream/font.cjs')];
[0,4,4,31,4,4,0].forEach((v,i)=>{FONT[('+'.charCodeAt(0)-32)*7+i]=v;});
const table=(n,f)=>Array.from({length:n},(_,i)=>f(i)),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const rgb=i=>[COLOURS[i]&255,COLOURS[i]>>8&255,COLOURS[i]>>16&255],far_=(a,b)=>{const r=a[0]-b[0],g=a[1]-b[1],l=a[2]-b[2],m=(a[0]+b[0])/2;return (2+m/256)*r*r+4*g*g+(2+(255-m)/256)*l*l;},nearest=p=>{let b=1,e=1e9;for(let i=1;i<256;i++){const d=far_(p,rgb(i));if(d<e){e=d;b=i;}}return b;};
/* 0 black, 4 the key; 1-3 water, 5-7 rock change with the mission */
const FIXED={9:[50,58,84],10:[122,138,166],11:[246,250,255],13:[218,40,40],14:[255,198,52],15:[70,230,240]};
const WATER=[{1:[8,34,70],2:[16,78,118],3:[70,156,178],5:[46,38,46],6:[108,90,74],7:[186,164,120]},
 {1:[10,40,40],2:[22,90,74],3:[112,176,122],5:[56,32,30],6:[136,74,48],7:[222,142,84]},
 {1:[44,30,18],2:[112,74,28],3:[214,158,70],5:[44,42,54],6:[98,98,112],7:[186,184,178]},
 {1:[24,18,52],2:[74,40,92],3:[178,96,118],5:[34,26,38],6:[88,64,74],7:[176,128,120]},
 {1:[10,18,66],2:[34,62,146],3:[132,178,240],5:[24,28,56],6:[68,78,132],7:[152,172,226]}];
const palettes=WATER.map(w=>{const c={...w,...FIXED};return {dream:table(16,i=>c[i]?nearest(c[i]):0),amiga:table(16,i=>c[i]?c[i].reduce((a,v)=>a<<4|Math.round(v/17),0):0)};});
/* ---- dots */
const B8=table(64,i=>{let v=0,x=i&7,y=i>>3;for(let b=0;b<3;b++){v=v<<2|((x^y)&1)<<1|y&1;x>>=1;y>>=1;}return v;}).map((_,i)=>{const M=[[0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],[12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],[3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],[15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21]];return M[i>>3][i&7]/64;});
const pick=(ramp,v,x,y)=>{const p=clamp(v)*(ramp.length-1),i=Math.floor(p),f=p-i;return ramp[Math.min(ramp.length-1,i+(f>B8[(y&7)*8+(x&7)]*.98+.01?1:0))];};
const R={steel:[0,9,10,11],pearl:[0,9,10,11,11],hot:[0,13,14,11],fire:[13,14,11],water:[0,1,2,3],glass:[1,2,15,11],gold:[0,13,14,11],green:[1,2,3,11],flesh:[0,13,14,14,11]};
const L=[-.5,-.68,-.54];
/* a ball: light from above, shine, a rim of light from the water below */
const ball=(x,y,r,ramp,o={})=>{const d=Math.hypot(x,y)/r;if(d>1)return null;const n=[x/r,y/r,-Math.sqrt(1-d*d)],l=clamp(n[0]*L[0]+n[1]*L[1]+n[2]*L[2]),h=clamp(n[0]*-.35+n[1]*-.52+n[2]*-.78)**(o.shine||26),rim=clamp(n[1]*.7+n[0]*.5-.25)*.45*(o.rim??1);return clamp(.07+.72*l+h*.7+rim*(1-l)+(o.add||0));};
/* group 1 is only in the card with the first keeper */
const S=[],sprite=(name,w,h,f,g=0)=>S.push({name,w,h,f,g});
for(const [i,r] of [5,7,9,11,13].entries()){sprite('ORB'+i,r*2+2&~1,r*2+1,(x,y,X,Y)=>{const v=ball(x,y,r,0);return v===null?null:pick(R.steel,v,X,Y);});}
for(const [i,r] of [5,7,9,11,13].entries()){sprite('HOT'+i,r*2+2&~1,r*2+1,(x,y,X,Y)=>{const v=ball(x,y,r,0);return v===null?null:pick(R.hot,v,X,Y);});}
/* the heart of the pearl: shut like a lens, then an eye */
const heart=(open,hurt)=>(x,y,X,Y)=>{const r=27,d=Math.hypot(x,y);if(d>r)return null;const v=ball(x,y,r,0,{shine:18}),a=Math.atan2(y,x);if(d>21){return pick(R.pearl,v*(Math.floor(a*8/Math.PI+16)%2?.75:1),X,Y);}if(!open){const k=Math.sin(a*3+d*.16),seam=Math.abs(k)<.13;return seam?0:pick(R.pearl,v*.95+k*.12+.06,X,Y);}
 const e=Math.hypot(x+5,y);if(e<5)return hurt?13:0;if(e<12)return pick(hurt?[14,11]:R.hot,.95-e/16+(Math.sin(Math.atan2(y,x+5)*11)*.09),X,Y);return pick(hurt?[13,14,11]:[13,14,14,11],1-(d-10)/14,X,Y);};
sprite('CORE_SHUT',56,55,heart(0,0),1);sprite('CORE_OPEN',56,55,heart(1,0),1);sprite('CORE_HURT',56,55,heart(1,1),1);
for(let f=0;f<2;f++)sprite('MINE'+f,24,23,(x,y,X,Y)=>{const v=ball(x,y,7.5,0);if(v!==null)return Math.hypot(x+1,y+1)<2.6?(f?14:13):pick(R.steel,v*.8,X,Y);const a=Math.atan2(y,x)+f*Math.PI/8,k=Math.round(a/(Math.PI/4))*Math.PI/4,d=Math.hypot(x,y);return Math.abs(Math.sin(a-k))*d<1.6-(d-7)*.13&&d<11.4?(d>9.5?11:10):null;});
for(let f=0;f<3;f++)sprite('JELLY'+f,26,30,(x,y,X,Y)=>{const w=[12,10.5,9][f],h=[8,10,11][f],q=y+4;if(q<=2&&q>-h){const d=(x/w)**2+(q/h)**2;if(d<1){return pick([13,13,14,11],.25+.7*clamp(1-d)*(.6+.4*Math.cos(x*.9))+(q<-h*.5&&x<0?.25:0),X,Y);}}if(q>1&&q<18-f*1.5){for(const k of [-7,-2.5,2.5,7])if(Math.abs(x-k*w/12-Math.sin(q*.5+f*2.1+k)*1.8)<.9)return (X+Y)&1?14:13;}return null;});
sprite('CAPSULE',22,21,(x,y,X,Y)=>{const d=Math.hypot(x,y);if(d>10.4)return null;if(d>8)return pick([9,10,11],.5-.5*(x+y)/14,X,Y);return x*x/40+(y+4)**2/9<.35&&y<-4?15:1;});
/* only what kills looks like this: a red ball with a white heart */
for(let f=0;f<2;f++)sprite('BULLET'+f,10,9,(x,y)=>{const d=Math.hypot(x,y);return d>4.4?null:d<(f?1.6:2.4)?11:13;});
sprite('BOMB',12,11,(x,y,X,Y)=>{const v=ball(x,y,5.2,0);return v===null?null:Math.abs(x)<1.1?14:pick(R.steel,v,X,Y);});
sprite('PULSE',16,5,(x,y)=>{const w=7.6-Math.abs(y)*2.4;return x<-8||Math.abs(x)>w?null:Math.abs(y)<1&&x>-3?11:15;});
sprite('PULSE2',22,7,(x,y)=>{const w=10.6-Math.abs(y)*2;return Math.abs(x)>w?null:Math.abs(y)<1.6&&x>-5?11:15;});
sprite('SPREAD',8,7,(x,y)=>{const d=Math.hypot(x,y);return d>3.5?null:d<1.8?11:15;});
sprite('BOUNCE',8,7,(x,y)=>{const d=Math.abs(x)+Math.abs(y);return d>3.9?null:d<2?11:15;});
for(let f=0;f<2;f++)sprite('ROCKET'+f,20,7,(x,y)=>{if(x>-4&&x<8.5&&Math.abs(y)<2.6-(x>5?(x-5)*.7:0))return x>4?13:y<-.6?11:10;if(x>-6&&x<-2&&Math.abs(y)<3.3)return 9;if(x<=-4&&x>-9.5+f*2.5&&Math.abs(y)<(x+10)*.42)return x>-7?11:14;return null;});
for(let i=0;i<3;i++){const r=[5,8,12][i];sprite('GLOW'+i,r*2,r*2-1,(x,y,X,Y)=>{const d=Math.hypot(x,y)/r,v=1-d;return v<=0||v<B8[(Y&7)*8+(X&7)]*.55?null:v>.62?11:15;});}
for(let f=0;f<2;f++)sprite('CHARGE'+f,38,17,(x,y,X,Y)=>{const k=x>8?Math.hypot((x-8)/10,y/8):Math.hypot(y/(8*clamp((x+20)/26,0,1)+.01),0);if(k>1)return null;const v=1-k;return v>.55?11:v>.25?15:(X+Y+f)&1?15:2;});
/* explosions: a ball of noise that grows, cools and falls apart */
const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);},noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,s=t=>t*t*(3-2*t);return mix(mix(hash(i,j),hash(i+1,j),s(u)),mix(hash(i,j+1),hash(i+1,j+1),s(u)),s(v));},fog=(x,y)=>noise(x,y)*.55+noise(x*2.1+7,y*2.1)*.3+noise(x*4.3,y*4.3+3)*.15;
for(let f=0;f<6;f++)sprite('BOOM'+f,36,35,(x,y,X,Y)=>{const r=[7,12,15,17,17.5,17.5][f],n=fog(x*.17+f*.35+9,y*.17+3),d=Math.hypot(x,y)/r+(n-.5)*.9,hole=[0,0,.1,.38,.62,.85][f];if(d>1||d<hole-.15&&f>2)return null;const heat=clamp(1.15-d*.75-f*.17+(n-.5)*.7);if(f>3&&n<.42+f*.02)return null;return pick([0,5,13,14,11],heat*1.05,X,Y);});
for(let f=0;f<3;f++)sprite('SPARK'+f,14,13,(x,y)=>{const d=Math.hypot(x,y),a=Math.atan2(y,x),k=Math.abs(Math.sin(a*2));return d<[4,6,6.5][f]*(1-k*.75)&&d>=[0,0,3.5][f]?(d<2?11:14):null;});
sprite('BUBBLE0',6,5,(x,y)=>{const d=Math.hypot(x,y);return d>2.6||d<1.4?null:x+y<0?11:3;});sprite('BUBBLE1',8,8,(x,y)=>{const d=Math.hypot(x,y);return d>3.9?null:d>2.8?(x+y<0?11:3):x<-.5&&y<-.5&&d>1.2?11:null;});
/* a ring of the race in two halves: the boat goes through it */
for(let k=0;k<2;k++)sprite(k?'GATE_FRONT':'GATE_BACK',22,67,(x,y,X,Y)=>{const e=Math.hypot(x/9.6,y/32);if(e>1.04||e<.7||(x>0)===!!k)return null;const s=Math.floor((Math.atan2(y/32,x/9.6)+Math.PI)*5);return s&1?(x+y*.1<0?11:15):(k?14:13);});
sprite('SHIELD',52,37,(x,y,X,Y)=>{const e=Math.hypot(x/25,y/18);return e>1||e<.86||((X+Y)&1)?null:e>.93?15:11;});
sprite('HELPER',14,13,(x,y,X,Y)=>{const v=ball(x,y,6,0);return v===null?null:x>1&&Math.abs(y)<2?11:pick(R.glass,v,X,Y);});
/* what grows and lies on the bottom */
for(let f=0;f<2;f++)sprite('WEED'+f,22,40,(x,y,X,Y)=>{const h=(20-y)/40;for(const [k,l,p] of [[-6,.7,0],[-1,1,1.7],[4,.82,3.1],[8,.5,4.4]]){if(h>l)continue;const c=k+Math.sin(h*5+p+f*.9)*2.6*h;if(Math.abs(x-c)<1.7*(1-h/l*.6)+.3)return x<c?3:(X+Y)&1?2:3;}return null;});
sprite('LAMP',14,44,(x,y)=>{if(Math.hypot(x,(y+17)*1.1)<4.6)return Math.hypot(x+1,y+18)<2.4?11:3;if(Math.abs(x)<1.3&&y>-13)return x<0?10:9;if(y>18&&Math.abs(x)<4.5)return x<0?10:9;if(Math.abs(y+12)<1.4&&Math.abs(x)<4)return 9;return null;});
sprite('BARREL',18,21,(x,y,X,Y)=>{if(Math.abs(x)>7.5||Math.abs(y)>9.5)return null;const v=.75-.55*Math.abs((x+2.5)/9);if(Math.abs(y+4.5)<1||Math.abs(y-4.5)<1)return 9;return Math.abs(y)<3&&Math.abs(x)<4?((X+y|0)&3)<2?14:0:pick([0,13,14],v,X,Y);});
sprite('CORAL',30,19,(x,y,X,Y)=>{for(const [k,a,l] of [[-4,-.7,15],[0,0,17],[4,.6,14],[-2,-.25,11],[2,.3,12]]){const h=9.5-y;if(h<0||h>l)continue;const c=k+a*h*.8+Math.sin(h*.8+k)*.9;if(Math.abs(x-c)<1.9-h*.05)return x<c?14:13;}return null;});
sprite('ANCHOR',34,33,(x,y)=>{const d=Math.hypot(x,y+3);if(Math.abs(x)<1.8&&y>-10&&y<13)return x<0?10:9;if(d>12.5&&d<16&&y>4)return y+x<12?10:9;if(Math.abs(y+6)<1.4&&Math.abs(x)<7)return 9;const r=Math.hypot(x,y+13);if(r<4&&r>2)return 10;return null;});
/* ---- letters: small ones and big ones with a slope of colours */
const small=(ink,shadow)=>(c,x,y)=>{const on=(a,b)=>a>=0&&a<5&&b>=0&&b<7&&!!(FONT[c*7+b]>>4-a&1);return on(x,y)?ink:shadow&&on(x-1,y-1)?0:null;};
/* render: k 1 for 320 points, 2 for 160 */
const draw=(w,h,k,f)=>{const W=Math.ceil(w/k-1e-9),p=new Uint8Array(W*h);for(let y=0;y<h;y++)for(let x=0;x<W;x++){const v=f(x*k+(k-1)/2-w/2+.5,y-h/2+.5,x,y);p[y*W+x]=v===null||v===undefined?4:v;}return {W,h,p};},pack=(p,W)=>{const o=[];for(let i=0;i<p.length;i+=W)for(let x=0;x<W;x+=2)o.push(p[i+x]<<4|(x+1<W?p[i+x+1]:4));return o;};
/* sprites on shelves of one sheet */
function sheet(k,g=0){const W=Math.ceil((g?192:256)/k/8-1e-9)*8,list=S.filter(s=>s.g===g).map((s,i)=>({...s,i,...draw(s.w,s.h,k,s.f)})),order=[...list].sort((a,b)=>b.h-a.h);let x=0,y=0,row=0;for(const s of order){if(x+s.W>W){y+=row;x=row=0;}s.x=x;s.y=y;x+=s.W+1&~1;row=Math.max(row,s.h);}const H=y+row,p=new Uint8Array(W*H).fill(4);for(const s of list)for(let j=0;j<s.h;j++)for(let i=0;i<s.W;i++)p[(s.y+j)*W+s.x+i]=s.p[j*s.W+i];return {W,H,data:pack(p,W),list:Object.fromEntries(list.map(s=>[s.name,[s.x,s.y,s.W,s.h]])),p};}
/* ---- the harbour: light falls from the surface, a drowned town far away. Both repeat after 320 points */
const TAU=2*Math.PI,wrap=(f,x)=>f(x*TAU/320);
const back=[(x,y,X,Y)=>{const d=y/176,a=x+y*.62,ray=.5+.5*wrap(q=>Math.sin(q*5+1)+.6*Math.sin(q*9+2.2)+.4*Math.sin(q*14),a),l=clamp(.98-d*1.02)*.82+ray*.2*(1-d)**1.3+(fog((x%320)*.0125*2,y*.04)-.5)*.12*0;return pick(R.water,l,X,Y);}];
const town=table(26,i=>({x:hash(i,1)*320,w:14+hash(i,2)*24,h:22+hash(i,3)*56*(.45+.55*Math.abs(Math.sin(i))),k:Math.floor(hash(i,4)*4)}));
back.push((x,y,X,Y)=>{ /* green water full of silt, light only through a hole high above */
 const d=y/176,ray=.5+.5*wrap(q=>Math.sin(q*3+1)+.5*Math.sin(q*7+2),x+y*.35),silt=.5+.5*wrap(q=>Math.sin(q*4+y*.05)*Math.sin(q*9-y*.03),x);return pick(R.water,clamp(.8-d*.95)*.75+ray*.2*(1-d)**1.4+silt*.1*(1-d*.6),X,Y);});
/* ships that went down: ribs, a hull with portholes, funnels, a leaning mast */
const wreck=(x,y,X,Y)=>{const h=96-y;for(const s of [-320,0,320]){const u=x-s;
  for(let i=0;i<7;i++){const c=20+i*13+Math.pow(h/62,2)*7,t=58-Math.abs(i-3)*5;if(h<t&&h>8&&Math.abs(u-c)<2.6-h*.018)return u<c?2:1;}if(h>8&&h<16&&u>12&&u<112)return h>14?2:1;
  if(u>136&&u<300){const v=u-136,deck=46+v*.06,bow=v<34?(34-v)*.9:0;if(h<deck-bow*.4&&h>8+bow){if(h>deck-bow*.4-2)return 3;const px=(v%13)-6.5,py=h-30;if(Math.hypot(px,py)<2.6&&v>38)return hash(Math.floor(v/13),7)>.72?14:0;if(Math.abs(h-20)<1)return 2;return pick([1,0],.1+(1-h/deck)*.6,X,Y);}
   if(h>=deck&&h<deck+11&&v>58&&v<136)return h>deck+9?2:((v%8<4&&h>deck+3&&h<deck+7)?0:1);for(const f of [72,94,116]){const w=v-f-(h-deck)*.16;if(h>=deck+11&&h<deck+31&&Math.abs(w)<5.5)return h>deck+25?0:h>deck+20?2:w<-2.5?2:1;}if(v>28&&v<48&&Math.abs(v-34-(h-deck)*.22)<1.1&&h<deck+40&&h>=deck)return 2;}}
 const hill=8+3*Math.sin(x*TAU/320*3)+3*Math.sin(x*TAU/320*7+1);if(h<hill)return h>hill-1.5?2:pick([1,0],1-h/hill*.7,X,Y);return null;};
const middle=[(x,y,X,Y)=>{ // 96 high, the bottom is the bottom of the picture
 let best=null;for(const [i,b] of town.entries())for(const s of [-320,0,320]){const u=x-b.x-s;if(u<0||u>=b.w)continue;const top=96-14-b.h,v=y-top;if(v<0){if(b.k===1&&Math.abs(u-b.w/2)<1.2&&v>-14)best=1;if(b.k===2&&u<3&&v>-6)best=1;continue;}const e=u<2||v<2?2:0,wx=Math.floor(u/5),wy=Math.floor(v/7),lit=hash(wx+i*13,wy+i*7);if(b.k===3&&v<b.w*.25&&Math.abs(u-b.w/2)>v*2)continue;best=e?2:u%5>1.5&&u%5<4&&v%7>2&&v%7<5&&u<b.w-2?(lit>.86?14:lit>.74?15:0):1;}
 const hill=96-13-5*Math.sin(x*TAU/320*2+1)-4*Math.sin(x*TAU/320*5);if(y>hill)return y<hill+1.5?2:pick([1,0],clamp((y-hill)/18),X,Y);return best;}];
middle.push(wreck);
/* the refinery: oily light in shafts; tanks, pipes and valves behind */
back.push((x,y,X,Y)=>{const d=y/176,shaft=Math.max(0,wrap(q=>Math.sin(q*4+.6),x))**3*.32+Math.max(0,wrap(q=>Math.sin(q*7+2.4),x))**4*.2;return pick(R.water,clamp(.5-d*.42+shaft*(1.1-d)+.05*wrap(q=>Math.sin(q*3+y*.06),x)),X,Y);});
const works=(x,y,X,Y)=>{const h=96-y,u=((x%320)+320)%320,pipe=(v,r)=>{const e=Math.abs(v)/r;return e>1?null:v<-r*.55?1:v<-r*.1?2:v<r*.5?1:0;};
 for(const [a,b,t] of [[18,74,58],[96,132,74],[214,282,50]])if(u>=a&&u<b&&h<t+4*Math.sqrt(Math.max(0,1-((u-(a+b)/2)/((b-a)/2))**2))){const v=(u-a)/(b-a);if(h>t-1.5&&h<t+.5)return 3;if(Math.floor(h)%17===3)return 0;if(a===96&&Math.abs(h-46)<5&&Math.abs(v-.5)<.28)return ((u+h)>>2)&1?14:0;if(u-a>4&&u-a<11&&(u-a<5||u-a>=10||Math.floor(h)%4===0))return 0;return v<.12?2:pick([2,1,1,0],v,X,Y);}
 for(const [py,r,from,to] of [[66,5,132,214],[34,6,74,96],[30,7,132,214],[84,3,0,320]]){if(u<from||u>=to)continue;const v=(h-py)*-1;if((u-from)%27<3&&Math.abs(v)<r+2)return v<-r?2:v<0?2:0;const p=pipe(v,r);if(p!==null)return p;}
 for(const px of [150,186,300,4])if(h<84){const p=pipe(u-px,4);if(h%22<3&&Math.abs(u-px)<6)return u<px?2:0;if(p!==null)return p;}
 if(Math.hypot(u-168,h-48)<8.5){const d=Math.hypot(u-168,h-48),a=Math.atan2(h-48,u-168);return d>6.5||Math.abs(Math.sin(a*2))<.25?13:null;}
 return h<7?(h>5.6?2:0):null;};middle.push(works);
/* the black smokers: no light from above, a glow from the bottom; chimneys with smoke and veins of fire */
back.push((x,y,X,Y)=>{const d=y/176,w=wrap(q=>Math.sin(q*3+y*.03)+.6*Math.sin(q*5-y*.045+1)+.4*Math.sin(q*9+y*.02),x)/2,plume=clamp(w-.25)*(.35+d*.35);return pick(R.water,clamp(.1+d*d*.46+plume*.55),X,Y);});
const CHIMNEYS=[[34,46,17],[84,70,22],[132,38,14],[190,62,20],[238,80,24],[290,44,16]];
const smokers=(x,y,X,Y)=>{const h=96-y,u=((x%320)+320)%320;
 for(const [c,t,r] of CHIMNEYS){let v=u-c;if(v>160)v-=320;if(v<-160)v+=320;const lean=Math.sin(h*.07+c)*2.6,w=r*(.34+.66*(1-Math.min(1,h/t))**1.5)+Math.sin(h*.55+c)*1.1+Math.sin(h*.21+c*3)*1.4;v-=lean;
  if(h<t){if(Math.abs(v)<w){const vein=Math.abs(v-Math.sin(h*.33+c)*w*.42);if(vein<.75&&h<t*.8&&hash(Math.floor(h/5),c)>.3)return vein<.35?14:13;if(h>t-2)return 14;return v<-w*.62?2:pick([1,0,0],clamp((v/w+1)*.5),X,Y);}}
  else if(h<t+34){const k=(h-t)/34,q=r*.36+k*10,s=v-Math.sin(h*.19+c)*k*6;if(Math.abs(s)<q){const n=fog(s*.16+c,h*.13);if(n>.34+k*.3)return k<.05?13:pick([0,1],n*.8,X,Y);}}}
 const hill=9+3*Math.sin(x*TAU/320*2)+3*Math.sin(x*TAU/320*9+2);if(h<hill)return h>hill-1.2?13:pick([1,0],1-h/hill*.6,X,Y);return null;};middle.push(smokers);
/* the finish: a stadium on the bottom of the sea, curtains of light, stands full of people, flags and boards */
back.push((x,y,X,Y)=>{const d=y/176,c=Math.max(0,Math.sin(x*TAU/320*3+Math.sin(y*.05)*.9))**2*.5+Math.max(0,Math.sin(x*TAU/320*5+1.7-Math.sin(y*.037)*1.2))**3*.4;return pick(R.water,clamp(.2+c*(1-d)*.95+.12*(1-d)),X,Y);});
const stadium=(x,y,X,Y)=>{const h=96-y,u=((x%320)+320)%320,v=u%160,big=u<160;
 const top=30+26*Math.min(1,Math.abs(v-80)/62)**1.5;if(h<top&&h>12){if(h>top-1.6)return 3;const row=Math.floor((h-12)/4),seat=Math.floor((u+row*2)/3);if(Math.floor(h)%4===0)return 1;const q=hash(seat,row*7+big);return q>.9?[13,14,15,11][Math.floor(q*1000)%4]:q>.45?1:0;}
 for(const c of [8,152])if(Math.abs(v-c)<1.6&&h<82&&h>=12)return v<c?2:1;for(const c of [8,152])if(h>=80&&h<88&&Math.abs(v-c)<8)return ((v+h)>>1)%2<1||h>86?11:3;
 if(h>=60&&h<78&&v>48&&v<112){if(h>76||h<61.5||v<49.5||v>110.5)return 15;const s=big?'87':'86',w=13,q=v-(80-w+1),n=Math.floor(q/w),a=Math.floor((q-n*w)/2.2),b=Math.floor((75.5-h)/2);if(n>=0&&n<2&&a<5&&b>=0&&b<7&&FONT[(s.charCodeAt(n)-32)*7+b]>>4-a&1)return big?14:13;return 0;}
 if(h>=56&&h<60&&(Math.abs(v-56)<1.2||Math.abs(v-104)<1.2))return 1;
 if(h<=12&&h>6)return ((Math.floor(u/5)+Math.floor(h/3))&1)?11:0;if(h<=6)return pick([1,0],1-h/8,X,Y);return null;};middle.push(stadium);
/* the dragon: rings of plates, smaller to the tail */
for(const [i,r] of [13,12,10,7.5].entries())sprite('SCALE'+i,r*2+3&~1,r*2+1|0,(x,y,X,Y)=>{const v=ball(x,y,r,0,{shine:16});if(v===null)return null;const d=Math.hypot(x,y)/r,a=Math.atan2(y,x);if(Math.abs(d-.62)<.07)return 0;if(d>.62&&Math.abs(Math.sin(a*4))<.16)return 0;return pick(d<.55?[9,15,15,11]:[0,9,10,15,11],v*1.05+.06,X,Y);},2);
/* ---- rock: 64 x 64 heights and a table from (distance from the surface, height) to a colour */
const seam=(x,y)=>{let a=9,b=9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=Math.floor(x/13)+i,cy=Math.floor(y/10.7)+j,mx=(cx%5+5)%5,my=(cy%6+6)%6,px=(cx+.15+.7*hash(mx,my+40))*12.8,py=(cy+.15+.7*hash(mx+9,my))*10.667,d=Math.hypot((x-px)/13,(y-py)/10.7);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;};
const rockTex=k=>{const o=[];for(let y=0;y<64;y++)for(let x=0;x<64/k;x++){const X=x*k+(k-1)/2,e=seam(X*64/65,y),n=.55*Math.min(1,e*3.2)+.3*fog((X&63)*.16,y*.16)+.12*hash(x,y)+(((X*.3+y*.8)%9)/9)*.06;o.push(clamp(Math.floor(n*8.3),0,7));}return o;};
const ground=table(16,d=>table(8,t=>{const v=(d<1?1.1:d<3?.92:d<6?.72:d<10?.55:.36)+(t-3.5)*.075;return v>.86?7:v>.6?(t&1&&v>.72?7:6):v>.33?(v>.46?6:5):t<2?0:5;})).flat(),roof=table(16,d=>table(8,t=>{const v=(d<1?.62:d<3?.5:d<6?.42:.33)+(t-3.5)*.07;return v>.62?6:v>.4?(v>.5?6:5):v>.22?5:0;})).flat();
/* a plate of steel 32 x 32: frame, rivets, a warning strip */
const plate=k=>{const o=[];for(let y=0;y<32;y++)for(let x=0;x<32/k;x++){const X=x*k,s=y>=13&&y<19;let c=((X*7+y*3)%11<1)?9:10;if(X<2||y<1)c=11;else if(X>=30||y>=31)c=0;else if(X<4||y<2)c=10;else if((X>=4&&X<7||X>=25&&X<28)&&(y>3&&y<6||y>25&&y<28))c=y&1?11:9;else if(s)c=((X+y)>>2)&1?14:0;else if(y>7&&y<11||y>21&&y<25)c=9;o.push(c);}return o;};
module.exports={palettes,sheet,draw,pack,back,middle,rockTex,ground,roof,plate,small,FONT,R,pick,table,clamp,SPRITES:S,nearest,rgb,WATER,FIXED,B8,hash};
if(require.main===module){const {execFileSync}=require('child_process'),fs=require('fs'),mi=+process.argv[4]||0,C=i=>({...WATER[mi],...FIXED}[i]||(i===4?[60,0,60]:[0,0,0])),k=+process.argv[3]||1,s=sheet(k),W=320,H=176+100+64+s.H,b=Buffer.alloc(W*H*3),put=(x,y,c)=>{if(x<W)b.set(C(c),(y*W+x)*3);};const bg=draw(320,176,k,(x,y,X,Y)=>back[mi](x+160,y+88,X,Y)),md=draw(320,96,k,(x,y,X,Y)=>middle[mi](x+160,y+48,X,Y));
 for(let y=0;y<176;y++)for(let x=0;x<W;x++){let c=bg.p[y*bg.W+Math.floor(x/k)];if(y>=80){const m=md.p[(y-80)*md.W+Math.floor(x/k)];if(m!==4)c=m;}put(x,y,c);}const t=rockTex(k),pl=plate(k);for(let y=0;y<64;y++)for(let x=0;x<W;x++){const X=Math.floor(x/k);put(x,176+y,x<128?ground[Math.min(15,y)*8+t[y*64/k+X%(64/k)]]:x<224?roof[Math.min(15,63-y)*8+t[y*64/k+X%(64/k)]]:pl[(y&31)*32/k+X%(32/k)]);}
 for(let y=0;y<s.H;y++)for(let x=0;x<256;x++)put(x,276+y,s.p[y*s.W+Math.floor(x/k)]);fs.writeFileSync('/tmp/x.ppm',Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`),b]));execFileSync('convert',['/tmp/x.ppm','-scale','300%',process.argv[2]]);console.log('sheet',s.W,s.H,s.data.length,palettes[0].dream.map(v=>v.toString(16)).join(' '));}
