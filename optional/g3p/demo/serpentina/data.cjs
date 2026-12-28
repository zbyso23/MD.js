'use strict';
/* SERPENTINA, a race for the ZX Spectrum, C64 and Atari XE with the G3P V1: road pieces, cars, scenery and tracks as packets of the card. Units are metres,
 * x to the right, y down, z ahead. A piece of the track is 6 m long; its matrix leans it into the curve and the slope, so the pieces join. Everything is
 * original. GPL-3.0-only. */
const FONT=require('../dream/font.cjs');
const w16=v=>{v=Math.max(-32768,Math.min(32767,Math.round(v)));return [v&255,v>>8&255];},packet=(op,...d)=>[op,d.length,...d],L=6;
const flat=(p,m)=>packet(0x22,...p.flatMap(v=>v.flatMap(c=>w16(c*256))),m),quad=(a,b,c,d,m)=>[...flat([a,b,c],m),...flat([a,c,d],m)];
/* materials: 1 ground light, 2 ground dark, 3 road, 4 white, 5 red, 6 black, 7 wood, 8 green of trees, 9 grey, 10 light of trees; bodies of cars at 16, 24, 32, 40 with eight shades, glass at 48, tyres at 56 */
const strip=(x0,x1,z0,z1,m)=>quad([x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],m),ROAD=4.4,KERB=5.1;
function piece(dark,line){const o=[...strip(-120,120,0,L,dark?2:1),...strip(-KERB,KERB,0,L,dark?5:4),...strip(-ROAD,ROAD,0,L,3)];if(line)for(let r=0;r<2;r++)for(let i=0;i<8;i++){if((i+r)&1)o.push(...strip(-ROAD+i*1.1,-ROAD+i*1.1+1.1,1+r*1.4,2.4+r*1.4,4));}else if(!dark)o.push(...strip(-1.65,-1.35,0,L,4),...strip(1.35,1.65,0,L,4));return o;}
/* triangles with light; corners go round so that the outer side is seen */
const lit=(p,m,inside)=>{let [a,b,c]=p;const u=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]),n=[u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]],l=Math.hypot(...n);if(l<1e-6)return [];const mid=[0,1,2].map(i=>(a[i]+b[i]+c[i])/3-inside[i]),out=n[0]*mid[0]+n[1]*mid[1]+n[2]*mid[2]>0?1:-1;if(out>0)[b,c]=[c,b];return packet(0x28,...[a,b,c].flatMap(v=>v.flatMap(c=>w16(c*256))),m,...n.map(v=>Math.round(v/l*out*127)&255));},lquad=(a,b,c,d,m,i)=>[...lit([a,b,c],m,i),...lit([a,c,d],m,i)];
function car(m){ // seen mostly from behind: a low wedge with a cabin, a wing and four wheels
 const o=[],S=[[-2.1,.78,.92,-.78],[-1.2,.95,.98,-.84],[.6,.95,.95,-.72],[1.6,.9,.86,-.55],[2.15,.72,.68,-.42]],P=([z,b,t,y])=>[[-b,-.24,z],[-t,(y-.24)/2-.05,z],[-t*.86,y,z],[t*.86,y,z],[t,(y-.24)/2-.05,z],[b,-.24,z]],box=(x0,y0,z0,x1,y1,z1,c,faces=[0,1,2,3])=>{const i=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],Q=[[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[[x0,y0,z0],[x0,y0,z1],[x1,y0,z1],[x1,y0,z0]],[[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]];for(const f of faces)o.push(...lquad(...Q[f],c,i));};
 for(const x of [-1,1]){box(x>0?.62:-.98,-.62,1.05,x>0?.98:-.62,0,1.65,56,[0,2,3]);}
 for(let k=S.length-2;k>=0;k--){const a=P(S[k]),b=P(S[k+1]),i=[0,-.45,(S[k][0]+S[k+1][0])/2];for(let j=0;j<5;j++)o.push(...lquad(a[j],a[j+1],b[j+1],b[j],m,i));}
 const roof=[[-.6,-1.16,-.05],[.6,-1.16,-.05],[.56,-1.14,-.85],[-.56,-1.14,-.85]],base=[[-.82,-.7,.85],[.82,-.7,.85],[.78,-.82,-1.5],[-.78,-.82,-1.5]],i=[0,-.9,-.4];for(let j=0;j<4;j++)o.push(...lquad(roof[j],roof[(j+1)%4],base[(j+1)%4],base[j],48,i));o.push(...lquad(...roof,m,i));
 for(const x of [-1,1])box(x>0?.62:-1.02,-.66,-1.75,x>0?1.02:-.62,0,-1.05,56,[0,2,3]);
 const back=P(S[0]),bi=[0,-.4,0];o.push(...lquad(back[0],back[1],back[4],back[5],m,bi),...lquad(back[1],back[2],back[3],back[4],m,bi));const face=(x0,y0,x1,y1,c)=>o.push(...flat([[x0,y0,-2.14],[x1,y0,-2.14],[x1,y1,-2.14]],c),...flat([[x0,y0,-2.14],[x1,y1,-2.14],[x0,y1,-2.14]],c));
 face(-.8,-.7,-.42,-.54,5);face(.42,-.7,.8,-.54,5);face(-.3,-.66,.3,-.5,4);face(-.7,-.42,.7,-.26,6);
 box(-.86,-1.06,-2.2,.86,-.98,-1.85,m,[0,1]);face(-.72,-.99,-.6,-.76,6);face(.6,-.99,.72,-.76,6);return o;
}
/* scenery stands on one side of a piece and needs no matrix of its own */
const tree=x=>[...quad([x-.25,0,3],[x-.25,-1.4,3],[x+.25,-1.4,3],[x+.25,0,3],7),...flat([[x-2.2,-1.2,3],[x,-6.6,3],[x+2.2,-1.2,3]],8),...flat([[x,-1.2,3],[x+.2,-6.4,3],[x+2,-1.2,3]],10)];
const bush=x=>[...flat([[x-2,0,3],[x-.6,-2.1,3],[x+1,0,3]],8),...flat([[x-.6,0,3],[x+.9,-1.6,3],[x+2.1,0,3]],10)];
const post=x=>[...quad([x-.1,0,3],[x-.1,-1.6,3],[x+.1,-1.6,3],[x+.1,0,3],9)];
const arrow=(x,s)=>[...post(x-1),...post(x+1),...quad([x-1.6,-1.5,3],[x-1.6,-3,3],[x+1.6,-3,3],[x+1.6,-1.5,3],5),...[-1,.2].flatMap(k=>[...flat([[x+s*(k+.1),-1.6,2.95],[x+s*(k+.9),-2.25,2.95],[x+s*(k+.5),-1.6,2.95]],4),...flat([[x+s*(k+.1),-2.9,2.95],[x+s*(k+.9),-2.25,2.95],[x+s*(k+.5),-2.9,2.95]],4),...quad([x+s*(k+.1),-1.6,2.95],[x+s*(k+.5),-1.6,2.95],[x+s*(k+.9),-2.25,2.95],[x+s*(k+.5),-2.25,2.95],4),...quad([x+s*(k+.1),-2.9,2.95],[x+s*(k+.5),-2.9,2.95],[x+s*(k+.9),-2.25,2.95],[x+s*(k+.5),-2.25,2.95],4)])];
const house=x=>{const s=x<0?1:-1,e=x+s*3;return [...quad([x-3,0,1],[x-3,-3,1],[x+3,-3,1],[x+3,0,1],4),...quad([e,0,1],[e,-3,1],[e,-3,5],[e,0,5],9),...flat([[x-3.3,-3,1],[x,-5.2,1],[x+3.3,-3,1]],5),...quad([x,-5.2,1],[x+s*3.3,-3,1],[x+s*3.3,-3,5],[x,-5.2,5],5),...quad([x-1.9,-1,.95],[x-1.9,-2.2,.95],[x-.7,-2.2,.95],[x-.7,-1,.95],6),...quad([x+.7,0,.95],[x+.7,-2,.95],[x+1.7,-2,.95],[x+1.7,0,.95],7)];};
const rock=x=>[...flat([[x-2.6,0,3],[x-1,-3.2,3],[x+.4,0,3]],9),...flat([[x-1,-3.2,3],[x+1.9,-1.7,3],[x+2.8,0,3]],6),...flat([[x-1,-3.2,3],[x+2.8,0,3],[x+.4,0,3]],6)];
const cactus=x=>[...quad([x-.35,0,3],[x-.35,-4,3],[x+.35,-4,3],[x+.35,0,3],8),...quad([x-1.4,-1.6,3],[x-1.4,-3,3],[x-.9,-3,3],[x-.9,-1.6,3],8),...quad([x-1.4,-1.6,3],[x-1.4,-2.1,3],[x,-2.1,3],[x,-1.6,3],8),...quad([x+.9,-2,3],[x+.9,-3.5,3],[x+1.4,-3.5,3],[x+1.4,-2,3],10),...quad([x,-2,3],[x,-2.5,3],[x+1.4,-2.5,3],[x+1.4,-2,3],10)];
const lamp=x=>{const s=x<0?1:-1;return [...quad([x-.12,0,3],[x-.12,-6,3],[x+.12,-6,3],[x+.12,0,3],9),...quad([x,-6,3],[x,-5.8,3],[x+s*2.2,-6.1,3],[x+s*2.2,-6.3,3],9),...quad([x+s*1.6,-6,2.9],[x+s*1.6,-5.7,2.9],[x+s*2.5,-5.7,2.9],[x+s*2.5,-6,2.9],4)];};
const gate=[...[-6,6].flatMap(x=>quad([x-.25,0,2],[x-.25,-6.4,2],[x+.25,-6.4,2],[x+.25,0,2],9)),...quad([-6.3,-4.9,1.9],[-6.3,-6.5,1.9],[6.3,-6.5,1.9],[6.3,-4.9,1.9],5),...Array.from({length:12},(_,i)=>(i&1)?[]:quad([-6+i,-5.7,1.85],[-6+i,-6.3,1.85],[-5+i,-6.3,1.85],[-5+i,-5.7,1.85],4)).flat(),...Array.from({length:12},(_,i)=>(i&1)?quad([-6+i,-5.1,1.85],[-6+i,-5.7,1.85],[-5+i,-5.7,1.85],[-5+i,-5.1,1.85],4):[]).flat()];
const SCENERY=[null,gate,tree(-9),tree(9),tree(-16),tree(16),bush(-8),bush(8),arrow(-8.5,1),arrow(8.5,-1),house(-13),house(13),rock(-10),rock(10),cactus(-9),cactus(9),lamp(-6.6),lamp(6.6)];
const T={gate:1,tl:2,tr:3,Tl:4,Tr:5,bl:6,br:7,al:8,ar:9,hl:10,hr:11,rl:12,rr:13,cl:14,cr:15,ll:16,lr:17};
/* tracks: [pieces, curve (positive: to the right), slope at the end of the part (positive: up)], 240 pieces together */
const PARTS=[
 [[16,0,0],[20,7,0],[10,0,30],[8,0,-30],[22,-9,0],[14,0,0],[18,12,20],[8,0,0],[20,-6,-24],[10,0,0],[24,-11,0],[12,0,34],[10,0,-34],[18,8,0],[14,-8,0],[16,5,0]],
 [[14,0,0],[14,10,36],[12,-14,36],[12,14,20],[8,0,0],[16,-10,-36],[10,16,-36],[14,-6,0],[16,0,30],[8,0,-46],[20,12,0],[12,-17,0],[12,17,16],[16,-9,-16],[18,0,24],[12,9,-24],[16,13,0],[10,-6,0]],
 [[24,0,0],[26,5,14],[20,-5,-14],[30,0,22],[8,0,-40],[18,9,0],[24,0,10],[20,-12,0],[18,0,-10],[22,7,26],[8,0,-34],[22,6,0]],
 [[12,0,0],[14,13,0],[10,0,0],[14,-13,0],[10,0,40],[6,0,-44],[16,15,0],[8,-15,0],[14,15,24],[12,0,0],[18,-12,-24],[10,0,0],[12,17,0],[12,-17,0],[14,0,36],[8,0,-40],[20,10,0],[14,-7,0],[16,12,0]]];
const SIDE=[['tl','tr','Tl','Tr','bl','br','hl','hr'],['tl','tr','Tl','Tr','rl','rr','rl','rr'],['cl','cr','rl','rr','bl','br','cl','cr'],['ll','lr','ll','lr','hl','hr','bl','br']];
function track(n){
 const N=240,curve=[],slope=[],things=[];let c=0,s=0;const parts=PARTS[n],sum=parts.reduce((a,p)=>a+p[0],0);if(sum!==N)throw new Error('trať '+n+' má '+sum);
 for(const [k,to,up] of parts)for(let i=0;i<k;i++){const want=i>=k-3?to/2:to;c+=Math.max(-3,Math.min(3,want-c));const a=i/k;s=up*Math.sin(a*Math.PI)*.9;curve.push(Math.round(c));slope.push(Math.round(-s));}
 let r=n*77+5;const rnd=m=>{r=r*16807%2147483647;return r%m;};for(let i=0;i<N;i++){const far=curve[(i+4)%N];let t=0;if(i===2)t=T.gate;else if(Math.abs(curve[i])>8&&i%3===0)t=curve[i]>0?T.al:T.ar;else if(Math.abs(far)>8&&i%2===0)t=far>0?T.al:T.ar;else if(n===3?i%4===0:rnd(100)<62)t=T[SIDE[n][n===3&&i%4===0&&rnd(5)?i>>2&1:rnd(8)]];things.push(t);}
 return {curve,slope,things};
}
/* the horizon, 256 x 32, repeats: mountains or houses below, clouds, sun or stars above; 4 is the sky */
const SKY_H=32;
function sky(n,c){const W=256,H=SKY_H,out=new Uint8Array(W*H).fill(4),set=(x,y,v)=>{if(y>=0&&y<H)out[y*W+(x+W)%W]=v;},cloud=c.cloud===undefined?15:c.cloud,sun=c.sun===undefined?14:c.sun;
 if(n<2)for(const [x,y,w] of n?[[40,3,16],[170,6,20]]:[[20,5,18],[96,2,13],[150,8,22],[215,3,15]])for(let i=-w;i<=w;i++){const h=Math.round((1-(i/w)**2)*3.4+(i%7===0?0:.6));for(let k=0;k<=h;k++)set(x+i,y-k+3,cloud);}
 if(n===2)for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++)if(x*x+y*y<50)set(120+x,9+y,sun);
 if(n===3){for(let i=0;i<34;i++)set(i*149%256,i*37%15,cloud);for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++)if(x*x+y*y<28&&(x-3)**2+(y+1)**2>20)set(60+x,7+y,c.sun===undefined?15:c.sun);}
 const h=x=>{const a=x/W*2*Math.PI;return n===2?7+2.5*Math.sin(a*2)+(Math.sin(a*5)>.55?5:0)+(Math.sin(a*3+1)>.7?6:0):n===3?7+((x>>3)*7919%9)+((x>>4)*31%4):n===1?12+4*Math.sin(a*3)+3*Math.sin(a*7+1)+1.5*Math.sin(a*17):9+2.6*Math.sin(a*2+1)+2*Math.sin(a*5);};
 for(let x=0;x<W;x++){const t=Math.round(H-h(x));for(let y=t;y<H;y++){let v=c.hill;if(n===1&&y<t+4+(x%5>2?1:0)&&t<H-11)v=c.snow;if(n===3&&y>t+1&&y<H-4&&(x%8===2||x%8===5)&&y%3===1&&(x*7+y*13)%5<3)v=c.snow;if(y>H-4)v=c.far;set(x,y,v);}}return out;}
const WHERE=[0,0,-9,9,-16,16,-8,8,-8.5,8.5,-13,13,-10,10,-9,9,-6.6,6.6]; // metres from the middle, for collisions
module.exports={FONT,w16,packet,L,ROAD,piece,car,SCENERY,track,sky,SKY_H,WHERE,T};
if(require.main===module)console.log('dílky',[0,1].map(d=>piece(d).length),'start',piece(0,1).length,'auto',car(16).length,'kulisy',SCENERY.map(s=>s&&s.length).join(),[0,1,2,3].map(n=>track(n).curve.length));
