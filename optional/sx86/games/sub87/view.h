/* RACE SUB-87: a picture of the sea, the panel, the title and the evening from the start to the end. GPL-3.0-only. */
static void halls(void){const struct stream *h=M_?M_->hall:0;s16 i,k;if(state!=TITLE&&state!=FINALE)for(i=0;i<M_->halls;i++,h++)if(h->to>camp&&h->from<camp+320){ /* inside a ship: girders between here and the wrecks */
   s16 a=h->from>camp?h->from-camp:0,b=h->to<camp+320?h->to-camp:320;for(k=-(s16)((camp>>1)&63);k<330;k+=64){s16 x=k<a?a:k,e=k+12>b?b:k+12;if(e>x){rect(x,28,e-x,120,MAT_FLAT+16);if(k>=a)rect(k,28,2,120,MAT_FLAT+9);}}if(b>a){rect(a,52,b-a,5,MAT_FLAT+16);rect(a,118,b-a,5,MAT_FLAT+16);}}}
#ifndef SMALL_
static void background(void){ /* the light sways: strips of eight lines, each a little elsewhere */
 s16 y,far=camp>>3,near_=camp>>2;for(y=0;y<SEA;y+=8){s16 w=SIN(clock_*7+y*9)>>13;ready();B(11);B(14);B(A_BACK);W(0);W(y);W(WIDE);W(8);W(DX(far)+w);W(y);B(255);}
 ready();B(11);B(14);B(A_TOWN);W(0);W(80);W(WIDE);W(96);W(DX(near_));W(0);B(4);halls();
}
#else
/* water in strips with points twice as big, each a little elsewhere; the town in parts as high as they stand */
static void background(void){
 s16 i,x,y,far=modu(camp>>3,320),near_=modu(camp>>2,320);const u8 *h=town_h+(state==TITLE||state==FINALE?0:mission*PARTS);
 for(i=0,y=0;i<BACKS;i++,y+=16){x=far+(SIN(clock_*7+y*9)>>13);if(x<0)x+=320;for(x=-x;x<320;x+=320){ready();B(10);B(10);B(A_BACK0+i);W(x);W(y);W(320);W(16);B(255);}}
 for(i=0,x=-near_;i<PARTS;i++,x+=PART){s16 u=x<=-PART?x+320:x;if(u>=320)continue;ready();B(9);B(6);B(A_TOWN0+i);W(u);W(176-h[i]-VY);B(4);}
 halls();
}
#endif
static void decorations(void){const struct decor *d=M_->decor+decor_;while(d->x+20<camp&&d->x!=0xffff){d++;decor_++;}for(;d->x<camp+340;d++){u8 k=d->kind;spr(k==WEED0&&(clock_+d->x>>5)&1?WEED1:k,(d->x-camp)<<0,d->y-(sprites[k].h>>1)+2);}}
/* a line across the picture: two triangles; w is half of its width */
static void ray(s16 x,s16 y,s16 a,s16 len,s16 w,u8 m){s16 c=COS(a)>>6,s=SIN(a)>>6,X=x+(mul(c,len)>>8),Y=y-VY+(mul(s,len)>>8),u=-mul(s,w)>>8,v=mul(c,w)>>8,k;y-=VY;if(!u&&!v)v=1;for(k=0;k<2;k++){ready();B(6);B(13);W(DX(x+u));W(y+v);W(DX(X+(k?-u:u)));W(Y+(k?-v:v));if(k){W(DX(x-u));W(y-v);}else{W(DX(X-u));W(Y-v);}B(m);}}
/* a column of fire from the bottom to the top; while it only boils a flickering line */
static void fire(s16 x,u8 how){s16 y;if(!how)return;rect(x-9,164,18,12,MAT_FLAT+(clock_&4?13:14));if(how==1){if(clock_&4)rect(x-1,18,2,146,MAT_FLAT+19);return;}for(y=0;y<176;y+=11){s16 w=16+(SIN(clock_*60+y*23)>>12);rect(x-w,y,w*2,11,MAT_FLAT+13);rect(x-(w>>1)-3,y,w+6,11,MAT_FLAT+14);rect(x-(w>>2)+(SIN(clock_*90+y*31)>>13),y,w>>1,11,MAT_FLAT+11);}}
/* a row of eight colours takes the colours of another */
static void recolour(u8 to,u8 from){u8 i;for(i=0;i<8;i++){const u8 *p=materials_[from*8+i];ready();B(2);B(6);B(to*8+i);B(p[1]);B(INK(p[2]));B(INK(p[3]));B(1);B(0);}}
#define PX(v) ((v)>>4)
static void foe_picture(const struct foe *f){
 s16 x=PX(f->x),y=PX(f->y),k=f->kind;switch(k){
 case DART_:model(DART,f->x,f->y,f->a,f->t*24,0,256);break;case MINE_:spr(MINE0+((f->t>>3)&1),x,y);break;case JELLY_:{static const u8 g[]={0,1,2,1};spr(JELLY0+g[(f->t>>3)&3],x,y);break;}
 case TURRET_:model(BARREL_,f->x,f->y,f->a,0,0,256);model(TURRET,f->x,f->y+(f->seen?-32:32),f->seen?512:0,0,0,256);break;case DRONE_:model(DRONE,f->x,f->y,100,0,f->t*20,256);break;
 case MANTA_:model(MANTA,f->x,f->y,f->a>>1,150+f->a,0,300);break;case CRAB_:model(CRAB,f->x,f->y,0,0,SIN(f->t*30)>>9,256);break;case RIVAL_:dress(1);model(SUB,f->x,f->y,f->a,-40,512,256);dress(0);break;
 case POD_:model(DRONE,f->x,f->y,0,0,f->t*30,300);spr(CAPSULE,x,y);break;case CAPSULE_:{char c[2];static const char l[]="PSLBRTDHVN";c[0]=l[f->a];c[1]=0;if(f->t&4)spr(GLOW2,x,y);spr(CAPSULE,x,y);text((x>>1)-2,y-3-VY,c,1);break;}
 case GATE_:spr(GATE_BACK,x,y);break;default:model(MAST,f->x,f->y,0,f->hit?20:0,0,256);model(HEAD_GUN,f->x,f->y-46*16,f->a,0,0,256);if(k>=T_COVER1){s16 i;u8 on=covered(f);for(i=0;i<4;i++)if(on||i==0||i==3){s16 a=512+i*128;ray(x+(mul(COS(a),23)>>14),y-46+(mul(SIN(a),23)>>14),a+320,18,1,MAT_FLAT+(f->hit?11:on?15:9));}}if(k==T_LASER&&f->vx){s16 hx=x+(COS(f->a)>>10),hy=y-46+(SIN(f->a)>>10);if(f->vx==3){ray(hx,hy,f->a,420,5,MAT_FLAT+13);ray(hx,hy,f->a,420,2,MAT_FLAT+11);}else if(f->vx==2||clock_&2)ray(hx,hy,f->a,420,1,MAT_FLAT+(f->vx==2?14:13));}}
}
static void beam(const struct shot *s){s16 x=PX(s->x),y=PX(s->y);switch(s->kind){case X_PULSE:spr(PULSE,x,y);break;case X_PULSE2:spr(PULSE2,x,y);break;case X_SPREAD:spr(SPREAD,x,y);break;
 case X_LASER:{s16 w=lv[L_]*20,l=lv[L_]>2?1:0;rect(x-(w>>1),y-1-l,w,3+l*2,MAT_FLAT+15);rect(x-(w>>1)+3,y-(l?1:0),w-6,1+l*2,MAT_FLAT+11);break;}
 case X_BOUNCE:{s16 dx=PX(s->vx)*3>>2,dy=PX(s->vy)*3>>2;spr(BOUNCE,x-dx*2,y-dy*2);spr(BOUNCE,x-dx,y-dy);spr(BOUNCE,x,y);break;}case X_ROCKET:if(iabs(s->vy)>iabs(s->vx)*2)spr(BOMB,x,y);else spr(ROCKET0+(s->life>>1&1),x,y);break;
 case X_CHARGE:spr(CHARGE0+(s->life&1),x,y);if(s->dmg>=30){spr(CHARGE1-(s->life&1),x-14,y-6);spr(CHARGE1-(s->life&1),x-14,y+6);}break;case X_BOMB:spr(BOMB,x,y);break;}}
static void ball(u8 i){s16 z=boss.oz[i],k=(z<-28?4:z<-9?3:z<9?2:z<28?1:0);if(boss.open>200)k=3;spr((boss.dying||(rage&&(i%3==0))?HOT0:ORB0)+k,PX(boss.ox[i]),PX(boss.oy[i]));}
static void titan_picture(void){
 s16 i,x=boss.x,y=boss.y,yaw=(SIN(boss.t*3)>>9),tilt=SIN(boss.t*2)>>11;for(i=0;i<2;i++){s16 ty=y+(i?TURBINE_Y:-TURBINE_Y);if(i){model(100+NACELLE,x+TURBINE_X,ty,tilt,0,yaw,256);model(100+BLADES,x+TURBINE_X,ty,tilt,boss.spin[i],yaw,256);}}
 model(HEAD_GUN,x-10*16,y+22*16,to_boat(x-10*16,y+22*16),0,0,256);if(is_open()||boss.dying)spr(boss.hurt&1?ORB4:HOT4,PX(x+HEART_X)+6,PX(y));model(100+HULL,x,y,tilt,0,yaw,256);
 if(boss.open<240&&!boss.dying)model(100+DOOR,x-(boss.open>>1),y,tilt,0,yaw,256-(boss.open>>1));else{spr(boss.hurt>3||boss.hurt&1?ORB4:HOT4,PX(x+HEART_X),PX(y));if(boss.t&4)spr(GLOW2,PX(x+HEART_X),PX(y));}
 {s16 ty=y-TURBINE_Y;model(100+NACELLE,x+TURBINE_X,ty,tilt,0,yaw,256);model(100+BLADES,x+TURBINE_X,ty,tilt,boss.spin[0],yaw,256);}model(HEAD_GUN,x-10*16,y-30*16,to_boat(x-10*16,y-30*16),0,0,256);
 for(i=0;i<2;i++){s16 ty=PX(y+(i?TURBINE_Y:-TURBINE_Y)),tx=PX(x+TURBINE_X);if(!boss.stop[i]&&boss.heat[i]>8)spr(GLOW0+(boss.heat[i]>18),tx-14,ty);if(boss.stop[i]&&!boss.dying){s16 w=divu(mul(boss.stop[i],30),520-level_*70);rect(tx-16,ty-(i?-20:22),32,3,MAT_FLAT);rect(tx-15,ty-(i?-21:21),w,1,MAT_FLAT+14);}}
 if(boss.beam){s16 bx=PX(x)-64,by=PX(y);if(boss.beam<32){rect(0,by-6,bx,12,MAT_FLAT+13);rect(0,by-3,bx,6,MAT_FLAT+11);spr(GLOW2,bx,by);}else if(boss.beam&4)rect(0,by,bx,1,MAT_FLAT+14);}
}
static void dragon_picture(void){
 s16 i,x,y,u,w;if(boss.t>70&&!boss.wait||boss.dying){for(i=RINGS;i>0;i--)if(swims(boss.path-i*10,&x,&y)&&swims(boss.path-i*10+3,&u,&w)){ /* red fins on both sides, under the rings */
   s16 dx=u-x>>4,dy=w-y>>4,k,X=PX(x),Y=PX(y)-VY,f=i>RINGS-3?2:3;for(k=-1;k<2;k+=2){ready();B(6);B(13);W(DX(X+dx));W(Y+dy);W(DX(X-dy*k*f-dx*2));W(Y+dx*k*f-dy*2);W(DX(X-dx));W(Y-dy);B(MAT_FLAT+(i&1?13:14));}}
  for(i=RINGS;i>0;i--)if(swims(boss.path-i*10,&x,&y)){if(i==boss.glow&&boss.pops<5){if(clock_&8)spr(GLOW2,PX(x),PX(y));spr(boss.hurt&2?ORB4:HOT4,PX(x),PX(y));}else spr(SCALE0+(i<4?0:i<RINGS-2?1:i<RINGS?2:3),PX(x),PX(y));}
  if(swims(boss.path,&x,&y)||boss.dying){s16 f=boss.face,left=rolled;model(100+JAW,x-(COS(f)>>8),y-(SIN(f)>>8)+(COS(left?f+512:f)>>9),left?f-512-boss.jaw:f+boss.jaw,0,left?512:0,256);model(100+SKULL,x,y,left?f-512+(boss.jaw>>2):f-(boss.jaw>>2),0,left?512:0,boss.hurt&&rage?290:256);if(rage&&clock_&4)spr(GLOW1,PX(x),PX(y));}}
 if(boss.sp==1&&!boss.dying){if(boss.wait&4)rect(0,PX(boss.sy),320,2,MAT_FLAT+14);for(i=0;i<3;i++){x=300-i*14-((80-boss.wait)&7);y=PX(boss.sy);ray(x,y,1024-80,9,1,MAT_FLAT+13);ray(x,y,80,9,1,MAT_FLAT+13);}}
 for(i=0;i<4;i++)model(100+PIPE,MOUTHS[i][0]*16+(boss.t<40?(40-boss.t)*40:0),(MOUTHS[i][1]+(i<2?-12:12))*16,i<2?512:0,0,0,256);
}
static void lantern_picture(void){
 s16 x=boss.x,y=boss.y+(SIN(boss.t*6)>>8),t=boss.t<150?0:modu(boss.t-150,250),lx,ly,sway=SIN(boss.t*5)>>12,X=PX(x),Y=PX(y),yaw=SIN(boss.t*8)>>8,hot=boss.wait&&(boss.wait>60||boss.wait&4);
 if(!boss.dying&&t>10&&t<158)fire(SMOKER_X[boss.to],t<110?1:2);if(hot)recolour(ROW_ROCK,boss.hurt&2?ROW_HULL:ROW_RED);
 model(100+CHIN,x+2*16,y+13*16,-(boss.jaw>>1),0,yaw,256);model(100+FISH,x,y,boss.jaw>>2,0,yaw,256);if(hot)recolour(ROW_ROCK,ROW_ROCK);
 lx=X-46-sway;ly=Y-34+(sway>>1);ray(X-14,Y-22,angle(-20,-10),19,1,MAT_FLAT+10);ray(X-23,Y-39,angle(ly-Y+39,lx-X+23),24,1,MAT_FLAT+10);if(!boss.wait){if(clock_&4)spr(GLOW2,lx,ly);spr(HOT1,lx,ly);}else spr(ORB1,lx,ly);
 if(boss.wait){rect(X-20,Y-34,40,3,MAT_FLAT);rect(X-19,Y-33,divu(mul(boss.wait,38),SHELL_OPEN),1,MAT_FLAT+14);}
}
static void circle(s16 x,s16 y,s16 a,s16 b,s16 w,u8 m){s16 i,q=(a>b?a:b)*13>>5;y-=VY;for(i=0;i<16;i++){s16 t=i*64,X=x+(mul(COS(t),a)>>14),Y=y+(mul(SIN(t),b)>>14),U=x+(mul(COS(t+64),a)>>14),V_=y+(mul(SIN(t+64),b)>>14);(void)q;ready();B(6);B(13);W(DX(X));W(Y-w);W(DX(X)+(WIDE_?w:w));W(Y+w);W(DX(U)+(U>X?w:-w));W(V_);B(m);ready();B(6);B(13);W(DX(X));W(Y);W(DX(U));W(V_-w);W(DX(U));W(V_+w);B(m);}}
static void last_picture(void){
 s16 i,k,x=boss.x,y=boss.y,X=PX(x),Y=PX(y);if(boss.sp&&!boss.wait)for(i=0;i<5;i++)if(boss.lanes>>i&1){s16 q=PX(LANE(i));if(boss.sp<70){if(boss.sp&4||boss.sp>50)rect(0,q-1,320,2,MAT_FLAT+(boss.sp>50?14:13));}else if(boss.sp<100){s16 w=boss.sp>90?100-boss.sp:9;rect(0,q-w,320,w*2,MAT_FLAT+13);if(w>4)rect(0,q-w+3,320,w*2-6,MAT_FLAT+(boss.sp&2?11:14));}}if(boss.pops==0||(boss.pops==1&&boss.wait>60)){dress(1);model(SUB,x,y,COS(boss.a)>>9,-40+(COS(boss.a)>>8),512,540);dress(0);model(HEAD_GUN,x-6*16,y-26*16,to_boat(x-6*16,y-26*16),0,0,256);if(boss.pops==0&&!last_open())circle(X,Y,50+(boss.t&3),30,1,MAT_FLAT+(boss.hurt?11:15));else if(boss.pops==0){if(boss.t&4)spr(GLOW2,X-30,Y-10);if(boss.path>150)spr(GLOW0+(boss.path>>4&1),X-14,Y-28);}return;}
 if(boss.pops==1||boss.wait>30)for(k=LAST_RINGS-1;k>=0;k--){s16 g=k==0?boss.stop[0]:k==1?boss.stop[1]:boss.heat[0],r=RING_R[k]+(boss.pops==2?(90-boss.wait)*4:0);for(i=0;i<4;i++)model(100+ARC,x,y,g+256+i*171,0,0,r*8);}
 if(boss.pops==2&&!boss.wait&&boss.t&4)spr(GLOW2,X+rnd(20)-10,Y+rnd(20)-10);spr(boss.dying||last_open()?(boss.hurt&1||boss.hurt>3?CORE_HURT:CORE_OPEN):CORE_SHUT,X,Y);
}
static void keeper_picture(void){if(mission==4){last_picture();return;}if(mission==3){lantern_picture();return;}if(mission==2){dragon_picture();return;}if(mission){titan_picture();return;}{s16 i;for(i=0;i<12;i++)if(boss.oz[i]>=0&&boss.open<200)ball(i);spr(is_open()?(boss.hurt&1||boss.hurt>3?CORE_HURT:CORE_OPEN):CORE_SHUT,PX(boss.x),PX(boss.y));for(i=0;i<12;i++)if(boss.oz[i]<0||boss.open>=200)ball(i);}}
static void boat_picture(void){
 s16 i,x=PX(px_),y=PX(py_);if(dead||state==OVER)return;if(safe&&(safe&2)&&!loop_t)return;for(i=0;i<helpers;i++){s16 a=clock_*9+i*512;spr(HELPER,x+(COS(a)*3>>11),y+(SIN(a)*3>>11));}
 rect(x-24-(clock_&2)*2-(boost?8:0),y-1,8+(clock_&2)*2+(boost?8:0),3,MAT_FLAT+((clock_&1)?15:11));if(loop_t)model(SUB,px_,py_,-mul(loop_t,1024)/40,0,0,256);else model(SUB,px_,py_,roll_>>2,roll_+16,0,256);
 if(charge>8){u8 g=charge<26?0:charge<70?1:2;if(charge<70||clock_&2)spr(GLOW0+g,x+24+g*3,y);if(charge<100){s16 a=rnd(1024);fx(px_+25*16+(COS(a)>>5),py_+(SIN(a)>>5),-(COS(a)>>8),-(SIN(a)>>8),SPARK_,0);}}if(shield)spr(SHIELD_,x,y);
}
static void panel(void){
 if(race.on)return;
#ifndef SMALL_
 { u8 i,k;static const char l[]="PSLBRT";char c[2];c[1]=0;ready();rect(0,SEA,320,HIGH-SEA,MAT_FLAT+0);rect(0,SEA,320,1,MAT_FLAT+9);text(2,SEA+5,digits(score,5),0);text(AFTER(32),SEA+5,"0",0);
 for(i=0;i<4&&i<lives;i++){rect(LIVES_X+i*LIVES_STEP,SEA+7,8,4,MAT_FLAT+11);rect(LIVES_X+2+i*LIVES_STEP,SEA+5,4,2,MAT_FLAT+15);}for(i=0;i<6;i++){s16 x=126+i*22;if(!lv[i])continue;if(i==gun)rect(x-3,SEA+3,18,12,MAT_FLAT+13);c[0]=l[i];text((x>>1)+1,SEA+5,c,i==gun);for(k=0;k<lv[i];k++)rect(x-2+k*4,SEA+13,3,2,MAT_FLAT+15);}
 rect(264,SEA+5,52,7,MAT_FLAT+9);rect(265,SEA+6,charge>>1,5,charge>=70?MAT_FLAT+((clock_&2)?11:14):charge>=26?MAT_FLAT+15:MAT_FLAT+10);
 }
#else
 status();
#endif
 if(boss.on&&!boss.dying){rect(60,4+VY,202,5,MAT_FLAT+0);rect(61,5+VY,divu(mul(boss.hp,200),boss.full),3,is_open()?MAT_FLAT+14:MAT_FLAT+13);}
#ifndef SMALL_
 if(nova){text(125,SEA+5,"N",clock_&16||nova<2);}
#endif
}
static void light(void){ready();B(0x27);B(4);B(-52);B(-96);B(-62);B(1);ready();B(0x21);B(8);W(WIDE/2);W((quake?88+(clock_&1?2:-2):88)-VY);W(256);W(256);}
static void picture(void){
 s16 i;
#ifdef SMALL_
 VY=race.on?8:divs(py_>>4,10);if(VY<0)VY=0;if(VY>16)VY=16;
#endif
 if(race.on){race_picture();return;}begin();light();background();water();decorations();if(VENTS)for(i=0;i<M_->streams;i++){const struct stream *q=M_->stream+i;s16 x=((q->from+q->to)>>1)-camp;if(x>-30&&x<350)fire(x,vent(q));}for(i=0;i<FOES;i++)if(foes[i].kind>=T_GUN&&foes[i].kind<=T_COVER3||foes[i].kind==GATE_)foe_picture(foes+i);rocks();for(i=0;i<FOES;i++)if(foes[i].kind<T_GUN||foes[i].kind==POD_||foes[i].kind==CAPSULE_)foe_picture(foes+i);
 if(boss.on)keeper_picture();for(i=0;i<SHOTS;i++)if(shots[i].kind)beam(shots+i);if(nova_t){s16 q=nova_t*11;circle(PX(nova_x),PX(nova_y),q,q,3,MAT_FLAT+(nova_t&1?15:11));circle(PX(nova_x),PX(nova_y),q>8?q-8:0,q>8?q-8:0,1,MAT_FLAT+14);}boat_picture();for(i=0;i<FOES;i++)if(foes[i].kind==GATE_)spr(GATE_FRONT,PX(foes[i].x),PX(foes[i].y));
 for(i=0;i<FXS;i++){const struct fx *f=fxs+i;s16 x=PX(f->x),y=PX(f->y);if(!f->kind||f->wait)continue;if(f->kind==BOOM_)spr(BOOM0+divu(f->t,5),x,y);else if(f->kind==SPARK_)spr(SPARK0+divu(f->t,3),x,y);else if(f->kind==FLOW_){if(f->vx>0)rect(x,y,11,1,MAT_FLAT+3);else rect(x,y,2,9,MAT_FLAT+(mission==3?14:3));}else if(f->kind==BUBBLE_)spr(BUBBLE0+(f->t>18),x,y);else rect(x,y,2,f->t<9?2:1,MAT_FLAT+(f->t<9?11:f->t<18?14:13));}
 for(i=0;i<BULLETS;i++)if(bullets[i].kind){const struct bullet *b=bullets+i;if(b->kind>=3)model(DART,b->x,b->y,angle(b->vy,b->vx)+512,b->t*40,0,200);else spr(BULLET0+((b->t>>2)&1),PX(b->x),PX(b->y));}
 if(shown_msg&&(shown_msg>10||shown_msg&2))centre(boss.on?20:30,msg_,1);
}
static void probe(void){volatile u8 *p=(volatile u8*)PROBE;p[0]=state;p[1]=mission;p[2]=lives;p[3]=px_>>5;p[4]=py_>>4;p[5]=gun;p[6]=lv[0];p[7]=lv[1];p[8]=lv[2];p[9]=lv[3];p[10]=lv[4];p[11]=lv[5];p[12]=boss.on;p[13]=boss.hp>>1;p[14]=is_open();p[15]=dead;p[16]=camp>>8;p[17]=camp;p[18]=score>>8;p[19]=score;p[20]=loop_t;p[21]=charge;p[22]=level_;p[23]=0x87;p[24]=cheat_on;p[25]=cheat;p[26]=helpers;p[27]=shield;p[28]=boss.stop[0]+3>>2;p[29]=boss.stop[1]+3>>2;p[30]=reached;p[31]=time_>>8;p[43]=boss.pops;p[44]=boss.glow;{s16 x=0,y=0;u8 k=mission==2&&boss.on&&swims(boss.path-boss.glow*10,&x,&y);p[45]=k;p[46]=x>>5;p[47]=y>>4;}p[48]=boss.wait>>2;p[49]=boss.to;p[50]=boss.x>>5;p[51]=boss.y>>4;p[52]=race.on;p[53]=race.win;p[54]=race.s>>8;p[55]=race.rs>>8;p[56]=race.x>>4;p[57]=race.y>>4;{s16 x=0,y=0,i;u16 k=(race.s+AHEAD>>7)+1;for(i=0;i<6;i++,k++)if(thing(k,&x,&y)==1)break;p[58]=x>>4;p[59]=y>>4;}p[60]=nova;p[61]=boss.pops;p[62]=race.done;p[63]=boss.sp;p[64]=boss.lanes;p[65]=boss.sy>>4;}
static void end_picture(void){finish(flash_?1:mission==3&&boss.on&&boss.sp&&(boss.sp>24&&boss.sp<206||boss.sp&4)?2:0);if(flash_)flash_--;probe();}
/* the memory of the card is for one scene: 0 the title, then the missions */
static void scene(u8 n){static u8 now=255;s16 i;if(now==n)return;now=n;begin();ready();B(12);B(0);SCENE_INKS();for(i=0;i<SHEETS;i++)if(sheets[i].when>>n&1)load_sheet(sheets+i);
#ifdef SMALL_
 if(n)rock_assets();
#else
 if(n)for(i=0;i<22;i++)upload(A_COLUMNS+i,PIX,176);
#endif
}
static void mission_begin(void){
 s16 i;M_=missions+mission;colours_=mission;scene(mission+1);memset(shots,0,sizeof shots);memset(bullets,0,sizeof bullets);memset(fxs,0,sizeof fxs);memset(waves_,0,sizeof waves_);memset(&boss,0,sizeof boss);for(i=0;i<FOES;i++)foes[i].kind=GONE;
 cam=0;camp=0;made=0;event_=0;decor_=0;clock_=0;px_=40*16;py_=84*16;safe=120;dead=loop_t=0;race.on=race.done=race.win=0;nova_t=0;charge=0;boost=0;quake=0;roll_=0;time_=0;old_=255;state=PLAY;{static char line[32];const char *p=M_->name;for(i=0;i<8;i++)line[i]="MISSION "[i];line[8]='1'+mission;line[9]=line[10]=' ';for(i=11;*p;)line[i++]=*p++;line[i]=0;say(MISSION_MSG,150);}music(SONG_HARBOUR+mission);sound(V_READY);while(made<21)column(made++);
}
static void new_game(void){s16 i;for(i=0;i<6;i++)lv[i]=0;lv[P_]=1;gun=P_;helpers=quick=nova=0;shield=2-level_;lives=4-level_;score=0;mission=from_mission;if(mission){lv[P_]=lv[S_]=2;lv[T_]=1;helpers=1;}if(mission>1){lv[B_]=2;lv[L_]=1;lv[R_]=1;quick=1;}if(mission>3){lv[R_]=2;lv[B_]=3;}if(mission>2){lv[P_]=lv[S_]=3;lv[T_]=2;lv[L_]=2;helpers=2;}if(CHEAT(3)){for(i=0;i<6;i++)lv[i]=4;helpers=2;shield=quick=3;nova=2;}mission_begin();}
#ifndef DEMO_
#define DEMO_ 0
#endif
#ifndef DEMO_LINE
#define DEMO_LINE "DEMO - THE FIRST TWO MISSIONS"
#endif
#ifdef SMALL_
#define TY(y) ((y)-13)
#else
#define TY(y) (y)
#endif
static u8 menu_keys(void){u8 s=sticks(),e=s&~old_;old_=s;return e;}
/* three times up and three times down in the menu: a line with cheats, until the machine is switched off */
enum{M_START,M_MISSION,M_LEVEL,M_GPU,M_CHEAT};
static void title(void){
 static const char *const levels[]={"EASY","NORMAL","HARD"},*const cheats[]={"CHEAT OFF","ENDLESS LIVES","IMMORTAL","ALL WEAPONS"};static const char *const gpus[]={"GPU LOW","GPU MED","GPU HIGH"};static char where[]="MISSION 1";u8 at=0,e,out=0,row=0,n_,item[5],most;s16 n,i;state=TITLE;clock_=0;old_=255;camp=0;colours_=0;scene(0);music(SONG_TITLE);
 while(!out){n=elapsed();while(n--){clock_++;e=menu_keys();most=cheat_on?MISSIONS-1:reached;if(from_mission>most)from_mission=most;n_=0;item[n_++]=M_START;if(most)item[n_++]=M_MISSION;item[n_++]=M_LEVEL;item[n_++]=M_GPU;if(cheat_on)item[n_++]=M_CHEAT;if(!e)continue;
   if(e&15){if(e==(row<3?UP:DOWN)){if(++row==6){row=0;cheat_on=1;at=3;sound(PICK);continue;}}else row=e==UP;}if(e&UP)at=at?at-1:n_-1;if(e&DOWN)at=at+1==n_?0:at+1;zap(0);
   if(e&(LEFT_|RIGHT_|FIRE)){i=e&LEFT_?-1:1;if(item[at]==M_START){if(e&FIRE)out=1;}else if(item[at]==M_MISSION)from_mission=modu(from_mission+i+most+1,most+1);else if(item[at]==M_LEVEL)level_=modu(level_+i+3,3);else if(item[at]==M_GPU)gpu_=modu(gpu_+i+3,3);else cheat=(cheat+i)&3;}seed_+=clock_*7;}
  camp=clock_;begin();light();background();water();model(SUB,(160+(SIN(clock_*3)>>10))*16,(97+(SIN(clock_*5)>>12))*16,SIN(clock_*4)>>9,(SIN(clock_*3)>>7),clock_*4,256*22/10);
  ready();B(9);B(6);B(A_LOGO);W(DX(32));W(10);B(4);centre(58,DEMO_?DEMO_LINE:"UNDERSEA RACE 2087",DEMO_);centre(70,"ZBYSO AND GAABA 2027",0);where[8]='1'+from_mission;most=cheat_on?MISSIONS-1:reached;n_=0;item[n_++]=M_START;if(most)item[n_++]=M_MISSION;item[n_++]=M_LEVEL;item[n_++]=M_GPU;if(cheat_on)item[n_++]=M_CHEAT;
  for(i=0;i<n_;i++){s16 y=TY(171)-n_*10+i*10;const char *q=item[i]==M_START?"START":item[i]==M_MISSION?where:item[i]==M_LEVEL?levels[level_]:item[i]==M_GPU?gpus[gpu_]:cheats[cheat];if(at!=i||item[i]||clock_&16)centre(y,q,at==i);if(at==i&&item[i]){text(30,y,"<",1);text(124,y,">",1);}}
  
#ifdef SMALL_
  words("HOLD FIRE = CHARGE     Z = NEXT WEAPON");
#else
  rect(0,SEA,320,HIGH-SEA,MAT_FLAT);centre(SEA+5,"HOLD FIRE = CHARGE",0);
#endif
  end_picture();}
}
/* the race is over: the boat plays under the surface, fireworks, who did it all */
static void finale(void){
 static const char *const credits[][2]={
#if DEMO_
  {"END OF THE DEMO","WELL DONE, CAPTAIN"},{"THREE MORE MISSIONS","WAIT IN THE FULL GAME"},{"FINAL SCORE",0},{"A DRAGON IN THE PIPES","A FISH WITH A LANTERN"},{"AND THE GREAT RACE","WITH SUB-86"},{"ZBYSO AND GAABA","2027"},{"CODE  ART  MUSIC","CLAUDE"},{"THANK YOU","FIRE = MENU"}};
#else
  {"SUB-87 WINS THE RACE","AND THE SEA IS FREE"},{"CHAMPION OF THE DEEP","2087"},{"FINAL SCORE",0},{"ZBYSO AND GAABA","2027"},{"CODE  ART  MUSIC","CLAUDE"},{"FOR THE CARD","G3P V2"},{"THANK YOU","FOR PLAYING"},{"THE END","FIRE = MENU"}};
#endif

 u8 out=0,e;s16 n,i,k;state=FINALE;clock_=0;old_=255;camp=0;boss.on=0;colours_=0;memset(fxs,0,sizeof fxs);memset(shots,0,sizeof shots);scene(0);music(SONG_VICTORY);flash_=2;
 while(!out){n=elapsed();while(n--){clock_++;e=menu_keys();if(e&FIRE&&clock_>150)out=1;drift();if(!(clock_%(clock_<160?9:22))){s16 x=(30+rnd(260))*16,y=(56+rnd(60))*16;fx(x,y,0,0,BOOM_,0);for(i=0;i<7;i++)fx(x,y,rnd(70)-35,rnd(60)-34,i&1?HOT_:SPARK_,0);if(clock_<900&&!(clock_%3))sound(BOOM_SMALL);}}
  camp=clock_*3;begin();light();background();water();{s16 t=clock_*4,h=modu(clock_,620),x,y,a;if(h<440){x=-60+h;y=110+(SIN(t)>>10);a=COS(t)>>8;}else{a=0;x=-60;y=110;}if(h>150&&h<230){s16 q=mul(h-150,1024)/80;x=90+(mul(SIN(q),40)>>14)+((h-150)>>1);y=110-(mul(16384-COS(q),30)>>14);a=-q;}if(h>=230)x-=40;model(SUB,x*16,y*16,a,SIN(t)>>7,0,440);if(h<440){spr(GLOW1,x-(COS(a)*44>>14),y-(SIN(a)*44>>14));if(!(clock_&7))fx((x-40)*16,y*16,-20,-6,BUBBLE_,0);}}
  for(i=0;i<FXS;i++){const struct fx *f=fxs+i;s16 x=PX(f->x),y=PX(f->y);if(!f->kind)continue;if(f->kind==BOOM_)spr(BOOM0+divu(f->t,5),x,y);else if(f->kind==SPARK_)spr(SPARK0+divu(f->t,3),x,y);else if(f->kind==BUBBLE_)spr(BUBBLE0+(f->t>18),x,y);else rect(x,y,4,3,MAT_FLAT+(f->t<9?11:f->t<18?14:15));}
  ready();B(9);B(6);B(A_LOGO);W(DX(32));W(8);B(4);k=divu(clock_,210);if(k>7)k=7;centre(TY(142),credits[k][0],1);if(k==2){text(62,TY(156),digits(score,5),0);text(AFTER(92),TY(156),"0",0);}else centre(TY(156),credits[k][1],0);
#ifdef SMALL_
  words("");
#else
  rect(0,SEA,320,HIGH-SEA,MAT_FLAT);
#endif
  end_picture();}
}
static void evening(void){
 seed_=0x1d87;level_=1;for(;;){title();new_game();while(state!=TITLE){s16 n=elapsed();while(n--&&state!=TITLE){step(state==PLAY?sticks():0);if((state==OVER&&clock_>220)||(state==CLEARED&&clock_>420)){if(state==CLEARED&&mission+1<MISSIONS){mission++;if(reached<mission)reached=mission;from_mission=mission;if(shield<2-level_)shield++;mission_begin();}else{if(state==CLEARED){from_mission=0;finale();}state=TITLE;}}}
   if(state==TITLE)break;picture();panel();if(state==OVER)centre(80,"GAME OVER",1);if(state==CLEARED){centre(56,"MISSION COMPLETE",1);if(clock_>60){text(38,74,"SCORE",0);text(80,74,digits(score,5),1);text(AFTER(110),74,"0",1);}if(clock_>120){u16 t=divu(time_,50);text(38,86,"TIME",0);text(80,86,digits(divu(t,60),1),1);text(86,86,":",1);text(92,86,digits(modu(t,60),2),1);}if(clock_>200)centre(108,mission+1<MISSIONS?missions[mission+1].name:DEMO_?"END OF THE DEMO":"THE RACE IS YOURS!",0);}end_picture();}}
}
static void send_all(void){s16 i,k;for(i=0;i<sizeof materials_/6;i++){ready();B(2);B(6);for(k=0;k<6;k++)B(k==2||k==3?INK(materials_[i][k]):materials_[i][k]);}}
