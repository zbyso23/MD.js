'use strict';
/* SHADOWS: the detective at ease. The body is the man of STINY; he does not stand on guard here. GPL-3.0-only. */
const {pose,bones}=require('../amiga/actor.cjs');
const turn=2*Math.PI,list=[
 ['idle',9,Array.from({length:7},(_,i)=>{const a=Math.sin(i/6*turn);return pose({y:.1+a*.07,t:[-1+a*1.2,0,0],h:[2,0,0],al:[2+a,7,12,0],ar:[2+a,7,12,0],ll:[1,3,2],lr:[-1,3,2]});})],
 ['walk',4,Array.from({length:9},(_,i)=>{const k=i/8*turn,a=Math.sin(k),b=Math.cos(k),L=Math.max(0,b),R=Math.max(0,-b);return pose({y:.15+Math.abs(a)*.28,p:[0,a*6,0],t:[-4,-a*7,0],ll:[a*26,3,4+L*40],lr:[-a*26,3,4+R*40],al:[-a*22,7,16+Math.max(0,-a)*18,0],ar:[a*22,7,16+Math.max(0,a)*18,0]});})]];
module.exports=()=>{const frames=[],lists=list.map(([name,ticks,poses])=>{const first=frames.length;frames.push(...poses.map(p=>bones(p,false)));return {name,first,count:poses.length,ticks};});frames.push(frames[frames.length-1]);return {frames,lists};};
