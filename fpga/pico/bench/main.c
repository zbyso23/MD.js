/* G3P on the Pico and Pico 2: how long one picture of a real game takes. The table comes over USB, any key measures again. GPL-3.0-only. */
#include "pico/stdlib.h"
#include "hardware/clocks.h"
#include "scene.h"
#include "list.h"
static uint32_t now(void){return time_us_32();}
static void tenth(uint32_t us){printf("%4lu.%02lu",(unsigned long)(us/1000),(unsigned long)(us%1000/10));}
int main(void){
 stdio_init_all();gpio_init(PICO_DEFAULT_LED_PIN);gpio_set_dir(PICO_DEFAULT_LED_PIN,GPIO_OUT);
 for(;;){
  while(!stdio_usb_connected()){gpio_put(PICO_DEFAULT_LED_PIN,time_us_32()>>18&1);sleep_ms(10);}
  sleep_ms(300);uint32_t mhz=clock_get_hz(clk_sys)/1000000;
#if PICO_RP2040
  const char*chip="RP2040";
#else
  const char*chip="RP2350";
#endif
  printf("\nG3P v C, %s, %lu MHz, jedno jadro. Casy v ms na obraz.\n\n",chip,(unsigned long)mhz);
  printf("scena                  |  celkem | nejvic |   3D   | vypln  | prevod | obr/s | karta 25 MHz | spravne\n");
  for(unsigned i=0;i<sizeof SCENES/sizeof*SCENES;i++){
   gpio_put(PICO_DEFAULT_LED_PIN,1);result r=measure(&SCENES[i],now);gpio_put(PICO_DEFAULT_LED_PIN,0);printf("%-22s | ",SCENES[i].name);if(r.code){printf("chyba %d\n",r.code);continue;}
   uint32_t f=r.frames,all=(r.total+r.pack)/f;tenth(all);printf(" |");tenth(r.most+r.pack/f);printf(" |");tenth(r.space/f);printf(" |");tenth((r.total-r.space)/f);printf(" |");tenth(r.pack/f);printf(" | %5lu |     ",(unsigned long)(all?1000000/all:0));tenth(r.card/f*4);printf("  | %lu z %lu\n",(unsigned long)r.good,(unsigned long)f);
  }
  printf("\nHotovo. Zkopiruj prosim celou tabulku. Libovolna klavesa meri znovu.\n");
  while(stdio_usb_connected()&&getchar_timeout_us(100000)==PICO_ERROR_TIMEOUT);
 }
}
