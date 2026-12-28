/* První program: co všechno umí knihovna */
int main(void) {
  int i;

  cls(0);
  print(8, 8, "AHOJ Z CECKA!", 1);
  for (i = 1; i < 16; i++) box(i * 19, 30, 16, 40, i);      /* všech 16 barev */
  for (i = 0; i < 320; i += 8) line(160, 180, i, 90, 1 + i / 22);
  circle(40, 140, 25, 5);
  disc(280, 140, 25, 2);
  print(8, 190, "ZMACKNI KLAVESU", 7);

  for (i = 0; !key(); i++) {
    vsync();                       /* počkej na další snímek */
    number(200, 8, i, 3);
    if (i < 30) sound(0, 300 + i * 20, 12);
    if (i == 30) sound(0, 0, 0);
  }
  return 0;
}
