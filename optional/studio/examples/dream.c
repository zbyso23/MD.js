/* CHYTEJ HVĚZDY · Atari 7800 Dream, část pro 68000
   Stejná hra jako na ostatních strojích, jen je tu místo na parádu: roj čtyřiceti jisker kolem hráče a zvuk ve stereu.
   Z obrázků v záložce Sprity vzniknou pole (hrac) a konstanty hrac_W, hrac_H, hrac_c1 až hrac_c3. */
#define PLAYER_Y 184
#define BOTTOM 200
#define SPARKS 40

void tone(int hz, int x);
void fade(void);

/*RULES*/
/* kanály 0-3 hrají vlevo, 4-7 vpravo */
void tone(int hz, int x) {
  sound_side = x < 80 ? 0 : 4;
  sound(sound_side, hz, 12);
  sound(sound_side + 1, hz * 3 / 2, 8);
  sound_left = 12;
}

void fade(void) {
  sound(sound_side, 0, sound_left);
  sound(sound_side + 1, 0, sound_left / 2);
}

int main(void) {
  int i, ship, star, spark, t = 0;
  ship = shape(hrac, hrac_W, hrac_H);
  star = shape(hvezda, hvezda_W, hvezda_H);
  spark = shape(jiskra, jiskra_W, jiskra_H);
  color(1, 15); color(2, 15); color(3, 15);                          /* paleta 0: text */
  color(5, hrac_c1); color(6, hrac_c2); color(7, hrac_c3);           /* paleta 1: hráč */
  color(9, hvezda_c1); color(10, hvezda_c2); color(11, hvezda_c3);   /* paleta 2: hvězdy */
  color(13, jiskra_c1); color(14, jiskra_c2); color(15, jiskra_c3);  /* paleta 3: jiskry */
  for (i = 0; i < 3; i++) { new_star(i); sy[i] += i * 55; }
  while (1) {
    game();
    print(4, 0, "SKORE", 0);
    number(52, 0, score, 0);
    for (i = 0; i < SPARKS; i++) {
      int a = i * 256 / SPARKS + t, r = 30 + (i & 3) * 14;
      sprite(spark, px + 6 + (sinus(a) * r >> 8), 110 + (sinus(a * 2 + t) * (r + 12) >> 8), 3);
    }
    for (i = 0; i < 3; i++) sprite(star, sx[i], sy[i], 2);
    sprite(ship, px, PLAYER_Y, 1);
    t++;
    vsync();
  }
}
