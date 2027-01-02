'use strict';
/* SuperXT DREAM: copy of optional/g3p/demo/shadows/man.cjs (commit 5731efd), kept inside sx86. */
/* SHADOWS: the detective at ease. The body is the man of STINY; he does not stand on guard here. GPL-3.0-only. */
const {pose,bones}=require('./actor.cjs');
const turn=2*Math.PI,list=[
 ['idle',9,Array.from({length:7},(_,i)=>{const a=Math.sin(i/6*turn);return pose({y:.1+a*.07,t:[-1+a*1.2,0,0],h:[2,0,0],al:[2+a,7,12,0],ar:[2+a,7,12,0],ll:[1,3,2],lr:[-1,3,2]});})],
 ['walk',4,Array.from({length:9},(_,i)=>{const k=i/8*turn,a=Math.sin(k),b=Math.cos(k),L=Math.max(0,b),R=Math.max(0,-b);return pose({y:.15+Math.abs(a)*.28,p:[0,a*6,0],t:[-4,-a*7,0],ll:[a*26,3,4+L*40],lr:[-a*26,3,4+R*40],al:[-a*22,7,16+Math.max(0,-a)*18,0],ar:[a*22,7,16+Math.max(0,a)*18,0]});})],
 /* the poker up, back over the shoulder, down and across; the guard; the bite */
 ['strike',3,[[-2,0,[20,12,70],[50,18,90]],[-14,26,[30,14,60],[150,26,70]],[-16,34,[34,14,60],[172,28,80]],[8,-6,[10,20,50],[104,10,20]],[22,-30,[-10,26,40],[52,-6,14]],[20,-28,[-8,24,44],[46,-4,20]],[8,-10,[6,14,50],[40,8,60]],[0,0,[20,12,40],[20,12,40]]].map(([t,y,al,ar],i)=>pose({y:.3,t:[t,y,0],h:[0,-y*.6,0],al:[...al,0],ar:[...ar,0],ll:[i>2&&i<6?30:16,6,i>2&&i<6?34:16],lr:[-16,8,14]}))],
 ['guard',4,[0,1,2].map(i=>pose({y:.7+i*.05,t:[-12,6,0],h:[-8,0,0],al:[74,-6,112,18],ar:[70,-8,104,18],ll:[24,8,32],lr:[-14,9,30]}))],
 ['hurt',3,[[0,0],[16,14],[22,20],[10,8],[0,0]].map(([t,a])=>pose({y:.2+a*.02,p:[a*.5,0,0],t:[t,-a*.6,a*.3],h:[t,0,0],al:[a,10+a,30,0],ar:[-a,10+a,30,0],ll:[a,4,a],lr:[-a*.4,4,a]}))]];
module.exports=()=>{const frames=[],lists=list.map(([name,ticks,poses])=>{const first=frames.length;frames.push(...poses.map(p=>bones(p,false)));return {name,first,count:poses.length,ticks,loop:name==='idle'||name==='walk'||name==='guard'?1:0};});frames.push(frames[frames.length-1]);return {frames,lists};};
