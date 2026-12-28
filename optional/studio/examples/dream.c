/* CHYTEJ HVĚZDY · Atari 7800 Dream, část pro 68000
   Stejná hra jako na ostatních strojích, jen je tu místo na parádu: roj čtyřiceti jisker kolem hráče a zvuk ve stereu.
   Z obrázků v záložce Sprity vzniknou pole (hrac) a konstanty hrac_W, hrac_H, hrac_c1 až hrac_c3. */
#define PLAYER_Y 184
#define BOTTOM 200
#define SPARKS 40

int px = 72, score, sound_left, sound_side;
short sx[3], sy[3];
char speed[3] = {1, 2, 2};

void new_star(int i) {
  sx[i] = rnd(16) * 8 + 8;
  sy[i] = 16;
}

void tone(int hz, int x) {
  sound_side = x < 80 ? 0 : 4;      /* kanály 0-3 hrají vlevo, 4-7 vpravo */
  sound(sound_side, hz, 12);
  sound(sound_side + 1, hz * 3 / 2, 8);
  sound_left = 12;
}

void game(void) {
  int i, j = joy();
  if ((j & JOY_LEFT) && px >= 2) px -= 2;
  if ((j & JOY_RIGHT) && px < 142) px += 2;
  for (i = 0; i < 3; i++) {
    int dx = sx[i] - px;
    sy[i] += speed[i];
    if (sy[i] < PLAYER_Y - 12) continue;
    if (dx > -12 && dx < 12) {
      score++;
      tone(880, sx[i]);
      new_star(i);
    } else if (sy[i] >= BOTTOM) {
      if (score > 0) score--;
      tone(196, sx[i]);
      new_star(i);
    }
  }
  if (sound_left > 0) {
    sound_left--;
    sound(sound_side, 0, sound_left);
    sound(sound_side + 1, 0, sound_left / 2);
  }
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
