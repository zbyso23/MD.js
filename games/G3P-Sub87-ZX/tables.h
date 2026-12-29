#define VIEWW 128
#define PANEL_H 8
#define PANEL_Y 88
#define PANEL_B 0
#define RSTRIDE 72
#define ROWS 88
#define RSTEP 2
#define ROWS8 4
#define TILEM 15
#define TILEW 8
#define TILEX 1
#define PLATEM 15
#define PLATEW 4
#define PLATEX 0
#define ROWS_NOW 30
#define A_SHEET 1
#define A_MODEL 2
#define A_POSE 3
#define A_RING 4
#define A_FONT 5
#define A_LOGO 7
#define A_TOWN 8
#define TOWN_H 28
#define TOWN_W 128
#define TOWN_Y 53
#define M_TITLE 0
#define M_MISSION 1
#define M_BOSS 6
#define M_FANFARE 7
#define M_VICTORY 8
#define P_LEFT0 P_LEFT
#define C_FIRE 10
#define C_LIGHT 15
#define C_METAL 7
#define C_GOLD 14
#define C_BEAM 13
#define C_DARK 0
#define P_TURN 0
#define P_LEFT 16
#define P_DART 32
#define P_DRONE 36
#define P_MANTA 40
#define P_CRAB 44
#define P_SUB 46
#define P_RIVAL 51
#define P_BIG 54
#define P_SHIP 57
#define P_BLADE 59
#define P_FISH 63
#define P_CHIN 65
#define P_LOOP 67
#define P_SPIN 83
#define P_RING0 91
#define P_RING1 115
#define P_RING2 139
#define S_ORB1 0
#define S_ORB3 1
#define S_ORB4 2
#define S_HOT1 3
#define S_HOT3 4
#define S_CORE_SHUT 5
#define S_CORE_OPEN 6
#define S_CORE_HURT 7
#define S_MINE0 8
#define S_MINE1 9
#define S_JELLY0 10
#define S_JELLY1 11
#define S_JELLY2 12
#define S_CAPSULE 13
#define S_BULLET0 14
#define S_BULLET1 15
#define S_BOMB 16
#define S_PULSE 17
#define S_PULSE2 18
#define S_SPREAD 19
#define S_ROCKET0 20
#define S_GLOW0 21
#define S_GLOW1 22
#define S_CHARGE0 23
#define S_BOOM0 24
#define S_BOOM1 25
#define S_BOOM2 26
#define S_BOOM3 27
#define S_BOOM4 28
#define S_SPARK0 29
#define S_SPARK1 30
#define S_BUBBLE1 31
#define S_GATE_BACK 32
#define S_GATE_FRONT 33
#define S_HELPER 34
#define S_WEED0 35
#define S_CORAL 36
#define S_BARREL 37
#define S_ANCHOR 38
#define S_SCALE1 39
#define S_SCALE3 40
#define M_SUB 0
#define M_DART 1
#define M_DRONE 2
#define M_MANTA 3
#define M_CRAB 4
#define M_TURRET 5
#define M_BARREL 6
#define M_MAST 7
#define M_HEAD 8
#define M_HULL 9
#define M_NACELLE 10
#define M_BLADES 11
#define M_DOOR 12
#define M_SKULL 13
#define M_JAW 14
#define M_PIPE 15
#define M_FISH 16
#define M_CHIN 17
#define M_ARC 18
#define CY(y) ((y)>>1)
#define CH(h) (((h)+1)>>1)
#define BANDS
static u8 rk[4],high_;
#define ROCK(t) (rk[((t)&1)|((t)>>3&2)])
#define LOW_ (rk[3])
#define HIGH_ (high_)
#define SECOND_ (high_)
extern const u8 rock_ink[],edge_ink[],bands_[];
extern const u8 *const ceils[];
extern const u8 *const floors[];
extern const u8 *const boxes[];
extern const u8 *const events[];
extern const u8 *const speeds[];
extern const u8 *const streams_[];
extern const char *const mission_names[];
extern const u16 ends[];
extern const s8 sine[];
extern const u8 arc[];
extern const u8 smooth[];
extern const s8 rough[];
extern const u8 decor[];
extern const u8 sprite_lift[];
extern const u8 tile[];
extern const u8 plate[];
extern const u8 shot_sprite[];
extern const u8 spx[];
extern const u8 spy[];
extern const u8 spw[];
extern const u8 sph[];
extern const u8 mol[];
extern const u8 moh[];
extern const u8 mnl[];
extern const u8 mnh[];
extern const u8 rock_ink[];
extern const u8 edge_ink[];
extern const u8 bands_[];
#define rock_set() {u8 k=rock_ink[mission];high_=edge_ink[mission];rk[0]=0;rk[1]=k;rk[2]=k<<4;rk[3]=k*17;}
