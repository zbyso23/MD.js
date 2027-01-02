'use strict';
// Each strip ends at x=11 on the rump. Upper and lower plumes share a root.
// Coordinates are MARIA cells, twice as wide as scanlines.
const rootY=Array.from({length:8},(_,f)=>{
 const t=f*Math.PI/3,p=f===6?-.22:f===7?.2:Math.sin(t)*.08;
 return Math.round(17+(f>5?0:Math.sin(2*t)*.9)-12*Math.sin(p)-Math.cos(p));
});
const roots=[14,2,14,2];
const offsets=[0,0,0,0,1,-1,1,-1];
function plumes(make){
 return roots.map((ry,j)=>{
  const a=make(12,16),up=j%2===0,steep=j>=2;
  for(let i=0;i<=80;i++){
   const k=i/80,x=11-(steep?4:10)*k;
   const y=ry+(up?-1:1)*((steep?13:up?12:5)*k+(steep?-1:1)*Math.sin(k*Math.PI));
   const r=1.15+1.35*Math.sin(k*Math.PI)-.65*k**6;
   for(let v=0;v<16;v++)for(let u=0;u<12;u++){
    const d=((u-x)*1.65)**2+(v-y)**2;
    if(d<=r*r)a.set(u,v,k>.79?3:v-y>r*.38?1:2);
   }
  }
  return a;
 });
}
module.exports={rootY,roots,offsets,plumes};
