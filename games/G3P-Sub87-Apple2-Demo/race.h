/* RACE SUB-87: what nobody expects in a shooter. In the middle of the last mission the guns fall silent and the boat is seen from behind, in a tunnel, side by side with SUB-86. Rings give speed, fire is a turbo, crystals slow down. GPL-3.0-only.
 * The way is counted in 1/16 of a unit, places across the tunnel in 1/256. A piece of the tunnel is one list in the card, its matrix leans it from ring to ring */
#define FINISH_AT 40000u
#define PIECE 128                                               /* eight units */
#define AHEAD 192                                               /* the boat is so far before the camera */
static struct{u8 on,done,win,last;s16 x,y,vx,vy,rx,ry,sp,rsp,boost,hit,t,turbo,end;u16 s,rs;}race;
static s16 bend(u16 s){u16 a=s>>2;return (mul(SIN(a),5000)>>14)+(mul(SIN(a+(a>>1)+200),1700)>>14);}
static s16 slope_(u16 s){u16 a=s>>2;return (mul(SIN(a+(a>>2)+500),2600)>>14)+(mul(SIN(a*2),900)>>14);}
/* what waits at the beginning of a piece: 1 a ring, 2 a crystal */
static u8 thing(u16 k,s16 *x,s16 *y){u8 m=modu(k,5);if(k<4||k>(FINISH_AT>>7))return 0;if(m==2){*x=mul(SIN(k*211),1050)>>14;*y=mul(SIN(k*137),800)>>14;return 1;}if(k>20&&(m==0||(level_==2&&m==4))){*x=mul(SIN(k*173+300),1100)>>14;*y=mul(SIN(k*91+100),850)>>14;return 2;}return 0;}
static void race_begin(void){s16 i;memset(&race,0,sizeof race);race.on=1;race.turbo=60;race.rx=700;race.x=-700;race.last=1;for(i=0;i<FOES;i++)foes[i].kind=GONE;memset(bullets,0,sizeof bullets);memset(shots,0,sizeof shots);memset(waves_,0,sizeof waves_);memset(fxs,0,sizeof fxs);charge=0;loop_t=0;dead=0;flash_=3;quake=0;music(SONG_RACE);say("SUB-86: CATCH ME!",90);sound(GATE_SOUND);}
static void race_ends(void){race.on=0;race.done=1;flash_=3;safe=200;px_=50*16;py_=free_place(px_);boost=0;charge=0;old_=255;music(SONG_HARBOUR+mission);if(race.win){nova=2;if(lives<9)lives++;points(1000);say("YOU WON THE NOVA!",140);}else{struct foe *f=foe(POD_,330*16,84*16,2);say("SUB-86 LAUGHS AT YOU",120);(void)f;}sound(PICK);}
static void race_step(u8 s){
 s16 v,x,y,d;u16 k;u8 w;race.t++;if(shown_msg)shown_msg--;
 if(race.t<200){static const char *const c[]={"3","2","1"};if(race.t>=50&&modu(race.t,50)==0)say(c[divu(race.t,50)-1],40),sound(PICK);old_=s;return;}if(race.t==200){say("GO!",50);sound(CHARGED);}
 if(race.end){if(!--race.end){race_ends();return;}s=0;}
 race.vx+=s&RIGHT_?9:s&LEFT_?-9:0;race.vy+=s&DOWN?8:s&UP?-8:0;race.vx-=race.vx>>3;race.vy-=race.vy>>3;k=race.s+AHEAD;race.x+=race.vx-((bend(k+128)-2*bend(k+64)+bend(k))>>4);race.y+=race.vy;
 if(race.x>1330){race.x=1330;race.vx=-20;}if(race.x<-1330){race.x=-1330;race.vx=20;}if(race.y>1150){race.y=1150;race.vy=-20;}if(race.y<-1150){race.y=-1150;race.vy=20;}
 v=240;if(race.boost){race.boost--;v+=110;}if(s&FIRE&&race.turbo){race.turbo--;v+=96;}if(race.hit){race.hit--;v-=130;}if(race.end)v=200;race.sp+=(v-race.sp)>>4;race.s+=race.sp>>4;
 d=(s16)(race.rs-race.s);v=264+level_*10;if(d>700)v-=50;if(d>1500)v-=40;if(d<-400)v+=40;if(d<-1100)v+=40;race.rsp+=(v-race.rsp)>>4;race.rs+=race.rsp>>4;race.rx+=((mul(SIN(race.t*5),900)>>14)-race.rx)>>4;race.ry+=((mul(SIN(race.t*7+200),600)>>14)-race.ry)>>4;
 if(iabs(d)<50&&iabs(race.rx-race.x)<600&&iabs(race.ry-race.y)<400){race.vx+=race.x<race.rx?-40:40;if(!(race.t&7))sound(TING);}
 k=(race.s+AHEAD)>>7;if((u8)k!=race.last){race.last=k;w=thing(k,&x,&y);if(w==1&&iabs(x-race.x)<800&&iabs(y-race.y)<760){race.boost=46;race.turbo+=26;if(race.turbo>120)race.turbo=120;points(20);sound(GATE_SOUND);}if(w==2&&iabs(x-race.x)<520&&iabs(y-race.y)<430&&!race.end){race.hit=40;race.boost=0;quake=12;sound(BOOM_SMALL);}}
 if(quake)quake--;if(!race.end&&(race.s>=FINISH_AT||race.rs>=FINISH_AT)){race.win=race.s>=race.rs||CHEAT(3);race.end=170;say(race.win?"YOU WIN THE RACE!":"SUB-86 WINS",150);sound(race.win?V_CLEAR:BOOM_BIG);flash_=race.win?3:0;}
 old_=s;
}
/* ---- the picture */
static s16 view_x,view_y,lean_x,lean_y;
static void way_at(s16 d,s16 *x,s16 *y){*x=bend(race.s+d)-bend(race.s)-(s16)(mul(lean_x,d)>>6)-view_x;*y=slope_(race.s+d)-slope_(race.s)-(s16)(mul(lean_y,d)>>6)-view_y;}
static void model_at(u8 n,s16 x,s16 y,s16 z,s16 head,s16 roll,s16 yaw,s16 scale){model_z=z;model(n,2560+(x>>1),1408+(y>>1),head,roll,yaw,scale);model_z=8192;}
static void race_picture(void){
 s16 i,x,y,u,w,m[12],a,b;u16 n=race.s>>7;s16 rz=(s16)(race.rs-race.s)+AHEAD;begin();light();ready();B(1);B(1);B(0);view_x=race.x*3>>2;view_y=race.y*3>>2;lean_x=bend(race.s+64)-bend(race.s);lean_y=slope_(race.s+64)-slope_(race.s);
 way_at(12*PIECE,&x,&y);u=160+(mul(x,WIDE_?5:5)>>9);spr(GLOW2,u,88+(mul(y,5)>>9));
 for(i=WIDE_?9:11;i>=0;i--){s16 d=(s16)((u16)((n+i)<<7)-race.s);way_at(d,&x,&y);way_at(d+PIECE,&u,&w);m[0]=u-x;m[1]=0;m[2]=-256;m[3]=x;m[4]=w-y;m[5]=256;m[6]=0;m[7]=y;m[8]=2048;m[9]=m[10]=0;m[11]=d<<4;if(!WIDE_){m[0]=NARROW(m[0]);m[2]=NARROW(m[2]);m[3]=NARROW(m[3]);}
  ready();matrix(0x29,m);{u8 t=(n+i)&1?TUBE_A:TUBE_B;call(A_KEEPER,keeper_parts[t][0],keeper_parts[t][1]);}
  if(rz>=d&&rz<d+PIECE&&rz>24&&race.t>2){s16 X,Y;way_at(rz,&X,&Y);dress(1);model_at(SUB,X+race.rx,Y+race.ry,rz<<4,COS(race.t*5)>>9,0,768,256);dress(0);if(rz>60)spr(GLOW1,160+divs(mul(X+race.rx,256),rz<<4),88+divs(mul(Y+race.ry,256),rz<<4));}
  if(d>20){u8 k=thing(n+i,&a,&b);if(k==1)model_at(100+GATE_RING,x+a,y+b,d<<4,race.t*6,0,768,256);if(k==2)model_at(DRONE,x+a,y+b,d<<4,race.t*9,0,race.t*13,560);if(n+i==(FINISH_AT>>7)+1)model_at(100+GATE_RING,x,y,d<<4,race.t*2,0,768,600);}}
 /* streaks of speed from the middle */
 if(race.sp>150)for(i=0;i<6;i++){s16 q=i*171+race.t*37+(i*i*19),r=((race.t*9+i*53)&127)+40;ray(160+(mul(COS(q),r)>>14),88+(mul(SIN(q),r*3>>2)>>14),q,race.sp>300?26:12,1,MAT_FLAT+(race.sp>300?11:3));}
 x=race.x-view_x;y=race.y-view_y;model_at(SUB,x,y,AHEAD<<4,race.vx>>1,0,768+(race.vx>>2),256);u=160+(x>>4)+(x>>6);w=88+(y>>4)+(y>>6);for(i=-1;i<2;i+=2){if(race.sp>40)spr(race.sp>260?GLOW1:GLOW0,u+i*36,w+13+(mul(race.vx,i)>>5));}
 if(race.hit&&race.hit&2)spr(BOOM0+(race.t>>2&3),u,w);
 if(shown_msg&&(shown_msg>10||shown_msg&2))centre(30,msg_,1);
 /* the panel: who leads, the way to the finish, speed, turbo */

#ifdef SMALL_
 race_status();
#else
 rect(0,SEA,320,HIGH-SEA,MAT_FLAT);rect(0,SEA,320,1,MAT_FLAT+9);text(2,SEA+5,race.s>=race.rs?"1ST":"2ND",race.s>=race.rs);rect(48,SEA+8,130,2,MAT_FLAT+10);for(i=0;i<4;i++)rect(178+(i&1)*3,SEA+3+i*3,3,3,MAT_FLAT+11);rect(48+divu(race.rs,320),SEA+5,5,4,MAT_FLAT+13);rect(48+divu(race.s,320),SEA+9,5,4,MAT_FLAT+15);
 text(97,SEA+5,digits(race.sp>>1,3),0);text(118,SEA+5,"KT",0);rect(264,SEA+5,52,7,MAT_FLAT+9);rect(265,SEA+6,race.turbo*5/12,5,MAT_FLAT+(race.turbo>30?14:13));
#endif
}
