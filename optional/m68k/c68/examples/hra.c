/* Malá hra: odrážej míček. Ovládání: joystick, gamepad nebo šipky, začíná se palbou či mezerníkem. */
int x, y, dx, dy, paddle, score, best, lives;

void start(void) {
  x = 160 << 4;  y = 60 << 4;  dx = 20 + rnd(20);  dy = 30;
  if (rnd(2)) dx = -dx;
}

void beep(int hz) { sound(0, hz, 13); }

int main(void) {
  int k, j, old, quiet = 0;

  for (;;) {
    cls(0);
    big(72, 40, "ODRAZKA", 5, 3);
    print(76, 100, "PALBA NEBO MEZERNIK", 1);
    print(104, 130, "REKORD:", 7);  number(168, 130, best, 7);
    do { k = key(); vsync(); rnd(2); if (k == 27) return 0; } while (k != ' ' && !(joy() & JOY_FIRE));

    cls(0);  box(0, 0, 320, 2, 8);  score = 0;  lives = 3;  paddle = 140;  start();
    while (lives) {
      vsync();
      box((x >> 4) - 3, (y >> 4) - 3, 7, 7, 0);           /* smaž míček */
      old = paddle;
      k = key();  j = joy();
      if (k == KEY_LEFT || j & JOY_LEFT) paddle -= k ? 12 : 5;
      if (k == KEY_RIGHT || j & JOY_RIGHT) paddle += k ? 12 : 5;
      if (paddle < 0) paddle = 0;
      if (paddle > 272) paddle = 272;
      if (old != paddle) box(old, 186, 48, 6, 0);
      box(paddle, 186, 48, 6, 3);

      x += dx;  y += dy;
      if (x < 4 << 4 || x > 315 << 4) { dx = -dx; x += dx; beep(400); quiet = 3; }
      if (y < 6 << 4) { dy = -dy; y += dy; beep(400); quiet = 3; }
      if (y > 182 << 4 && y < 190 << 4 && dy > 0 && (x >> 4) > paddle - 4 && (x >> 4) < paddle + 52) {
        dy = -dy - 1;  dx += ((x >> 4) - paddle - 24) / 2;  score++;  beep(800);  quiet = 3;
      }
      if (y > 198 << 4) { lives--; drum(); start(); }
      if (quiet && --quiet == 0) sound(0, 0, 0);

      disc(x >> 4, y >> 4, 3, 1);
      box(8, 8, 48, 8, 0);  number(8, 8, score, 5);  number(300, 8, lives, 2);
    }
    if (score > best) best = score;
  }
}
