'use strict';
// DREAM wetland strips. Each column occupies sixteen bytes on the boss page.
module.exports=({make})=>{
 let seed=127;
 const rand=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%n;
 const water=make(128,48,(x,y)=>{
  const glint=Math.abs(x-55+Math.sin(y*5)*6+Math.sin(y*2)*4);
  if(y<4+Math.sin(x/6)*2)return 0;
  if(glint<4+y*.39&&y%4!==1)return 3;
  return (Math.floor(x/9)+y*3)%11<2?2:1;
 });
 for(let i=0;i<95;i++){
  const x=rand(128),y=6+rand(42),n=2+rand(11);
  for(let j=0;j<n;j++)water.set(x+j,y,i%6?2:3);
 }
 const willow=make(32,96),reed=make(32,48);
 function line(m,x,y,u,v,c){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1);
  for(let i=0;i<=n;i++)m.set(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),c);
 }
 for(let x=1;x<31;x++){
  const y=4+Math.floor((x-16)**2/12)+rand(4);
  line(willow,15,34,x,y,1);
  for(let j=0,n=12+rand(40);j<n;j++)if(j<13||rand(5))
    willow.set(x+Math.round(Math.sin(j/9)),y+j,j<5?3:rand(3)?2:1);
 }
 for(let y=27;y<96;y++){
  const x=15+Math.round(3*Math.sin(y/13));
  for(let j=-2;j<=2;j++)willow.set(x+j,y,j===2?2:1);
  if(y>85)line(willow,x-(y-85),95,x+(y-85),95,1);
 }
 for(let i=0;i<21;i++){
  const x=3+rand(26),y=5+rand(32),u=x+rand(7)-3;
  line(reed,x,47,u,y,1+i%2);
  line(reed,x,45,x+(i%2?5:-5),y+5,2);
  if(i%3===0)line(reed,u,y,u,y-5,3);
 }
 const mist=make(64,16,(x,y)=>Math.abs(y-8-2*Math.sin(x*Math.PI/32))<2+Math.sin(x*Math.PI/16)&&rand(5)?(y<8?3:2):0);
 const dock=make(32,16,(x,y)=>y<12?0:y===12?3:x%8===0?1:y===15?1:2);
 return {water,willow,reed,mist,dock};
};
