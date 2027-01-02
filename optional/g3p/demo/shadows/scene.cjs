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
/* R01, the Keeper's Study: the library of STINY with the things of the case */
const library=S.ROOMS[0],STUDY={...library,name:'STUDY',start:[[30,30],[73,28]],solid:[...library.solid,[73,39,80,47]],obstacles:[...library.obstacles,[75,40,79,46]],
  bodies:[...library.bodies,
    /* the long case clock, stopped at a quarter past three */
    box(75,-24,40,79,0,46,'dark',8),box(74.6,-25.2,39.6,79.4,-24,46.4,'oak',8),box(74.7,-22.6,40.8,75,-17.6,45.2,'paperwhite',8),box(74.5,-20.3,43,74.7,-19.9,45,'soot',8),box(74.5,-20.3,42.8,74.7,-18,43.2,'soot',8),box(74.7,-13,41.8,75,-4,44.2,'brass',8),
    /* the drawer in the front of the desk, the sea chart on the wall, the cupboard of the lantern */
    box(61,-6.4,6.6,69,-3.4,7,'dark',3),box(64.3,-5.2,6.2,65.7,-4.6,6.6,'brass',3),
    box(0,-23,6,.5,-11,17,'oak'),box(.5,-22.2,6.8,.7,-11.8,16.2,'paperwhite'),box(.7,-19,8,.8,-18.7,15,'dark'),box(.7,-17,10,.8,-14,10.3,'dark'),box(.7,-16,13,.8,-15.7,15.5,'soot')]};
/* R02, the Entrance Hall: the cellar of STINY turned into the hall behind the front door */
const cellar=S.ROOMS[1],HALL={name:'ENTRANCE HALL',size:[72,60],height:30,walls:'stone',floor:'flags',start:[[9,26],[9,26]],lamp:[36,-21,30],
  solid:[[44,50,62,60],[56,0,70,16],[6,42,16,52],[0,0,30,6]],obstacles:[[45,51,61,57],[57,4,68,15],[9,45,13,49]],
  bodies:[
    /* the front door with its iron, the door to the study on the left wall */
    box(28,-24,59,44,0,60,'dark'),box(27,-25.4,58.6,45,-24,60,'stone'),box(28.4,-20,58.7,43.6,-19,59,'iron'),box(28.4,-7,58.7,43.6,-6,59,'iron'),box(40,-13,58.3,41.5,-11.5,59,'brass'),
    box(0,-21.5,20,1,0,31,'dark'),box(.9,-20.5,21,1.3,0,30,'oak'),ball(2,-9.5,28.8,.55,'brass'),
    /* a bench with the marks of a struggle */
    box(45,-6,51,61,-4.8,57,'oak',1),box(45,-12,56,61,-6,57,'oak',1),box(46,-4.8,52,47.5,0,56,'dark',1),box(58.5,-4.8,52,60,0,56,'dark',1),box(50,-6.1,52,53,-6,53,'soot',1),
    /* the broken crate */
    box(57,-9,4,68,0,15,'crate',2),box(59,-9.2,6,66,-9,13,'soot',2),box(55,-1,16,63,0,18,'crate',2),box(68.5,-7,3,69.5,0,10,'crate',2),
    /* the coat rack with the one coat, the boots of three men */
    cyl(11,47,.5,-22,0,'dark',3),cyl(11,47,2.4,-.8,0,'dark',3),box(8.5,-22,46.6,13.5,-21.2,47.4,'dark',3),box(9,-20,45.6,13,-8,48.4,'leather',3),
    ...[5,12,19].flatMap(x=>[box(x,-3.4,.8,x+2,0,3.4,'soot'),box(x+2.8,-3.4,.8,x+4.8,0,3.4,'soot'),box(x,-1,3.4,x+2,0,5,'soot'),box(x+2.8,-1,3.4,x+4.8,0,5,'soot')]),
    /* wet footprints from the front door */
    ...[[37,52],[34,47],[36,42],[33,37],[35,32],[31,28]].map(([x,z])=>box(x,-.07,z,x+1.6,0,z+2.8,'soot')),
    {k:'pool',x:37,z:50,a:9,b:5,m:M.water,id:0},
    /* the wall lamp that is out, the lamp that still hangs */
    box(71,-19,28,72,-15,32,'iron'),cyl(70.5,30,1.1,-21,-18.5,'iron'),
    cyl(36,30,.12,-30,-22.6,'iron'),box(34.6,-22.8,28.6,37.4,-22.2,31.4,'iron'),ball(36,-20.5,30,1.1,'lamp'),box(34.6,-18.8,28.6,37.4,-18.4,31.4,'iron'),
    box(0,-30,9,72,-27,12,'stone'),box(0,-30,48,72,-27,51,'stone')],
  lights:[{o:[36,-20.5,30],r:1.4,i:[520,370,175]},{o:[36,-22,52],r:3,i:[60,90,140]},{o:[3,-18,26],r:1,i:[90,62,28]}],ambient:[.014,.019,.026],
  cameras:[{eye:[66,-26,9],at:[25,-2,38]},{eye:[5,-25,12],at:[46,-3,40]}]};
module.exports={ROOMS:[STUDY,HALL],LANTERN:ROOM};
if(require.main===module){ /* node scene.cjs [samples]: paints rooms.bin.gz, colours with gamma in 8 bits and then the ids */
  const fs=require('fs'),path=require('path'),zlib=require('zlib'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads'),{W,H}=S;
  if(!isMainThread){const q=S.render(module.exports.ROOMS[workerData.a],module.exports.ROOMS[workerData.a].cameras[workerData.b],workerData.spp),c=Buffer.alloc(W*H*3);for(let i=0;i<c.length;i++){const v=q.rgb[i]*1.45;c[i]=Math.round(255*Math.min(1,(v*v/(v+.06)/(1+v*.45)*1.06))**(1/2.2));}parentPort.postMessage(Buffer.concat([c,Buffer.from(q.ids)]));}
  else{const spp=+process.argv[2]||36;Promise.all(module.exports.ROOMS.flatMap((R,a)=>R.cameras.map((_,b)=>new Promise((ok,no)=>{const w=new Worker(__filename,{workerData:{a,b,spp}});w.on('message',m=>ok(Buffer.from(m)));w.on('error',no);})))).then(l=>fs.writeFileSync(path.join(__dirname,'rooms.bin.gz'),zlib.gzipSync(Buffer.concat(l),{level:9})));}
}
