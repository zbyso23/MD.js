/* What the program of the 68000 leaves for the 8088 in the memory of the card, for AdLib and Sound Blaster (boot.asm reads it in its loop).
 * MAIL: 0 number of the music step, 1 lead, 2 arpeggio, 3 bass (a note, 0 silent, 255 leave it), 4 drum, 5 number of the sound, 6 the sound, 7 its rank.
 * SB is set by the 8088: a Sound Blaster plays the digital sounds, the Dream keeps still with them. GPL-3.0-only. */
#define MAIL ((volatile u8*)0x7ee02)
#define SB (*(volatile u8*)0x7ee10)
static void mus(u8 lead,u8 arp,u8 bass,u8 drum_){MAIL[1]=lead;MAIL[2]=arp;MAIL[3]=bass;MAIL[4]=drum_;MAIL[0]++;}
static void sfx(u8 n,u8 rank){MAIL[6]=n;MAIL[7]=rank;MAIL[5]++;}
