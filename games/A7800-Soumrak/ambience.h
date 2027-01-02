/* DREAM only. AUDC 8 (long polynomial noise), alternating short gusts.
   Max one TIA channel at volume 1. No gameplay RNG or cartridge samples. */
static void ambience(u8 zone,u8 quiet){
 static u16 breeze=0x5d23;
 static u8 left,rest=75,channel;
 if(quiet||left==1){
  CON(0x19)=0;CON(0x1a)=0;left=0;
  rest=quiet?45:50+(breeze&127);
  return;
 }
 if(rest){rest--;return;}
 if(!left){
  breeze=(breeze>>1)^((breeze&1)?0xb400:0);
  channel=(breeze>>5)&1;
  left=(zone==3?26:zone==4?32:zone==2?22:zone==1?7:13)+(breeze&7);
  CON(0x15+channel)=8;
  CON(0x19+channel)=1;
 }
 if(left>=2){
  breeze=(breeze>>1)^((breeze&1)?0xb400:0);
  CON(0x17+channel)=(zone==3?12:zone==4?4:zone==2?18:zone==1?1:6)+(channel?3:0)+(breeze&3);
 }
 left--;
}
