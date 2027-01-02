/* SuperXT DREAM: one tune on five chips: OPL2 chords and drums, POKEY 1 arpeggio, POKEY 2 noise, SID 8580 lead,
 * SID 6581 bass. Keys 8 16 32 64 128 switch a chip off and on. M68000-D, compiled by cc68k. GPL-3.0-only. */
short *io;
int on[5];
int level[5];

void reg(int r, int v) { io[r >> 1] = v; }
void opl(int r, int v) { reg(0x140, r); reg(0x142, v); }

void text(char *s, int x, int y, int c, int k) {
  short *p = (short*)0xf00020;
  p[0] = (int)s >> 16; p[1] = (int)s; p[2] = x; p[3] = y; p[4] = c; p[5] = k;
  reg(0x10, 5);
}

/* Am F C G */
int chords[12] = {57, 60, 64, 53, 57, 60, 55, 60, 64, 55, 59, 62};
int melody[32] = {76, 0, 72, 74, 76, 0, 81, 0, 77, 0, 76, 74, 72, 0, 69, 0, 76, 0, 79, 76, 72, 0, 74, 76, 74, 0, 71, 0, 67, 0, 71, 74};
/* the notes of one octave from C4: OPL2 F-number in block 4, SID frequency, POKEY divider */
int fnum[12] = {345, 365, 387, 410, 435, 460, 488, 517, 547, 580, 615, 651};
int sidf[12] = {4455, 4720, 5000, 5298, 5613, 5946, 6300, 6675, 7072, 7492, 7938, 8410};
int pkd[12] = {121, 114, 108, 102, 96, 91, 85, 81, 76, 72, 68, 64};

void oplnote(int ch, int n) {
  int f = fnum[n % 12], b = n / 12 - 1;
  opl(0xb0 + ch, 0);
  opl(0xa0 + ch, f & 255);
  opl(0xb0 + ch, 32 | b << 2 | f >> 8);
}
void sidnote(int base, int voice, int n, int wave) {
  int f = sidf[n % 12], o = n / 12 - 5, r = base + voice * 14;
  f = o < 0 ? f >> -o : f << o;
  reg(r + 8, wave);
  reg(r, f & 255);
  reg(r + 2, f >> 8);
  reg(r + 8, wave + 1);
}

void setup(void) {
  int ch, slot;
  opl(1, 32);                                   /* wave select */
  for (ch = 0; ch < 3; ch++) {                  /* a soft pad */
    slot = ch;
    opl(0x20 + slot, 0x21); opl(0x23 + slot, 0x21);
    opl(0x40 + slot, 0x1c); opl(0x43 + slot, 0x0a);
    opl(0x60 + slot, 0x52); opl(0x63 + slot, 0x63);
    opl(0x80 + slot, 0x24); opl(0x83 + slot, 0x25);
    opl(0xc0 + ch, 0x06);
  }
  /* drums: bass drum on channel 6, hi-hat and snare on 7 */
  opl(0x30, 0x01); opl(0x33, 0x01); opl(0x50, 0x10); opl(0x53, 0); opl(0x70, 0xf8); opl(0x73, 0xf7); opl(0x90, 0x67); opl(0x93, 0x67);
  opl(0x31, 0x01); opl(0x34, 0x02); opl(0x51, 0x08); opl(0x54, 0x04); opl(0x71, 0xf7); opl(0x74, 0xf6); opl(0x91, 0x77); opl(0x94, 0x67);
  opl(0xa6, 0x20); opl(0xb6, 0x0a); opl(0xa7, 0x50); opl(0xb7, 0x09);
  reg(0x11e, 3); reg(0x110, 0); reg(0x13e, 3); reg(0x130, 0);     /* POKEY: SKCTL, AUDCTL */
  reg(0x200 + 48, 15); reg(0x240 + 48, 15);                       /* SID volume */
  reg(0x200 + 10, 0x08); reg(0x200 + 12, 0xa8); reg(0x200 + 6, 8);
  reg(0x240 + 10, 0x09); reg(0x240 + 12, 0x00); reg(0x240 + 6, 4);
  /* mixer: volume high byte, pan low byte (0 left, 255 right) */
  reg(0x700, 0xff80); reg(0x702, 0xb030); reg(0x704, 0x90d0); reg(0x706, 0xb0a0); reg(0x708, 0xd060);
}

int main() {
  int t, step, beat, chord, keys, last, i, n;
  io = (short*)0xf00000;
  setup();
  for (i = 0; i < 5; i++) on[i] = 1;
  t = 0; last = 0;
  while (1) {
    asm("stop #$2000");
    keys = io[4];
    for (i = 0; i < 5; i++) if ((keys & (8 << i)) && !(last & (8 << i))) on[i] = !on[i];
    last = keys;
    step = t / 8;                               /* an eighth note */
    beat = step & 31;
    chord = (step / 8) & 3;
    for (i = 0; i < 5; i++) if (level[i] > 0) level[i]--;
    if ((t & 7) == 0) {
      if ((step & 7) == 0) for (i = 0; i < 3; i++) { if (on[0]) { oplnote(i, chords[chord * 3 + i]); level[0] = 60; } else opl(0xb0 + i, 0); }
      opl(0xbd, 0x20);
      if (on[0]) opl(0xbd, 0x20 | ((step & 3) == 0 ? 16 : 0) | ((step & 7) == 4 ? 8 : 0) | 1);
      if (on[3] && melody[beat]) { sidnote(0x200, 0, melody[beat], 0x40); level[3] = 14; }
      if (!on[3]) reg(0x208, 0x40);
      if (on[4]) { sidnote(0x240, 0, chords[chord * 3] - 24 + ((step & 1) ? 12 : 0), 0x20); level[4] = 10; } else reg(0x248, 0x20);
      if (on[2] && (step & 1)) { reg(0x120, 20); level[2] = 6; }
    }
    n = chords[chord * 3 + (t / 3) % 3] + 12;   /* arpeggio, a note every 3 pictures */
    reg(0x100, n < 72 ? pkd[n % 12] : pkd[n % 12] >> 1);
    reg(0x102, on[1] ? 0xa4 : 0);
    if (on[1]) level[1] = 8;
    reg(0x122, on[2] && level[2] > 2 ? 0x80 | level[2] : 0);
    t++;
    reg(0x20, 0); reg(0x22, 0);                  /* clear: black from top to bottom */
    reg(0x10, 1);
    text("SUPERXT DREAM  SOUND", 20, 20, 0x0f, 4);
    text("OPL2", 20, 80, on[0] ? 0x1f : 0x02, 3);
    text("POKEY 1", 20, 130, on[1] ? 0x3f : 0x02, 3);
    text("POKEY 2", 20, 180, on[2] ? 0x4f : 0x02, 3);
    text("SID 8580", 20, 230, on[3] ? 0x6f : 0x02, 3);
    text("SID 6581", 20, 280, on[4] ? 0x8f : 0x02, 3);
    for (i = 0; i < 5; i++) for (n = 0; n < level[i] && n < 24; n++) text("-", 180 + n * 18, 78 + i * 50, 0x1f + i * 32, 5);
    text("PRESS SOUND AND SWITCH THE CHIPS", 20, 336, 0x0c, 2);
    reg(0x10, 6);
  }
  return 0;
}
