'use strict';
/* a look at the pictures in the colours of a machine without the game: node preview.cjs out.png */
const {execFileSync}=require('child_process'),fs=require('fs'),P=require('./pictures.cjs'),L=require('./looks.cjs');
const rows=[];for(const n of ['c64','xe','zx']){const m=P.MACHINE[n],s=P.sprites(m),row=[];for(let i=0;i<5;i++){const W=m.W,H=m.H,c=new Array(W*H).fill(0),put=(x,y,v)=>{if(x>=0&&x<W&&y>=0&&y<m.SEA&&v!==4)c[y*W+x]=v;},t=P.town(m,i),tile=P.tile(m),q=m.k?16:32,at=(k,x,y)=>{const e=s.list.find(v=>v.n===k);for(let b=0;b<e.h;b++)for(let a=0;a<e.W;a++)put(x+a-(e.W>>1),y+b-(e.h>>1),e.p[b*e.W+a]);};
  const LZ=n==='zx'?L.zx[i]:0;if(LZ)for(let y=0;y<m.SEA;y++)for(let x=0;x<W;x++)c[y*W+x]=LZ.water[Math.min(LZ.water.length-1,y*LZ.water.length/m.SEA|0)];
  for(let y=0;y<t.h;y++)for(let x=0;x<W;x++)put(x,m.SEA-(m.k?8:18)-t.h+y,t.p[y*W+x]);
  const f=x=>Math.round((m.k?10:20)+(m.k?2:4)*Math.sin(x*.09)+Math.sin(x*.4)),g=x=>i?Math.round((m.k?12:24)+(m.k?3:5)*Math.sin(x*.07+1)):0;for(let x=0;x<W;x++){for(let d=0;d<f(x);d++){const v=tile[(d%q)*q+x%q];put(x,m.SEA-f(x)+d,d<1?(LZ?LZ.edge:1):d<2?(LZ?LZ.edge:3):LZ?(v?LZ.rock:0):v);}for(let d=0;d<g(x);d++){const v=tile[(d%q)*q+x%q];put(x,g(x)-d,d<1?(LZ?LZ.rock:2):LZ?(v?LZ.rock:0):v);}}
  const k=m.k?.5:1,X=m.k?.8:1;[['WEED0',20,140],['CORAL',44,150],['MINE0',70,60],['JELLY0',100,90],['CAPSULE',50,80],['BOOM1',130,60],['BOOM3',130,110],['PULSE2',60,45],['GATE_BACK',88,110],['CORE_OPEN',140,90],['SCALE1',112,40],['HOT3',24,60],['BULLET0',80,130],['ORB4',30,100]].forEach(([a,b,d])=>at(a,b*X|0,d*k|0));
  const lg=P.logo(m);if(i===0)for(let y=0;y<lg.h;y++)for(let x=0;x<lg.w;x++)put(x+4,y+4,lg.p[y*lg.w+x]);
  row.push(L.render(n,i,c,W,H));}rows.push(row);}
const S=2,w=320,h=200,b=Buffer.alloc(w*5*h*3*3);rows.forEach((r,j)=>r.forEach((f,i)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f(x,y),o=((j*h+y)*w*5+i*w+x)*3;b[o]=v[0];b[o+1]=v[1];b[o+2]=v[2];}}));fs.writeFileSync('/tmp/pv.ppm',Buffer.concat([Buffer.from(`P6 ${w*5} ${h*3} 255\n`),b]));execFileSync('convert',['/tmp/pv.ppm',process.argv[2]||'/tmp/pv.png']);void S;
