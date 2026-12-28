/* MD.js ULTRA: duha, drátěná krychle, hvězdy, běžící text a hudba.
   Stejný zdroják běží na Atari ST/STE i na Amize. Ctrl+Enter ho přeloží a spustí. */

short rainbow[456];              /* barvy 0xRGB pro jednotlivé řádky */
short sx[12], sy[12], sz[12];    /* hvězdy */
int px[8], py[8];                /* rohy krychle na obrazovce */
char cx[8] = {-24, 24, 24,-24,-24, 24, 24,-24};
char cy[8] = {-24,-24, 24, 24,-24,-24, 24, 24};
char cz[8] = {-24,-24,-24,-24, 24, 24, 24, 24};
char from[12] = {0,1,2,3, 4,5,6,7, 0,1,2,3};
char to[12]   = {1,2,3,0, 5,6,7,4, 4,5,6,7};

char text[] = "          AHOJ! TOHLE JE CECKO PRELOZENE PRIMO V PROHLIZECI ... UPRAV SI ZDROJAK, ZMACKNI CTRL+ENTER A SLEDUJ, CO TO UDELA ...          ";
short tune[32] = {440,523,659,0, 587,523,494,0, 440,0,523,698, 659,0,523,0,
                  392,523,659,784, 0,659,587,523, 494,0,587,784, 698,659,587,494};
short bass[4] = {110, 87, 131, 98};
int time, beat;                  /* čas v padesátinách sekundy, poslední doba hudby */

int hue(int h) {                 /* odstín 0 až 89 na barvu 0xRGB */
  int part = h % 90 / 15, up = h % 15;
  switch (part) {
    case 0: return 0xF00 | up << 4;
    case 1: return (15 - up) << 8 | 0x0F0;
    case 2: return 0x0F0 | up;
    case 3: return (15 - up) << 4 | 0x00F;
    case 4: return up << 8 | 0x00F;
  }
  return 0xF00 | (15 - up);
}

void cube(int t) {               /* spočítá rohy */
  int i, x, y, z, n;
  int sa = sinus(t), ca = sinus(t + 64), sb = sinus(t * 3 / 2), cb = sinus(t * 3 / 2 + 64);
  for (i = 0; i < 8; i++) {
    x = cx[i]; y = cy[i]; z = cz[i];
    n = (x * ca - y * sa) >> 8;  y = (x * sa + y * ca) >> 8;  x = n;
    n = (x * cb - z * sb) >> 8;  z = (x * sb + z * cb) >> 8;  x = n;
    n = (y * ca - z * sa) >> 8;  z = (y * sa + z * ca) >> 8;  y = n;
    px[i] = 160 + x * 210 / (z + 220);
    py[i] = 118 + y * 210 / (z + 220);
  }
}

void wires(void) {
  int i;
  for (i = 0; i < 12; i++)
    line(px[from[i]], py[from[i]], px[to[i]], py[to[i]], 6);
}

void stars(void) {
  int i;
  for (i = 0; i < 12; i++) {
    sx[i] -= sz[i];
    if (sx[i] < 0) { sx[i] = 319; sy[i] = 64 + rnd(108); }
    plot(sx[i], sy[i], sz[i] > 3 ? 1 : 4);
  }
}

void music(void) {
  int step = time / 8;
  if (step == beat) return;      /* ještě hraje minulý tón */
  beat = step;
  sound(0, tune[step & 31], 11);
  if (step % 2 == 0) sound(1, bass[step / 8 & 3], 12);
  if (step % 4 == 2) drum();
}

int main(void) {
  int i, pictures = 0, second = 0, fps = 0;

  for (i = 0; i < 456; i++) rainbow[i] = hue(i / 2);
  for (i = 0; i < 12; i++) { sx[i] = rnd(320); sy[i] = 64 + rnd(108); sz[i] = 2 + rnd(5); }
  color(6, 0xF8D);

  for (i = 0; i < 2; i++) {      /* nadpis stačí jednou do každého ze dvou obrazů */
    big(80, 6, "MD.js", 7, 4);
    big(100, 40, "ULTRA", 5, 3);
    flip();
  }

  for (;;) {
    time = ticks();              /* pohyb podle času, ne podle rychlosti kreslení */
    box(0, 186, 320, 8, 0);      /* smaž jen to, co se hýbe */
    box(0, 64, 320, 108, 0);     /* Amiga maže, a mezitím už počítá krychli */
    cube(time);
    raster(5, rainbow + time * 2 % 180);    /* barva 5 = duha po řádcích */
    music();
    stars();
    wires();
    print(-(time % 8), 186, text + time / 8 % (sizeof(text) - 42), 1);

    pictures++;                             /* kolik obrázků za sekundu? */
    if (time - second >= 50) { fps = pictures; pictures = 0; second = time; }
    box(280, 0, 40, 8, 0);
    number(280, 0, fps, 1);
    flip();                                 /* ukaž hotový obraz */
    if (key() == 27) break;                 /* Esc skončí */
  }
  return 0;
}
