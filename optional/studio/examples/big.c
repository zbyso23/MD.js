/* CHYTEJ HVĚZDY · Atari ST, STE a Amiga
   Tahle část je na Atari i na Amize stejná. Sprity kreslí assembler v první záložce, tam je vidět rozdíl mezi stroji.
   Z palety v záložce Sprity vznikne pole palette, zbytek (color, raster, box, flip...) je z knihovny. */
#define PLAYER_Y 160
#define BOTTOM 168                              /* níž by se sprite vysoký 32 řádků na obraz nevešel */
#define SPARKS 16

void setup(void);                               /* tyhle čtyři jsou v assembleru */
void sprite(char *screen, int picture, int x, int y);
void erase(char *screen, int x, int y);
void dots(char *screen, short *xy, int count, int on);
void tone(int hz, int x);
void fade(void);

/*RULES*/
void tone(int hz, int x) {
  sound_side = hz;                              /* tady si pamatujeme výšku */
  sound(0, hz, 12);
  sound(1, hz * 3 / 2, 8);
  sound_left = 12;
}

void fade(void) {
  sound(0, sound_side, sound_left);
  sound(1, sound_side * 3 / 2, sound_left / 2);
}

short sky[200];
short oldx[2][4], oldy[2][4], dot[2][SPARKS * 2];                /* co smazat, pro každý ze dvou obrazů */
int shown[2], pictures;                                          /* pictures počítá nakreslené obrazy */

void rainbow(void) {                            /* obloha: barva 0 se mění na každém řádku */
  int y;
  for (y = 0; y < 200; y++) {
    int r = y < 120 ? y / 10 : (200 - y) / 7, b = y < 100 ? 4 + y / 20 : (200 - y) / 12;
    sky[y] = r << 8 | (y > 80 && y < 150 ? (y - 80) / 10 : 0) << 4 | b;
  }
  raster(0, sky);
}

int main(void) {
  int i, page = 0, t = 0, done;
  setup();
  for (i = 0; i < 16; i++) color(i, palette[i]);
  rainbow();
  for (i = 0; i < 3; i++) { new_star(i); sy[i] += i * 55; }
  shown[0] = shown[1] = -1;
  flip();
  done = ticks();
  while (1) {
    char *s;
    short *p, a;
    do { game(); t++; done++; } while (done < ticks());   /* pravidla běží padesátkrát za sekundu, i když se kreslí pomaleji */

    s = screen();
    dots(s, dot[page], SPARKS, 0);                        /* smazat staré jiskry a sprity */
    for (i = 0; i < 4; i++) erase(s, oldx[page][i], oldy[page][i]);
    p = dot[page];
    a = t;
    for (i = 0; i < SPARKS; i++) {                        /* jiskry krouží kolem hráče */
      short r = 50 + ((i & 3) << 4);
      a += 16;
      *p++ = px * 2 + 15 + (sinus(a) * r >> 8);
      *p++ = 104 + (sinus(a * 2 + t) * r >> 9);
    }
    s = screen();
    dots(s, dot[page], SPARKS, 1);
    if (shown[page] != score) {
      box(8, 4, 88, 8, 0);
      print(8, 4, "SKORE", 15);
      number(56, 4, score, 15);
      shown[page] = score;
    }
    s = screen();
    for (i = 0; i < 4; i++) {
      int x = (i ? sx[i - 1] : px) * 2, y = i ? sy[i - 1] : PLAYER_Y;
      sprite(s, i ? 1 : 0, x, y);
      oldx[page][i] = x;
      oldy[page][i] = y;
    }
    page = 1 - page;
    pictures++;
    flip();
  }
}
