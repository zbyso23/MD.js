/* BOXER LEAGUE for machines that have everything in their memory (ST, STE, Amiga): movements, models and letters go from there to the card. GPL-3.0-only. */
/* packets of a model go to its place in the card, their materials to the rows of the person */
static u8 BUFFER[240] __attribute__((aligned(4)));
static void send_model(u8 id,u16 to,const struct chunk *c,u8 rows){u16 at;const u8 *s=models+c->at;for(at=0;at<c->size;at+=240,s+=240){u16 n=c->size-at>240?240:c->size-at,i;if(!rows){part(id,to+at,s,n);continue;}memcpy(BUFFER,s,n);for(i=20;i<n;i+=24)BUFFER[i]+=rows;part(id,to+at,BUFFER,n);}}
#define HEAD_AT(n) ((n)==2?REF_BODY:BODY_SIZE)
static void load_model(u8 slot,u8 body,u8 head){send_model(1+slot,0,chunks+body,slot<<6);send_model(1+slot,HEAD_AT(slot),chunks+3+(slot==2?0:head),slot<<6);}
static void load_gym(void){send_model(2,0,chunks+CHUNK_GYM,0);}
