/* The measuring code in QEMU: correctness of the ARM code and the number of instructions, not the time. GPL-3.0-only. */
#include "scene.h"
#include "list.h"
extern uint32_t _estack;int main(void);void start(void);
__attribute__((section(".vectors"),used)) static const void*const vectors[16]={&_estack,(void*)start};
extern uint32_t __bss_start__,__bss_end__;extern void initialise_monitor_handles(void);
void start(void){for(uint32_t*p=&__bss_start__;p<&__bss_end__;)*p++=0;initialise_monitor_handles();*(volatile uint32_t*)0xE000E014=0xffffff;*(volatile uint32_t*)0xE000E018=0;*(volatile uint32_t*)0xE000E010=5;main();
 register int r0 __asm__("r0")=0x18;register int r1 __asm__("r1")=0x20026;__asm__ volatile("bkpt 0xab"::"r"(r0),"r"(r1));for(;;);}
static uint32_t now(void){static uint32_t high,last;uint32_t v=0xffffff-*(volatile uint32_t*)0xE000E018;if(v<last)high+=0x1000000;last=v;return high+v;} /* ticks of SysTick; one tick is PER instructions */
int main(void){for(unsigned i=0;i<sizeof SCENES/sizeof*SCENES;i++){result r=measure(&SCENES[i],now);if(r.code){printf("%s: error %d\n",SCENES[i].name,r.code);continue;}uint32_t f=r.frames;
  printf("%-22s %u/%u  thousands of instructions a frame: all %u, space %u, fill %u, pack %u, most %u; triangles %u, bytes %u\n",SCENES[i].name,(unsigned)r.good,(unsigned)f,(unsigned)((r.total+r.pack)/f*PER/1000),(unsigned)(r.space/f*PER/1000),(unsigned)((r.total-r.space)/f*PER/1000),(unsigned)(r.pack/f*PER/1000),(unsigned)((r.most+r.pack/f)*PER/1000),(unsigned)(r.triangles/f),(unsigned)(r.bytes/f));}return 0;}
