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
const ROOM={name:'LANTERN ROOM',split:[60,8],size:[72,72],height:34,walls:'storm',floor:'deck',start:[[36,14],[50,46]],lamp:[36,-29,14],
  solid:[[28,28,44,44],[50,18,61,29],[10,40,17,47]],obstacles:[[29,29,43,43],[50,18,61,29],[10,40,17,47]],
  bodies:[...lens,
    /* the hatch of the stairs */
    box(46,-.25,53,54,0,61,'iron'),box(46.6,-.3,53.6,53.4,-.25,60.4,'dark'),box(49.4,-.5,54.4,50.6,-.3,55.4,'brass'),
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
    box(71,-21.5,40,72,0,51,'dark'),box(70.7,-20.5,41,71.1,0,50,'oak'),ball(70,-9.5,42.2,.55,'brass'),
    box(0,-21.5,20,1,0,31,'dark'),box(.9,-20.5,21,1.3,0,30,'oak'),ball(2,-9.5,28.8,.55,'brass'),
    box(0,-21.5,33,1,0,44,'dark'),box(.9,-20.5,34,1.3,0,43,'oak'),ball(2,-9.5,41.8,.55,'brass'),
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
/* R03, the Dining Room. The fourth chair is not painted: the game draws it, because it moves. */
const chair=(x,z,back,id)=>[box(x-2.6,-5.2,z-2.6,x+2.6,-4.4,z+2.6,'oak',id),...[[-2.4,-2.4],[1.8,-2.4],[-2.4,1.8],[1.8,1.8]].map(([a,b])=>box(x+a,-4.4,z+b,x+a+.6,0,z+b+.6,'dark',id)),box(x-2.6,-12,z+back*2.6-.4,x+2.6,-9,z+back*2.6+.4,'dark',id),box(x-2.4,-9,z+back*2.6-.3,x-1.8,-5,z+back*2.6+.3,'dark',id),box(x+1.8,-9,z+back*2.6-.3,x+2.4,-5,z+back*2.6+.3,'dark',id)];
const plate=(x,z)=>[cyl(x,z,1.9,-8.15,-7.9,'paperwhite',1),cyl(x,z,1.1,-8.2,-8.15,'plaster',1)],cup=(x,z,m)=>[cyl(x,z,.7,-9.5,-7.9,m,1),cyl(x,z,.5,-9.52,-9.5,'soot',1),box(x+.6,-9.1,z-.15,x+1.2,-8.4,z+.15,m,1)];
const DINING={name:'DINING ROOM',size:[72,60],height:30,walls:'plaster',floor:'planks',start:[[9,26],[9,26]],lamp:[37,-20,30],
  solid:[[22,22,52,38],[55,25,64,35],[10,52,32,60],[48,52,66,60],[62,2,72,12]],
  obstacles:[[23,23,51,37],[11,54,31,60],[49,53,65,60],[63,3,72,11]],
  bodies:[
    /* the long table with its loose board, three plates, four cups */
    box(22,-7.9,22,52,-6.8,38,'oak',1),...[[23,23],[49.6,23],[23,35.6],[49.6,35.6]].map(([x,z])=>box(x,-6.8,z,x+1.4,0,z+1.4,'dark',1)),box(46,-7.95,33,51,-7.9,35,'dark',1),
    ...plate(28,26.5),...plate(38,25.5),...plate(45,33),...cup(31,25,'paperwhite'),...cup(41,27,'paperwhite'),...cup(35,33,'paperwhite'),...cup(48,26,'brass'),
    /* the bread knife, the second letter, the whisky */
    box(25,-8.2,29,28.5,-7.9,29.6,'iron',1),box(28.5,-8.3,28.9,30.5,-7.9,29.7,'dark',1),box(31,-8.05,32,35,-7.9,35,'paperwhite',1),cyl(43,31,.9,-11.5,-7.9,'redglass',1),cyl(43,31,.35,-13,-11.5,'dark',1),
    ...chair(30,18.5,-1,0),...chair(44,18.5,-1,0),...chair(30,41.5,1,0),box(42,-4,37,47,-3.2,41,'dark'),box(42.5,-3.2,37.5,43.2,0,38.2,'dark'),box(45.8,-3.2,39.8,46.5,0,40.5,'dark'),
    /* the fireplace with its last embers, the burnt paper in front of it */
    box(10,-13,54,13,0,60,'stone',2),box(29,-13,54,32,0,60,'stone',2),box(9,-15.5,53,33,-13,60,'stone',2),box(13,-13,59.4,29,0,60,'soot',2),box(15,-1.4,55.5,27,0,58.5,'soot',2),box(16,-2,56,18,-1.4,57,'fire',2),box(22,-2,56.5,23.5,-1.4,57.5,'fire',2),box(19,-.15,52,22,0,54,'paperwhite'),
    /* the cupboard with the meat, the shelf of crockery, the corner of the kitchen */
    box(49,-18,54,65,0,60,'dark',3),box(49.4,-17.4,53.8,56.8,-1,54,'oak',3),box(57.2,-17.4,53.8,64.6,-1,54,'oak',3),ball(56,-9,53.4,.4,'brass',3),ball(58,-9,53.4,.4,'brass',3),box(50,-21,55,55,-18,59,'leather',3),
    box(36,-19,58,46,-18.4,60,'oak'),...[37.5,40.5,43.5].map(x=>cyl(x,58.8,1,-21,-19,'paperwhite')),
    box(63,-9,3,72,0,11,'oak',4),cyl(67,7,2.2,-12.5,-9,'iron',4),
    /* the window to the sea, the lamp that hangs over the table */
    box(71.4,-22,16,72,-10,36,'oak'),box(71.2,-21,17,71.6,-11,35,'night'),box(71,-21,25.6,71.4,-11,26.4,'oak'),
    cyl(37,30,.12,-30,-23,'iron'),box(35.4,-23.4,28.4,38.6,-22.8,31.6,'brass'),ball(37,-21,30,1.2,'lamp'),box(35.6,-19.4,28.6,38.4,-19,31.4,'brass'),
    /* the door to the hall */
    box(0,-21.5,20,1,0,31,'dark'),box(.9,-20.5,21,1.3,0,30,'oak'),ball(2,-9.5,28.8,.55,'brass'),
    box(0,-30,9,72,-27.5,12,'dark'),box(0,-30,48,72,-27.5,51,'dark')],
  lights:[{o:[37,-21,30],r:1.5,i:[520,390,190]},{o:[21,-4,53],r:2,i:[230,100,35]},{o:[66,-16,26],r:3,i:[60,90,150]}],ambient:[.016,.018,.024],
  cameras:[{eye:[66,-27,5],at:[27,-2,39]},{eye:[5,-26,55],at:[43,-3,22]}]};
/* R04, the Sleeping Quarters: three iron beds, the wardrobe, the chest, the mirror and the door to the stairs */
const bed=(x,m,id)=>[box(x,-4,40,x+12,-2.6,59,'iron',id),box(x+.4,-6,40.4,x+11.6,-4,58.6,'paperwhite',id),box(x+.3,-6.5,40.3,x+11.7,-6,51,m,id),box(x+2,-7.2,53,x+10,-6,57.6,'plaster',id),box(x,-12,59,x+12,-10.8,59.8,'iron',id),box(x,-9,40,x+12,-8.2,40.8,'iron',id),
  ...[[0,40,9],[11.2,40,9],[0,59,12],[11.2,59,12]].map(([a,z,h])=>box(x+a,-h,z,x+a+.8,0,z+.8,'iron',id))];
M.mirror={c:()=>[.05,.07,.09],mirror:.75};
const BEDROOM={name:'SLEEPING QUARTERS',size:[72,60],height:30,walls:'plaster',floor:'planks',start:[[9,22],[9,22]],lamp:[35,-21,28],
  solid:[[9,40,21,60],[29,40,41,60],[49,40,61,60],[22,53,27,60],[0,42,8,56],[62,14,72,28],[30,0,42,8]],
  obstacles:[[9,41,21,59],[29,41,41,59],[49,41,61,59],[1,43,7,55],[63,15,71,27],[31,1,41,7]],
  bodies:[
    ...bed(9,'leather',1),...bed(29,'dark',2),...bed(49,'leather',3),
    /* the wardrobe */
    box(0,-25,42,7,0,56,'dark',4),box(7,-24,42.6,7.4,-1,48.7,'oak',4),box(7,-24,49.3,7.4,-1,55.4,'oak',4),ball(7.8,-12,48,.4,'brass',4),ball(7.8,-12,50,.4,'brass',4),box(0,-26.2,41.4,7.8,-25,56.6,'oak',4),
    /* the sailor's chest with its iron bands and the four wheels of the lock */
    box(63,-7,15,71,0,27,'dark',5),box(62.8,-9,14.8,71.2,-7,27.2,'oak',5),...[17,24].map(z=>box(62.6,-9.2,z,71.4,0,z+1,'iron',5)),box(62.4,-6.4,19,63,-4.6,23,'brass',5),...[19.4,20.4,21.4,22.4].map(z=>box(62.2,-6,z,62.4,-5,z+.4,'soot',5)),
    /* a box by the near wall with the fourth blanket */
    box(31,-4,1,41,0,7,'crate',6),box(32,-6,1.5,40,-4,6.5,'leather',6),box(32.2,-6.4,1.7,39.8,-6,6.3,'dark',6),
    /* the night stand with the bandages */
    box(22,-7,53,27,0,59,'oak'),box(23,-8.6,54.5,26,-7,57,'paperwhite'),cyl(23,53.8,.6,-9,-7,'brass'),
    /* the cracked mirror on the right wall, the door to the stairs */
    box(71.2,-22,32,72,-6,43,'brass'),{...box(71,-21,33,71.3,-7,42,'night'),m:M.mirror},box(70.9,-18,36,71,-11,36.25,'paperwhite'),box(70.9,-14,37,71,-9,37.2,'paperwhite'),
    box(71,-22,46,72,0,57,'dark'),box(70.7,-21,47,71.1,0,56,'oak'),box(70.5,-13,53.6,70.8,-11,55,'iron'),
    /* the door to the hall */
    box(0,-21.5,16,1,0,27,'dark'),box(.9,-20.5,17,1.3,0,26,'oak'),ball(2,-9.5,24.8,.55,'brass'),
    cyl(35,28,.12,-30,-23,'iron'),box(33.6,-23.4,26.6,36.4,-22.8,29.4,'iron'),ball(35,-21,28,1.1,'lamp'),
    box(0,-30,9,72,-27.5,12,'dark'),box(0,-30,48,72,-27.5,51,'dark')],
  lights:[{o:[35,-21,28],r:1.5,i:[440,340,190]},{o:[10,-22,56],r:3,i:[70,105,175]},{o:[64,-20,6],r:2,i:[190,130,60]}],ambient:[.016,.019,.027],
  cameras:[{eye:[66,-27,4],at:[27,-2,40]},{eye:[5,-26,5],at:[50,-3,36]}]};
module.exports={ROOMS:[STUDY,HALL,DINING,BEDROOM,ROOM],LANTERN:ROOM};
if(require.main===module){ /* node scene.cjs [samples]: paints rooms.bin.gz, colours with gamma in 8 bits and then the ids */
  const fs=require('fs'),path=require('path'),zlib=require('zlib'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads'),{W,H}=S;
  if(!isMainThread){const q=S.render(module.exports.ROOMS[workerData.a],module.exports.ROOMS[workerData.a].cameras[workerData.b],workerData.spp),c=Buffer.alloc(W*H*3);for(let i=0;i<c.length;i++){const v=q.rgb[i]*1.45;c[i]=Math.round(255*Math.min(1,(v*v/(v+.06)/(1+v*.45)*1.06))**(1/2.2));}parentPort.postMessage(Buffer.concat([c,Buffer.from(q.ids)]));}
  else{const spp=+process.argv[2]||36;Promise.all(module.exports.ROOMS.flatMap((R,a)=>R.cameras.map((_,b)=>new Promise((ok,no)=>{const w=new Worker(__filename,{workerData:{a,b,spp}});w.on('message',m=>ok(Buffer.from(m)));w.on('error',no);})))).then(l=>fs.writeFileSync(path.join(__dirname,'rooms.bin.gz'),zlib.gzipSync(Buffer.concat(l),{level:9})));}
}
