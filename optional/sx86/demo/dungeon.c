/* SuperXT DREAM: 2.5D on the card the "3dfx" way: COL.GRID casts the rays, a command list draws floor (SPAN), walls
 * (COLUMN with depth), billboards (SPRITE_SCALE) and the map on the overlay. Moves by the 60 Hz counter, so the speed is the
 * same in every clock mode. M68000-D, compiled by cc68k. GPL-3.0-only. */
#define RAY 0x60000
#define ANSWER 0x60010
#define MAP 0x60100
#define WALL 0x61000
#define FLOOR 0x62000
#define DOG 0x63000
#define LIST 0x68000
#define MAPLIST 0x6a000

short *io;
short *list;
int n;
int cosine[256];
int sine[256];
int px;
int py;
int angle;
int gpu;                                      /* the GPU setting: 0 flat floor, 1 textured, 2 also textured ceiling and dithered light */
int menu;

void reg(int r, int v) { io[r >> 1] = v; }
void w(int v) { list[n++] = v; }
void l(int v) { w(v >> 16); w(v); }
void command(int op, int count) { w(op); w(count); }
void texture(int at) { command(0x13, 7); l(at); w(0); w(6); w(6); w(0); w(0); }
void text(char *s, int x, int y, int c, int k) { command(5, 6); l((int)s); w(x); w(y); w(c); w(k); }
void fill(int x, int y, int wide, int high, int c) { command(0x19, 6); w(x); w(y); w(wide); w(high); w(c); w(0); }

char room[] =
  "################"
  "#......#.......#"
  "#.##.#.#.#####.#"
  "#.#....#.....#.#"
  "#.#.##...##..#.#"
  "#....#...#.....#"
  "###..##.##..##.#"
  "#.....#.....#..#"
  "#.###.#.###.#.##"
  "#.#...........##"
  "#...####.##....#"
  "################";

void setup(void) {
  int i, x, y, c, s;
  char *p;
  c = 65536; s = 0;
  for (i = 0; i < 256; i++) {                 /* a circle by small turns */
    cosine[i] = c >> 8; sine[i] = s >> 8;
    c -= (s >> 4) * 1608 >> 12;
    s += (c >> 4) * 1608 >> 12;
  }
  p = (char*)MAP;
  for (y = 0; y < 12; y++) for (x = 0; x < 16; x++) p[y * 16 + x] = room[y * 16 + x] == '#' ? 1 : 0;
  p = (char*)WALL;                            /* bricks */
  for (y = 0; y < 64; y++) for (x = 0; x < 64; x++) {
    i = (x + ((y >> 4) & 1) * 16) & 31;
    p[y * 64 + x] = (y & 15) < 2 || i < 2 ? 0xa5 : 0xf8 + ((x * 5 + y * 3) >> 3 & 5);
  }
  p = (char*)FLOOR;                           /* tiles */
  for (y = 0; y < 64; y++) for (x = 0; x < 64; x++) p[y * 64 + x] = ((x ^ y) & 32 ? 0xb9 : 0xbd) - ((x & 31) == 0 || (y & 31) == 0 ? 4 : 0);
  p = (char*)DOG;                             /* 64x64 */
  for (y = 0; y < 64; y++) for (x = 0; x < 64; x++) {
    c = 0;
    if (x > 12 && x < 52 && y > 30 && y < 46) c = 0xab;
    if (x > 40 && x < 58 && y > 16 && y < 34) c = 0xac;
    if (x > 52 && x < 56 && y > 21 && y < 25) c = 0x02;
    if (x > 6 && x < 13 && y > 20 && y < 34) c = 0xa9;
    if (((x > 14 && x < 20) || (x > 44 && x < 50)) && y >= 46) c = 0xa8;
    p[y * 64 + x] = c;
  }
}

void mapList(void) {
  int x, y;
  list = (short*)MAPLIST; n = 0;
  fill(520, 12, 112, 84, 0x02);
  for (y = 0; y < 12; y++) for (x = 0; x < 16; x++) if (room[y * 16 + x] == '#') fill(520 + x * 7, 12 + y * 7, 7, 7, 0x6a);
  text("SUPERXT DREAM  G3P V3 / 2.5D", 12, 10, 0x0f, 2);
  text("ARROWS: TURN AND WALK    CTRL+1 2 3: CLOCK", 12, 26, 0x0c, 2);
  command(0x2e, 0);
  list = (short*)LIST;
}

/* one picture as a command list */
void draw(int t) {
  short *ray, *answer;
  int i, k, dx, dy, ax, ay, depth, high, y, shade, dist, du, dv, u, v, ox, oy, side;
  int co, si;
  short *q;
  ray = (short*)RAY; answer = (short*)ANSWER;
  co = cosine[angle]; si = sine[angle];
  n = 0;
  command(0x16, 1); w(0);                     /* floor and sky without depth */
  fill(0, 0, 640, 180, 0x72);
  command(0x14, 3); w(0); w(255); w(gpu > 1);
  if (!gpu) fill(0, 180, 640, 180, 0xb6);
  texture(FLOOR);
  for (y = 184; y < 360 && gpu; y += 4) {
    dist = 180 * 256 / (y - 178);             /* in cells, 8.8; eye half a cell high */
    ax = co + si * 2 / 3; ay = si - co * 2 / 3;     /* the left ray */
    u = ((px + (ax * dist >> 8)) << 14);
    v = ((py + (ay * dist >> 8)) << 14);
    du = ((co - si * 2 / 3 - ax) * dist >> 8) * 64 / 640 << 8;
    dv = ((si + co * 2 / 3 - ay) * dist >> 8) * 64 / 640 << 8;
    shade = 300 - (dist >> 3);
    if (shade < 40) shade = 40;
    command(0x26, 14);
    w(y); w(0); w(640); l(u); l(v); l(du); l(dv); w(shade); w(0); w(4);
    if (gpu > 1) {                            /* the ceiling is the floor mirrored, darker */
      command(0x26, 14);
      w(356 - y); w(0); w(640); l(u); l(v); l(du); l(dv); w(shade * 2 / 3); w(0); w(4);
    }
  }
  command(0x16, 1); w(1);
  texture(WALL);
  for (i = 0; i < 160; i++) {
    k = (80 - i) * 171 / 80;                  /* the camera plane, 2/3 to each side */
    dx = co + (si * k >> 8);
    dy = si - (co * k >> 8);
    ray[0] = px; ray[1] = py; ray[2] = px + dx * 16; ray[3] = py + dy * 16;
    asm("lea $60000,a0");
    asm("lea $60100,a1");
    asm("move.l #$000c0010,d0");
    asm("col.grid");
    asm("move.w d0,$60010");
    asm("move.l d2,$60012");
    asm("move.w d3,$60016");
    if (!answer[0]) continue;
    depth = (((int)answer[1] << 16) | (answer[2] & 0xffff)) >> 4;    /* 16 cells for the whole way, 8.8 */
    if (depth < 24) depth = 24;
    side = answer[3] >> 8;
    high = 360 * 256 / depth;
    shade = 300 - (depth >> 3) - side * 45;
    if (shade < 48) shade = 48;
    k = (64 << 16) / high;                    /* a column straight into the list: 11 words, no calls */
    q = &list[n];
    q[0] = 0x27; q[1] = 11; q[2] = i * 4; q[3] = 180 - high / 2; q[4] = 180 + high / 2; q[5] = (answer[3] & 255) >> 2;
    q[6] = 0; q[7] = 0; q[8] = k >> 16; q[9] = k; q[10] = shade; q[11] = depth; q[12] = 4;
    n += 13;
  }
  /* two dogs: into the space of the camera, hidden by nearer walls */
  texture(DOG);
  for (i = 0; i < 2; i++) {
    ox = (i ? 13 * 256 + 128 : 5 * 256 + 128) - px;
    oy = (i ? 9 * 256 + 128 : 1 * 256 + 128) - py;
    depth = (ox * co + oy * si) >> 8;
    if (depth < 100) continue;
    k = (ox * si - oy * co) >> 8;             /* to the left of the view */
    high = 360 * 200 / depth;
    command(0x22, 10);
    w(320 - k * 480 / depth - high / 2); w(180 + 360 * 128 / depth - high + (t >> 3 & 1) * 2); w(depth); w(64); w(64); l(DOG); w(0); w(0); w(high * 4);
  }
  /* the map on the overlay: its still part is a list made once (the card draws it from memory), then the player */
  command(0x10, 1); w(1);
  command(0x2e, 0);
  reg(0x20, LIST >> 16); reg(0x22, LIST); reg(0x10, 7);
  reg(0x20, MAPLIST >> 16); reg(0x22, MAPLIST); reg(0x10, 7);
  n = 0;
  fill(518 + (px * 7 >> 8), 10 + (py * 7 >> 8), 5, 5, 0x1f);
  command(0x1a, 5); w(520 + (px * 7 >> 8)); w(12 + (py * 7 >> 8)); w(520 + (px * 7 >> 8) + (co * 12 >> 8)); w(12 + (py * 7 >> 8) + (si * 12 >> 8)); w(0x3f);
  if (menu) {                                 /* over the walking picture, on the overlay */
    fill(160, 96, 320, 168, 0x02);
    text("DUNGEON", 236, 110, 0x3f, 3);
    text(gpu == 0 ? "-  GPU LOW  +" : gpu == 1 ? "-  GPU MED  +" : "-  GPU HIGH +", 216, 160, 0x0f, 2);
    text("SPACE: START    DOWN: MENU", 216, 192, 0x0c, 2);
    text("ZBYSO AND GAABA 2027", 240, 232, 0x4f, 2);
  }
  command(0x2d, 0);
  command(0x2e, 0);
}

int main() {
  int t, last, now, steps, keys, i, nx, ny, idle, before, hit;
  char *m;
  io = (short*)0xf00000;
  list = (short*)LIST;
  setup();
  mapList();
  m = (char*)MAP;
  px = 1 * 256 + 128; py = 1 * 256 + 128; angle = 0; t = 0; idle = 0; gpu = 1; menu = 1; before = 0;
  last = io[3];
  while (1) {
    asm("stop #$2000");
    now = io[3];
    steps = (now - last) & 0xffff;
    last = now;
    if (steps > 8) steps = 8;
    keys = io[4];
    hit = keys & ~before; before = keys;
    if (menu) {                               /* the walk goes on by itself behind the menu */
      if (hit & 8) gpu = gpu ? gpu - 1 : 2;
      if (hit & 16) gpu = gpu < 2 ? gpu + 1 : 0;
      if (hit & 33) menu = 0;
      keys = 0; idle = 200;
    } else if (hit & 4) menu = 1;
    for (i = 0; i < steps; i++) {
      t++;
      if (menu) idle = 200; else if (keys & 56) idle = 0; else idle++;
      if (keys & 8) angle = (angle - 2) & 255;
      if (keys & 16) angle = (angle + 2) & 255;
      nx = px; ny = py;
      if (keys & 32) { nx += cosine[angle] >> 4; ny += sine[angle] >> 4; }
      if (idle > 120) {                        /* nobody plays: walk and turn at walls */
        nx += cosine[angle] >> 5; ny += sine[angle] >> 5;
        if (m[((ny + (sine[angle] >> 1)) >> 8) * 16 + ((nx + (cosine[angle] >> 1)) >> 8)]) { angle = (angle + 2) & 255; nx = px; ny = py; }
      }
      if (!m[(py >> 8) * 16 + ((nx + (nx > px ? 40 : -40)) >> 8)]) px = nx;
      if (!m[((ny + (ny > py ? 40 : -40)) >> 8) * 16 + (px >> 8)]) py = ny;
    }
    reg(0x10, 1);
    draw(t);
    reg(0x20, LIST >> 16); reg(0x22, LIST);
    reg(0x10, 7);
  }
  return 0;
}
