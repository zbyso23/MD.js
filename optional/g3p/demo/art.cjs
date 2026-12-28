'use strict';
/* Pictures, tables, map and music of the demo G3P ULTRA. Everything is drawn here by rules, nothing is copied. GPL-3.0-only.
 * Colours 0 to 3 are indexes of the scene, T is transparent. */
const T=15,make=(w,h,f)=>({w,h,p:Array.from({length:w*h},(_,i)=>f(i%w,Math.floor(i/w)))}),noise=(x,y,s=0)=>{let v=Math.imul(x*374761+y*668265+s*9973,1274126177);v^=v>>>13;v=Math.imul(v,1103515245);return (v>>>16&1023)/1024;};
const wave=(x,w,a)=>a.reduce((s,[k,h,o])=>s+h*Math.sin((x/w*k)*2*Math.PI+o),0);
const peak=x=>Math.min(...[[8,4,.9],[25,0,1.05],[44,7,.85],[59,3,1.1]].flatMap(([c,t,s])=>[-64,0,64].map(o=>t+Math.abs(x-c-o)*s+wave(x,64,[[9,.8,c]]))));
const mountains=make(64,32,(x,y)=>{const t=peak(x);if(y<t)return T;const d=y-t,snow=6+wave(x,64,[[16,1.6,0],[7,1.5,2]]),c=[8,25,44,59,72].reduce((b,q)=>{const k=[8,25,44,59,72].indexOf(q),h=[4,0,7,3,4][k]+Math.abs(x-q)*[.9,1.05,.85,1.1,.9][k];return h<b[1]?[q,h]:b;},[0,99])[0],light=x<c+wave(y,32,[[5,1.6,0],[3,1.2,1]]);return d<1?0:d<snow?(light?2:3):light?((x+y)&1&&d<snow+5?3:0):2;});
const crown=(x,y,cx,cy,r)=>Math.hypot(x-cx,(y-cy)*1.15)-r-noise(x,y,3)*1.4;
const trees=make(64,24,(x,y)=>{let d=99,l=0;for(const [cx,cy,r] of [[5,9,7],[17,12,8],[29,8,8],[42,11,7],[54,10,8],[69,9,7],[-10,10,8]]){const q=crown(x,y,cx,cy,r);if(q<d){d=q;l=(x-cx)+(y-cy);}}if(d<0)return d>-1.2?0:l<-3?2:(x+y)&1&&l<3?2:0;return y>19?0:[5,17,29,42,54].some(c=>Math.abs(x-c)<1.5)&&y>12?0:T;});
const tree=make(24,32,(x,y)=>{let d=Math.min(crown(x,y,11,9,8.5),crown(x,y,6,15,5.5),crown(x,y,17,15,5.5));const l=(x-11)+(y-11);if(d<0)return d>-1.3?0:l<-4?2:l<3?((x+y)&1?2:0):noise(x,y)<.2?2:0;return y>18&&Math.abs(x-11)<1.8?(x<11?3:0):T;});
const car=make(32,16,(x,y)=>{const X=Math.abs(x-15.5);if(y>=11&&X>8.5&&X<14.5&&y<16)return 0;if(y<6){const w=6+y*.75;return X>w+1?T:X>w||y===0?0:y<2?2:y===5?0:3;}if(y<13){if(X>15)return T;if(X>14||y===6||y===12)return 0;if(y>7&&y<10&&X>9.5)return 3;return y===10||y===11&&X<8?0:2;}return X<8&&y<14?0:T;});
const cloud=make(64,12,(x,y)=>{let d=99;for(const [cx,cy,r] of [[14,7,4],[20,5,4.6],[27,7,4],[48,6,3.3],[54,7,3.6]])d=Math.min(d,Math.hypot(x-cx,(y-cy)*1.3)-r);return d<0&&y<10?3:T;});
const ground=make(32,24,(x,y)=>y<2?((x*5+y*3)%7<3?2:0):y===2?0:y<5?(noise(x,y)<.35?3:1):(y%8===5||(x+(y>>3&1)*8)%16===3)?0:noise(x,y,1)<.12?3:1);
const balloon=make(20,28,(x,y)=>{const X=x-9.5,r=y<11?Math.sqrt(Math.max(0,100-(y-10)**2)):10-(y-10)*.62;if(y<20)return Math.abs(X)>r?T:Math.abs(X)>r-1.1||y===19?0:[3,2,3][Math.floor((X/Math.max(1,r)+1)*1.49)];return y<23?Math.abs(Math.abs(X)-2.5)<.6?0:T:Math.abs(X)<3.6?(y===23||y===27||Math.abs(X)>3?0:2):T;});
const recolour=(a,m)=>make(a.w,a.h,(x,y)=>{const v=a.p[y*a.w+x];return v in m?m[v]:v;});
const stars=make(64,32,(x,y)=>[[3,4],[17,11],[30,2],[41,17],[55,8],[9,22],[24,27],[60,25],[36,29],[48,30],[12,14]].some(([a,b],i)=>a===x&&b===y||i%4===0&&Math.abs(a-x)+Math.abs(b-y)===1)?(x%3?3:2):0);
const text=(font,s,ink=3)=>make(s.length*8,8,(x,y)=>font[(s.charCodeAt(x>>3)-32)*8+y]>>7-(x&7)&1?ink:0);
const big=(font,s)=>{const t=text(font,s,1),W=t.w,on=(x,y)=>x>=0&&y>=0&&x<W&&y<8&&t.p[y*W+x];return make(W,16,(x,y)=>on(x,y>>1)?(y<6?3:y<11?2:3):T);};
/* the map: 0 free, 1 and 2 two kinds of wall. The camera walks a closed path; the same rules as in the program check it */
const MAP=['1111111111111111','1000000120000001','1011110120222201','1010000000200001','1010111102202201','1010100102000201','1000100002020201','1110111011020001','1000000000000221','1022220111101001','1020000100001011','1020220000100001','1020020110111101','1022020100000001','1000000001111001','1111111111111111'];
const cell=(x,y)=>+MAP[y][x];
/* legs: turn by quarters (right is +1), then cells forward */
const LEGS=[[0,1],[1,1]];
function route(){ // shortest closed walk through the chosen corners
 const goals=[[1,1],[6,3],[8,3],[8,8],[14,8],[14,3],[11,3],[12,8],[10,8],[6,8],[7,11],[8,13],[14,13],[14,11],[9,11],[6,10],[4,10],[3,14],[1,14],[1,8],[3,8],[3,6],[1,6],[1,1]].filter(([x,y])=>!cell(x,y)),steps=[];
 for(let i=0;i+1<goals.length;i++){const from=goals[i].join(),to=goals[i+1].join(),prev=new Map([[from,null]]),q=[from];while(q.length&&!prev.has(to)){const [x,y]=q.shift().split(',').map(Number);for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const k=[x+dx,y+dy].join();if(!cell(x+dx,y+dy)&&!prev.has(k)){prev.set(k,[x,y].join());q.push(k);}}}if(!prev.has(to))throw new Error('cesta '+from+' '+to);const part=[];for(let k=to;prev.get(k)!==null;k=prev.get(k))part.unshift(k);steps.push(...part.map(k=>k.split(',').map(Number)));}
 let [x,y]=goals[0],d=0;const out=[],turn=n=>{for(;n;n+=n>0?-1:1)out.push(n>0?2:3,32);};let run=0;const flush=()=>{while(run){const n=Math.min(15,run);out.push(1,n*16);run-=n;}};
 for(const [X,Y] of steps){const want=[[1,0],[0,1],[-1,0],[0,-1]].findIndex(([a,b])=>x+a===X&&y+b===Y);if(want!==d){flush();turn((want-d+5)%4-1);d=want;}run++;x=X;y=Y;}flush();turn((0-d+5)%4-1);return {start:goals[0],script:out};
}
/* music: 64 steps, notes from C2 = 1 */
const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11},note=s=>s==='-'?0:N[s[0]]+(s[1]==='#'?1:0)+12*(+s[s.length-1]-2)+1,tune=s=>s.trim().split(/\s+/).map(note);
const MELODY=tune('E4 - G4 - B4 - A4 G4  E4 - D4 E4 - - B3 -  C4 - E4 - G4 - F#4 E4  D4 - F#4 A4 - - F#4 -  E4 - G4 - B4 - D5 B4  C5 - B4 G4 - - E4 -  A3 C4 E4 A4 G4 E4 C4 E4  B3 D#4 F#4 B4 A4 F#4 D#4 -');
const BASS=tune('E2 E2 E3 E2 E2 E3 E2 E3  E2 E2 E3 E2 E2 E3 E2 E3  C2 C2 C3 C2 C2 C3 C2 C3  D2 D2 D3 D2 D2 D3 D2 D3  E2 E2 E3 E2 E2 E3 E2 E3  C2 C2 C3 C2 C2 C3 C2 C3  A2 A2 A3 A2 A2 A3 A2 A3  B2 B2 B3 B2 B2 B3 B2 B3');
const NAMES=['PARALLAX','SILNICE','DUNGEON','3D TELESA'];
module.exports={T,make,mountains,trees,tree,car,cloud,ground,balloon,recolour,stars,text,big,MAP,route,MELODY,BASS,NAMES,hz:n=>65.406*2**((n-1)/12)};
