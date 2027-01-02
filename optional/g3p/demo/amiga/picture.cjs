'use strict';
/* STINY: pictures of the rooms in sixteen colours of the Amiga and masks of the furniture. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{W,H,FOCAL,ROOMS,basis,add,dot}=require('./scene.cjs'),{PALETTE}=require('./actor.cjs');
const KEY=15,lin=v=>(v/255)**2.2,rgb12=c=>[c>>8&15,c>>4&15,c&15].map(v=>v*17),BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const far=(a,b)=>{const r=a[0]-b[0],g=a[1]-b[1],l=a[2]-b[2],m=(a[0]+b[0])/2;return (2+m/256)*r*r+4*g*g+(2+(255-m)/256)*l*l;};
/* nine free colours by k-means, the others are shared with the fighters */
function palette(px){
 const fixed=[0,...PALETTE].map(rgb12),all=[];for(let i=0;i<px.length;i+=3*5)all.push([px[i],px[i+1],px[i+2]]);let c=Array.from({length:9},(_,i)=>all[Math.floor((i+.5)/9*all.length)]);const sorted=[...all].sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);c=c.map((_,i)=>sorted[Math.floor((i+.6)/9*(sorted.length-1))]);
 for(let k=0;k<24;k++){const s=c.map(()=>[0,0,0,0]);for(const p of all){let b=0,e=1e9;c.forEach((q,i)=>{const d=far(p,q);if(d<e){e=d;b=i;}});if(fixed.some(q=>far(p,q)<e))continue;const w=1+(Math.max(...p)-Math.min(...p))/60;for(let i=0;i<3;i++)s[b][i]+=p[i]*w;s[b][3]+=w;}c=c.map((q,i)=>s[i][3]?s[i].slice(0,3).map(v=>v/s[i][3]):sorted[Math.floor((k*37+i*101)%sorted.length)]);}
 const p=[0,...c.map(q=>q.map(v=>Math.max(0,Math.min(15,Math.round(v/17)))).reduce((a,v)=>a<<4|v,0)).sort((a,b)=>{const l=v=>rgb12(v).reduce((x,y)=>x+y);return l(a)-l(b);}),...PALETTE,0];p[KEY]=0xfff;return p;
}
/* ordered dither between the two colours whose mixture is the nearest */
function reduce(px,pal,W_=W){
 const c=pal.map(rgb12),use=pal.map((_,i)=>i!==14&&i!==KEY),n=KEY,out=new Uint8Array(W_*H),cache=new Map();
 for(let y=0;y<H;y++)for(let x=0;x<W_;x++){const i=(y*W_+x)*3,p=[px[i],px[i+1],px[i+2]].map(v=>v&252),k=p[0]<<16|p[1]<<8|p[2];let q=cache.get(k);if(!q){let e=1e12;q=[0,0,0];for(let a=0;a<n;a++)for(let b=a;b<n;b++){if(!use[a]||!use[b])continue;const spread=far(c[a],c[b]);if(b>a&&spread>26000)continue;for(let t=0;t<=(a===b?0:8);t++){const m=c[a].map((v,j)=>v+(c[b][j]-v)*t/8),d=far(p,m)+spread*.035*(t&&t<8?1:0);if(d<e){e=d;q=[a,b,t*2];}}}cache.set(k,q);}out[y*W_+x]=BAYER[(y&3)*4+(x&3)]<q[2]?q[1]:q[0];}
 return out;
}
function soften(px,ids){ // the rest of the noise, edges stay
 const o=Buffer.from(px);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)for(let k=0;k<3;k++){const i=(y*W+x)*3+k,v=px[i];let s=v*2,w=2;for(const d of [-3,3,-W*3,W*3]){const u=px[i+d];if(Math.abs(u-v)<14){s+=u;w++;}}o[i]=Math.round(s/w);}return o;
}
/* the part of the picture a fighter can cover while he stands behind the body: only that much of a mask is needed */
const RADIUS=2.6,inFront=(o,e,x,z)=>e[0]<o[0]&&x<o[0]||e[0]>o[2]&&x>o[2]||e[2]<o[1]&&z<o[1]||e[2]>o[3]&&z>o[3],free=(R,x,z)=>x>=3&&z>=3&&x<=R.size[0]-3&&z<=R.size[1]-3&&!R.solid.some(o=>x>o[0]-RADIUS&&x<o[2]+RADIUS&&z>o[1]-RADIUS&&z<o[3]+RADIUS);
function covered(R,cam,id){
 const m=new Uint8Array(W*H),{r,d,f}=basis(cam),o=R.obstacles[id-1];
 for(let x=3;x<=R.size[0]-3;x+=1)for(let z=3;z<=R.size[1]-3;z+=1){if(!free(R,x,z)||inFront(o,cam.eye,x,z))continue;const p=y=>{const v=add([x,y,z],cam.eye,-1),Z=dot(v,f);return Z<4?null:[W/2+FOCAL*dot(v,r)/Z,H/2+FOCAL*dot(v,d)/Z,Z];},a=p(-20.5),b=p(0);if(!a||!b)continue;const s=6.5*FOCAL/Math.min(a[2],b[2]),x0=Math.max(0,Math.floor(Math.min(a[0],b[0])-s)),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0])+s));if(x0>x1)continue;for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1])));y<=Math.min(H-1,Math.ceil(Math.max(a[1],b[1])+6));y++)m.fill(1,y*W+x0,y*W+x1+1);}
 return m;
}
/* one mask as a few rectangles, cut where it saves the most */
function split(on,x0,y0,x1,y1,wide=W,high=H,[gain,most]=[170,6]){
 const fit=(a,b)=>{let l=wide,r=-1,t=-1,e=-1;for(let y=a;y<=b;y++)for(let x=x0;x<=x1;x++)if(on(x,y)){l=Math.min(l,x);r=Math.max(r,x);if(t<0)t=y;e=y;}return r<0?null:[l,t,r,e,((r-l+2)>>1)*(e-t+1)];};const parts=[fit(y0,y1)].filter(Boolean);
 for(;;){let best=null;parts.forEach((p,i)=>{for(let y=p[1]+6;y<p[3]-6;y+=2){const a=fit(p[1],y-1),b=fit(y,p[3]),s=p[4]-(a?a[4]:0)-(b?b[4]:0);if(s>(best?best.s:gain))best={s,i,a,b};}});if(!best||parts.length>=most)return parts;parts.splice(best.i,1,...[best.a,best.b].filter(Boolean));}
}
function rooms(file=path.join(__dirname,'rooms.bin.gz'),list=ROOMS){
 const raw=zlib.gunzipSync(fs.readFileSync(file)),size=W*H*4,out=[],views=list.flatMap(R=>R.cameras.map(c=>[R,c]));
 for(let n=0;n<raw.length/size;n++){const ids=raw.subarray(n*size+W*H*3,(n+1)*size),px=soften(raw.subarray(n*size,n*size+W*H*3),ids),pal=palette(px),pic=reduce(px,pal),masks=[];
  const [R,cam]=views[n];for(let id=1;id<=R.obstacles.length;id++){const m=covered(R,cam,id),on=(x,y)=>ids[y*W+x]===id&&m[y*W+x];for(const [x,y,r,e] of split(on,0,0,W-1,H-1,W,H,R.split)){const w=r-x+1,h=e-y+1;masks.push({id,x,y,w,h,p:Uint8Array.from({length:w*h},(_,i)=>{const X=x+i%w,Y=y+Math.floor(i/w);return on(X,Y)?pic[Y*W+X]:KEY;})});}}
  out.push({pal,pic,masks,px});}
 return out;
}
const pack4=(p,w)=>{const o=[],h=p.length/w;for(let y=0;y<h;y++)for(let x=0;x<w;x+=2)o.push(p[y*w+x]<<4|(x+1<w?p[y*w+x+1]:0));return o;};
/* LZ: a byte n below 128: n+1 bytes follow; otherwise copy (n&127)+3 bytes from two bytes of distance back */
function squeeze(d){
 const out=[],head=new Map(),prev=new Int32Array(d.length).fill(-1);let i=0,from=0;const flush=e=>{while(from<e){const n=Math.min(128,e-from);out.push(n-1,...d.slice(from,from+n));from+=n;}},key=i=>d[i]<<16|d[i+1]<<8|d[i+2],put=i=>{if(i+2<d.length){const k=key(i);prev[i]=head.has(k)?head.get(k):-1;head.set(k,i);}};
 const best=i=>{let L=0,D=0;if(i+3>d.length)return [0,0];let j=head.has(key(i))?head.get(key(i)):-1;for(let n=0;j>=0&&n<400&&i-j<65536;n++,j=prev[j]){let l=3;while(l<130&&i+l<d.length&&d[j+l]===d[i+l])l++;if(l>L){L=l;D=i-j;if(l===130)break;}}return [L,D];};
 while(i<d.length){let [L,D]=best(i);if(L>=4||L===3&&from===i){put(i);const [l2]=best(i+1);if(l2>L+1){i++;continue;}flush(i);out.push(125+L,D>>8,D&255);for(let k=1;k<L;k++)put(i+k);i+=L;from=i;}else{put(i);i++;}}flush(d.length);return out;
}
module.exports={covered,split,free,inFront,rooms,pack4,squeeze,KEY,rgb12,palette,reduce,soften};
if(require.main===module){const S=require('/tmp/shot.cjs'),R=rooms();S.grid('/tmp/rooms16.png',R.map(r=>Uint32Array.from(r.pic,v=>{const c=rgb12(r.pal[v]);return c[0]|c[1]<<8|c[2]<<16;})),W,H,2);let t=0;R.forEach((r,i)=>{const q=squeeze(pack4(r.pic,W)).length;t+=q;console.log(i,r.pal.map(v=>v.toString(16)).join(' '),'LZ',q,'masky',r.masks.map(m=>m.id+':'+m.w+'x'+m.h+'='+((m.w+1>>1)*m.h)).join(' '),'=',r.masks.reduce((s,m)=>s+(m.w+1>>1)*m.h,0));});console.log(t);}
