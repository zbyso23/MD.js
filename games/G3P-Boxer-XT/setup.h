/* BOXER LEAGUE: what the card gets once at the start, the same on every machine. GPL-3.0-only. */
static void card_ready(void){
 s16 i;ready();upload(1,PERSON_SIZE*2,1);upload(2,PERSON_SIZE*2,1);upload(3,REF_SIZE*2,1);upload(4,HALL_SIZE*2,1);upload(5,354*TIMES,8);upload(6,354*TIMES,8);upload(7,354*TIMES,8);upload(8,472*TIMES,16);send_model(4,0,chunks+CHUNK_HALL,0);for(i=0;i<4;i++)send_model(5+i,0,chunks+CHUNK_FONT+i,0);
 for(i=0;i<FLATS;i++){ready();B(2);B(6);B(192+i);B(flats[i][0]);B(flats[i][1]);B(flats[i][2]);B(flats[i][3]);B(flats[i][4]);}for(i=0;i<16;i++){ready();B(2);B(6);B(232+i);B(rounds_[i][0]!=rounds_[i][1]);B(rounds_[i][0]);B(rounds_[i][1]);B(1);B(0);}
}
