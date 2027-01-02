/* SuperXT DREAM demo, the host side on SX86: puts the program into the card, starts it, then passes keys and the clock
 * mode once a picture. */
int keys;
int mode = 1;
int wanted;

int main() {
    asm("mov ax,0x2000");
    asm("mov es,ax");
    asm("xor si,si");
    asm("mov ah,5");          /* CARD_LOAD */
    asm("int 0x61");
    asm("mov ah,6");          /* CARD_START */
    asm("int 0x61");
    asm("sti");
    while (1) {
        asm("hlt");           /* wait for the next picture */
        keys = inb(0x60);
        wanted = inb(0x64);
        if (wanted < 3 && wanted != mode) {
            mode = wanted;
            asm("mov bx,[g_mode]");
            asm("mov ax,0xD001");
            asm("int 0x60");
        }
        asm("mov bx,[g_keys]");
        asm("mov ah,8");      /* CARD_SUBMIT */
        asm("int 0x61");
    }
    return 0;
}
