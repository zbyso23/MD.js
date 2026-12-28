/* MD.js ULTRA: duha, drátěná krychle, hvězdy, běžící text a hudba.
   Stejný zdroják běží na Atari ST/STE i na Amize. Ctrl+Enter ho přeloží a spustí. */

short rainbow[456];              /* barvy 0xRGB pro jednotlivé řádky */
short sx[40], sy[40], sz[40];    /* hvězdy */
int px[8], py[8];                /* rohy krychle na obrazovce */
char cx[8] = {-1, 1, 1,-1,-1, 1, 1,-1};
char cy[8] = {-1,-1, 1, 1,-1,-1, 1, 1};
char cz[8] = {-1,-1,-1,-1, 1, 1, 1, 1};
char from[12] = {0,1,2,3, 4,5,6,7, 0,1,2,3};
char to[12]   = {1,2,3,0, 5,6,7,4, 4,5,6,7};

char text[] = "          AHOJ! TOHLE JE CECKO PRELOZENE PRIMO V PROHLIZECI ... UPRAV SI ZDROJAK, ZMACKNI CTRL+ENTER A SLEDUJ, CO TO UDELA ...          ";
short tune[32] = {440,523,659,0, 587,523,494,0, 440,0,523,698, 659,0,523,0,
                  392,523,659,784, 0,659,587,523, 494,0,587,784, 698,659,587,494};
short bass[4] = {110, 87, 131, 98};
int frame;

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

void cube(int t) {
  int i, x, y, z, n;
  int sa = sinus(t), ca = sinus(t + 64), sb = sinus(t * 3 / 2), cb = sinus(t * 3 / 2 + 64);
  for (i = 0; i < 8; i++) {
    x = cx[i] * 34; y = cy[i] * 34; z = cz[i] * 34;
    n = (x * ca - y * sa) >> 8;  y = (x * sa + y * ca) >> 8;  x = n;
    n = (x * cb - z * sb) >> 8;  z = (x * sb + z * cb) >> 8;  x = n;
    n = (y * ca - z * sa) >> 8;  z = (y * sa + z * ca) >> 8;  y = n;
    px[i] = 160 + x * 200 / (z + 220);
    py[i] = 118 + y * 200 / (z + 220);
  }
  for (i = 0; i < 12; i++)
    line(px[from[i]], py[from[i]], px[to[i]], py[to[i]], 6);
}

void stars(void) {
  int i;
  for (i = 0; i < 40; i++) {
    sx[i] -= sz[i];
    if (sx[i] < 0) { sx[i] = 319; sy[i] = 62 + rnd(110); }
    plot(sx[i], sy[i], sz[i] > 2 ? 1 : 8);
  }
}

void music(void) {
  int step = frame / 4;
  if (frame % 4 == 0) {
    if (tune[step & 31]) sound(0, tune[step & 31], 11);
    if (step % 2 == 0) sound(1, bass[step / 8 & 3], 12);
    if (step % 4 == 2) drum();
  } else if (frame % 4 == 3) sound(0, tune[step & 31], 6);
}

int main(void) {
  int i, shift = 0;
  char part[42];

  for (i = 0; i < 456; i++) rainbow[i] = hue(i / 2);
  for (i = 0; i < 40; i++) { sx[i] = rnd(320); sy[i] = 62 + rnd(110); sz[i] = 1 + rnd(4); }
  color(6, 0xF8D);

  for (;;) {
    cls(0);
    big(80, 6, "MD.js", 7, 4);
    big(100, 40, "ULTRA", 5, 3);
    stars();
    cube(frame);

    shift = frame / 4 % (sizeof(text) - 42);
    for (i = 0; i < 41; i++) part[i] = text[shift + i];
    part[41] = 0;
    print(-(frame % 4) * 2, 186, part, 1);

    raster(5, rainbow + frame * 2 % 180);   /* barva 5 = duha po řádcích */
    music();
    flip();                                 /* ukaž hotový obraz */
    frame++;
    if (key() == 27) break;                 /* Esc skončí */
  }
  return 0;
}
