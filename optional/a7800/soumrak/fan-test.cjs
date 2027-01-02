const art=require('./art.cjs'),fan=require('./tails.cjs'),tails=fan.plumes(art.make),fox=art.all().fox;
const pal=[[26,11,45],[104,35,6],[213,110,33],[255,246,170]];
const image=Buffer.alloc(8*36*38*4*3);
for(let f=0;f<8;f++){
 const body=fox[f];
 for(let i=0;i<8;i++){
  const t=tails[i%4],dx=-3-(i>=4?1:0),dy=fan.rootY[f]-fan.roots[i%4]+fan.offsets[i];
  let overlap=0;
  for(let y=0;y<16;y++)for(let x=0;x<12;x++)
   if(x+dx>=0&&t.get(x,y)&&body.get(x+dx,y+dy))overlap++;
  if(overlap<2)throw Error([f,i,overlap]);
 }
 for(let r=0;r<4;r++)for(let x=-6;x<30;x++)for(let y=-3;y<35;y++){
  let p=0;
  for(let i=0;i<[0,1,3,8][r];i++){
   const u=x+3+(i>=4?1:0),v=y-fan.rootY[f]+fan.roots[i%4]-fan.offsets[i];
   if(u>=0&&u<12)p=tails[i%4].get(u,v)||p;
  }
  if(x>=0&&x<28)p=body.get(x,y)||p;
  image.set(pal[p],3*((r*38+y+3)*288+36*f+x+6));
 }
}
process.stdout.write(image);
