/* Reads scenes/<name>.bin and measures it. The same code runs on the Pico and in QEMU. GPL-3.0-only. */
#include "g3p.h"
#include <stdio.h>
#include <string.h>
typedef struct{const char*name;const uint8_t*data;}scene;
typedef struct{uint32_t frames,good,total,most,space,pack,card,bytes,triangles;int code;}result; /* total ... pack: ticks of now(), sums over the frames; card: clocks of the emulated card */
static uint32_t word_at(const uint8_t*p){return p[0]|p[1]<<8|p[2]<<16|(uint32_t)p[3]<<24;}
static uint32_t crc(const uint8_t*p,uint32_t n){
 static uint32_t table[256];if(!table[1])for(uint32_t i=0;i<256;i++){uint32_t v=i;for(int k=0;k<8;k++)v=v>>1^(v&1?0xedb88320u:0);table[i]=v;}
 uint32_t c=~0u;while(n--)c=c>>8^table[(c^*p++)&255];return ~c;
}
static uint8_t packet_ram[8192],picture[0x8000] __attribute__((aligned(4)));
static int prepare(const uint8_t*d){int present;if(g3p_init(d[4],d[5]))return 0;uint32_t n=word_at(d+8);return g3p_play(d+12+(d[6]|d[7]<<8)*12,n,&present)==n;}
static result measure(const scene*s,uint32_t(*now)(void)){
 const uint8_t*d=s->data;result r={0};int present;r.frames=d[6]|d[7]<<8;
 for(int pass=0;pass<2;pass++){ /* the second time without filling: only commands and space */
  if(!prepare(d)){r.code=g3p.code?g3p.code:-1;return r;}g3p.triangles=0;const uint8_t*p=d+12+r.frames*12+word_at(d+8);g3p.skip=pass;
  for(uint32_t i=0;i<r.frames;i++){
   const uint8_t*h=d+12+i*12;uint32_t n=word_at(h);if(n>sizeof packet_ram){r.code=-2;return r;}memcpy(packet_ram,p,n);p+=n;uint32_t t=now();uint32_t used=g3p_play(packet_ram,n,&present);t=now()-t;if(g3p.code||used!=n){r.code=g3p.code?g3p.code:-3;return r;}
   if(pass){r.space+=t;continue;}
   r.total+=t;if(t>r.most)r.most=t;r.card+=word_at(h+8)/100;r.bytes+=n;r.good+=crc(g3p_ram,g3p.stride*g3p.height)==word_at(h+4);t=now();g3p_pack(picture);r.pack+=now()-t;
  }
  if(!pass)r.triangles=g3p.triangles;
 }g3p.skip=0;return r;
}
