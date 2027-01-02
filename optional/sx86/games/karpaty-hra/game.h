/* KARPATY 1476: the rules, without any hardware, for every machine: maps, walking, doors, the dead man, the sword, talking, the pack.
 * A cell is 2 m, places are 8.8 cells, angles 1024 a turn, time 60 ticks a second. The machine gives: u8, s16, s32, u16,
 * mul(s16,s16), divs(s32,s16), SIN(a) of 8.8 and sound(n). GPL-3.0-only. */
enum{K_FIRE=1,K_BLOCK=2,K_DOWN=4,K_LEFT=8,K_RIGHT=16,K_UP=32,K_FWD=64,K_LOOKDN=128,K_SL=0x100,K_SR=0x200,K_BACK_=0x400,K_USE=0x800,K_PACK=0x1000,K_CANCEL=0x2000,K_RUN=0x4000,K_LOOKUP=0x8000};
enum{C_FLOOR,C_STONE,C_FRESCO,C_NICHE,C_TIMBER,C_WINDOW,C_DOOR,C_FOREST,C_ARCH};
enum{SURFACE,CRYPT,VAULT,MILL,CEMETERY};
#define OUTDOOR (G.place==SURFACE||G.place==MILL||G.place==CEMETERY)
enum{M_LANG,M_MENU,M_HELP,M_PLAY,M_TALK,M_BAG,M_DEAD,M_END};
enum{S_SWING,S_HIT,S_HURT,S_BLOCK,S_DOOR,S_STEP,S_BELL,S_CLICK};
enum{FOE_IDLE,FOE_CHASE,FOE_WINDUP,FOE_STRIKE,FOE_REST,FOE_DEAD,FOE_BACK,FOE_SIDE,FOE_DIVE,FOE_DRINK};
#define MW 20
#define MH 18
static void sound(u8 n);
/* # stone, F fresco, N niches of bones, T timber, W lit window, D door, R forest, A archway (the way between the two places),
 * S the fresco with a keyhole that gives way */
static const char *const MAPS[5][MH]={{
 "RRRRRRRRRRRRRRRRRRRR",
 "RR.....R###A###..RRR",
 "R......R#......#..RR",
 "R.......#.......#.RR",
 "R.................RR",
 "R..TWTW............R",
 "R..T..T............R",
 "R..T..W.....TWTTW..R",
 "R..TT.T.....T...T..R",
 "R...........T...T..M",
 "R...........TW.TT..R",
 "A..................R",
 "RR................RR",
 "RR....R..........RRR",
 "RRR..............RRR",
 "RRRR....R.......RRRR",
 "RRRRRR.......RRRRRRR",
 "RRRRRRRRRGRRRRRRRRRR"},{
 "####################",
 "########FNFNF#######",
 "########.....#######",
 "########.....#######",
 "####NNN#.....#NN...#",
 "####...........S...#",
 "####N..#.....#.N...#",
 "####NNN#.....#NNN###",
 "########.....#######",
 "#########.#F########",
 "#########D##########",
 "#######.....########",
 "#######.....########",
 "#######.....########",
 "#########.##########",
 "#########A##########",
 "####################",
 "####################"},{
 /* the small vault under the west edge of the village */
 "####################",
 "####################",
 "####################",
 "####################",
 "####################",
 "########N###########",
 "#####.......########",
 "#####.......########",
 "#####..........A####",
 "#####.......########",
 "#####.......########",
 "########N###########",
 "####################",
 "####################",
 "####################",
 "####################",
 "####################",
 "####################"},{
 "RRRRRRRRRRRRRRRRRRRR",
 "RRRRR..........RRRRR",
 "RRR......TWTTWT..RRR",
 "RR.......T.....T..RR",
 "R........T.....T...R",
 "R........TTWTTTT...R",
 "R..................R",
 "R..................R",
 "~~~~~~~~~==~~~~~~~~R",
 "~~~~~~~~~==~~~~~~~~R",
 "~~~~~~~~~==~~~~~~~~R",
 "R..................R",
 "R..................R",
 "M..................R",
 "RR................RR",
 "RRR..............RRR",
 "RRRRR..........RRRRR",
 "RRRRRRRRRRRRRRRRRRRR"},{
 /* the cemetery: the wooden church, the graves inside the wall, the gate to the south */
 "RRRRRRRRRRRRRRRRRRRR",
 "R##################R",
 "R#................#R",
 "R#.TWTWT..........#R",
 "R#.T...T..........#R",
 "R#.TW.WT..........#R",
 "R#................#R",
 "R#................#R",
 "R#................#R",
 "R#................#R",
 "R#................#R",
 "R#................#R",
 "R#................#R",
 "R#######....#######R",
 "RR................RR",
 "RR................RR",
 "RRR..............RRR",
 "RRRRRRRRRGRRRRRRRRRR"}};
/* things that stand in the way and are drawn as pictures: kind, cell.x8, cell.y8, height in cells 8.8 */
enum{O_TREE,O_WELL,O_FIRE,O_TOMB,O_TORCH,O_PRIEST,O_PILLAR,O_CHEST,O_BUSH,O_ROCK,O_WHEEL,O_PEEK,O_CROSS,O_CARVED,O_STAR,O_GATE,O_LIME,O_RAVEN,O_PIT,O_FOLK};   /* O_FOLK+n: the n-th of the people after the priest */
/* who walks in the crypt: the skeleton first, behind the secret wall the restless dead */
enum{K_SKELETON,K_RISEN,K_WISP,K_UTOPENEC,K_VODNIK,K_STRIGA};
#define FOE_HERE (!OUTDOOR||(G.place==MILL&&G.mill)||(G.place==CEMETERY&&G.ceme>=2))
/* the foe of a place: the one in the vault waits aside while the crypt's one is current, and the other way round */
struct foe_{u8 foe,kind;s16 fx,fy,fhp,ft,fhurt,fanim;};
struct thing{u8 place,kind;s16 x,y,high,wide;};
#define AT(x) ((s16)((x)*256))
static const struct thing THINGS[]={
 {CEMETERY,O_GATE,AT(8.45),AT(14.15),AT(1.15),0},{CEMETERY,O_GATE,AT(11.55),AT(14.15),AT(1.15),0},{CEMETERY,O_CROSS,AT(4),AT(11.5),AT(0.9),60},{CEMETERY,O_CROSS,AT(6),AT(10.5),AT(0.9),60},{CEMETERY,O_CROSS,AT(7.5),AT(12),AT(0.9),60},{CEMETERY,O_CROSS,AT(14),AT(11),AT(0.9),60},{CEMETERY,O_CROSS,AT(15.5),AT(9.5),AT(0.9),60},{CEMETERY,O_CROSS,AT(13),AT(9),AT(0.9),60},{CEMETERY,O_CROSS,AT(16),AT(12),AT(0.9),60},{CEMETERY,O_CROSS,AT(5),AT(8.5),AT(0.9),60},{CEMETERY,O_CROSS,AT(15),AT(3.5),AT(0.9),60},{CEMETERY,O_CROSS,AT(13),AT(3),AT(0.9),60},{CEMETERY,O_CROSS,AT(4),AT(7),AT(0.9),60},{CEMETERY,O_CROSS,AT(16.5),AT(6),AT(0.9),60},{CEMETERY,O_CROSS,AT(9),AT(3),AT(0.9),60},{CEMETERY,O_CROSS,AT(11),AT(2.6),AT(0.9),60},{CEMETERY,O_CARVED,AT(5),AT(12),AT(0.75),60},{CEMETERY,O_CARVED,AT(8),AT(9),AT(0.75),60},{CEMETERY,O_CARVED,AT(12.5),AT(11.5),AT(0.75),60},{CEMETERY,O_CARVED,AT(16),AT(8),AT(0.75),60},{CEMETERY,O_CARVED,AT(6.5),AT(7),AT(0.75),60},{CEMETERY,O_CARVED,AT(11),AT(4),AT(0.75),60},{CEMETERY,O_CARVED,AT(14.5),AT(7.5),AT(0.75),60},{CEMETERY,O_STAR,AT(12.5),AT(5.4),AT(1.0),70},{CEMETERY,O_LIME,AT(15.2),AT(5.2),AT(3.0),90},{CEMETERY,O_RAVEN,AT(11.55),AT(14.2),AT(0.55),0},{CEMETERY,O_PIT,AT(12.5),AT(6.5),AT(0.01),0},
 {SURFACE,O_WELL,AT(9.5),AT(9.5),AT(1.15),100},{SURFACE,O_TREE,AT(5.5),AT(11.5),AT(2.4),50},{SURFACE,O_TREE,AT(15.5),AT(5),AT(2.8),50},{SURFACE,O_TREE,AT(3.5),AT(4),AT(2.1),50},
 {SURFACE,O_TREE,AT(11),AT(14.5),AT(2.6),50},{SURFACE,O_TREE,AT(16.5),AT(12.5),AT(2.3),50},{SURFACE,O_TREE,AT(2.5),AT(10),AT(2.5),50},{SURFACE,O_FIRE,AT(10.3),AT(3.5),AT(.55),40},{SURFACE,O_FIRE,AT(12.7),AT(3.5),AT(.55),40},
 {MILL,O_PEEK,AT(15.3),AT(8.5),AT(.5),0},{MILL,O_FOLK+3,AT(12.5),AT(6.4),AT(1.05),70},{MILL,O_TREE,AT(3.5),AT(12),AT(2.6),50},{MILL,O_TREE,AT(16.5),AT(12.5),AT(2.3),50},{MILL,O_TREE,AT(3),AT(4.5),AT(2.4),50},{MILL,O_TREE,AT(6.5),AT(3),AT(2.2),50},
 {MILL,O_BUSH,AT(1.6),AT(11.3),AT(1.2),0},{MILL,O_BUSH,AT(5.6),AT(11.3),AT(1.1),0},{MILL,O_BUSH,AT(12.4),AT(11.3),AT(1.2),0},{MILL,O_BUSH,AT(6.4),AT(7.7),AT(1.1),0},{MILL,O_BUSH,AT(17.8),AT(7.7),AT(1.2),0},
 {MILL,O_ROCK,AT(7),AT(12.4),AT(.8),90},{MILL,O_ROCK,AT(13.6),AT(13),AT(.7),80},{MILL,O_ROCK,AT(5),AT(6.6),AT(.9),90},{MILL,O_WHEEL,AT(16.9),AT(6.6),0,200},{MILL,O_TORCH,AT(12),AT(5.9),AT(.01),0},
 {SURFACE,O_PRIEST,AT(10.5),AT(12.2),AT(.9),70},
 {SURFACE,O_FOLK+1,AT(2.5),AT(8.5),AT(1.05),70},{SURFACE,O_FOLK+2,AT(8.5),AT(8.5),AT(1.05),70},{SURFACE,O_FOLK+4,AT(3.5),AT(13.5),AT(1.05),70},
 {SURFACE,O_FOLK+5,AT(16.5),AT(4.5),AT(1.05),70},{SURFACE,O_FOLK+6,AT(12.5),AT(11.5),AT(1.05),70},{SURFACE,O_FOLK+7,AT(10.5),AT(5.5),AT(1.05),70},
 {SURFACE,O_FOLK+9,AT(10.8),AT(9.5),AT(1.05),70},{SURFACE,O_FOLK+10,AT(6.5),AT(12.5),AT(1.05),70},{SURFACE,O_FOLK+11,AT(6.5),AT(14.5),AT(1.05),70},
 {SURFACE,O_FOLK+8,0,0,AT(1.05),70},{SURFACE,O_FOLK+12,0,0,AT(1.35),120},   /* the caravan: where CARAVAN says */
 {CRYPT,O_PILLAR,AT(9.1),AT(4.5),384,96},{CRYPT,O_PILLAR,AT(11.9),AT(4.5),384,96},{CRYPT,O_PILLAR,AT(9.1),AT(6.4),384,96},{CRYPT,O_PILLAR,AT(11.9),AT(6.4),384,96},
 {CRYPT,O_TOMB,AT(11.6),AT(3.4),AT(.65),110},{CRYPT,O_TOMB,AT(8.9),AT(7.4),AT(.65),110},{CRYPT,O_FIRE,AT(8.4),AT(2.4),AT(.55),40},{CRYPT,O_TORCH,AT(18.6),AT(6.4),AT(.4),0},{CRYPT,O_CHEST,AT(18.4),AT(4.6),AT(.3),80},{CRYPT,O_TORCH,AT(11.3),AT(8.3),AT(.4),0},{CRYPT,O_FIRE,AT(11.5),AT(13.5),AT(.55),40},
 {SURFACE,O_TORCH,AT(1.3),AT(10.6),AT(.4),0},{VAULT,O_CHEST,AT(5.7),AT(8.5),AT(.3),80},{VAULT,O_TORCH,AT(5.5),AT(6.5),AT(.4),0},{VAULT,O_TORCH,AT(5.5),AT(10.5),AT(.4),0},{VAULT,O_TORCH,AT(11.6),AT(6.5),AT(.4),0}};
#define THINGS_N ((s16)(sizeof THINGS/sizeof *THINGS))
/* the caravan halts at one of four edges of the village: west, south, east, north-east; the merchant, then his cart */
static const s16 CARAVAN[4][4]={{AT(2.4),AT(4.5),AT(1.7),AT(5.6)},{AT(11.8),AT(15.5),AT(10.4),AT(16.4)},{AT(17.4),AT(11.5),AT(18.2),AT(10.4)},{AT(17.4),AT(3.8),AT(17.5),AT(2.5)}};
static struct{
 u8 mode,lang,gpu,choice,place,door_open;
 s16 x,y,a,look,bob;
 s16 hp,sta,res,coins,walked;
 u8 sword,shield,torch,ring,key,bow,loose,arrows;
 s16 charge,swing,swing_kind,cool,flash,shake;
 u8 foe;s16 fx,fy,fhp,ft,fhurt,fanim;u8 looted;
 s16 msg,msg_t,fade,bell_t;u8 asked,blessed,started;
 s16 bag_at,bread,apple,water,band,salve;
 u16 seed;u32 t;
 u8 kind,secret;s16 rx,ry;   /* who the foe is now, the wall, where the skeleton's bones stayed */
 u8 has_axe,axe,car,mill,ice,frozen,magic;struct foe_ keep2;struct foe_ keep;
 u8 heavy,combo,hits,cup,sips,dived,side,ceme;struct foe_ keep3;   /* the cunning of the ones who matter, and the vodnik's cup of souls */
}G;
static u8 grid[MW*MH];
static u8 no_disk;   /* set by the machine when the data of the further places cannot be read */
static s16 rnd(s16 n){G.seed=G.seed*25173u+13849u;return (s16)(((u32)(G.seed>>4)*(u16)n)>>12);}
static void say(s16 m){G.msg=m;G.msg_t=200;}
static u16 iroot(u32 v){u32 r=0,b=1UL<<28;while(b>v)b>>=2;while(b){u32 t=r+b;r>>=1;if(v>=t){v-=t;r+=b;}b>>=2;}return r;}
static s16 dist_(s16 x,s16 y){s16 dx=x-G.x,dy=y-G.y;return iroot(mul(dx,dx)+mul(dy,dy));}
/* how far ahead and to the right a place is */
static void seen(s16 x,s16 y,s16 *ahead,s16 *right){s16 dx=x-G.x,dy=y-G.y,c=SIN(G.a+256),s=SIN(G.a);*ahead=(mul(dx,c)+mul(dy,s))>>8;*right=(mul(dy,c)-mul(dx,s))>>8;}
static void thing_at(const struct thing *t,s16 *x,s16 *y){*x=t->x;*y=t->y;if(t->place==SURFACE&&(t->kind==O_FOLK+8||t->kind==O_FOLK+12)){const s16 *c=CARAVAN[G.car]+(t->kind==O_FOLK+12?2:0);*x=c[0];*y=c[1];}}
static void load_grid(void){s16 x,y;for(y=0;y<MH;y++)for(x=0;x<MW;x++){char c=MAPS[G.place][y][x];grid[y*MW+x]=c=='#'?C_STONE:c=='F'?C_FRESCO:c=='N'?C_NICHE:c=='T'?C_TIMBER:c=='W'?C_WINDOW:c=='D'?(G.door_open?C_FLOOR:C_DOOR):c=='R'?C_FOREST:(c=='A'||c=='M'||c=='G')?C_ARCH:c=='S'?(G.secret?C_FLOOR:C_FRESCO):C_FLOOR;}}
static u8 solid(s16 x,s16 y){return grid[(y>>8)*MW+(x>>8)];}
#define RADIUS 36
static u8 wet(s16 x,s16 y){return MAPS[G.place][y>>8][x>>8]=='~';}
static u8 bumps(s16 x,s16 y,s16 r){return solid(x-r,y-r)||solid(x+r,y-r)||solid(x-r,y+r)||solid(x+r,y+r);}
static u8 on_thing(s16 x,s16 y){s16 i;for(i=0;i<THINGS_N;i++){const struct thing *t=THINGS+i;s16 dx,dy,r;if(t->place!=G.place||!t->wide)continue;r=t->wide/2+RADIUS;thing_at(t,&dx,&dy);dx=x-dx;dy=y-dy;if(dx>-r&&dx<r&&dy>-r&&dy<r)return 1;}
 if(FOE_HERE&&G.foe!=FOE_DEAD&&G.foe!=FOE_DIVE){s16 dx=x-G.fx,dy=y-G.fy;if(dx>-70&&dx<70&&dy>-70&&dy<70)return 1;}return 0;}
/* one axis at a time: a wall taken at a slant is slid along; one may always walk away from what one stands in */
static u8 drowns(s16 x,s16 y){return !G.frozen&&(wet(x-RADIUS,y-RADIUS)||wet(x+RADIUS,y-RADIUS)||wet(x-RADIUS,y+RADIUS)||wet(x+RADIUS,y+RADIUS));}
static void walk(s16 dx,s16 dy){u8 in=on_thing(G.x,G.y);if(dx&&!drowns(G.x+dx,G.y)&&!bumps(G.x+dx,G.y,RADIUS)&&(in||!on_thing(G.x+dx,G.y)))G.x+=dx;if(dy&&!drowns(G.x,G.y+dy)&&!bumps(G.x,G.y+dy,RADIUS)&&(in||!on_thing(G.x,G.y+dy)))G.y+=dy;}
static void swap_foe(struct foe_ *k){struct foe_ t;t.foe=G.foe;t.kind=G.kind;t.fx=G.fx;t.fy=G.fy;t.fhp=G.fhp;t.ft=G.ft;t.fhurt=G.fhurt;t.fanim=G.fanim;
 G.foe=k->foe;G.kind=k->kind;G.fx=k->fx;G.fy=k->fy;G.fhp=k->fhp;G.ft=k->ft;G.fhurt=k->fhurt;G.fanim=k->fanim;k->foe=t.foe;k->kind=t.kind;k->fx=t.fx;k->fy=t.fy;k->fhp=t.fhp;k->ft=t.ft;k->fhurt=t.fhurt;k->fanim=t.fanim;}
static void go_to(u8 place){u8 was=G.place;if(was==VAULT||place==VAULT)swap_foe(&G.keep);G.place=place;load_grid();
 if(place==CRYPT){G.x=AT(9.5);G.y=AT(14.5);G.a=768;say(T_M_DOWN);}else if(place==VAULT){G.x=AT(14.4);G.y=AT(8.5);G.a=512;say(T_M_VAULT);}
 else{if(was==VAULT){G.x=AT(1.6);G.y=AT(11.5);G.a=0;}else{G.x=AT(11.5);G.y=AT(2.6);G.a=256;}say(T_M_UP);}G.fade=40;sound(S_DOOR);}
static void go_mill(u8 there){if(there&&no_disk){say(T_M_NODISK);return;}swap_foe(&G.keep2);G.place=there?MILL:SURFACE;load_grid();if(there){G.x=AT(1.7);G.y=AT(13.5);G.a=0;say(T_M_MILL);}else{G.x=AT(17.6);G.y=AT(9.5);G.a=256;say(T_M_UP);}G.fade=40;sound(S_DOOR);}
static void go_cem(u8 there){if(there&&no_disk){say(T_M_NODISK);return;}swap_foe(&G.keep3);G.place=there?CEMETERY:SURFACE;load_grid();if(there){G.x=AT(9.9);G.y=AT(16.2);G.a=768;say(T_M_CEM);}else{G.x=AT(9.5);G.y=AT(15.8);G.a=768;say(T_M_UP);}G.fade=40;sound(S_DOOR);}
static void new_game(void){
 u8 l=G.lang,g=G.gpu;u16 s=G.seed;u8 *p=(u8*)&G;s16 i;for(i=0;i<(s16)sizeof G;i++)p[i]=0;G.lang=l;G.gpu=g;G.seed=s|1;
 G.mode=M_PLAY;G.started=1;G.place=SURFACE;G.x=AT(9.6);G.y=AT(14.4);G.a=768;G.hp=105;G.sta=120;G.res=65;G.coins=12;G.sword=G.shield=G.torch=1;G.arrows=12;G.bread=G.apple=G.band=G.salve=G.water=1;
 G.foe=FOE_IDLE;G.fx=AT(10.5);G.fy=AT(3.5);G.fhp=38;G.bell_t=900;G.car=rnd(4);G.keep.foe=FOE_IDLE;G.keep.kind=K_WISP;G.keep.fx=AT(7.5);G.keep.fy=AT(8.5);G.keep.fhp=30;G.keep2.foe=G.keep3.foe=FOE_DEAD;load_grid();say(T_INTRO);
}
static s16 foe_life(void){return G.kind==K_UTOPENEC?70:G.kind==K_VODNIK?110:G.kind==K_STRIGA?130:G.kind==K_WISP?30:G.kind==K_RISEN?60:38;}
static void die(void){G.foe=FOE_DEAD;G.ft=0;if(G.kind==K_STRIGA){G.ceme=3;say(T_M_SGONE);sound(S_BELL);}else if(G.kind==K_VODNIK){G.mill=3;say(T_M_VGONE);sound(S_BELL);}else say(G.kind==K_WISP?T_M_GONE:G.kind==K_UTOPENEC?T_M_DROWNED:T_M_DEAD);}
/* the next one of the mill rises where it belongs */
static void rise(u8 kind,s16 x,s16 y){G.kind=kind;G.foe=FOE_IDLE;G.fx=x;G.fy=y;G.fhp=foe_life();G.fhurt=G.ft=0;G.heavy=G.combo=G.hits=G.dived=0;G.cup=kind==K_VODNIK;G.sips=2;}
/* ---- what is in front: 1 priest, 2 door, 3 way down or up, 4 remains */
static u8 focus(void){
 s16 a,r,i;u8 c;
 for(i=0;i<THINGS_N;i++)if(THINGS[i].kind==O_PRIEST&&THINGS[i].place==G.place){seen(THINGS[i].x,THINGS[i].y,&a,&r);if(a>0&&a<300&&r>-110&&r<110)return 1;}
 for(i=0;i<THINGS_N;i++)if(THINGS[i].kind>O_FOLK&&THINGS[i].kind<O_FOLK+12&&THINGS[i].place==G.place&&!(G.place==MILL&&G.mill)){s16 x,y;thing_at(THINGS+i,&x,&y);seen(x,y,&a,&r);if(a>0&&a<300&&r>-110&&r<110)return 10+THINGS[i].kind-O_FOLK;}
 if(G.place==CEMETERY){if(G.ceme==0){seen(AT(11.55),AT(14.2),&a,&r);if(a>0&&a<480&&r>-170&&r<170)return 30;}
  if(G.ceme==1){seen(AT(12.5),AT(6.3),&a,&r);if(a>0&&a<480&&r>-200&&r<200)return 31;}}
 if(G.place==CRYPT&&G.foe==FOE_DEAD&&!G.looted){seen(G.fx,G.fy,&a,&r);if(a>0&&a<850&&r>-200&&r<200)return 4;}
 if(G.place==CRYPT&&G.secret){seen(AT(18.4),AT(4.6),&a,&r);if(a>0&&a<420&&r>-150&&r<150)return 6;}
 if(G.place==VAULT&&!G.has_axe){seen(AT(5.7),AT(8.5),&a,&r);if(a>0&&a<420&&r>-150&&r<150)return 7;}
 for(i=96;i<=256;i+=80){s16 x=G.x+((mul(SIN(G.a+256),i))>>8),y=G.y+((mul(SIN(G.a),i))>>8);c=MAPS[G.place][y>>8][x>>8];if(c=='D')return 2;if(c=='A')return 3;if(c=='M')return 8;if(c=='G')return 9;if(c=='S'&&!G.secret)return 5;if(solid(x,y))break;}
 return 0;
}
static void use(void){
 u8 f=focus();
 if(f==13&&G.place==MILL&&!G.mill){G.mill=1;G.ice=G.sword=1;G.axe=G.bow=0;rise(K_UTOPENEC,AT(8),AT(9.5));G.fade=80;say(T_M_BLADE);sound(S_BELL);return;}
 if(f==30){G.ceme=1;say(T_M_RAVEN);sound(S_BELL);return;}
 if(f==31){G.ceme=2;G.magic=G.sword=1;G.ice=G.axe=G.bow=0;rise(K_STRIGA,AT(9.5),AT(8.5));G.fade=90;say(T_M_GRAVE);sound(S_BELL);return;}
 if(f>10){say(f==20?T_D1+G.car:T_F1+f-11);sound(S_CLICK);return;}
 switch(f){
 case 1:G.mode=M_TALK;G.choice=0;G.asked=0;sound(S_CLICK);break;
 case 2:if(G.door_open&&(G.y>>8)==10&&(G.x>>8)==9)return;G.door_open^=1;load_grid();sound(S_DOOR);break;
 case 3:go_to(G.place!=SURFACE?SURFACE:G.x<AT(4)?VAULT:CRYPT);break;
 case 8:go_mill(G.place!=MILL);break;
 case 9:go_cem(G.place!=CEMETERY);break;
 case 7:if(G.foe!=FOE_DEAD){say(T_M_WGUARD);break;}G.has_axe=G.axe=G.sword=1;G.bow=0;say(T_M_AXE);sound(S_BELL);break;
 case 4:G.looted=1;G.coins+=7;G.key=1;say(T_M_LOOT);sound(S_CLICK);break;
 case 5:if(!G.key){say(T_M_KEYHOLE);sound(S_CLICK);break;}
  /* the wall opens: what waited behind it becomes the foe, the skeleton's bones stay where they fell */
  G.secret=1;load_grid();say(T_M_SECRET);sound(S_DOOR);G.rx=G.fx;G.ry=G.fy;G.kind=K_RISEN;G.foe=FOE_IDLE;G.fx=AT(17.5);G.fy=AT(5.5);G.fhp=foe_life();G.fhurt=G.ft=0;G.heavy=G.combo=G.hits=G.dived=G.cup=0;break;
 case 6:if(G.foe!=FOE_DEAD){say(T_M_GUARD);break;}G.mode=M_END;sound(S_BELL);break;
 }
}
/* ---- the fight */
/* the ones who matter (the restless dead, the drowned man, the vodnik) do not just walk up and hit */
#define CUNNING (G.kind==K_RISEN||G.kind>=K_UTOPENEC)
static void struck(u8 strong);
static void then(u8 state){G.foe=state;G.ft=0;}
/* the dead man falls away from the hero as far as the wall lets him, so that the remains are in sight */
static void fall_back(void){s16 i,sx=(SIN(G.a+256))>>5,sy=(SIN(G.a))>>5;for(i=0;i<80&&dist_(G.fx,G.fy)<700;i++){if(bumps(G.fx+sx,G.fy+sy,56))break;G.fx+=sx;G.fy+=sy;}}
static void strike(u8 strong){
 u8 axe=G.axe;s16 a,r,d,cost=axe?(strong?20:12):strong?14:8;if(G.cool||!G.sword)return;if(G.sta<cost){say(T_M_TIRED);cost=G.sta;strong=0;}
 G.sta-=cost;G.swing=1;G.swing_kind=strong?2:!G.swing_kind?1:G.swing_kind==1?0:1;G.cool=axe?(strong?62:42):strong?44:28;sound(S_SWING);
 if(G.place==MILL&&G.ice&&!G.frozen&&G.mill==2){for(d=128;d<=512;d+=128){s16 x=G.x+((mul(SIN(G.a+256),d))>>8),y=G.y+((mul(SIN(G.a),d))>>8);if(wet(x,y)){G.frozen=1;G.fade=50;say(T_M_FREEZE);sound(S_BELL);return;}}}
 if(!FOE_HERE||G.foe==FOE_DEAD||G.foe==FOE_DIVE)return;seen(G.fx,G.fy,&a,&r);if(a<=0||a>(axe?300:260)||r>a*3/4+50||r<-(a*3/4+50))return;
 d=(axe?11+rnd(9):6+rnd(7))+2+2;if(strong)d+=d>>1;if(!axe&&((G.ice&&(G.kind==K_VODNIK||G.kind==K_UTOPENEC))||(G.magic&&G.kind==K_STRIGA)))d+=d>>1;if(cost<8)d>>=1;G.fhp-=d;G.fhurt=14;say(G.kind==K_WISP?T_M_HITW:G.kind==K_UTOPENEC||G.kind==K_VODNIK?T_M_FROSTHIT:T_M_HIT);sound(S_HIT);
 if(strong&&G.foe==FOE_WINDUP){G.foe=FOE_REST;G.ft=30;}
 if(G.fhp<=0){die();fall_back();}else struck(strong);
}
static u8 sees_foe(void);
/* what a wound does to him */
static void struck(u8 strong){
 if(!CUNNING||G.fhp<=0)return;
 if(G.foe==FOE_DRINK){if(strong){G.cup=0;then(FOE_REST);G.ft=-70;say(T_M_SPILL);sound(S_BELL);}else{then(FOE_BACK);say(T_M_SIP);}return;}
 G.combo++;G.hits++;
 if((G.kind==K_UTOPENEC&&G.hits>=3)||(G.kind==K_VODNIK&&!G.dived&&G.fhp<foe_life()*2/5)){G.hits=0;G.dived=1;then(FOE_DIVE);say(T_M_SINK);sound(S_DOOR);return;}
 /* the striga has three candles: as each third of her life goes, one goes out and she with it */
 if(G.kind==K_STRIGA&&G.dived<2&&G.fhp<foe_life()*(2-G.dived)/3){G.dived++;then(FOE_DIVE);say(T_M_CANDLE);sound(S_DOOR);return;}
 if(G.foe!=FOE_REST&&G.combo>=2){G.combo=0;then(FOE_BACK);}
}
/* the dead man goes round what is built of stone */
static u8 stone_at(s16 x,s16 y){s16 i;for(i=0;i<THINGS_N;i++){const struct thing *t=THINGS+i;s16 dx=x-t->x,dy=y-t->y,r=t->wide/2+40;if(t->place==G.place&&(t->kind==O_PILLAR||t->kind==O_TOMB||t->kind==O_CHEST)&&dx>-r&&dx<r&&dy>-r&&dy<r)return 1;}return 0;}
/* an arrow flies straight: what stands in the middle of the view and is not behind a wall is hit */
static void loose(void){
 s16 a,r,d;if(G.cool)return;if(!G.arrows){say(T_M_LATER);return;}G.arrows--;G.loose=14;G.cool=30;sound(S_SWING);
 if(!FOE_HERE||G.foe==FOE_DEAD||G.foe==FOE_DIVE||!sees_foe())return;seen(G.fx,G.fy,&a,&r);if(a<=0||r>70||r<-70)return;
 d=7+rnd(9);G.fhp-=d;G.fhurt=14;say(G.kind==K_WISP?T_M_HITW:G.kind==K_UTOPENEC||G.kind==K_VODNIK?T_M_FROSTHIT:T_M_HIT);sound(S_HIT);if(G.foe==FOE_IDLE)G.foe=FOE_CHASE;
 if(G.fhp<=0){die();fall_back();}else struck(0);
}
static u8 sees_foe(void){s16 i,dx=G.x-G.fx,dy=G.y-G.fy;for(i=1;i<8;i++)if(solid(G.fx+((mul(dx,i))>>3),G.fy+((mul(dy,i))>>3)))return 0;return 1;}
/* a step of the foe, each axis by itself, never into stone */
static void creep(s16 dx,s16 dy,s16 v){s16 sx=dx>20?v:dx<-20?-v:0,sy=dy>20?v:dy<-20?-v:0;G.fanim++;if(sx&&!bumps(G.fx+sx,G.fy,56)&&!stone_at(G.fx+sx,G.fy))G.fx+=sx;if(sy&&!bumps(G.fx,G.fy+sy,56)&&!stone_at(G.fx,G.fy+sy))G.fy+=sy;}
/* he comes up behind the hero, or beside him where there is no room behind */
static void surface_(void){static const s16 turn[4]={512,256,768,0};s16 i;for(i=0;i<4;i++){u16 a=(G.a+turn[i])&1023;s16 x=G.x+((mul(SIN((a+256)&1023),330))>>8),y=G.y+((mul(SIN(a),330))>>8);
  if(x>256&&y>256&&x<AT(MW-1)&&y<AT(MH-1)&&!bumps(x,y,56)&&!stone_at(x,y)){G.fx=x;G.fy=y;return;}}}
static void blow(u8 blocking){
 s16 a,r,d=dist_(G.fx,G.fy),hurt=G.kind==K_RISEN?10+rnd(8):G.kind==K_WISP?4+rnd(5):6+rnd(7);G.combo=0;
 if(d>=(G.heavy?280:250)){if(G.heavy){then(FOE_REST);G.ft=-30;}return;}   /* stepped out from under it: he is left open */
 seen(G.fx,G.fy,&a,&r);r=r<0?-r:r;if(G.heavy)hurt+=hurt+2;
 if(blocking&&a>0&&r<a&&G.sta>=(G.heavy?20:8)){G.sta-=G.heavy?20:8;G.hp-=G.heavy?hurt>>1:2+rnd(3);say(T_M_BLOCK);sound(S_BLOCK);G.shake=G.heavy?20:8;}
 else{G.hp-=hurt;if(G.heavy&&G.kind==K_UTOPENEC)G.sta=G.sta>40?G.sta-40:0;say(G.kind==K_UTOPENEC||G.kind==K_VODNIK?T_M_CLUTCH:G.kind==K_RISEN||G.kind==K_STRIGA?T_M_CLAW:G.kind==K_WISP?T_M_BURN:T_M_HURT);sound(S_HURT);G.flash=12;G.shake=16;}
 if(G.hp<=0){G.hp=0;G.mode=M_DEAD;}
}
static void foe_tick(u8 blocking){
 s16 d,dx,dy,windup;if(!FOE_HERE||(G.kind==K_VODNIK&&!G.frozen&&G.foe!=FOE_DEAD))return;if(G.fhurt)G.fhurt--;G.ft++;if(G.foe==FOE_DEAD){if(G.place==MILL&&G.mill==1&&G.ft>90){G.mill=2;rise(K_VODNIK,AT(13.5),AT(9.5));say(T_M_VODNIK);sound(S_BELL);}return;}d=dist_(G.fx,G.fy);dx=G.x-G.fx;dy=G.y-G.fy;
 windup=G.heavy?72:G.kind==K_RISEN?50:CUNNING?36:44;if(G.kind==K_VODNIK&&!G.cup&&!G.heavy)windup=28;
 switch(G.foe){
 case FOE_IDLE:if(d<AT(4.5)&&sees_foe()){then(FOE_CHASE);sound(S_BELL);if(G.res>8)G.res-=8;}break;
 case FOE_CHASE:
  if(G.kind==K_VODNIK&&G.cup&&G.sips&&d>180&&G.fhp<foe_life()*3/5){then(FOE_DRINK);say(T_M_DRINK);sound(S_BELL);break;}
  /* the sword drawn back: he may not wait for it */
  if(CUNNING&&G.charge==22&&d<300&&rnd(2)){then(FOE_BACK);break;}
  if(d<(G.heavy?230:210)){then(FOE_WINDUP);G.heavy=CUNNING&&!rnd(3);if(G.heavy){say(T_M_HEAVY);sound(S_BELL);}break;}
  if(d>AT(9)){G.foe=FOE_IDLE;break;}
  if(!G.fhurt&&(G.kind==K_RISEN?G.t%3==0:G.kind==K_VODNIK&&!G.cup?1:G.t&1))creep(dx,dy,4);break;
 case FOE_WINDUP:if(G.ft>=windup){then(FOE_STRIKE);sound(S_SWING);blow(blocking);}break;
 case FOE_STRIKE:if(G.ft>=16){then(FOE_REST);G.heavy=0;}break;
 case FOE_REST:if(G.ft>=(CUNNING?34:46)){if(CUNNING&&d<420&&rnd(2)){then(FOE_SIDE);G.side=rnd(2);}else then(FOE_CHASE);G.heavy=0;}break;
 case FOE_BACK:if(G.t&1)creep(-dx,-dy,8);if(G.ft>=26){then(FOE_SIDE);G.side=rnd(2);}break;
 case FOE_SIDE:if(G.t&1)creep(G.side?-dy:dy,G.side?dx:-dx,6);if(G.ft>=34+(G.t&15))then(FOE_CHASE);break;
 case FOE_DIVE:if(G.ft>=80){surface_();then(FOE_CHASE);say(T_M_BEHIND);sound(S_SWING);}break;
 case FOE_DRINK:if(G.ft>=110){G.sips--;G.fhp+=30;if(G.fhp>foe_life())G.fhp=foe_life();then(FOE_CHASE);say(T_M_DRANK);}break;
 }
}
/* ---- one tick: held keys and the ones newly down */
static void walking(u16 k,u16 hit){
 s16 f=0,s=0,v,c,n;u8 blocking;
 if(k&K_LEFT)G.a-=6;if(k&K_RIGHT)G.a+=6;G.a&=1023;
 if(k&K_LOOKUP&&G.look<90)G.look+=4;if(k&K_LOOKDN&&G.look>-90)G.look-=4;
 if(k&(K_UP|K_FWD))f++;if(k&(K_DOWN|K_BACK_))f--;if(k&K_SL)s--;if(k&K_SR)s++;
 blocking=(k&K_BLOCK)&&G.shield;
 v=(k&K_RUN)&&G.sta>0&&f>0&&!blocking?11:6;if(blocking||G.charge>20)v=3;
 if(f&&s)v=(v*181)>>8;
 if(f||s){s16 ox=G.x,oy=G.y;c=SIN(G.a+256);n=SIN(G.a);walk((mul(f*v,c)-mul(s*v,n)+128)>>8,(mul(f*v,n)+mul(s*v,c)+128)>>8);
  if(ox!=G.x||oy!=G.y){G.bob+=v>6?44:28;G.walked+=v;if(G.walked>190){G.walked=0;sound(S_STEP);}}}
 if(v>6&&(f||s)){if(!(G.t&3)&&G.sta)G.sta--;}else if(!(G.t&(blocking?15:3))&&G.sta<120)G.sta++;
 /* the sword: a short press is a quick cut, held it gathers and falls with more weight */
 if(k&K_FIRE){if(G.charge<60&&!G.cool)G.charge++;}else if(G.charge){if(G.bow){if(G.charge>18)loose();}else strike(G.charge>=22);G.charge=0;}
 if(hit&K_USE)use();if(hit&K_PACK){G.mode=M_BAG;G.bag_at=0;sound(S_CLICK);}if(hit&K_CANCEL)G.mode=M_MENU,G.choice=0;
 foe_tick(blocking);
}
/* ---- quick slots 1-8: sword, bow, shield, torch, bandage, salve, holy water, picks */
static void quick(u8 n){
 if(G.mode!=M_PLAY)return;sound(S_CLICK);
 switch(n){
 /* 1 goes round: sword, axe if found, empty hand */
 case 0:if(G.bow){G.bow=0;G.sword=1;}else if(!G.sword){G.sword=1;G.axe=0;}else if(G.has_axe&&!G.axe)G.axe=1;else G.sword=G.axe=0;G.charge=0;break; case 1:G.bow^=1;G.charge=0;break; case 2:if(G.bow){G.bow=0;G.shield=1;}else G.shield^=1;break;
 case 3:G.torch^=1;say(G.torch?T_M_TORCHON:T_M_TORCHOFF);break;
 case 4:if(G.band&&G.hp<105){G.band--;G.hp+=10;say(T_M_BAND);}break;
 case 5:if(G.salve&&G.hp<105){G.salve--;G.hp+=20;say(T_M_SALVE);}break;
 case 6:if(G.water){s16 a,r;seen(G.fx,G.fy,&a,&r);if(G.foe!=FOE_DEAD&&G.foe!=FOE_DIVE&&a>0&&a<500&&r<a&&r>-a&&FOE_HERE){G.water--;G.fhp-=20;G.fhurt=30;say(T_M_WATER);sound(S_HIT);if(G.fhp<=0)die();}else say(T_M_NOWATER);}break;
 default:say(T_M_LATER);
 }
 if(G.hp>105)G.hp=105;
}
/* ---- talking with the priest: the topics in the order shown */
static const s16 QUESTION[5]={T_Q_WHO,T_Q_BELL,T_Q_BOY,T_Q_SLAIN,T_Q_BYE},ANSWER_[5]={T_A_HELLO,T_A_WHO,T_A_BELL,T_A_BOY,T_A_SLAIN};
static u8 topics(u8 *list){u8 n=0;list[n++]=0;list[n++]=1;list[n++]=2;if((G.kind||G.foe==FOE_DEAD)&&!G.blessed)list[n++]=3;list[n++]=4;return n;}
static void talking(u16 hit){
 u8 list[5],n=topics(list),t;
 if(hit&(K_UP|K_FWD))G.choice=G.choice?G.choice-1:n-1;if(hit&(K_DOWN|K_BACK_))G.choice=G.choice+1<n?G.choice+1:0;if(G.choice>=n)G.choice=0;
 if(hit&K_CANCEL)G.mode=M_PLAY;
 if(hit&(K_USE|K_FIRE)){t=list[G.choice];sound(S_CLICK);if(t==4){G.mode=M_PLAY;return;}G.asked=t+1;if(t==3){G.blessed=1;G.water++;G.choice=0;}}
}
/* ---- the pack: what is in it, in the order of its cells */
enum{B_RING,B_BREAD,B_KEYS,B_APPLE,B_WATER,B_BAND,B_SWORD,B_SHIELD,B_TORCH,B_KINDS};
static u8 pack(u8 *list){u8 n=0;if(!G.ring)list[n++]=B_RING;if(G.bread)list[n++]=B_BREAD;if(G.key)list[n++]=B_KEYS;if(G.apple)list[n++]=B_APPLE;if(G.water)list[n++]=B_WATER;if(G.band)list[n++]=B_BAND;
 if(!G.sword)list[n++]=B_SWORD;if(!G.shield)list[n++]=B_SHIELD;if(!G.torch)list[n++]=B_TORCH;if(G.ring)list[n++]=B_RING;return n;}
static void in_bag(u16 hit){
 u8 list[12],n=pack(list),it;s16 at=G.bag_at;
 if(hit&K_LEFT||hit&K_SL)at--;if(hit&K_RIGHT||hit&K_SR)at++;if(hit&(K_UP|K_FWD))at-=8;if(hit&(K_DOWN|K_BACK_))at+=8;
 if(at<0)at=0;if(at>=n)at=n?n-1:0;G.bag_at=at;
 if(hit&(K_PACK|K_CANCEL)){G.mode=M_PLAY;return;}
 if(!(hit&(K_USE|K_FIRE))||!n)return;it=list[at];sound(S_CLICK);
 switch(it){
 case B_RING:G.ring^=1;break; case B_BREAD:G.bread--;say(T_M_EAT);break; case B_APPLE:G.apple--;break;
 case B_BAND:if(G.hp<105){G.band--;G.hp+=10;if(G.hp>105)G.hp=105;}break;
 case B_SWORD:G.sword=1;break; case B_SHIELD:G.shield=1;break; case B_TORCH:G.torch=1;break;
 }
 n=pack(list);if(G.bag_at>=n&&n)G.bag_at=n-1;
}
static void menus(u16 hit){
 u8 n=G.mode==M_LANG?2:G.started?5:4,up=!!(hit&(K_UP|K_FWD)),down=!!(hit&(K_DOWN|K_BACK_));
 if(G.mode==M_HELP){if(hit&(K_USE|K_FIRE|K_CANCEL))G.mode=M_MENU;return;}
 if(up)G.choice=G.choice?G.choice-1:n-1;if(down)G.choice=G.choice+1<n?G.choice+1:0;if(up||down)sound(S_CLICK);
 if(G.mode==M_LANG){if(hit&(K_USE|K_FIRE)){G.lang=G.choice;G.mode=M_MENU;G.choice=0;sound(S_BELL);}return;}
 {u8 item=G.choice+(G.started?0:1),turn=(hit&K_RIGHT)?1:(hit&K_LEFT)?2:0,go=!!(hit&(K_USE|K_FIRE));
  if(item==3&&(turn||go))G.gpu=turn==2?(G.gpu?G.gpu-1:2):(G.gpu<2?G.gpu+1:0);
  if(item==2&&(turn||go))G.lang^=1;
  if(!go)return;sound(S_CLICK);
  if(item==0)G.mode=M_PLAY;if(item==1)new_game();if(item==4)G.mode=M_HELP;}
}
static void tick(u16 keys,u16 hit){
 G.t++;G.seed+=keys;
 if(G.msg_t)G.msg_t--;if(G.fade)G.fade--;if(G.flash)G.flash--;if(G.shake)G.shake--;if(G.cool)G.cool--;if(G.loose)G.loose--;if(G.swing){G.swing++;if(G.swing>20)G.swing=0;}
 if(G.mode==M_PLAY){walking(keys,hit);if(G.bell_t)G.bell_t--;else{G.bell_t=2400;say(T_M_BELL);sound(S_BELL);}}
 else if(G.mode==M_TALK)talking(hit);else if(G.mode==M_BAG)in_bag(hit);
 else if(G.mode==M_DEAD){if(hit&K_USE)new_game();}
 else if(G.mode==M_END){if(hit&K_USE){G.mode=M_MENU;G.started=0;G.choice=0;}}else menus(hit);
}
