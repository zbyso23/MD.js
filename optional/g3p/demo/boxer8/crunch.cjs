'use strict';
/* Packs a whole picture of memory for the C64: 1-127 bytes as they are; 128 | long | length - 2 and a distance of one or two bytes; 0 the end. GPL-3.0-only. */
module.exports=d=>{
 const N=d.length,cost=new Float64Array(N+1),ch=new Array(N),head=new Map(),prev=new Int32Array(N).fill(-1),best=new Array(N);
 for(let i=0;i<N;i++){let near=[0,0],far=[0,0];const k=d[i]|d[i+1]<<8;let j=head.has(k)?head.get(k):-1,n=0;while(j>=0&&n++<600){let l=0;while(l<65&&i+l<N&&d[j+l]===d[i+l])l++;const D=i-j;if(D<256){if(l>near[0])near=[l,D];}else if(l>far[0])far=[l,D];if(l===65)break;j=prev[j];}prev[i]=head.has(k)?head.get(k):-1;head.set(k,i);best[i]=[near,far];}
 cost[N]=0;for(let i=N-1;i>=0;i--){cost[i]=1e9;for(let k=1;k<=127&&i+k<=N;k++){const c=1+k+cost[i+k];if(c<cost[i]){cost[i]=c;ch[i]=[0,k];}}for(const [q,[l,D]] of best[i].entries())for(let k=2;k<=l;k++){const c=2+q+cost[i+k];if(c<cost[i]){cost[i]=c;ch[i]=[D,k];}}}
 const o=[],at=[];for(let i=0;i<N;){const [D,k]=ch[i];if(!D)o.push(k,...d.slice(i,i+k));else if(D<256)o.push(128|k-2,D);else o.push(192|k-2,D&255,D>>8);i+=k;at.push([i,o.length]);}o.push(0);
 return {packed:o,room:size=>Math.min(...at.map(([i,n])=>size-o.length+n-i))};
};
