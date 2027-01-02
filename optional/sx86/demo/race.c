/* SuperXT DREAM: the scanout unit in one road: Copper sky and road stripes, three layers of parallax, a bitmap road with
 * line scroll, scaled and rotated sprites with collisions. M68000-D, compiled by cc68k. Coordinates 640x360. GPL-3.0-only. */
#define HORIZON 190
#define MMAP 0x40000
#define HMAP 0x42000
#define MTILES 0x44000
#define HTILES 0x45000
#define COPPER 0x48000
#define CURVE 0x4c000
#define CAR 0x50000
#define TREE 0x58000
#define STAR 0x5c000
#define DOGPIC 0x5d000
#define ROAD 0x80000

short *io;
short *oam;
int distance;
int speed;
int px;
int bend;
int hits;
int cooldown;
int last;
int mono;
int gpu;                                      /* the GPU setting: 0 road only, 1 mountains and trees, 2 also stars and the dog */
int menu;
int road_at;

void reg(int r, int v) { io[r >> 1] = v; }
void layer(int n, int r, int v) { io[(0x400 + n * 32 + r * 2) >> 1] = v; }
void layer_long(int n, int r, int v) { layer(n, r, v >> 16); layer(n, r + 1, v); }
void sprite(int n, int r, int v) { oam[n * 16 + (r >> 1)] = v; }

void palette_and_text(char *s, int x, int y, int c, int k) {
  short *p = (short*)0xf00020;
  p[0] = (int)s >> 16; p[1] = (int)s; p[2] = x; p[3] = y; p[4] = c; p[5] = k;
  reg(0x10, 5);
}

/* a tile of 32x32: the ridge of a mountain or of a wood */
void ridge(int at, int from, int to, int colour, int top) {
  char *t = (char*)at;
  int x, y, h;
  for (x = 0; x < 32; x++) {
    h = from + (to - from) * x / 32;
    for (y = 0; y < 32; y++) t[y * 32 + x] = y < h ? 0 : (y < h + 3 ? top : colour);
  }
}

void solid(int at, int colour) {
  char *t = (char*)at;
  int i;
  for (i = 0; i < 1024; i++) t[i] = colour - ((i * 7 >> 3) & 1);
}

void maps(int map, int tiles, int colour, int top, int base, int seed) {
  short *m = (short*)map;
  int x, y, h, last, next, row;
  /* tiles: 1 solid, 2 rising, 3 falling */
  solid(tiles + 1024, colour);
  ridge(tiles + 2048, 30, 0, colour, top);
  ridge(tiles + 3072, 0, 30, colour, top);
  for (x = 0; x < 64 * 8; x++) m[x] = 0;
  h = base;
  for (x = 0; x < 64; x++) {
    next = base + ((x * seed) >> 2) % 3 - 1;
    if (x > 60) next = base;
    if (next > h) next = h + 1;
    if (next < h) next = h - 1;
    row = next > h ? h : next;
    if (next > h) m[row * 64 + x] = 3;
    if (next < h) m[row * 64 + x] = 2;
    if (next == h) { m[h * 64 + x] = (x & 1) ? 2 : 3; row = h; }
    for (y = row + 1; y < 8; y++) m[y * 64 + x] = 1;
    h = next;
  }
}

void span(char *row, int half, int c) {
  int x;
  for (x = 512 - half; x < 512 + half; x++) row[x] = c;
}
void road(void) {
  char *r = (char*)ROAD;
  int y, half;
  for (y = 0; y < 171; y++) {
    half = 6 + y * 2;
    span(r, 512, 1);                          /* grass */
    span(r, half + half / 6 + 2, 2);          /* rumble strip */
    span(r, half, 3);                         /* asphalt */
    span(r, 1 + y / 40, 4);                   /* middle line */
    r += 1024;
  }
}

/* the road and the grass change colour by the distance: Copper writes the palette line by line. The list is built once;
 * every picture only the colours of the road lines are written again. */
int depth[85];
short bow[170];
void copper_setup(void) {
  short *c = (short*)COPPER;
  int y, i, n, d;
  i = 0;
  for (y = 0; y < HORIZON; y += 6) {          /* sky */
    c[i++] = 0x1000 | y; c[i++] = 0;
    c[i++] = 0x3000; c[i++] = ((3 + y / 10) << 11) | ((8 + y / 4) << 5) | (18 + y / 16);
  }
  road_at = i;
  for (n = 0; n < 85; n++) {
    y = HORIZON + n * 2;
    depth[n] = 6000 / (n * 2 + 8);
    c[i++] = 0x1000 | y; c[i++] = 0;
    for (d = 1; d < 5; d++) { c[i++] = 0x3000 + d; c[i++] = 0; }
  }
  c[i++] = 0; c[i++] = 0;
  for (d = 0; d < 170; d++) bow[d] = (170 - d) * (170 - d) >> 5;
}
void copper(void) {
  short *c = (short*)COPPER + road_at + 3;
  int n;
  for (n = 0; n < 85; n++) {
    if ((depth[n] + distance) & 64) { c[0] = 0x2c44; c[2] = 0xe8a4; c[4] = 0x4a69; c[6] = 0xef7d; }
    else { c[0] = 0x3d26; c[2] = 0xef7d; c[4] = 0x52aa; c[6] = 0x52aa; }
    c += 10;
  }
}

/* pictures of the sprites, RAW8; colours of the card palette: hue * 16 + shade */
void box(char *p, int w, int x, int y, int bw, int bh, int c) {
  int i, j;
  for (j = y; j < y + bh; j++) for (i = x; i < x + bw; i++) p[j * w + i] = c;
}
void pictures(void) {
  char *p;
  int x, y, dx, dy, f, i;
  p = (char*)CAR;                              /* 96x48 */
  box(p, 96, 22, 4, 52, 16, 0x1f);
  box(p, 96, 26, 7, 44, 12, 0x6a);
  box(p, 96, 6, 18, 84, 18, 0x1d);
  box(p, 96, 8, 20, 18, 6, 0x3f);
  box(p, 96, 70, 20, 18, 6, 0x3f);
  box(p, 96, 34, 26, 28, 6, 0x0c);
  box(p, 96, 4, 32, 18, 14, 0x02);
  box(p, 96, 74, 32, 18, 14, 0x02);
  p = (char*)TREE;                             /* 64x96 */
  box(p, 64, 28, 66, 8, 30, 0xa9);
  for (y = 0; y < 72; y++) for (x = 0; x < 64; x++) {
    dx = x - 32;
    if (dx < 0) dx = -dx;
    if (dx * 2 < y % 24 + y / 3 + 4) p[y * 64 + x] = 0x48 + ((x + y) >> 2 & 3);
  }
  p = (char*)STAR;                             /* 32x32 */
  for (y = 0; y < 32; y++) for (x = 0; x < 32; x++) {
    dx = x - 16; dy = y - 16;
    if (dx < 0) dx = -dx;
    if (dy < 0) dy = -dy;
    p[y * 32 + x] = dx * dy < 14 ? 0x3f : 0;
  }
  p = (char*)DOGPIC;                           /* two frames 40x28 of a running dog */
  for (f = 0; f < 2; f++) {
    i = f * 40 * 28;
    box(p + i, 40, 8, 10, 24, 9, 0xab);
    box(p + i, 40, 28, 3, 10, 9, 0xac);
    box(p + i, 40, 35, 6, 3, 3, 0x02);
    box(p + i, 40, 3, 5, 6, 7, 0xa9);
    box(p + i, 40, 9 + f * 4, 19, 4, 9, 0xa8);
    box(p + i, 40, 27 - f * 4, 19, 4, 9, 0xa8);
  }
}

void picture(int n, int w, int h, int at, int priority) {
  sprite(n, 6, w); sprite(n, 8, h); sprite(n, 10, priority);
  sprite(n, 12, at >> 16); sprite(n, 14, at);
}

void setup(void) {
  int i;
  pictures();
  maps(MMAP, MTILES, 0x8a, 0x0f, 3, 7);
  maps(HMAP, HTILES, 0x46, 0x4c, 4, 13);
  road();
  /* layer 1 mountains, 2 hills, 4 road */
  layer(1, 0, 1); layer(1, 1, 5); layer(1, 2, 6 | 3 << 8); layer_long(1, 6, MMAP); layer_long(1, 8, MTILES); layer(1, 5, -40); layer(1, 12, 1);
  layer(2, 0, 1); layer(2, 1, 5); layer(2, 2, 6 | 3 << 8); layer_long(2, 6, HMAP); layer_long(2, 8, HTILES); layer(2, 5, -10); layer(2, 12, 1);
  layer(4, 0, 2); layer(4, 2, 10 | 8 << 8); layer_long(4, 6, ROAD); layer_long(4, 10, CURVE); layer(4, 5, -HORIZON); layer(4, 12, 1);
  reg(0x304, COPPER >> 16); reg(0x306, COPPER);
  reg(0x302, 1);
  reg(0x300, 1);
  for (i = 0; i < 256; i++) sprite(i, 0, 0);
  picture(0, 96, 48, CAR, 12);
  sprite(0, 26, 2 << 8 | 1);                   /* group 1, looks for group 2 */
  for (i = 1; i < 4; i++) { picture(i, 96, 48, CAR, 11); sprite(i, 16, i * 48); sprite(i, 26, 2); }
  for (i = 4; i < 20; i++) picture(i, 64, 96, TREE, 10);
  for (i = 20; i < 28; i++) { picture(i, 32, 32, STAR, 5); sprite(i, 22, 64 + i * 8); }
  picture(28, 40, 28, DOGPIC, 13); sprite(28, 18, 2); sprite(28, 20, 8); sprite(28, 22, 512);
  sprite(28, 0, 1);
}

/* something at depth z beside the road: where it is on the screen and how large */
void place(int n, int z, int side, int w, int h) {
  int line, scale, y, x;
  line = 2400 / z;                             /* lines below the horizon */
  if (line > 200 || line < 2) { sprite(n, 0, 0); return; }
  scale = line * 3;
  y = HORIZON + line - h * scale / 256;
  x = 320 - px * line / 170 + side * line / 64 + bend * (170 - line) * (170 - line) / 4096 - w * scale / 512;
  sprite(n, 2, x); sprite(n, 4, y); sprite(n, 22, scale);
  sprite(n, 10, 10 + (line > 140 ? 3 : 0));
  sprite(n, 0, 1);
}

int main() {
  int keys, t, i, y, d, z, target, side, step, before, hit;
  short *curve;
  io = (short*)0xf00000;
  oam = (short*)0x1d0000;
  curve = (short*)CURVE;
  setup();
  copper_setup();
  speed = 6;
  gpu = 1; menu = 1; before = 0;
  t = 0;
  while (1) {
    asm("stop #$2000");
    t++;
    keys = io[4];
    hit = keys & ~before; before = keys;
    if (menu) {                               /* the road runs behind the menu */
      if (hit & 8) gpu = gpu ? gpu - 1 : 2;
      if (hit & 16) gpu = gpu < 2 ? gpu + 1 : 0;
      if (hit & 33) menu = 0;
      keys = 0;
    } else if (hit & 4) menu = 1;
    layer(1, 0, gpu > 0); layer(2, 0, gpu > 0);
    if (keys & 8) px -= 6;
    if (keys & 16) px += 6;
    if ((keys & 32) && speed < 14) speed++;
    else if (speed > 6 && (t & 7) == 0) speed--;
    distance += speed;
    if ((keys & 2) && !(last & 2)) { mono++; if (mono > 4) mono = 0; reg(0x12, mono ? (mono - 1) << 8 | 1 : 0); }
    last = keys;
    target = ((distance >> 10) % 3 - 1) * 24;
    if (bend < target) bend++;
    if (bend > target) bend--;
    px += bend * speed / 48;                   /* the curve pushes outwards */
    if (px < -260) px = -260;
    if (px > 260) px = 260;
    /* line scroll of the road: x of the bitmap shown at the left edge */
    side = 0;
    step = px * 3 >> 1;                        /* px / 170 a line, 8 bits of fraction */
    for (y = HORIZON; y < 360; y++) {
      d = y - HORIZON;
      curve[y] = 192 + (side >> 8) - (bend * bow[d] >> 7);
      side += step;
    }
    layer(1, 4, (distance >> 6) * bend / 24 + (t >> 2));
    layer(2, 4, t * bend / 16 + px / 4 + 400);
    copper();
    /* car, traffic, trees */
    sprite(0, 2, 272); sprite(0, 4, 296 + ((t >> 1) & (speed > 8)));
    sprite(0, 24, (keys & 8) ? -900 : (keys & 16) ? 900 : 0);
    sprite(0, 0, 1);
    for (i = 1; i < 4; i++) {
      z = 260 - ((distance / 3 + i * 97) % 248);
      place(i, z, (i - 2) * 130, 96, 48);
    }
    for (i = 4; i < 20; i++) {
      z = 260 - ((distance / 2 + i * 31) % 250);
      place(i, z, (i & 1) ? 420 + i * 6 : -420 - i * 6, 64, 96);
      if (!gpu) sprite(i, 0, 0);
    }
    for (i = 20; i < 28; i++) {
      sprite(i, 2, (i * 83 + t) % 640); sprite(i, 4, 64 + (i * 37) % 60); sprite(i, 24, t * (i - 16) * 60);
      sprite(i, 0, gpu > 1);
    }
    sprite(28, 0, gpu > 1);
    sprite(28, 2, (t * 2) % 800 - 80); sprite(28, 4, 300);
    if (cooldown) cooldown--;
    else if (oam[14] & 2) { hits++; cooldown = 40; speed = 3; }
    reg(0x10, 1);                              /* clear: the overlay is drawn again */
    palette_and_text("SUPERXT DREAM  LAYERS / SPRITES / COPPER", 12, 8, 0x0f, 2);
    palette_and_text("ARROWS: STEER, GAS    CTRL+1 2 3: CLOCK    M: MONO", 12, 24, 0x0c, 2);
    palette_and_text(cooldown ? "CRASH" : speed > 10 ? "FAST" : "CRUISE", 280, 40, cooldown ? 0x1f : 0x4f, 3);
    if (menu) {
      reg(0x20, 1); reg(0x10, 0x10);          /* a dark box on the overlay */
      reg(0x20, 192); reg(0x22, 80); reg(0x24, 256); reg(0x26, 128); reg(0x28, 5); reg(0x2a, 0); reg(0x10, 0x19);
      reg(0x20, 0); reg(0x10, 0x10);
      palette_and_text("ROAD", 272, 90, 0x3f, 4);
      palette_and_text(gpu == 0 ? "-  GPU LOW  +" : gpu == 1 ? "-  GPU MED  +" : "-  GPU HIGH +", 216, 136, 0x0f, 2);
      palette_and_text("SPACE: START    DOWN: MENU", 216, 160, 0x0c, 2);
      palette_and_text("ZBYSO AND GAABA 2027", 240, 184, 0x4f, 2);
    }
    reg(0x10, 6);
  }
  return 0;
}
