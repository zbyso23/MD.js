int px = 72, score, sound_left, sound_side;
short sx[3], sy[3];
char speed[3] = {1, 2, 2};

void new_star(int i) {
  sx[i] = rnd(16) * 8 + 8;
  sy[i] = 16;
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
    fade();
  }
}
