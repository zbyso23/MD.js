/* DREAM ENH 1.1 • GPL-3.0-only */
(function(root){
'use strict';
const ids=[0,1,2,3,4,5,6,7,8,11,12,13,14];
const pan=Uint8Array.from([32,32,32,32,224,224,224,224,128,0,255,128,128,128,128]);
const angle=p=>p<=128?p*Math.PI/512:Math.PI/4+(p-128)*Math.PI/508;
const limit=x=>Math.max(-1,Math.min(1,x));
class Mixer{
 constructor(rate,clock,SID){
  this.rate=rate;this.clock=clock;
  this.sid=new SID({clock:985248,sampleRate:rate,model:6581,stereoTaps:true});
  if(!this.sid.taps)throw Error('Load bundled SID.js before DREAM');
  this.reset();
 }
 reset(){
  this.sid.reset();
  this.frac=0;this.ctrl=0;this.master=255;this.vol=new Uint8Array(16).fill(255);
  this.pan=pan.slice();this.queue=[];this.dc=new Float64Array(8);
  this.wet=0;this.mode=0;this.cross=0;this.left=0;
  this.g=new Float64Array(30);this.to=this.g.slice();this.apply(this.snapshot(0),true);
 }
 run(clocks){
  this.frac+=clocks*this.sid.clock;
  const n=Math.floor(this.frac/this.clock);this.frac-=n*this.clock;
  this.sid.run(n);
 }
 read(a){
  if(!(a&1))return 0;
  if(a===1)return 0x11;if(a===3)return 5;if(a===5)return this.ctrl;if(a===9)return this.master;
  const i=(a-17)>>2;
  return ids.includes(i)?(a&2?this.vol:this.pan)[i]:0;
 }
 write(a,v,t){
  if(!(a&1))return;v&=255;
  if(a===5){
   const old=this.ctrl;this.ctrl=v&3;
   if((old&2)&&!(v&2))this.live=this.snapshot(t);
   if(!this.live)this.live=this.snapshot(t);
  }else{
   if(a===7){if(!(v&1))return;}
   else{
    if(a===9)this.master=v;
    else{const i=(a-17)>>2;if(!ids.includes(i))return;(a&2?this.vol:this.pan)[i]=v;}
    if(this.ctrl&2)return;
   }
   this.live=this.snapshot(t);
  }
  const e={...this.live,t,mode:this.ctrl&1};
  if(this.queue.length&&this.queue[this.queue.length-1].t===t)this.queue.pop();
  this.queue.push(e);
 }
 snapshot(t){return {t,mode:this.ctrl&1,pan:this.pan.slice(),vol:this.vol.slice(),master:this.master};}
 apply(e,init=false){
  if(init)this.live=e;
  if(e.mode!==this.mode){this.mode=e.mode;this.cross=Math.round(this.rate*.005);}
  for(const i of ids){
   if(i===11)continue;
   const p=i>=12?Math.max(0,Math.min(255,e.pan[i]+e.pan[11]-128)):e.pan[i];
   const gain=e.vol[i]/255*e.master/255*(i>=12?e.vol[11]/255*.55:i===8?.55:.6);
   this.to[2*i]=p===255?0:gain*Math.cos(angle(p));
   this.to[2*i+1]=p===0?0:gain*Math.sin(angle(p));
  }
  if(init)this.g.set(this.to);
  this.left=init?0:Math.round(this.rate*.002);
 }
 render(out,voice,s){
  const n=out[0].length;
  s.push(voice,null,null,null,...this.sid.takeTaps());
  let j=0;
  for(let k=0;k<n;k++){
   while(j<this.queue.length&&this.queue[j].t<=k)this.apply(this.queue[j++]);
   if(this.cross)this.wet+=(this.mode-this.wet)/this.cross--;
   let l=0,r=0;
   for(const i of ids){
    if(i===11)continue;
    const h=i*2;
    if(this.left){
     this.g[h]+=(this.to[h]-this.g[h])/this.left;
     this.g[h+1]+=(this.to[h+1]-this.g[h+1])/this.left;
    }
    let v=s[i][k]||0;
    if(i<8){this.dc[i]+=(v-this.dc[i])*.001;v-=this.dc[i];}
    l+=v*this.g[h];r+=v*this.g[h+1];
   }
   if(this.left)this.left--;
   if(this.wet){
    out[0][k]=out[0][k]*(1-this.wet)+limit(l)*this.wet;
    out[1][k]=out[1][k]*(1-this.wet)+limit(r)*this.wet;
   }
  }
  this.queue.splice(0,j);for(const e of this.queue)e.t-=n;
  return out;
 }
}
root.MDDreamMixer={Mixer};if(typeof module!=='undefined'&&module.exports)module.exports={Mixer};
})(typeof globalThis==='undefined'?window:globalThis);
