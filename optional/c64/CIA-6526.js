/* MD.js Ultra: MOS 6526 CIA, one call per cycle; timer pipeline as described by Wolfgang Lorenz. Original code, GPL-3.0-only. */
(function(root){'use strict';
const A0=1,A1=2,A2=4,A3=8,B0=16,B1=32,B2=64,B3=128,LA0=256,LA1=512,LB0=1024,LB1=2048,I0=4096,I1=8192,OA0=16384,OB0=32768;
const KEEP=~(A0|B0|LA0|LB0|I0|OA0|OB0);
class CIA{
 constructor({irq,readA,readB,write}){Object.assign(this,{setIrq:irq,inA:readA,inB:readB,changed:write});this.reset();}
 reset(){this.pra=this.prb=this.ddra=this.ddrb=0;this.ta=this.tb=this.la=this.lb=0xffff;this.cra=this.crb=0;this.icr=this.imr=0;this.delay=0;this.feed=0;this.sdr=0;this.shift=0;this.toggleA=this.toggleB=true;this.pulseA=this.pulseB=false;this.tod=[0,0,0,1];this.alarm=[0,0,0,0];this.latch=null;this.stopped=true;this.tick10=0;this.level=false;this.setIrq(false);}
 portA(){return this.pra|~this.ddra&255;}
 portB(){let v=this.prb|~this.ddrb&255;if(this.cra&2)v=v&~64|((this.cra&4?this.toggleA:this.pulseA)?64:0);if(this.crb&2)v=v&~128|((this.crb&4?this.toggleB:this.pulseB)?128:0);return v;}
 trigger(bit){this.icr|=bit;if(this.imr&bit)this.delay|=I0;}
 step(){
  let d=this.delay;const f=this.feed;if(!d&&!f&&!this.pulseA&&!this.pulseB)return;
  if(d&A3)this.ta=this.ta-1&0xffff;this.pulseA=false;
  if(this.ta===0&&d&A2){
   this.pulseA=true;this.toggleA=!this.toggleA;if((d|f)&OA0){this.cra&=~1;d&=~(A2|A1|A0);this.feed&=~A0;}
   if((this.crb&0x41)===0x41)d|=B1;d|=LA1;this.delay=d;this.trigger(1);d=this.delay;if(this.cra&0x40)this.serial();d=this.delay;
  }
  if(d&LA1){this.ta=this.la;d&=~A2;}
  if(d&B3)this.tb=this.tb-1&0xffff;this.pulseB=false;
  if(this.tb===0&&d&B2){
   this.pulseB=true;this.toggleB=!this.toggleB;if((d|f)&OB0){this.crb&=~1;d&=~(B2|B1|B0);this.feed&=~B0;}
   d|=LB1;this.delay=d;this.trigger(2);d=this.delay;
  }
  if(d&LB1){this.tb=this.lb;d&=~B2;}
  if(d&I1&&!this.level){this.icr|=0x80;this.level=true;this.setIrq(true);}
  this.delay=(d<<1)&KEEP&0xffff|this.feed;
 }
 serial(){if(this.shift&&!--this.shift)this.trigger(8);}
 // 50 Hz from the mains
 mains(){if(this.stopped)return;if(++this.tick10<(this.cra&0x80?5:6))return;this.tick10=0;const t=this.tod,up=(v,top)=>{v=(v&15)===9?(v&0xf0)+0x10:v+1;return v===top?0:v;};
  if((t[0]=t[0]+1&15)===10){t[0]=0;t[1]=up(t[1],0x60);if(!t[1]){t[2]=up(t[2],0x60);if(!t[2]){let h=t[3]&0x1f,pm=t[3]&0x80;h=h===0x12?1:h===9?0x10:h+1;if(h===0x12)pm^=0x80;t[3]=h|pm;}}}
  this.checkAlarm();}
 checkAlarm(){if(this.tod.every((v,i)=>v===this.alarm[i]))this.trigger(4);}
 read(a){
  switch(a&=15){
   case 0:return this.inA(this);case 1:return this.inB(this);case 2:return this.ddra;case 3:return this.ddrb;
   case 4:return this.ta&255;case 5:return this.ta>>8;case 6:return this.tb&255;case 7:return this.tb>>8;
   case 8:{const v=(this.latch||this.tod)[0];this.latch=null;return v;}case 11:if(!this.latch)this.latch=this.tod.slice();return this.latch[3];case 9:case 10:return (this.latch||this.tod)[a-8];
   case 12:return this.sdr;case 13:{const v=this.icr;this.icr=0;this.delay&=~(I0|I1);if(this.level){this.level=false;this.setIrq(false);}return v;}
   case 14:return this.cra;default:return this.crb;
  }
 }
 write(a,v){
  switch(a&=15){
   case 0:this.pra=v;this.changed(this);return;case 1:this.prb=v;this.changed(this);return;case 2:this.ddra=v;this.changed(this);return;case 3:this.ddrb=v;this.changed(this);return;
   case 4:this.la=this.la&0xff00|v;if(this.delay&LA1)this.ta=this.ta&0xff00|v;return;case 5:this.la=this.la&255|v<<8;if(this.delay&LA1)this.ta=this.ta&255|v<<8;else if(!(this.cra&1))this.delay|=LA0;return;
   case 6:this.lb=this.lb&0xff00|v;if(this.delay&LB1)this.tb=this.tb&0xff00|v;return;case 7:this.lb=this.lb&255|v<<8;if(this.delay&LB1)this.tb=this.tb&255|v<<8;else if(!(this.crb&1))this.delay|=LB0;return;
   case 8:case 9:case 10:case 11:{const i=a-8,w=v&[15,0x7f,0x7f,0x9f][i];if(this.crb&0x80)this.alarm[i]=w;else{this.tod[i]=i===3&&(w&31)===0x12?w^0x80:w;if(i===3)this.stopped=true;if(i===0){this.stopped=false;this.tick10=0;}}this.checkAlarm();return;}
   case 12:this.sdr=v;if(this.cra&0x40)this.shift=16;return;
   case 13:if(v&0x80)this.imr|=v&31;else this.imr&=~v;if(this.imr&this.icr&31&&!this.level)this.delay|=I0;return;
   case 14:if(v&1&&!(this.cra&1))this.toggleA=true;if(v&1&&!(v&0x20)){this.delay|=A1|A0;this.feed|=A0;}else{this.delay&=~(A1|A0);this.feed&=~A0;}if(v&8)this.feed|=OA0;else this.feed&=~OA0;if(v&16)this.delay|=LA0;this.cra=v&~16;return;
   default:if(v&1&&!(this.crb&1))this.toggleB=true;if(v&1&&!(v&0x60)){this.delay|=B1|B0;this.feed|=B0;}else{this.delay&=~(B1|B0);this.feed&=~B0;}if(v&8)this.feed|=OB0;else this.feed&=~OB0;if(v&16)this.delay|=LB0;this.crb=v&~16;
  }
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports={CIA};root.MDCIA={CIA};
})(typeof window!=='undefined'?window:globalThis);
