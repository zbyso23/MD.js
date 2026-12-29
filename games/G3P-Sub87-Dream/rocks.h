/* RACE SUB-87 for the ST: rock in little memory of the card. A column keeps the surface of the ceiling and of the bottom with ten points of shade, the inside is a tile; boxes and steel stand alone. GPL-3.0-only. */
static u8 solid[128][44],COLUMN[176*8] __attribute__((aligned(4)));static struct{u8 a,b,c,d;}cols[22]; /* rows a to b of the ceiling and c to d of the bottom are in the card */
static s16 edge_at(const u8 *p,u16 x){u16 i=x>>2;s16 a=p[i],b=p[i+1];return a+(mul(b-a,x&3)>>2);}
static void column(u16 c){
 u16 wx=c<<4,slot=modu(c,22);s16 i,y,k,d,t[16],b[16],top=0,least=SEA,low=SEA,most=0;const struct rock *r;u8 *q=COLUMN,*line;
 for(i=0;i<16;i++){s16 v=t[i]=edge_at(M_->ceil,wx+i);if(v>top)top=v;if(v<least)least=v;v=b[i]=SEA-edge_at(M_->floor,wx+i);if(v<low)low=v;if(v>most)most=v;}
 least=least>10?least-10:0;most=most<SEA-10?most+10:SEA;cols[slot].a=least;cols[slot].b=top;cols[slot].c=low;cols[slot].d=most;
#define TEXEL(i,y) rock_tex[((y)&63)<<6|(wx+(i))&63]
 for(y=least;y<top;y++)for(i=0;i<16;i+=2){u8 v=0x44;d=t[i]-1-y;if(d>=0)v=roof_[(d>15?15:d)<<3|TEXEL(i,y)]<<4|4;d=t[i+1]-1-y;if(d>=0)v=(v&0xf0)|roof_[(d>15?15:d)<<3|TEXEL(i+1,y)];*q++=v;}
 for(y=low;y<most;y++)for(i=0;i<16;i+=2){u8 v=0x44;d=y-b[i];if(d>=0)v=ground_[(d>15?15:d)<<3|TEXEL(i,y)]<<4|4;d=y-b[i+1];if(d>=0)v=(v&0xf0)|ground_[(d>15?15:d)<<3|TEXEL(i+1,y)];*q++=v;}
 k=q-COLUMN;for(i=0;i<k;i+=240)part(A_COLUMNS+slot,i,COLUMN+i,k-i>240?240:k-i);
 for(k=0;k<4;k++){u16 x=wx+k*4+2;s16 a=t[k*4+2],e=b[k*4+2];line=solid[(x>>2)&127];for(y=0,d=2;y<44;y++,d+=4)line[y]=d<a||d>=e;for(r=M_->rocks;r->w;r++)if(x>=r->x&&x<r->x+r->w)for(y=(r->y+1)>>2;y<(r->y+r->h+1)>>2&&y<44;y++)line[y]=r->steel==1?2:1;}
}
/* boxes of a mission are drawn once, when it begins */
static void rock_assets(void){
 const struct rock *r;s16 i,u,v,h=column_h[mission];for(i=0;i<22;i++)upload(A_COLUMNS+i,16,h);
 for(r=M_->rocks;r->w;r++)if(r->steel>1){u8 *q=room_;for(v=0;v<r->h;v++)for(u=0;u<r->w;u++){s16 f=r->w-1-u,e=r->h-1-v;u8 w,t=rock_tex[((r->y+v)&63)<<6|(r->x+u)&63];if(u<f)f=u;if(v<=e&&v<f)w=ground_[(v>15?15:v)<<3|t];else{if(f<e)e=f;w=roof_[(e>15?15:e)<<3|t];}if(u&1)*q++|=w;else *q=w<<4;}whole(A_BOX+r->steel-2,r->w,r->h,room_);}
}
static void tile(u8 id,s16 x,s16 y,s16 w,s16 h,s16 u,s16 v,u8 key){if(h<=0)return;ready();B(11);B(14);B(id);W(x);W(y-VY);W(w);W(h);W(u);W(v);B(key);}
static void rocks(void){
 u16 c=camp>>4;s16 i,x=-(s16)(camp&15);const struct rock *r;for(i=0;i<21;i++,c++,x+=16){u8 s=modu(c,22),a=cols[s].a,b=cols[s].b,e=cols[s].c,d=cols[s].d;s16 u=(c<<4)&63;tile(A_DEEP,x,0,16,a,u,0,255);tile(A_COLUMNS+s,x,a,16,b-a,0,0,4);tile(A_COLUMNS+s,x,e,16,d-e,0,b-a,4);tile(A_DEEP,x,d,16,SEA-d,u,d&63,255);}
 for(r=M_->rocks;r->w;r++){x=r->x-camp;if(r->x>=camp+320)break;if(x+(s16)r->w<=0)continue;tile(r->steel>1?A_BOX+r->steel-2:A_PLATE,x,r->y,r->w,r->h,0,0,255);}
}
