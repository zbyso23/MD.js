# G3P na Raspberry Pi Pico

Jádro karty G3P v C pro **RP2350** (Pico 2) a **RP2040** (Pico). Kreslí bajt po bajtu totéž co `optional/g3p/G3P-Core.js`, závazný popis je v [`docs/TECH_SPEC.md`](../../docs/TECH_SPEC.md). Jeden kód je pro V1, V2 Lite i V2.

Zatím jde o **měření rychlosti**: firmware přehraje nahrané scény ze skutečných her a vypíše časy. K počítači se nepřipojuje.

## Měření

1. Drž na Picu tlačítko BOOTSEL a připoj ho k USB. Objeví se disk.
2. Zkopíruj na něj `g3p_bench.uf2` pro svou desku. Pico se samo restartuje a bliká.
3. Otevři sériový port (Linux `/dev/ttyACM0`, macOS `/dev/cu.usbmodem*`, Windows COM v PuTTY, rychlost je jedno).
4. Vypíše se tabulka. Libovolná klávesa měří znovu.

| Sloupec | Význam |
|---|---|
| celkem | kreslení a převod jednoho obrazu, průměr z 60 obrazů, v ms |
| nejvic | nejpomalejší obraz |
| 3D | příkazy, matice, projekce, světlo, příprava bez výplně |
| vypln | hrany a pixely |
| prevod | plátno do formátu počítače |
| karta 25 MHz | čas, se kterým počítá emulátor; Pico by mělo být rychlejší |
| spravne | kolik obrazů má stejný otisk jako v emulátoru, má být 60 z 60 |

Měří se jedno jádro. Druhé je zatím volné a sběrnice počítače v číslech není.

## Soubory

- `src/g3p.c`: příkazy, úseky, trojúhelníky, prostor. `src/pack.c`: převody obrazu. `src/g3p.h`: rozhraní.
- `bench/main.c`: měřicí firmware. `bench/scene.h`: přehrání scény a kontrola otisků.
- `bench/record.cjs`: nahraje scény z her v emulátorech, `bench/scenes/`: nahrané scény (BOXER na pěti strojích, SUB-87 na 7800).
- `check/check.cjs`: porovnání s `G3P-Core.js`, stačí gcc a Node.
- `qemu.sh`: tentýž kód jako program pro Cortex-M33 a M0+ v QEMU, kontroluje obrazy a počítá instrukce.

## Sestavení

```
export PICO_SDK_PATH=/cesta/k/pico-sdk
cmake -B build/pico2 -DPICO_BOARD=pico2 && cmake --build build/pico2
cmake -B build/pico -DPICO_BOARD=pico && cmake --build build/pico
```

Pico (RP2040) má 264 KB RAM, scéna pro Amigu proto jen na Picu 2.

## Rychlost v kódu

- Program jádra běží ze SRAM, ve flash jsou jen scény.
- Běžná čísla jdou 32bitovou cestou, 64 bitů se použije jen pro krajní souřadnice. Výsledek je stejný.
- Materiál se vzorem po jednom pixelu (šachovnice, pruhy) je stejně rychlý jako plná barva: řádek je jeden opakovaný bajt.

Instrukce na obraz v tisících podle `qemu.sh`. **Není to čas**, jeden takt na instrukci nestačí a dělení na RP2040 je v QEMU programové:

| Scéna | Trojúhelníků | Cortex-M33 | Cortex-M0+ |
|---|---:|---:|---:|
| BOXER, Atari XE | 603 | 865 | 1842 |
| BOXER, C64 | 602 | 837 | 1790 |
| BOXER, ZX Spectrum | 614 | 1013 | 2000 |
| BOXER, 7800 Dream | 1769 | 2184 | 4912 |
| SUB-87, 7800 Dream | 135 | 685 | 1157 |
| BOXER, Amiga 500 | 1782 | 2684 | 5781 |
