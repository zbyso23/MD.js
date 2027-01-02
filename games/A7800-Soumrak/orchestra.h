/* Tick from vblank, independent of ADPCM. Default clock: NTSC 60 Hz. */
#ifndef DUSK_HZ
#define DUSK_HZ 60
#endif
#ifndef MIX
#define MIX(a) (*(volatile u8*)(0x200000L+(a)))
#endif
#define SID(n) MIX(0x141+2*(n))
#define PAN(n) MIX(0x91+4*(n))
#define VOL(n) MIX(0x93+4*(n))
static u8 volume[4],enh,score,track,beat,first,gate[3],legacyLead;
static volatile u8 wanttrack,scoreRequest;
static u32 elapsed;
static const u8 waveforms[3]={16,64,16};
static void soundInit(void){
 s16 i;
 CON(0x8000)=0;
 REG(16)=0;REG(17)=2;REG(18)=2;REG(19)=0;REG(22)=48;
 // Cache all five one-shots in local ADPCM RAM before display IRQs.
 for(i=0;i<2560;i++)((volatile u8*)VOICE)[512+i]=CON(0xa000+i);
 first=1;
 enh=REG(23)==0xe1&&(MIX(0x81)>>4)==1&&MIX(0x81)>=0x11&&(MIX(0x83)&5)==5;
 if(!enh)return;
 MIX(0x85)=2;MIX(0x89)=234;
 PAN(1)=45;PAN(3)=128;PAN(5)=128;PAN(7)=210;PAN(8)=128;
 VOL(1)=182;VOL(3)=185;VOL(5)=230;VOL(7)=162;VOL(8)=215;
 PAN(11)=128;VOL(11)=210;
 PAN(12)=126;PAN(13)=88;PAN(14)=176;
 VOL(12)=235;VOL(13)=82;VOL(14)=104;
 for(i=0;i<3;i++){
  u16 a=i*7;
  SID(a+4)=waveforms[i];SID(a+2)=0;SID(a+3)=6;
  SID(a+5)=i==0?0x37:0x58;SID(a+6)=i==0?0xa6:0x66;
 }
 SID(21)=0;SID(22)=68;SID(23)=2;SID(24)=31;MIX(0x85)=1;
}
static void accent(u8 id){
 /* The decoder consumes bytes 0..511 only. No cartridge reads here. */
 if(!id||id>5)return;
 REG(16)=0;
 typedef u32 VoiceWord __attribute__((may_alias));
 volatile VoiceWord *dst=(volatile VoiceWord*)VOICE;
 volatile const VoiceWord *src=dst+((u16)id<<7);
 for(s16 i=0;i<16;i++){
  *dst++=*src++;*dst++=*src++;*dst++=*src++;*dst++=*src++;
  *dst++=*src++;*dst++=*src++;*dst++=*src++;*dst++=*src++;
 }
 REG(16)=1;
}
static u16 wordAt(u16 a){return ((u16)CON(a)<<8)|CON(a+1);}
static void music(void){
 u16 a,k,i,p,n;
 u32 span;
 if(track!=wanttrack){
  track=wanttrack;beat=0;elapsed=0;first=1;legacyLead=0;REG(16)=0;
  for(i=0;i<4;i++){volume[i]=0;level(i,0);}
  if(enh)for(i=0;i<3;i++){SID(i*7+4)=waveforms[i];gate[i]=0;}
 }
 span=(track?1264UL:1648UL)*DUSK_HZ;
 if(!first)elapsed+=10997;
 if(enh){
  for(i=0;i<3;i++)if(gate[i]){SID(7*i+4)=waveforms[i]|1;gate[i]=0;}
  if(!(frames&3))PAN(14)=160+(sine[(u8)frames]>>3);
 }
 for(i=0;i<4;i++)if(volume[i]&&!(frames&3)&&!(i==3&&legacyLead))level(i,--volume[i]);
 if(!first&&elapsed<span)return;
 if(!first)elapsed-=span;
 first=0;k=beat++;a=0x8000+(track?4096:0)+(k<<4);
 if(!(k&15))score=scoreRequest;
 if(enh){
  for(i=0;i<3;i++){
   n=wordAt(a+6+i*2);if(!n)continue;
   SID(i*7+4)=waveforms[i];
   if(n>1){SID(i*7)=n;SID(i*7+1)=n>>8;gate[i]=1;}
  }
 }else{
  n=wordAt(a+12);
  if(n){legacyLead=n>1;volume[3]=0;if(legacyLead)tone(3,n);level(3,legacyLead?5:0);}
 }
 for(i=0;i<3;i++){
  u8 v=i==2?3:i;
  if(v==3&&legacyLead)continue;
  if(score){
   p=patterns[(score-1)*96+track*48+i*16+(k&15)];
   n=p?wetPitch[((k>>4)+track*16)*8+p]:0;
  }else n=wordAt(a+2*i);
  if(n){tone(v,n);level(v,volume[v]=i==1?(track?6:5):i==0&&track?5:3);}
 }
#ifndef DUSK_NO_ACCENTS
 accent(CON(a+14));
#endif
}
