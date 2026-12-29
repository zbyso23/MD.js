/* check <host> <profile> <in> <out>: plays a stream, writes the canvas and the packed picture at every PRESENT, the canvas and the error at the end. GPL-3.0-only. */
#include "g3p.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(int c,char**v){
 static uint8_t in[1<<22];static uint8_t out[0x20000] __attribute__((aligned(4)));if(c<5)return 2;if(g3p_init(atoi(v[1]),atoi(v[2])))return 3;FILE*f=fopen(v[3],"rb"),*o=fopen(v[4],"wb");uint32_t n=fread(in,1,sizeof in,f),at=0;int present;
 for(;;){uint32_t k=g3p_play(in+at,n-at,&present);at+=k;if(!present)break;fwrite(g3p_ram,1,g3p.stride*g3p.height,o);memset(out,0,sizeof out);uint32_t size=g3p_pack(out);fwrite(out,1,size,o);}
 fwrite(g3p_ram,1,g3p.stride*g3p.height,o);fputc(g3p.code,o);fclose(o);printf("%u\n",(unsigned)g3p.triangles);return 0;
}
