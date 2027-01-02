'use strict';
/* SHADOWS, Case I: the rooms of the lighthouse for the path tracer of STINY. So far R05, the Lantern Room. Units are 10 cm, x to the right,
 * y down, z away. Everything is original. GPL-3.0-only. */
const S=require('../amiga/scene.cjs'),{M}=S;
const box=(x0,y0,z0,x1,y1,z1,m,id=0)=>({k:'box',lo:[x0,y0,z0],hi:[x1,y1,z1],m:M[m],id}),cyl=(x,z,r,y0,y1,m,id=0)=>({k:'cyl',x,z,r,y0,y1,m:M[m],id}),ball=(x,y,z,r,m,id=0)=>({k:'ball',o:[x,y,z],r,m:M[m],id});
const noise=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,h=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296;},a=u*u*(3-2*u),b=v*v*(3-2*v);return (h(X,Y)*(1-a)+h(X+1,Y)*a)*(1-b)+(h(X,Y+1)*(1-a)+h(X+1,Y+1)*a)*b;};
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
/* what is seen through the panes: a storm over the sea, lightning low on one side */
M.storm={glow:[.1,.14,.22],fn:p=>{const u=p[0]+p[2]*1.3,h=-p[1];
  if(h<11){const w=noise(u*.35,h*2.2);return w>.72&&h>3?[.16,.22,.3]:tint([.018,.045,.085],.7+.5*noise(u*.1,h*.7));}
  const c=noise(u*.09,h*.16)*.65+noise(u*.25,h*.4)*.35,f=Math.max(0,1-Math.hypot((u-96)/22,(h-22)/13));
  if(f>0&&Math.abs(u-96-5*noise(h*.6,2)+2.5)<.45&&h<27)return [2.2,2.5,3];
  return [.035+c*c*.16+f*.22,.05+c*c*.2+f*.28,.1+c*c*.3+f*.45];}};
M.deck={c:p=>{const x=p[0]-36,z=p[2]-36,r=Math.hypot(x,z),a=Math.atan2(z,x);if(r>31)return [.008,.012,.02];const ring=Math.abs(r-22)<.5||Math.abs(r-12)<.4,seam=Math.abs((a*8/Math.PI%1+1)%1-.5)>.47;return ring?[.32,.23,.08]:seam?[.025,.025,.03]:tint([.11,.115,.13],.7+.6*noise(p[0]*.6,p[2]*.6)+.25*noise(p[0]*3,p[2]*3));}};
M.prism={c:p=>tint([.06,.14,.13],((-p[1])%1.3+1.3)%1.3<.65?1.6:.55),mirror:.45};
M.blood={c:()=>[.2,.008,.006]};
M.redglass={c:()=>[.45,.03,.02],mirror:.2};
const C=36,ring=(n,r,f)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n;return f(C+Math.cos(a)*r,C+Math.sin(a)*r,i,a);}).flat();
/* a round wall out of small blocks */
const arc=(r,y0,y1,t,m,n=t<.8?260:96)=>ring(n,r,(x,z)=>[box(x-t,y0,z-t,x+t,y1,z+t,m)]);
const gear=(x,y,z,r,n)=>[cyl(x,z,r,y,y+.9,'brass',2),cyl(x,z,r*.28,y-1,y,'iron',2),...Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,X=x+Math.cos(a)*(r+.45),Z=z+Math.sin(a)*(r+.45);return box(X-.5,y,Z-.5,X+.5,y+.9,Z+.5,'brass',2);})];
/* the Fresnel lens: rings of glass in brass frames on an iron pedestal */
const lens=[cyl(C,C,8,-2,0,'iron',1),cyl(C,C,5,-7,-2,'dark',1),cyl(C,C,6.6,-8,-7,'brass',1),
  ...[4.6,5.8,6.6,7,6.6,5.8,4.6].flatMap((r,i)=>[cyl(C,C,r,-10.2-i*2.3,-8.4-i*2.3,'prism',1),cyl(C,C,r+.35,-8.4-i*2.3,-8-i*2.3,'brass',1)]),
  cyl(C,C,3,-26,-24,'brass',1),ball(C,-27,C,1.4,'brass',1),...ring(6,7.4,(x,z)=>[cyl(x,z,.25,-24,-8,'brass',1)]),
  ball(C,-5,C-8.1,.55,'brass',1)];   /* the old ornament on the pedestal */
const ROOM={name:'LANTERN ROOM',size:[72,72],height:34,walls:'storm',floor:'deck',start:[[36,14],[50,46]],lamp:[36,-29,14],
  solid:[[28,28,44,44],[50,18,61,29],[10,40,17,47]],obstacles:[[29,29,43,43],[50,18,61,29],[10,40,17,47]],
  bodies:[...lens,
    /* parapet, handrail, mullions of the glazing, the frame of the dome */
    ...arc(31,-5,0,1.1,'stone'),...arc(30,-9.4,-8.7,.45,'brass'),...ring(16,30,(x,z)=>[cyl(x,z,.35,-9,-5,'iron')]),
    ...ring(12,31,(x,z)=>[cyl(x,z,.75,-30,-5,'iron')]),...arc(31,-18.4,-17.8,.4,'iron'),...arc(31,-32,-29.5,1.2,'iron'),
    /* clockwork that turns the lens, one wheel missing on its empty axle */
    box(50,-5,18,61,0,29,'iron',2),box(51,-5.6,19,60,-5,28,'dark',2),...gear(54,-6.6,22,2.6,10),...gear(58.4,-6.4,23,1.4,7),cyl(55.5,26.4,.45,-9,-5.6,'brass',2),
    /* telescope on a tripod, looking north */
    cyl(13.5,43.5,.4,-11,0,'dark',3),box(11.5,-.6,43,15.5,0,44,'dark',3),box(13,-.6,41,14,0,46,'dark',3),box(12.7,-12.6,39,14.3,-11,49,'brass',3),box(12.9,-12.4,49,14.1,-11.2,50.5,'iron',3),
    /* signal lever, the holder of the filter, the ring of bearings */
    box(46,-1.2,50,49,0,53,'iron'),box(47.1,-8,51.2,47.9,-1,52,'brass'),ball(47.5,-8.6,51.6,.9,'redglass'),
    box(44,-14,34,44.6,-8,34.6,'brass'),box(44,-14,38,44.6,-8,38.6,'brass'),box(44,-14.6,34,44.6,-14,38.6,'brass'),
    ...ring(8,15,(x,z,i)=>[cyl(x,z,i===5?1:.6,-.35,0,i===5?'redglass':'brass')]),
    /* a struggle: blood on the rail and the deck, glass, the lamp he put down */
    box(20,-9.6,11.6,23.5,-9.35,13,'blood'),box(22,-8.7,11.8,22.5,-6.5,12.3,'blood'),cyl(23,17,1.5,-.08,0,'blood'),cyl(24.8,19,.7,-.08,0,'blood'),
    ...[[17,25],[19,28],[15,29],[21,24],[18,31]].map(([x,z],i)=>box(x,-.15,z,x+.6+i%2,0,z+.4,'paperwhite')),
    cyl(28,15,1.5,-.5,0,'brass'),cyl(28,15,.9,-2.6,-.5,'lamp'),cyl(28,15,1.2,-3.1,-2.6,'brass'),cyl(28,15,.35,-4,-3.1,'iron')],
  /* the dead light: only the storm, the small lamp on the floor and the lightning */
  lights:[{o:[28,-5,15],r:1,i:[125,78,30]},{o:[60,-24,56],r:2,i:[300,390,560]},{o:[10,-26,20],r:4,i:[45,75,130]},{o:[36,-30,36.5],r:3,i:[40,60,90]}],ambient:[.012,.02,.034],
  cameras:[{eye:[36,-23,8],at:[38,-9,38]},{eye:[60,-27,46],at:[28,-6,28]},{eye:[14,-8,22],at:[44,-16,42]}]};
module.exports={ROOMS:[ROOM]};
