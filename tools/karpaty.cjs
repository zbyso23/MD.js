'use strict';
/* KARPATY 1476 on the card alone: plays a short script of keys and writes the pictures to a PNG.
 * node tools/karpaty.cjs [out.png]   GPL-3.0-only. */
const fs=require('fs'),os=require('os'),{execFileSync}=require('child_process'),path=require('path'),sx=path.join(__dirname,'../optional/sx86'),{Card}=require(sx+'/emu/card.js'),{png}=require('./games/machine.cjs');
const GAME=sx+'/games/'+(process.env.KARPATY||'karpaty')+'/',dist=GAME+'dist/';   /* KARPATY=karpaty-hra plays the full game */
/* the state G of game.h, for putting the hero somewhere: bytes mode, lang, gpu, choice, place, door, then words x, y, a */
function boot(){
 const syms=path.join(os.tmpdir(),'karpaty.sym');execFileSync('node',[GAME+'build.cjs'],{env:{...process.env,SYMBOLS:syms},stdio:['ignore','ignore','ignore']});
 const card=new Card(fs.readFileSync(dist+'karpaty.bin'),fs.readFileSync(dist+'karpaty.rom'));card.nextMode=2;
 if(fs.existsSync(dist+'karpaty.dat')&&!process.env.NODISK)card.host={game:require(sx+'/emu/disks.js').gameDisk({'KARPATY2.DAT':fs.readFileSync(dist+'karpaty.dat')})};
 const G=parseInt(/(\w+) \w G\n/.exec(fs.readFileSync(syms,'utf8'))[1],16),m=card.ram;
 const put=(x,y,a)=>{[x*256,y*256,a].forEach((v,i)=>{m[G+6+i*2]=v>>8;m[G+7+i*2]=v&255;});};
 const run=n=>{for(let i=0;i<n;i++)card.frame();};
 const hold=(keys,n,digits)=>{card.keys=keys;card.keys2=digits||0;run(n);},tap=(keys,digits)=>{hold(keys,6,digits);hold(0,8);};
 const shot=()=>{run(6);return Uint32Array.from(card.pixels);};
 /* the textures unpack first: wait for the pictures to come */
 for(let i=0;i<2000&&card.flips<3;i++)card.frame();
 return {card,run,hold,tap,shot,put,G,boot:card.frames};
}
module.exports={boot};
if(require.main===module){
 const g=boot(),shots=[];console.log('pictures after',(g.boot/60).toFixed(1),'s');const K={UP:32,DOWN:4,LEFT:8,RIGHT:16,FIRE:1,BLOCK:2,USE:0x800,PACK:0x1000};
 g.run(40);g.tap(K.USE);g.tap(K.USE);g.run(30);
 g.put(10.5,13.3,768);shots.push(g.shot());g.tap(K.USE);g.tap(K.DOWN);g.tap(K.DOWN);g.tap(K.USE);shots.push(g.shot());
 for(let i=0;i<5;i++)g.tap(K.DOWN);g.tap(0x2000);
 g.tap(K.PACK);shots.push(g.shot());g.tap(K.RIGHT);shots.push(g.shot());g.tap(K.PACK);
 g.put(11.5,2.5,768);shots.push(g.shot());g.tap(K.USE);g.run(60);shots.push(g.shot());
 g.put(9.5,11.4,768);g.run(10);shots.push(g.shot());g.tap(K.USE);g.put(10.5,6.4,768);g.run(20);shots.push(g.shot());
 g.run(120);shots.push(g.shot());g.tap(K.FIRE);g.run(4);shots.push(g.shot());
 for(let i=0;i<7;i++){g.tap(K.FIRE);g.run(30);}shots.push(g.shot());
 png(shots,g.card.pixels.length===640*360?640:320,2,process.argv[2]||'/tmp/karpaty.png');
}
