'use strict';
/* RACE SUB-87 for the ST: the same pictures of 320 points in 74 KB of the card. The water has points twice as big, the town is stored only as high as it stands, rock keeps only what is near its surface
 * and the inside comes from one tile, boxes and steel are pictures of their own. GPL-3.0-only. */
module.exports=(A,D,LOGO,MISSIONS,maps,many)=>{
 const table=A.table,arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,BACKS=10,PART=32,l=[],add=(n,when,w,h,data)=>l.push({n,when,w,h,data}),SKIP=new Set(['LAMP']);
 /* sprites: the lowest place that is free, the high ones first */
 const sheet=(g,W)=>{const list=A.SPRITES.filter(s=>s.g===g&&!SKIP.has(s.name)).map(s=>({...s,...A.draw(s.w,s.h,1,s.f)})),low=new Array(W).fill(0);let H=0;for(const s of [...list].sort((a,b)=>b.h-a.h||b.W-a.W)){let best=1e9,at=0;for(let x=0;x+s.W<=W;x+=2){const y=Math.max(...low.slice(x,x+s.W));if(y<best){best=y;at=x;}}s.x=at;s.y=best;for(let i=0;i<s.W;i++)low[at+i]=best+s.h;H=Math.max(H,best+s.h);}const p=new Uint8Array(W*H).fill(4);for(const s of list)for(let y=0;y<s.h;y++)for(let x=0;x<s.W;x++)p[(s.y+y)*W+s.x+x]=s.p[y*s.W+x];return {W,H,data:A.pack(p,W),list};};
 const font=ink=>{const g=A.small(ink,true),w=708,p=new Uint8Array(w*8);for(let c=0;c<59;c++)for(let y=0;y<8;y++)for(let x=0;x<12;x++){const v=g(c,x>>1,y);p[y*w+c*12+x]=v===null?4:v;}return A.pack(p,w);};
 const S=[sheet(0,256),sheet(1,170),sheet(2,96)],where={};S.forEach((s,i)=>{for(const q of s.list)where[q.name]=[q.x,q.y,q.W,q.h,['A_SHEET','A_EYE','A_SCALES'][i]];});
 add('A_MODELS',255,D.blob.length*2,1,[...D.blob]);add('A_SHEET',255,S[0].W,S[0].H,S[0].data);add('A_FONT',255,708,8,font(11));add('A_YELLOW',255,708,8,font(14));add('A_LOGO',1,256,42,(()=>{const d=A.draw(256,42,1,(x,y,X,Y)=>LOGO(x,y,X,Y));return A.pack(d.p,d.W);})());add('A_EYE',34,S[1].W,S[1].H,S[1].data);add('A_SCALES',8,S[2].W,S[2].H,S[2].data);
 /* a tile of the inside of rocks and one of steel */
 const tex=A.rockTex(1),plate=A.plate(1);add('A_DEEP',62,64,64,A.pack(table(4096,i=>A.ground[15*8+tex[i]]),64));add('A_PLATE',62,32,32,A.pack(plate,32));
 const tops=[];for(let m=0;m<5;m++){const when=m?2<<m:3;
  for(let b=0;b<BACKS;b++)add('A_BACK'+b,when,160,8,A.pack(table(1280,i=>{const x=i%160,y=(i/160|0)+b*8;return A.back[m](x*2+.5,y*2.2+.6,x,y);}),160));
  for(let c=0;c<320/PART;c++){const p=table(PART*96,i=>{const x=i%PART+c*PART,y=i/PART|0,v=A.middle[m](x,y,x,y);return v===null||v===undefined?4:v;}),top=Math.floor(p.findIndex(v=>v!==4)/PART),h=96-top;tops.push(h);add('A_TOWN'+c,when,PART,h,A.pack(p.slice(top*PART),PART));}
  if(m)add('A_KEEPER',when,D.keepers[m-1].length*2,1,[...D.keepers[m-1]]);}
 for(const q of l)while(q.data.length&3)q.data.push(0x44);
 /* how high a column of rock can be: the surface moves a little within sixteen points and ten more are its shade */
 const bytes=(n,i)=>new RegExp('const u8 '+n+i+'\\[\\]=\\{(.*?)\\}').exec(maps)[1].split(',').map(Number),rocks=i=>[...new RegExp('rock rocks'+i+'\\[\\]=\\{(.*?)\\};\\n').exec(maps)[1].matchAll(/\{(\d+),(-?\d+),(\d+),(-?\d+),(\d+)\}/g)].map(q=>q.slice(1).map(Number)).filter(q=>q[2]);
 const COL=[],BOX=[];for(let m=0;m<5;m++){const c=bytes('ceil',m),f=bytes('floor',m);let h=0;for(let k=0;k*4+4<c.length;k++){const a=c.slice(k*4,k*4+5),b=f.slice(k*4,k*4+5),hi=Math.max(...a),lo=Math.max(0,Math.min(...a)-10),H=Math.max(...b),L=Math.max(0,Math.min(...b)-10);h=Math.max(h,hi-lo+H-L);}COL.push(h+1);BOX.push(rocks(m).filter(q=>q[4]>1).reduce((a,q)=>a+(q[2]+1>>1)*q[3],0));}
 const size=q=>((q.w+1)>>1)*q.h,pools=table(many+1,s=>l.reduce((a,q)=>q.when>>s&1?a+size(q):a,0)+(s?22*8*COL[s-1]+BOX[s-1]:0));for(const q of l)if(q.data.length>size(q)+3)throw new Error('data přes asset '+q.n);
 return {l,list:A.SPRITES.map(s=>where[s.name]||[0,0,2,2,'A_SHEET']),pool:Math.max(...pools),pools,h:arr('u8','town_h',tops)+arr('u8','column_h',COL)+`#define BACKS ${BACKS}\n#define PART ${PART}\n#define PARTS ${320/PART}\n#define A_BOX 54\n`};
};
