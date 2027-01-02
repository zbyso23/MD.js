# SuperXT DREAM 33/50 MHz
## Kompletní technická specifikace virtuálního počítače
### SuperXT + Dream Game Card + G3P V3 + DreamCodec + DTC
### Konsolidovaná specifikace v1.1 (2027-01-02)

v1.1 = v1.0 + samostatný dokument DTC + závazné režimy taktu (kapitola 5A). Kde se liší, platí v1.1.
Nerozhodnuté body jsou v [`ROZBOR.md`](ROZBOR.md).

---

# 1. KONCEPCE SYSTÉMU

SuperXT DREAM je alternativně-historický šestnáctibitový počítač
z přelomu osmdesátých a devadesátých let, určený pro hry,
multimédia, programování, grafiku, hudební produkci a běžné
pracovní aplikace.

Základem systému je evolučně rozšířená architektura procesoru
Intel 8086 pracující výhradně v Real Mode.

Hostitelský počítač je doplněn autonomní multimediální kartou
Dream Game Card obsahující vlastní procesor Motorola M68000-D,
grafický akcelerátor G3P V3, hybridní zvukový subsystém,
diskový řadič, hardwarové kompresní jednotky a vlastní paměti.

Architektura je od počátku navržena s ohledem na jednoduchou,
rychlou a deterministickou emulaci na současných počítačích.

## 1.1 Konstrukční principy

- Jediná hardwarová konfigurace se třemi režimy taktu: COMPAT, STANDARD, TURBO.
- Čistá šestnáctibitová architektura.
- Výhradně Real Mode.
- Zachování charakteru programování 8086 a M68000.
- Vlastní rozšíření instrukčních sad.
- Specializované hardwarové akcelerátory.
- Autonomní DMA přenosy.
- Distribuovaná paměťová architektura.
- Hardwarová komprese a dekomprese.
- Asynchronní spolupráce jednotlivých zařízení.
- Deterministické časování.
- Nízké nároky na hostitelský počítač.
- Plná programovatelnost hardware.
- Headless provoz.
- Kompletní MCP rozhraní.
- Připravenost pro vlastní BIOS, operační systém a SDK.

## 1.2 Záměrně nezaváděné technologie

- Protected Mode.
- Virtual 8086 Mode.
- Paging.
- MMU hostitelského procesoru.
- Privilege rings.
- GDT a LDT.
- 32bitový režim x86.
- PCI.
- USB.
- Spekulativní vykonávání instrukcí.
- Programovatelné grafické shadery.
- Povinný JIT překladač.
- Povinná akcelerace GPU hostitelského počítače.
- Simulace jednotlivých elektrických stavů sběrnic.
- Simulace výrobních chyb původních procesorů.

Procesory SX86, SX87 a M68000-D představují virtuální
rozšířené varianty historických architektur.

Úplná cyklová a binární kompatibilita se všemi historickými
počítači není požadována.

---

# 2. SOUHRNNÁ HARDWAROVÁ KONFIGURACE

## 2.1 SuperXT — základní deska

| Komponenta          | Specifikace                         |
|---------------------|-------------------------------------|
| CPU                 | SX86, rozšířený Intel 8086          |
| Takt                | 16 / 33 / 50 MHz (kapitola 5A)      |
| FPU                 | SX87, rozšířený Intel 8087          |
| Datová sběrnice     | 16 bitů                             |
| Adresní sběrnice    | 20 bitů                             |
| Režim CPU           | Real Mode                           |
| Base RAM            | 640 KiB, 0-WS                       |
| EMS RAM             | 4 MiB                               |
| System BIOS         | 64 KiB                              |
| NVRAM               | 8 KiB                               |
| Systémová sběrnice  | SuperISA 16bit, 8/16/25 MHz         |
| PIC                 | 2× 8259 kompatibilní                |
| PIT                 | 8254 kompatibilní                   |
| RTC                 | Hodiny reálného času                |
| Klávesnice          | XT/AT kompatibilní                  |
| Myš                 | PS/2                                |
| Joysticky           | 2× digitální / analogové            |
| Gamepady            | 2× šestitlačítkové                  |
| Sériové porty       | 2× UART                             |
| Paralelní port      | LPT                                 |
| Základní zvuk       | PC Speaker                          |
| Síť                 | DreamLink 10 Mbit/s                 |

## 2.2 Dream Game Card

| Komponenta          | Specifikace                         |
|---------------------|-------------------------------------|
| Koprocesor          | Motorola M68000-D                   |
| Takt                | 8 / 16 / 25 MHz                     |
| Fast RAM            | 512 KiB                             |
| GPU                 | G3P V3                              |
| VRAM                | 1 MiB                               |
| Z-RAM               | 512 KiB                             |
| LightCLUT           | 64 KiB                              |
| BlendCLUT           | 64 KiB                              |
| DTC Interp. CLUT    | 64 KiB                              |
| DTC Texture Cache   | 1 KiB                               |
| Sprite OAM          | 8 KiB                               |
| Copper              | Programovatelný rasterový řadič     |
| Paralax             | 8 vrstev                            |
| Sprity              | 256 hardwarových objektů            |
| DMA                 | SuperDMA, 8 kanálů                  |
| Kompresní jednotka  | DreamCodec DCC-1                    |
| DCC SRAM            | 72 KiB                              |
| Grafická komprese   | DTC2 a DTC4                         |
| Audio FM            | Yamaha OPL2                         |
| Audio PSG           | 2× Atari POKEY                      |
| Audio Synth         | MOS SID 6581 + MOS SID 8580         |
| Audio Sampling      | 2× 12bit PCM/ADPCM                  |
| Audio Mix           | 16bit stereo                        |
| MIDI                | MPU-401 UART kompatibilní           |
| Disk Cache          | 128 KiB                             |
| Game ROM            | 1 MiB                               |
| Game Disk           | 8 MiB                               |
| Video BIOS          | 32 KiB                              |
| Dream Option ROM    | 16 KiB                              |
| FDD                 | 2× 720 KiB / 1,44 MB                |
| HDD                 | 2× až 32 MiB                        |

---

# 3. HOSTITELSKÝ PROCESOR SX86

## 3.1 Základní architektura

SX86 vychází z procesoru Intel 8086 doplněného o vybrané
instrukce 80186 a vlastní specializovaná rozšíření.

- 16bitová ALU.
- 16bitová externí datová sběrnice.
- 20bitová fyzická adresní sběrnice.
- Adresní prostor 1 MiB.
- Real Mode.
- Segmentované adresování.
- Takt 16 / 33 / 50 MHz.
- Programově přepínatelný takt.
- Deterministický model vykonávání instrukcí.
- Automatická synchronizace s SX87.

## 3.2 Registry

Univerzální registry:

- AX, BX, CX, DX.
- AH, AL, BH, BL, CH, CL, DH, DL.

Indexové registry:

- SI, DI.
- BP, SP.

Segmentové registry:

- CS, DS, ES, SS.

Řídicí registry:

- IP.
- FLAGS.

Podporované 32bitové dvojice:

- DX:AX.
- BX:CX.
- DI:SI.

32bitové dvojice slouží pro rozšířené matematické
a datové operace bez zavedení 32bitového režimu CPU.

## 3.3 Převzaté instrukce 80186

- PUSHA.
- POPA.
- PUSH immediate.
- ENTER.
- LEAVE.
- INSB.
- INSW.
- OUTSB.
- OUTSW.
- IMUL s bezprostředním operandem.
- Posuny a rotace s bezprostředním počtem bitů.

## 3.4 SX86 Extended Instruction Set

Pro vlastní rozšíření je rezervován prefix 0Fh.

### Paměťové operace

| Instrukce | Funkce                         |
|-----------|--------------------------------|
| XMOV      | Kopírování bloku               |
| XMOVR     | Kopírování s překryvem         |
| XFILL     | Vyplnění bloku                 |
| XZERO     | Vynulování bloku               |
| XCMP      | Porovnání bloků                |
| XFIND     | Vyhledání hodnoty              |
| XSWAP     | Výměna bloků                   |
| XBSWAP    | Změna endianity pole slov      |
| XSTRLEN   | Délka řetězce s limitem        |
| XCRC16    | Kontrolní součet               |

### Celočíselná matematika

| Instrukce | Funkce                         |
|-----------|--------------------------------|
| XMIN      | Minimum                        |
| XMAX      | Maximum                        |
| XCLAMP    | Omezení rozsahu                |
| XABS      | Absolutní hodnota              |
| XSIGN     | Znaménko                       |
| XSATADD   | Saturované sčítání             |
| XSATSUB   | Saturované odčítání            |
| XMAC      | Multiply-accumulate            |
| XISQRT    | Celočíselná odmocnina          |
| XMULQ     | Fixed-point násobení           |
| XDIVQ     | Fixed-point dělení             |
| XLERP     | Lineární interpolace           |
| XROL32    | Rotace 32bitové dvojice        |
| XSHL32    | Posun dvojice doleva           |
| XSHR32    | Posun dvojice doprava          |

### Herní matematika

| Instrukce | Funkce                         |
|-----------|--------------------------------|
| XSIN      | Sinus                          |
| XCOS      | Kosinus                        |
| XSINCOS   | Sinus a kosinus                |
| XATAN2    | Úhel podle vektoru             |
| XDIST2    | Vzdálenost ve 2D               |
| XDIST3    | Vzdálenost ve 3D               |
| XDOT2     | Skalární součin 2D             |
| XDOT3     | Skalární součin 3D             |
| XCROSS3   | Vektorový součin               |
| XNORM3    | Normalizace vektoru            |
| XROT2     | Rotace bodu                    |
| XRAND     | Deterministický PRNG           |

### Synchronizace a akcelerátory

| Instrukce | Funkce                         |
|-----------|--------------------------------|
| XWAITIRQ  | Čekání na přerušení            |
| XWAITGPU  | Čekání na GPU                  |
| XWAITDMA  | Čekání na DMA                  |
| XWAITDCC  | Čekání na DreamCodec           |
| XWAITVBL  | Čekání na VBlank               |
| XWAITMSG  | Čekání na zprávu               |
| XSLEEP    | Uspání na počet taktů          |
| XYIELD    | Předání řízení plánovači       |
| XSIGNAL   | Odeslání události              |
| XSUBMIT   | Odeslání Command Listu         |
| XCALL     | Volání rozšířené služby        |

Binární kódování vlastních instrukcí SX86 i M68000-D je v [`ABI-ISA.md`](ABI-ISA.md).

### 32bitová sada

SX86 má z 80386 32bitové registry přes prefix 66h, násobení a dělení, MOVZX/MOVSX, SHLD/SHRD,
bitové instrukce a blízké podmíněné skoky. M68000-D má 32bitové MULx.L a DIVx.L z 68020.
Obě strany mají instrukce pro int8 vektory a čtveřice bajtů. Přesný seznam: [`ABI-ISA.md`](ABI-ISA.md).

## 3.5 Reprezentace úhlů

Úhly používají 16bitovou cyklickou reprezentaci.

| Hodnota | Úhel    |
|---------|---------|
| 0000h   | 0°      |
| 2000h   | 45°     |
| 4000h   | 90°     |
| 8000h   | 180°    |
| C000h   | 270°    |
| FFFFh   | ~360°   |

Přetečení 16bitové hodnoty přirozeně realizuje cyklickou rotaci.

Sinus a kosinus používají deterministické LUT s celočíselnou
interpolací a výstupem Q1.15.

---

# 4. MATEMATICKÝ KOPROCESOR SX87

SX87 vychází z programátorského modelu Intel 8087.

## 4.1 Parametry

- Synchronní takt 16/33/50 MHz.
- Osm interních registrů.
- Zásobníková organizace x87.
- Interní přesnost IEEE 754 binary64.
- Podpora Int16, Int32, Float32 a Float64.
- Automatická synchronizace závislých instrukcí.
- Zjednodušené výjimky.
- Definované chování při dělení nulou.
- Deterministické zaokrouhlování.

Nativní 80bitová přesnost historického x87 není požadována.

## 4.2 Instrukce

Základní operace:

- FLD, FST, FSTP.
- FILD, FIST, FISTP.
- FADD, FSUB, FMUL, FDIV.
- FSQRT.
- FABS, FCHS.
- FCOM, FCOMP.
- FXCH.
- FLD1, FLDZ, FLDPI.

Rozšířené operace:

- FSIN.
- FCOS.
- FSINCOS.
- FATAN2.
- FMIN.
- FMAX.
- FCLAMP.
- FLERP.
- FRSQRT.
- FDOT3.
- FNORM3.

## 4.3 Využití

- Fyzika.
- Kolize.
- Výpočty kamery.
- Trigonometrie.
- Vědecké výpočty.
- CAD.
- Simulace.
- Vývojářské nástroje.
- Matematicky náročné aplikace.

---

# 5. SYSTÉMOVÁ SBĚRNICE SUPERISA

## 5.1 Parametry

| Parametr               | COMPAT  | STANDARD | TURBO   |
|------------------------|---------|----------|---------|
| CPU                    | 16 MHz  | 33 MHz   | 50 MHz  |
| SuperISA               | 8 MHz   | 16 MHz   | 25 MHz  |
| Datová šířka           | 16 bitů | 16 bitů  | 16 bitů |
| Teoretický burst limit | 16 MB/s | 32 MB/s  | 50 MB/s |

- 16bitové paměťové přenosy.
- 16bitové I/O přenosy.
- Podpora 8bitových zařízení.
- Podpora autonomního DMA.
- Deterministická arbitráž.
- Programovatelná priorita zařízení.
- Podpora přerušení.

Adresní prostor SX86 využívá pouze A0–A19.

Rozšířené fyzické adresování DMA je realizováno prostřednictvím
identifikátorů paměťových prostorů a jejich fyzických offsetů.

Uvedené propustnosti představují maximální rychlost
sekvenčního přenosu dat.

Běžné CPU instrukce mají vlastní virtuální časování.

---

# 5A. REŽIMY TAKTU (závazné)

| Komponenta      | COMPAT  | STANDARD | TURBO   |
|-----------------|---------|----------|---------|
| SX86            | 16 MHz  | 33 MHz   | 50 MHz  |
| SX87            | 16 MHz  | 33 MHz   | 50 MHz  |
| SuperISA        | 8 MHz   | 16 MHz   | 25 MHz  |
| M68000-D        | 8 MHz   | 16 MHz   | 25 MHz  |
| G3P V3          | 8 MHz   | 16 MHz   | 25 MHz  |
| SuperDMA        | 8 MHz   | 16 MHz   | 25 MHz  |
| DreamCodec      | 8 MHz   | 16 MHz   | 25 MHz  |
| DTC             | 8 MHz   | 16 MHz   | 25 MHz  |
| Video výstup    | 60 Hz   | 60 Hz    | 60 Hz   |
| Audio výstup    | 48 kHz  | 48 kHz   | 48 kHz  |
| SuperISA maximum| 16 MB/s | 32 MB/s  | 50 MB/s |

## Rozpočet na snímek při 60 Hz

| Procesor       | COMPAT  | STANDARD | TURBO   |
|----------------|--------:|---------:|--------:|
| SX86 cyklů     | 266 667 | 550 000  | 833 333 |
| M68000-D cyklů | 133 333 | 266 667  | 416 667 |
| Relativní takt SX86 | 32 % | 66 %   | 100 %   |

## Na taktu nezávisí

OPL2, POKEY, SID, přehrávání PCM a ADPCM, MIDI, RTC a systémové časovače, video scanout a VBlank,
rychlost otáčení disket, obsluha vstupních zařízení.

## Přepínání

    mov ax, 0D001h   ; AH=D0h systémové informace, AL=01h nastavit režim
    mov bx, 0        ; 0 COMPAT, 1 STANDARD, 2 TURBO
    int 60h

Režim se přepne při nejbližším VBlanku, bez restartu a bez ztráty obsahu paměti.
U této služby nese BX parametr, ne identifikátor požadavku (výjimka z kapitoly 36.3).

COMPAT je režim zvýšené dobové kompatibility. Nezaručuje úplnou kompatibilitu s časováním XT
ani plynulost každé hry.

## Cíle výstavních her

| Režim    | Rozlišení | FPS |
|----------|-----------|----:|
| COMPAT   | 320×180   | 30  |
| STANDARD | 640×360   | 30  |
| TURBO    | 640×360   | 60  |

---

# 6. KOMPLETNÍ PAMĚŤOVÁ ARCHITEKTURA

## 6.1 Přehled fyzických pamětí

| Paměť                  | Kapacita | Umístění          |
|------------------------|---------:|-------------------|
| Base RAM               | 640 KiB  | Základní deska    |
| EMS RAM                | 4096 KiB | Základní deska    |
| M68000 Fast RAM        | 512 KiB  | Dream Game Card   |
| G3P VRAM               | 1024 KiB | Dream Game Card   |
| G3P Z-RAM              | 512 KiB  | Dream Game Card   |
| LightCLUT              | 64 KiB   | Dream Game Card   |
| BlendCLUT              | 64 KiB   | Dream Game Card   |
| DTC Interpolation CLUT | 64 KiB   | Dream Game Card   |
| DTC Texture Cache      | 1 KiB    | Dream Game Card   |
| Sprite OAM             | 8 KiB    | Dream Game Card   |
| DreamCodec SRAM        | 72 KiB   | Dream Game Card   |
| Disk Cache             | 128 KiB  | Dream Game Card   |
| NVRAM                  | 8 KiB    | Základní deska    |
| Game ROM               | 1024 KiB | Dream Game Card   |
| System BIOS            | 64 KiB   | Základní deska    |
| Video BIOS             | 32 KiB   | Dream Game Card   |
| Dream Option ROM       | 16 KiB   | Dream Game Card   |
| Game Disk              | 8192 KiB | Dream Game Card   |

## 6.2 Souhrn kapacit

| Kategorie                           | Kapacita  |
|-------------------------------------|----------:|
| Hostitelská pracovní RAM            | 4736 KiB  |
| Pracovní RAM Dream Game Card        | 2449 KiB  |
| Celková pracovní RAM                | 7185 KiB  |
| NVRAM                               | 8 KiB     |
| Game ROM                            | 1024 KiB  |
| Firmware ROM                        | 112 KiB   |
| Vestavěný Game Disk                 | 8192 KiB  |
| Celková uvedená fyzická kapacita    | 16521 KiB |

Do součtu nejsou zahrnuty drobné interní registry, FIFO,
paletové registry, metadata cache, řídicí fronty a externí média.

---

# 7. PAMĚŤOVÁ MAPA SX86

| Adresní rozsah | Velikost | Obsah                          |
|----------------|---------:|--------------------------------|
| 00000h–9FFFFh  | 640 KiB  | Base RAM                       |
| A0000h–AFFFFh  | 64 KiB   | Grafická apertura              |
| B0000h–B7FFFh  | 32 KiB   | Monochromatická grafika/text   |
| B8000h–BFFFFh  | 32 KiB   | Barevný text/CGA               |
| C0000h–C7FFFh  | 32 KiB   | Video BIOS                     |
| C8000h–CBFFFh  | 16 KiB   | Dream Option ROM               |
| CC000h–CFFFFh  | 16 KiB   | Expansion ROM                  |
| D0000h–DFFFFh  | 64 KiB   | Dream Game Card UMA Window     |
| E0000h–EFFFFh  | 64 KiB   | EMS Page Frame                 |
| F0000h–FFFFFh  | 64 KiB   | System BIOS                    |

## 7.1 Base RAM

640 KiB přímo adresovatelné konvenční paměti.

Doporučené využití:

- Operační systém.
- Programový kód.
- Herní logika.
- AI.
- Fyzika.
- Kolize.
- Aktivní herní svět.
- Uživatelské rozhraní.
- Stack a heap.
- Command Listy.
- Komunikační struktury.

Grafická a zvuková data mohou být umístěna přímo
v pamětech Dream Game Card nebo EMS.

## 7.2 EMS RAM

- Kapacita 4 MiB.
- 256 fyzických stránek.
- Velikost stránky 16 KiB.
- Čtyři nezávislá mapovací okna.
- Page Frame 64 KiB.
- Přímý fyzický přístup DMA.
- Softwarová kompatibilita s principem LIM EMS.
- BIOS/driver API prostřednictvím INT 67h.

| Okno | Adresní rozsah |
|------|----------------|
| EMS0 | E0000h–E3FFFh  |
| EMS1 | E4000h–E7FFFh  |
| EMS2 | E8000h–EBFFFh  |
| EMS3 | EC000h–EFFFFh  |

Přepnutí stránky pouze mění mapování paměti.

DMA pracuje s celými 4 MiB EMS bez závislosti
na aktuálně mapovaných stránkách.

## 7.3 Dream Game Card UMA Window

64KiB bankované okno na adrese D0000h–DFFFFh.

Registr UMA_BANK na portu 0304h.

Navržené kódování:

- Bity 0–7: číslo banky.
- Bity 8–15: identifikátor paměťového prostoru.

| Prostor        | Počet bank |
|----------------|-----------:|
| Fast RAM       | 8          |
| VRAM           | 16         |
| Z-RAM          | 8          |
| Light/Blend CLUT| 2         |
| Disk Cache     | 2          |
| Game ROM       | 16         |
| Game Disk      | 128        |
| DTC CLUT       | 1          |

Přepnutí banky nevyžaduje kopírování paměti.

---

# 8. MOTOROLA M68000-D

## 8.1 Parametry

- Takt 8 / 16 / 25 MHz.
- 16bitová externí datová sběrnice.
- 24bitový adresní prostor.
- Osm 32bitových datových registrů D0–D7.
- Osm 32bitových adresních registrů A0–A7.
- Lokální Fast RAM 512 KiB.
- Přímé napojení na G3P V3.
- Přímé napojení na Audio Engine.
- Přímé napojení na SuperDMA a DreamCodec.
- Samostatné vykonávání programu.
- Big Endian.

## 8.2 Úlohy

- Transformace vrcholů.
- Perspektivní projekce.
- Ořezávání polygonů.
- Výpočet osvětlení.
- Geometrické animace.
- Příprava grafických Command Listů.
- Řízení diskového streamingu.
- Řízení kompresních jednotek.
- Hudební sekvencer.
- Správa audio bufferů.
- Pomocné matematické výpočty.

## 8.3 Paměťová mapa

| Adresa             | Velikost | Obsah                  |
|--------------------|---------:|------------------------|
| $000000–$07FFFF    | 512 KiB  | Fast RAM               |
| $080000–$17FFFF    | 1 MiB    | G3P VRAM               |
| $180000–$18FFFF    | 64 KiB   | LightCLUT              |
| $190000–$19FFFF    | 64 KiB   | BlendCLUT              |
| $1A0000–$1BFFFF    | 128 KiB  | Disk Cache             |
| $1C0000–$1CFFFF    | 64 KiB   | Komunikační alias      |
| $1D0000–$1D1FFF    | 8 KiB    | Sprite OAM             |
| $200000–$2FFFFF    | 1 MiB    | Game ROM               |
| $300000–$37FFFF    | 512 KiB  | Z-RAM                  |
| $380000–$38FFFF    | 64 KiB   | DCC Block Buffer       |
| $390000–$390FFF    | 4 KiB    | DCC Dictionary         |
| $391000–$391FFF    | 4 KiB    | DCC Hash Table         |
| $3A0000–$3AFFFF    | 64 KiB   | DTC CLUT               |
| $400000–$BFFFFF    | 8 MiB    | Game Disk              |
| $DFF000–$DFF0FF    | 256 B    | G3P V3 registry        |
| $DFF100–$DFF1FF    | 256 B    | Audio registry         |
| $DFF200–$DFF23F    | 64 B     | Disk a IRQ             |
| $DFF300–$DFF3FF    | 256 B    | SuperDMA               |
| $DFF400–$DFF4FF    | 256 B    | Host komunikace        |
| $DFF500–$DFF51F    | 32 B     | DreamCodec             |
| $DFF600–$DFF63F    | 64 B     | DTC                    |

Komunikační okno je alias vyhrazené 64KiB oblasti Fast RAM.

Interní paměti DCC jsou přístupné pouze v diagnostickém
režimu při neaktivní jednotce.

DTC Texture Cache není přímo programově adresovatelná.

## 8.4 Rozšířené instrukce M68000-D

Pro vlastní instrukce se používá vyhrazený prostor A-line.

### Geometrická jednotka

| Instrukce     | Funkce                         |
|---------------|--------------------------------|
| D.MATID       | Jednotková matice              |
| D.MATMUL      | Násobení matic                 |
| D.MATROT      | Rotační matice                 |
| D.MATINV      | Inverze podporované matice     |
| D.TRANSFORM   | Transformace pole vrcholů      |
| D.PROJECT     | Perspektivní projekce          |
| D.CLIP        | Ořezání polygonů               |
| D.CULL        | Backface culling               |
| D.LIGHT       | Osvětlení vrcholů              |
| D.NORMAL      | Výpočet normál                 |
| D.SORTZ       | Hloubkové řazení               |
| D.SKIN        | Skeletální transformace        |
| D.MORPH       | Interpolace geometrie          |
| D.INSTANCE    | Dávkové transformace objektů   |

### Datové operace

- D.COPY.
- D.FILL.
- D.SWAP16.
- D.SWAP32.
- D.PLANAR.
- D.CHUNKY.
- D.SUBMIT.
- D.WAIT.

Kompresní a dekompresní operace používají prostřednictvím
SDK společný hardware DreamCodec a DTC.

---

# 9. G3P V3 — GRAFICKÝ AKCELERÁTOR

## 9.1 Výstupní režimy

| Režim         | Rozlišení    | Barev |
|---------------|--------------|------:|
| TEXT 40       | 40×25 znaků  | 16    |
| TEXT 80       | 80×25 znaků  | 16    |
| TEXT 90       | 90×45 znaků  | 256   |
| CGA           | 320×200      | 4     |
| CGA HIRES     | 640×200      | 2     |
| EGA           | 320×200      | 16    |
| EGA HIRES     | 640×350      | 16    |
| VGA MODE 13h  | 320×200      | 256   |
| DREAM LOW     | 320×180      | 256   |
| DREAM HIGH    | 640×360      | 256   |
| DREAM MONO    | 1280×720     | 2 z palety |

Výchozí herní režim:

- 640×360.
- 16:9.
- Čtvercové pixely.
- 8 bpp.
- 60 Hz.
- Paleta 256 barev z 262 144 barev.
- RGB666.
- Celočíselné škálování 3× do 1080p.
- Celočíselné škálování 6× do 4K.

Historické režimy jsou prioritně kompatibilní na úrovni
BIOSu a paměťového formátu.

## 9.1A DREAM MONO a overlay

DREAM MONO zobrazuje dvě barvy. Každou lze libovolně zvolit z palety a paleta je volitelná.
Bitmapa zabírá 112,5 KiB na jeden buffer.

Overlay je samostatná obrazová vrstva pro splash obrazovky, cutscény a UI. G3P V3 do ní má plný
přístup: kreslicí příkazy ji mohou mít jako cíl stejně jako back buffer.

Nad DREAM MONO má overlay 640×360, 8 bpp (225 KiB), zobrazený 2× na 1280×720, s vlastními 256 barvami
a průhledným indexem. Dva mono buffery a overlay zaberou 450 KiB z 1 MiB VRAM.

## 9.2 VRAM

Celková kapacita 1 MiB.

Výchozí rozložení 640×360×8 bpp:

| Oblast                  | Velikost |
|-------------------------|---------:|
| Front Buffer            | 225 KiB  |
| Back Buffer             | 225 KiB  |
| Overlay Buffer          | 225 KiB  |
| Texture & Sprite Cache  | 349 KiB  |

Při vypnutí bitmapového overlaye zbývá 574 KiB
pro textury, sprity, tilemapy a další grafické podklady.

Všechny grafické buffery mají programovatelnou:

- Počáteční adresu.
- Šířku.
- Výšku.
- Stride.
- Výřez.
- Formát.

## 9.3 Z-RAM

Samostatná paměť 512 KiB.

| Režim při 640×360 | Spotřeba | Zbývá   |
|-------------------|---------:|--------:|
| OFF               | 0 KiB    | 512 KiB |
| 8bit Z-buffer     | 225 KiB  | 287 KiB |
| 16bit Z-buffer    | 450 KiB  | 62 KiB  |

Podporované funkce:

- Depth test.
- Depth write.
- Depth bias.
- Programovatelná porovnávací funkce.
- 1bitový stencil buffer.
- Pomocná grafická paměť při vypnutém Z-bufferu.

Režimy, jejichž plný hloubkový buffer přesahuje 512 KiB,
použijí menší viewport nebo nižší přesnost.

## 9.4 Grafická pipeline

1. Transformované vrcholy.
2. Triangle setup.
3. Scissor rectangle.
4. Rasterizace.
5. Interpolace UV.
6. Volitelná perspektivní korekce.
7. UV warp.
8. RAW8 / DTC2 / DTC4 texture fetch.
9. Test průhlednosti.
10. Z-test a stencil.
11. Gouraudova interpolace.
12. Bayer dithering.
13. LightCLUT / Fog.
14. BlendCLUT.
15. Zápis framebufferu.
16. Zápis hloubky.

Podporované režimy:

- Wireframe.
- Flat shading.
- Gouraud shading.
- Unlit.
- Afinní texturování.
- Perspektivně korektní texturování.
- Barevné osvětlení.
- Vzdálenostní mlha.
- Poloprůhlednost.
- Aditivní efekty.
- Stíny.
- UV deformace.
- Billboardy.
- Instancing.

## 9.5 LightCLUT

Dedikovaná SRAM 64 KiB.

Organizace:

    LightCLUT[16][16][256]

- 16 světelných bank.
- 16 úrovní intenzity.
- 256 vstupních barev.
- 256 výsledných paletových indexů.

Využití:

- Barevná světla.
- Oheň.
- Studené světlo.
- Výstřely.
- Noční režimy.
- Mlha.
- Podvodní režimy.
- Celkové barevné tónování.

4×4 Bayer dithering umožňuje prostorovou interpolaci
mezi sousedními úrovněmi intenzity.

## 9.6 BlendCLUT

Dedikovaná SRAM 64 KiB.

Organizace:

    BlendCLUT[256][256]

Podporované výpočty prostřednictvím tabulky:

- Průhlednost.
- Aditivní blending.
- Násobení barev.
- Ztmavení.
- Zesvětlení.
- Speciální barevné efekty.

V jednom okamžiku je dostupná jedna kompletní
programovatelná BlendCLUT.

Další tabulky lze připravovat v EMS, Fast RAM nebo Game ROM
a přenášet prostřednictvím DMA.

## 9.7 Grafické příkazy

    CLEAR
    CLEAR_Z
    FILLRECT
    LINE
    TRI_FLAT
    TRI_GOURAUD
    TRI_TEX
    TRI_TEX_LIT
    TRI_TEX_BLEND
    QUAD
    SPRITE
    SPRITE_SCALE
    SPRITE_ROT
    SPRITE_BATCH
    TILEMAP
    SPAN
    COLUMN
    WARP
    COPYRECT
    PALSET
    PALFADE
    SET_VIEWPORT
    SET_SCISSOR
    SET_TEXTURE
    SET_LIGHT
    SET_BLEND
    SET_DEPTH
    SET_STENCIL
    FENCE
    FLIP
    END

---

# 10. DREAM COPPER

Programovatelný rasterový řadič vykonávající příkazy
synchronizované s obrazovým výstupem.

## 10.1 Instrukce

| Instrukce | Funkce                        |
|-----------|-------------------------------|
| WAIT      | Čekání na obrazový řádek      |
| MOVE      | Zápis do registru             |
| PAL       | Změna palety                  |
| SCROLL    | Změna scrollingu              |
| OFFSET    | Změna obrazové adresy         |
| BANK      | Přepnutí grafické banky       |
| WINDOW    | Nastavení výřezu              |
| IRQ       | Vyvolání přerušení            |
| SKIP      | Podmíněné přeskočení          |
| LOOP      | Omezené opakování             |
| END       | Ukončení programu             |

## 10.2 Využití

- Rasterové efekty.
- Přechody oblohy.
- Vlnění vody.
- Odrazy krajiny.
- Heat haze.
- Dělená obrazovka.
- Barevné přechody.
- Nezávislé scrollingové oblasti.
- Pseudo-3D silnice.
- Dynamické změny grafických registrů.
- Kombinace obrazových režimů.

Copper používá příkazové seznamy uložené ve VRAM
nebo Fast RAM.

Každý řádek má omezený rozpočet instrukcí Copperu,
aby zůstal zachován deterministický průběh scanoutu.

---

# 11. PARALAX A HARDWAROVÉ VRSTVY

Osm nezávislých logických obrazových vrstev.

| Vrstva | Výchozí využití   |
|--------|-------------------|
| BG0    | Obloha, hvězdy    |
| BG1    | Vzdálené hory     |
| BG2    | Krajina           |
| BG3    | Vzdálené objekty  |
| BG4    | Herní prostředí   |
| BG5    | Popředí           |
| BG6    | Počasí a mlha     |
| BG7    | HUD a UI          |

Každá vrstva podporuje:

- Vlastní scroll X/Y.
- Jemný pixelový scrolling.
- Line scroll.
- Vlastní paletovou banku.
- Prioritu.
- Transparentní index.
- Flip X/Y.
- Tilemap režim.
- Bitmapový režim.
- Opakování textury.
- Připojení ke Copperu.

Podporované dlaždice:

- 8×8.
- 16×16.
- 32×32.

Obrazová data jednotlivých vrstev se mohou sdílet.

Vrstvy nemají automaticky přidělené samostatné
plnohodnotné bitmapové buffery.

---

# 12. SPRITE ENGINE

## 12.1 Parametry

| Parametr               | Hodnota      |
|------------------------|--------------|
| Počet objektů          | 256          |
| Velikost OAM           | 8 KiB        |
| Descriptor objektu     | 32 B         |
| Minimální rozměr       | 1×1          |
| Maximální rozměr       | 256×256      |
| Souřadnice             | Signed 16bit |
| Úrovně priority        | 16           |
| Rotace                 | Ano          |
| Scaling                | Ano          |
| Flip X/Y               | Ano          |
| Automatická animace    | Ano          |
| Kolizní masky          | Ano          |
| Řetězení objektů       | Ano          |

## 12.2 Automatická animace

Každý objekt může obsahovat:

- Počáteční adresu snímků.
- Počet snímků.
- Velikost snímku.
- Rychlost animace.
- Aktuální snímek.
- Loop.
- Ping-pong.
- Jednorázové přehrání.
- Automatické skrytí po dokončení.
- IRQ po dokončení animace.

## 12.3 Formáty

- RAW8.
- DTC2.
- DTC4.
- Volitelná 1bitová maska.
- Transparentní paletový index.
- RLE8 prostřednictvím DreamCodec blitteru.

---

# 13. COLLISION DETECTION UNIT

Specializované rozšíření geometrické jednotky M68000-D.

| Operace      | Funkce                         |
|--------------|--------------------------------|
| COL.AABB2    | Kolize obdélníků               |
| COL.AABB3    | Kolize kvádrů                  |
| COL.CIRCLE   | Kolize kružnic                 |
| COL.SPHERE   | Kolize koulí                   |
| COL.RAY2     | 2D raycast                     |
| COL.RAY3     | 3D raycast                     |
| COL.SEGMENT  | Průsečík úseček                |
| COL.TRI      | Paprsek proti trojúhelníku     |
| COL.MASK     | Pixelová kolize                |
| COL.BATCH    | Dávkové testování              |
| COL.GRID     | Průchod prostorovou mřížkou    |

Jednotka používá existující geometrickou infrastrukturu.

Herní pravidla, pathfinding, reakce na kolize a fyzikální
simulace zůstávají pod kontrolou programu.

---

# 14. SUPERDMA

Autonomní osmikanálový řadič datových přenosů.

## 14.1 Výchozí kanály

| DMA | Výchozí využití              |
|-----|------------------------------|
| 0   | Host RAM → Fast RAM          |
| 1   | Fast RAM → Host RAM          |
| 2   | Textury a grafické přenosy   |
| 3   | VRAM operace a DTC           |
| 4   | FDD, HDD, Game Disk          |
| 5   | DreamCodec DCC               |
| 6   | Audio A                      |
| 7   | Audio B                      |

Kanály lze programově přesměrovat.

## 14.2 Paměťové prostory

| ID  | Prostor       |
|-----|---------------|
| 00h | HOST_RAM      |
| 01h | EMS_RAM       |
| 02h | FAST_RAM      |
| 03h | VRAM          |
| 04h | ZRAM          |
| 05h | CLUT          |
| 06h | DISK_CACHE    |
| 07h | GAME_ROM      |
| 08h | GAME_DISK     |
| 09h | FDD           |
| 0Ah | HDD           |
| 0Bh | DTC_CLUT      |
| 0Ch | SPRITE_OAM    |
| 0Dh | AUDIO_FIFO_A  |
| 0Eh | AUDIO_FIFO_B  |

## 14.3 Operace

    DMA.COPY
    DMA.MOVE
    DMA.FILL
    DMA.ZERO
    DMA.COPY2D
    DMA.SWAP16
    DMA.SWAP32
    DMA.RING
    DMA.CHAIN
    DMA.FENCE
    DMA.WAIT
    DMA.IRQ

Operace prostřednictvím specializovaných jednotek:

    DMA.RLE8.ENC
    DMA.RLE8.DEC
    DMA.RLE16.ENC
    DMA.RLE16.DEC
    DMA.LZSS.ENC
    DMA.LZSS.DEC

    DMA.DTC2.ENC
    DMA.DTC2.DEC
    DMA.DTC4.ENC
    DMA.DTC4.DEC

    DMA.ADPCM.DEC

## 14.4 Vlastnosti

- Přenosy bez účasti hostitelského CPU.
- Fyzické adresování EMS.
- Přenosy přes hranice 64KiB bank.
- Řetězení descriptorů.
- Přenosy s rozdílným stride.
- Podpora kruhových bufferů.
- Změna endianity.
- Programovatelné priority.
- IRQ po dokončení.
- Fence identifikátory.
- Kontrola rozsahů zdrojové a cílové paměti.

## 14.5 Priorita zařízení

Výchozí arbitráž:

1. Audio DMA.
2. Video scanout.
3. Časově kritické diskové operace.
4. DCC s vysokou prioritou.
5. Grafické přenosy.
6. Standardní DCC přenosy.
7. Background streaming.

Arbitr zajišťuje ochranu před dlouhodobým vyhladověním
méně prioritních kanálů.

---

# 15. KOMPRESE A DEKOMPRESE — SOUHRN

SuperXT DREAM disponuje třemi specializovanými
kompresními subsystémy.

## 15.1 Přehled algoritmů

| Algoritmus | Jednotka    | HW ENC | HW DEC | Typ         |
|------------|-------------|--------|--------|-------------|
| RLE8       | DreamCodec  | Ano    | Ano    | Bezeztrátový|
| RLE16      | DreamCodec  | Ano    | Ano    | Bezeztrátový|
| LZSS       | DreamCodec  | Ano    | Ano    | Bezeztrátový|
| DTC2       | G3P V3      | Ano    | Ano    | Ztrátový    |
| DTC4       | G3P V3      | Ano    | Ano    | Ztrátový    |
| IMA ADPCM  | Audio Engine| SW     | Ano    | Ztrátový    |

RAW je podporován jako nekomprimovaný přenosový formát.

## 15.2 Doporučené využití

| Druh dat                  | Doporučený formát      |
|---------------------------|------------------------|
| Programový kód            | LZSS                   |
| Dokumenty                 | LZSS                   |
| Databáze                  | LZSS                   |
| Savegames                 | LZSS                   |
| 3D modely                 | LZSS                   |
| Geometrické animace       | LZSS                   |
| Pixelart                  | RLE8 / LZSS            |
| Fonty                     | RLE8                   |
| Masky                     | RLE8                   |
| Tilemapy                  | RLE16                  |
| Sprity                    | RLE8 / DTC4            |
| Vzdálené textury          | DTC2                   |
| Detailní textury          | DTC4                   |
| Předrenderované pozadí    | DTC2 / DTC4            |
| Fotografie                | DTC4                   |
| Materiály                 | DTC4 / LZSS            |
| Zvukové efekty            | IMA ADPCM              |
| Digitalizovaná řeč        | IMA ADPCM              |
| Hudební samply            | IMA ADPCM / PCM        |
| Instrumentální presety    | LZSS                   |
| Palety a CLUT             | LZSS / RAW             |

---

# 16. DREAMCODEC DCC-1

## 16.1 Hardwarové parametry

| Parametr                | Hodnota                 |
|-------------------------|-------------------------|
| Umístění                | Dream Game Card         |
| Takt                    | 8 / 16 / 25 MHz         |
| Interní datová cesta    | 16 bitů                 |
| Dedikovaná SRAM         | 72 KiB                  |
| Algoritmy               | RLE8, RLE16, LZSS       |
| Maximální logický blok  | 65 536 B                |
| Fronta                  | 8 descriptorů           |
| Aktivní operace         | 1                       |
| Pořadí                  | FIFO                    |
| DMA                     | Výchozí DMA 5           |
| IRQ                     | IRQ 11                  |
| BIOS                    | INT 60h                 |
| I/O                     | 0320h–033Fh             |
| M68000-D                | $DFF500–$DFF51F         |

## 16.2 Dedikovaná SRAM

| Oblast            | Velikost |
|-------------------|---------:|
| Block Buffer      | 64 KiB   |
| LZSS Dictionary   | 4 KiB    |
| LZSS Hash Table   | 4 KiB    |
| Celkem            | 72 KiB   |

### Block Buffer

- Vstupní blok při kompresi.
- Výstupní blok při dekompresi.
- Oddělení rychlostí vstupu a výstupu.
- Validace dekomprimovaných dat.
- Přenosy mezi různými paměťovými prostory.

### Dictionary

- Kruhový slovník 4096 B.
- Reset při novém nezávislém bloku.
- Podpora překrývajících se referencí.

### Hash Table

- 2048 položek.
- 16bitová pozice kandidáta.
- Hashování tří vstupních bajtů.
- Deterministický výběr posledního kandidáta.

---

# 17. RLE8 A RLE16

## 17.1 Parametry

- Bezeztrátová komprese.
- Hardwarová komprese.
- Hardwarová dekomprese.
- Doslovné a opakované úseky.
- Transparentní vykreslování.
- Přenosy se stride.
- Podpora přímého zápisu do framebufferu.

RLE8 zpracovává jednotlivé bajty.
RLE16 zpracovává 16bitová slova.

## 17.2 Formát

Každý úsek začíná jednobajtovým řídicím kódem.

| Bit | Význam                    |
|-----|---------------------------|
| 7   | Typ úseku                 |
| 0–6 | Počet hodnot minus jedna  |

Typ:

- 0 = LITERAL.
- 1 = REPEAT.

Maximální délka jednoho úseku je 128 hodnot.

LITERAL obsahuje příslušný počet následujících hodnot.
REPEAT obsahuje jednu opakovanou hodnotu.

Příklad RLE8:

    Vstup:
    AA AA AA AA BB CC DD

    Výstup:
    83 AA 02 BB CC DD

RLE16 používá Little Endian.

## 17.3 Transparentní režim

Při aktivním příznaku TRANSPARENT:

- Hodnota odpovídající COLOR_KEY se nezapisuje.
- Cílová adresa se posune.
- Původní obsah framebufferu zůstává zachován.

Výchozí transparentní hodnota je 0.

## 17.4 Dvourozměrný režim

- Šířka řádku v bajtech.
- Výška obrazu.
- Cílový stride.
- Průhledná hodnota.
- Cílová adresa.

RLE lze používat jako přímý komprimovaný sprite blitter.

## 17.5 Kompresní poměr

Teoretické maximum pro jeden plný opakovaný úsek:

- RLE8: 128 B → 2 B, poměr 64:1.
- RLE16: 256 B → 3 B, poměr přibližně 85,33:1.

Skutečný poměr závisí na obsahu dat.

---

# 18. LZSS

## 18.1 Parametry

| Parametr              | Hodnota          |
|-----------------------|------------------|
| Slovník               | 4096 B           |
| Minimální shoda       | 3 B              |
| Maximální shoda       | 18 B             |
| Vzdálenost            | 1–4096 B         |
| Offset                | 12 bitů          |
| Délka                 | 4 bity           |
| Reference             | 16 bitů          |
| Tokenů ve skupině     | 8                |
| Maximální RAW blok    | 65 536 B         |

## 18.2 Formát

Každá skupina začíná jednobajtovým příznakovým polem.

Příznaky se čtou od nejnižšího bitu.

- 1 = LITERAL, jeden následující bajt.
- 0 = REFERENCE, dva následující bajty.

Reference:

    distance = (reference & 0x0FFF) + 1
    length   = (reference >> 12) + 3

Reference je uložena v Little Endian.

Dekódování umožňuje překrývající se zdrojové a cílové
oblasti uvnitř již dekódovaného proudu.

## 18.3 Kompresor

Hashovací funkce:

    hash = ((b0 * 251) XOR (b1 * 31) XOR b2) AND 0x07FF

- Jeden kandidát na hashovací položku.
- Greedy vyhledávání.
- Minimální shoda tři bajty.
- Maximální shoda osmnáct bajtů.
- Aktualizace tabulky na každé vhodné vstupní pozici.
- Hodnota FFFFh označuje neplatný záznam.
- Reset před zahájením nezávislého bloku.

Výsledek komprese musí být deterministický.

## 18.4 RAW fallback

Pokud komprese neposkytuje úsporu, může jednotka
automaticky uložit původní nekomprimovaný blok.

Příznak:

    RAW_FALLBACK

Nejhorší případ LZSS pro 65 536 vstupních bajtů:

- Data 65 536 B.
- Příznaky 8192 B.
- Hlavička 16 B.
- Celkem 73 744 B.

Výstup při kompresi je průběžně předáván DMA řadiči.

---

# 19. DCC1 — KONTEJNER DAT

Volitelná šestnáctibajtová hlavička komprimovaného bloku.

| Offset | Typ   | Název       |
|--------|-------|-------------|
| 00h    | u8[4] | MAGIC       |
| 04h    | u8    | CODEC       |
| 05h    | u8    | FLAGS       |
| 06h    | u16   | RESERVED    |
| 08h    | u32   | RAW_SIZE    |
| 0Ch    | u32   | PACKED_SIZE |

MAGIC:

    "DCC1"

Identifikátory:

| ID  | Algoritmus |
|-----|------------|
| 00h | RAW        |
| 01h | RLE8       |
| 02h | RLE16      |
| 03h | LZSS       |

Vícebajtové hodnoty jsou Little Endian.

Podporované režimy:

- Samostatný datový proud bez hlavičky.
- Samostatný blok DCC1.
- Sekvence nezávislých bloků.
- Náhodný přístup prostřednictvím externího adresáře.

---

# 20. DREAMCODEC — REGISTRY A DESCRIPTORY

## 20.1 I/O registry

| Port | Registr       | Přístup |
|------|---------------|---------|
| 320h | DCC_ID        | R       |
| 322h | DCC_CTRL      | R/W     |
| 324h | DCC_STATUS    | R       |
| 326h | DCC_COMMAND   | W       |
| 328h | DESC_SPACE    | R/W     |
| 32Ah | DESC_ADDR_LO  | R/W     |
| 32Ch | DESC_ADDR_HI  | R/W     |
| 32Eh | DCC_QUEUE     | R       |
| 330h | RESULT_LO     | R       |
| 332h | RESULT_HI     | R       |
| 334h | DCC_ERROR     | R       |
| 336h | DCC_JOB_ID    | R       |
| 338h | DCC_IRQ_MASK  | R/W     |
| 33Ah | DCC_IRQ_ACK   | R/W1C   |
| 33Ch | DCC_PROGRESS  | R       |
| 33Eh | DCC_VERSION   | R       |

DCC_ID = DCC1h.
DCC_VERSION = 0100h.

## 20.2 Příkazy

| Hodnota | Příkaz              |
|---------|---------------------|
| 0001h   | SUBMIT              |
| 0002h   | ABORT_ACTIVE        |
| 0003h   | FLUSH_PENDING_QUEUE |
| 0004h   | ACK_RESULT          |
| 0005h   | RESET_UNIT          |
| 0006h   | SELF_TEST           |

## 20.3 Descriptor

Velikost descriptoru 48 B.

| Offset | Typ | Položka          |
|--------|-----|------------------|
| 00h    | u8  | OPERATION        |
| 01h    | u8  | CODEC            |
| 02h    | u16 | FLAGS            |
| 04h    | u16 | SOURCE_SPACE     |
| 06h    | u16 | TARGET_SPACE     |
| 08h    | u32 | SOURCE_OFFSET    |
| 0Ch    | u32 | TARGET_OFFSET    |
| 10h    | u32 | SOURCE_SIZE      |
| 14h    | u32 | TARGET_CAPACITY  |
| 18h    | u32 | RAW_SIZE         |
| 1Ch    | u16 | ROW_BYTES        |
| 1Eh    | u16 | HEIGHT           |
| 20h    | u32 | TARGET_STRIDE    |
| 24h    | u16 | COLOR_KEY        |
| 26h    | u16 | JOB_ID           |
| 28h    | u32 | RESULT_SIZE      |
| 2Ch    | u16 | RESULT_STATUS    |
| 2Eh    | u16 | RESULT_ERROR     |

OPERATION:

- 00h COPY.
- 01h ENCODE.
- 02h DECODE.
- 03h GET_ENCODED_SIZE.
- 04h VALIDATE.

FLAGS:

- Bit 0: IRQ_ON_COMPLETE.
- Bit 1: RAW_FALLBACK.
- Bit 2: DCC_HEADER.
- Bit 3: TRANSPARENT.
- Bit 4: MODE_2D.
- Bit 5: SWAP16_INPUT.
- Bit 6: SWAP16_OUTPUT.
- Bit 7: WRITEBACK_RESULT.
- Bit 8: HIGH_PRIORITY.

## 20.4 Virtuální výkon

Návrhové cíle pro TURBO (25 MHz). STANDARD má 16/25 a COMPAT 8/25 uvedených hodnot:

| Operace            | Propustnost |
|--------------------|------------:|
| RLE8 komprese      | 12,5 MB/s   |
| RLE8 dekomprese    | 25 MB/s     |
| RLE16 komprese     | 25 MB/s     |
| RLE16 dekomprese   | 50 MB/s     |
| LZSS komprese      | 2,5 MB/s    |
| LZSS dekomprese    | 12,5 MB/s   |

Propustnost se vztahuje k nekomprimovaným datům.

Výsledný výkon respektuje také dostupnou propustnost
pamětí, DMA, disků a sdílených sběrnic.

---

# 21. DREAM TEXTURE COMPRESSION — DTC

Specializovaný grafický kodek integrovaný přímo
do G3P V3.

## 21.1 Parametry

| Parametr               | Hodnota            |
|------------------------|--------------------|
| Formáty                | DTC2, DTC4         |
| Rozměr bloku           | 4×4 pixely         |
| Vstup                  | Indexed 8bit       |
| Výstup                 | Indexed 8bit       |
| Paleta                 | RGB666             |
| Komprese               | Hardwarová         |
| Dekomprese             | Hardwarová         |
| Přímé texturování      | Ano                |
| Náhodný přístup        | Ano                |
| Dekódovací cache       | 1 KiB              |
| Interpolační CLUT      | 64 KiB             |
| DMA                    | 2 a 3              |
| IRQ                    | IRQ 10             |
| BIOS                   | INT 60h            |
| Hostitelské porty      | 0340h–037Fh        |
| M68000-D               | $DFF600–$DFF63F    |

DTC nevyužívá pracovní paměť DreamCodec.

---

# 22. DTC2

Dvoubarevná ztrátová bloková komprese.

## 22.1 Formát bloku

| Offset | Velikost | Obsah       |
|--------|----------|-------------|
| 00h    | 1 B      | Color A     |
| 01h    | 1 B      | Color B     |
| 02h    | 2 B      | Pixel Mask  |

Celková velikost: 4 B.

- 16 pixelů.
- 2 bity na pixel včetně krajních barev.
- Kompresní poměr 4:1.
- Úspora 75 %.

Výběr barvy:

    pixel_index = y * 4 + x
    selector = (mask >> pixel_index) & 1

    0 = Color A
    1 = Color B

## 22.2 Použití

- Terén.
- Obloha.
- Vegetace.
- Stíny.
- Vzdálené textury.
- Nízkodetailní materiály.
- Předrenderovaná pozadí.
- Jednoduché sprity.

---

# 23. DTC4

Čtyřbarevná ztrátová bloková komprese.

## 23.1 Formát bloku

| Offset | Velikost | Obsah           |
|--------|----------|-----------------|
| 00h    | 1 B      | Color A         |
| 01h    | 1 B      | Color B         |
| 02h    | 4 B      | Pixel Selectors |

Celková velikost: 6 B.

- 16 pixelů.
- 3 bity na pixel včetně krajních barev.
- Kompresní poměr 2,67:1.
- Úspora 62,5 %.

Výběr barvy:

    pixel_index = y * 4 + x
    selector = (mask >> (pixel_index * 2)) & 3

| Selector | Barva          |
|----------|----------------|
| 00       | Color A        |
| 01       | DTC_CLUT[A][B] |
| 10       | DTC_CLUT[B][A] |
| 11       | Color B        |

Masky DTC2 i DTC4 používají Little Endian.

## 23.2 Použití

- Textury 3D objektů.
- Detailní materiály.
- Vozidla.
- Architektura.
- Postavy.
- Digitalizované obrázky.
- Předrenderovaná pozadí.
- Animovaná pozadí.
- Loading screeny.

---

# 24. DTC INTERPOLATION CLUT

Dedikovaná SRAM 64 KiB.

Organizace:

    DTC_CLUT[256][256]

Každá položka obsahuje jeden 8bitový index výsledné barvy.

Výchozí interpolace:

    RGB(C) = (2 * RGB(A) + RGB(B)) / 3

Výsledek se při přípravě CLUT převádí na nejbližší
dostupnou barvu aktivní palety.

Dvě mezilehlé barvy:

    C1 = DTC_CLUT[A][B]
    C2 = DTC_CLUT[B][A]

Během rasterizace není nutné provádět výpočet barevné
vzdálenosti ani dělení.

Podporované tabulky:

- Standardní RGB interpolace.
- Gamma-korigovaná interpolace.
- Stylizované barevné přechody.
- Omezené materiálové palety.
- Monochromatické režimy.
- Speciální barevné efekty.

Při výměně DTC_CLUT se invaliduje dekódovací cache.

Software odpovídá za konzistenci aktuální palety
a interpolační tabulky.

---

# 25. DTC TEXTURE BLOCK CACHE

- Dedikovaná datová paměť 1024 B.
- 64 dekódovaných bloků.
- 16 pixelů na blok.
- Celkem 1024 dekódovaných texelů.
- Čtyřcestná asociativita.
- 16 sad po čtyřech blocích.
- Deterministická náhrada round-robin.
- Samostatné adresní tagy.

## 25.1 Čtení texelu

1. Výpočet adresy komprimovaného bloku.
2. Vyhledání v cache.
3. Při zásahu okamžité vrácení texelu.
4. Při minutí načtení 4 nebo 6 B dat.
5. Dekódování šestnácti texelů.
6. Uložení dekódovaného bloku do cache.
7. Vrácení požadovaného texelu.

## 25.2 Adresování

    blocks_per_row = (width + 3) >> 2

    block_x = u >> 2
    block_y = v >> 2

    block_index = block_y * blocks_per_row + block_x

    DTC2_address = base + block_index * 4
    DTC4_address = base + block_index * 6

    local_x = u & 3
    local_y = v & 3

    texel_index = local_y * 4 + local_x

Neúplné krajní bloky se doplní opakováním
nejbližších krajních pixelů.

## 25.3 Invalidace

- Zápis CPU do cachovaných dat.
- Zápis M68000-D do cachovaných dat.
- DMA přenos do cachovaných dat.
- Změna DTC_CLUT.
- Explicitní CACHE_FLUSH.
- Reset GPU.

---

# 26. DTC HARDWAROVÁ KOMPRESE

## 26.1 Kompresní algoritmus

1. Načtení bloku 4×4.
2. Převod paletových indexů na RGB666.
3. Výběr počátečního pixelu.
4. Vyhledání nejvzdálenější barvy A.
5. Vyhledání nejvzdálenější barvy B od A.
6. Sestavení reprezentativní palety bloku.
7. Výběr nejbližší barvy pro každý pixel.
8. Sestavení výběrové masky.
9. Zápis komprimovaného bloku.

Barevná vzdálenost:

    distance = abs(R1-R2)
             + abs(G1-G2)
             + abs(B1-B2)

Algoritmus nevyžaduje násobení ani odmocninu.

Při shodné vzdálenosti rozhoduje nižší pořadí pixelu.

Jednobarevné bloky používají A = B.

## 26.2 Průhlednost

Podporované režimy:

- Transparentní paletový index.
- Samostatná 1bitová maska.

| Formát s maskou | Velikost bloku |
|-----------------|---------------:|
| DTC2 + maska    | 6 B            |
| DTC4 + maska    | 8 B            |

Samostatná maska umožňuje zachovat přesné obrysy.

## 26.3 Offline komprese

SDK může používat kvalitnější hledání krajních barev
se zachováním identického binárního formátu.

Hardwarový dekodér zpracovává stejně data vytvořená
vlastním hardwarovým kompresorem i externími nástroji.

## 26.4 Paměťová náročnost

| Rozlišení | RAW8      | DTC2      | DTC4      |
|-----------|----------:|----------:|----------:|
| 16×16     | 256 B     | 64 B      | 96 B      |
| 32×32     | 1 KiB     | 256 B     | 384 B     |
| 64×64     | 4 KiB     | 1 KiB     | 1,5 KiB   |
| 128×128   | 16 KiB    | 4 KiB     | 6 KiB     |
| 256×256   | 64 KiB    | 16 KiB    | 24 KiB    |
| 512×512   | 256 KiB   | 64 KiB    | 96 KiB    |
| 320×180   | 56,25 KiB | 14,06 KiB | 21,09 KiB |
| 640×360   | 225 KiB   | 56,25 KiB | 84,38 KiB |

## 26.5 Přímé texturování

DTC podporuje přímé čtení komprimovaných textur z:

- VRAM.
- Fast RAM.
- Game ROM.
- EMS prostřednictvím definované DMA apertury.

Celá textura nemusí být před rasterizací dekomprimována.

## 26.6 Grafické příkazy

    DTC_ENCODE
    DTC_DECODE
    DTC_BLIT
    DTC_CACHE_FLUSH
    DTC_CACHE_INVALIDATE
    DTC_LOAD_CLUT

## 26.7 DTC registry

| Port | Registr          |
|------|------------------|
| 340h | DTC_ID           |
| 342h | DTC_CTRL         |
| 344h | DTC_STATUS       |
| 346h | DTC_COMMAND      |
| 348h | DTC_FORMAT       |
| 34Ah | DTC_SRC_SPACE    |
| 34Ch | DTC_SRC_LO       |
| 34Eh | DTC_SRC_HI       |
| 350h | DTC_DST_SPACE    |
| 352h | DTC_DST_LO       |
| 354h | DTC_DST_HI       |
| 356h | DTC_WIDTH        |
| 358h | DTC_HEIGHT       |
| 35Ah | DTC_SRC_STRIDE   |
| 35Ch | DTC_DST_STRIDE   |
| 35Eh | DTC_COLOR_KEY    |
| 360h | DTC_CACHE_CTRL   |
| 362h | DTC_CACHE_HITS   |
| 364h | DTC_CACHE_MISS   |
| 366h | DTC_ERROR        |
| 368h | DTC_IRQ_MASK     |
| 36Ah | DTC_IRQ_ACK      |
| 36Ch | DTC_PROGRESS     |
| 36Eh | DTC_VERSION      |
| 370h | DTC_CAPACITY_LO  |
| 372h | DTC_CAPACITY_HI  |
| 374h | DTC_RESULT_LO    |
| 376h | DTC_RESULT_HI    |
| 378h–37Fh | RESERVED    |

---

## 26.8 Doplnění z dokumentu DTC

- Interpolační CLUT je plně programovatelná: tabulku připraví SDK, uloží se do Game ROM nebo se generuje za běhu.
- Při změně aktivní palety musí software tabulku obnovit, jinak se ztratí barevná věrnost.
- SX86 k ní přistupuje bankovaně přes D0000h–DFFFFh, M68000-D na $3A0000, SuperDMA prostorem 0Bh.
- Tag cache: zdrojový prostor, fyzická adresa bloku, formát, u DTC4 verze CLUT. Cache drží dekódované indexy.
- Pořadí v pipeline: UV, deformace UV, volba formátu, načtení nebo dekódování bloku, texel, průhlednost,
  Gouraud, Bayer, LightCLUT a Fog, BlendCLUT, zápis pixelu.
- Výběr formátu v G3P: 00h RAW8, 01h DTC2, 02h DTC4. Formát volí TRI_TEX, TRI_TEX_LIT, TRI_TEX_BLEND,
  QUAD, SPRITE, SPRITE_SCALE, SPRITE_ROT, SPRITE_BATCH, TILEMAP, SPAN a COLUMN.
- DMA 2 nese texturová data, DMA 3 kompresi, dekompresi a blokové přenosy. Zdroje IRQ 10: DTC_COMPLETE,
  DTC_ERROR, DTC_CLUT_READY. Dekódování texelů při rasterizaci přerušení nevyvolává.
- Implementace: celočíselné dekódování, žádná alokace při rasterizaci, deterministická komprese i invalidace,
  serializace cache a rozpracovaných operací. Hostitelská cache smí být větší, ale nesmí změnit
  pozorovatelné časování virtuální cache.

---

# 27. HYBRID AUDIO ENGINE

## 27.1 Přehled

| Čip                 | Počet | Hlasy |
|---------------------|------:|------:|
| Yamaha YM3812 OPL2  | 1     | 9     |
| Atari POKEY         | 2     | 8     |
| MOS SID 6581        | 1     | 3     |
| MOS SID 8580        | 1     | 3     |
| PCM/ADPCM           | 2     | 2     |
| Celkem              |       | 25    |

PC Speaker je samostatný doplňkový zdroj zvuku.

Výstup:

- 16bit stereo.
- 48 000 Hz.
- Interní digitální mixér.
- Synchronizované časování zvukových událostí.

## 27.2 Yamaha YM3812 — OPL2

- Takt přibližně 3,58 MHz.
- Devět FM kanálů.
- Dva operátory na kanál.
- Čtyři průběhy vln.
- FM perkuse.
- ADSR obálky.
- Vibrato.
- Tremolo.

Podpora kompatibilních AdLib portů 0388h–0389h.

## 27.3 Atari POKEY

- Dva nezávislé čipy.
- Takt přibližně 1,77 MHz.
- Čtyři kanály na čip.
- Celkem osm kanálů.
- Párování kanálů pro 16bitové frekvenční děliče.
- Polynomiální generátory šumu.
- Programovatelná hlasitost.
- Stereo rozložení.

Využití:

- Hudba.
- Basové linky.
- Vítr.
- Déšť.
- Oheň.
- Kroky.
- Exploze.
- Retro zvukové efekty.

## 27.4 MOS SID

Kombinace:

- SID 6581.
- SID 8580.

Parametry:

- Takt přibližně 1 MHz.
- Tři hlasy na čip.
- Celkem šest hlasů.
- Triangle.
- Sawtooth.
- Pulse.
- Noise.
- PWM.
- ADSR.
- Ring modulation.
- Oscillator sync.
- Low-pass filter.
- High-pass filter.
- Band-pass filter.

Oba čipy používají samostatné modely charakteristik filtrů.

---

# 28. PCM A IMA ADPCM

## 28.1 Hardwarové parametry

- Dva nezávislé samplovací kanály.
- Dva 12bitové DAC.
- Mono zdroje s nastavitelnou panorámou.
- Možnost spřažení do stereofonního páru.
- Vzorkovací frekvence 8–32 kHz.
- Šestibitová hlasitost každého kanálu.
- Hardwarové přehrávání smyček.
- DMA ring buffery.
- Programovatelný začátek a konec přehrávání.
- IRQ při dokončení nebo nedostatku dat.

## 28.1B Nezávislost kanálů DREAM DAC

Každý ze dvou kanálů má vlastní:

- vzorkovací frekvenci (8–32 kHz),
- hlasitost,
- panorámu,
- formát, smyčku a stav dekodéru.

Změna jednoho kanálu neovlivní druhý. Příklad: kanál A hraje dlouhou smyčku padu na 32 kHz
a přelévá se mezi levou a pravou stranou, kanál B hraje výbuchy na 11 kHz.
Panorámu a hlasitost lze měnit za běhu, mixér změnu plynule přejede, aby nelupala.
Spřažení do stereofonního páru je volitelné.

## 28.1A Vyhrazený buffer ve Fast RAM

IMA ADPCM dekóduje hardware karty. Data čte z vyhrazeného bufferu v Dream RAM (Fast RAM):

| Adresa M68000-D   | Velikost | Obsah               |
|-------------------|---------:|---------------------|
| $07C000–$07DFFF   | 8 KiB    | Ring buffer, kanál A |
| $07E000–$07FFFF   | 8 KiB    | Ring buffer, kanál B |

- Buffer je trvale vyhrazený, programům z Fast RAM zbývá 496 KiB (včetně komunikační oblasti).
- Plní ho SuperDMA (kanály 6 a 7) nebo M68000-D po polovinách (4 KiB), IRQ hlásí dohranou polovinu.
- Při 32 kHz jeden buffer vydrží 512 ms, jedna polovina 256 ms.

## 28.2 Podporované formáty

- PCM 8bit unsigned.
- PCM 8bit signed.
- PCM 12bit.
- PCM 16bit s převodem na 12bitový výstup.
- IMA ADPCM 4bit.

## 28.3 IMA ADPCM

- Čtyřbitové kódy.
- 16bitový rekonstruovaný prediktor.
- Adaptivní velikost kroku.
- Standardní tabulka 89 kroků.
- Samostatný prediktor pro každý kanál.
- Samostatný step index pro každý kanál.
- Hardwarová dekomprese během přehrávání.
- Saturace výsledků do rozsahu Int16.
- Převod výsledku na 12bitový DAC.

Kompresní poměr proti PCM16:

    Přibližně 4:1 bez započtení hlaviček.

## 28.4 Stav dekodéru

Každý nezávislý stream uchovává:

- Predictor.
- Step index.
- Pozici v datovém proudu.
- Aktuální nibble.
- Stav smyčky.
- Stav resampleru.

Pro začátek smyčky se ukládá také stav prediktoru
a indexu kroku.

## 28.5 Komprese

IMA ADPCM encoding zajišťuje:

- Softwarová knihovna SDK.
- Program spuštěný na SX86.
- Program spuštěný na M68000-D.
- Externí vývojový nástroj.

Samostatný hardwarový ADPCM kompresor není součástí DCC-1.

## 28.6 Paměťová náročnost zvuku

Orientační spotřeba jedné sekundy mono zvuku:

| Frekvence | PCM16    | IMA ADPCM |
|-----------|---------:|----------:|
| 8 kHz     | 16 000 B | 4 000 B   |
| 11,025 kHz| 22 050 B | ~5 513 B  |
| 16 kHz    | 32 000 B | 8 000 B   |
| 22,05 kHz | 44 100 B | 11 025 B  |
| 32 kHz    | 64 000 B | 16 000 B  |

Hodnoty nezahrnují hlavičky a synchronizační body.

---

# 29. AUDIO MIXER A SEKVENCER

## 29.1 Mixér

- Hlasitost jednotlivých zdrojů.
- Panoráma.
- Master volume.
- Hardwarové fade-in.
- Hardwarové fade-out.
- Jednoduché echo.
- Dolnopropustný filtr.
- Volitelné ztlumení jednotlivých čipů.
- Saturace výsledného signálu.

Pro echo se využívá přidělený buffer ve Fast RAM nebo EMS.

## 29.2 Tracker a sekvencer

- Patterny.
- Instrumenty.
- Obálky.
- Vibrato.
- Tremolo.
- Arpeggio.
- Portamento.
- Pattern jump.
- Programovatelné tempo.
- Synchronizační události pro grafiku.
- Časované fronty zápisů do registrů.

M68000-D připravuje hudební události.
Audio Engine je provádí ve stanovených virtuálních časech.

## 29.3 MIDI

- MPU-401 UART kompatibilní rozhraní.
- MIDI IN.
- MIDI OUT.
- Interní směrování zvukových událostí.
- Volitelné napojení na MIDI zařízení hostitele.

Kvůli obsazení standardního portu 0330h jednotkou DCC
používá MPU-401 alternativní výchozí port 0280h.

---

# 30. DISKOVÝ SUBSYSTÉM

## 30.1 Disketové mechaniky

Podpora dvou mechanik A: a B:.

### 3,5" DD

- 720 KiB.
- 80 cylindrů.
- Dvě strany.
- Devět sektorů na stopu.
- 512 B na sektor.
- 250 kbit/s.
- FAT12.

### 3,5" HD

- 1 474 560 B.
- 80 cylindrů.
- Dvě strany.
- Osmnáct sektorů na stopu.
- 512 B na sektor.
- 500 kbit/s.
- FAT12.

Podporované funkce:

- Čtení.
- Zápis.
- Formátování.
- Write protection.
- Detekce výměny média.
- Asynchronní čtení.
- Čtení celé stopy.
- Read-ahead.
- Volitelná simulace mechanické latence.
- Volitelný zvuk krokového motorku.

## 30.2 Pevné disky

- Dva virtuální pevné disky.
- Kapacita až 32 MiB každý.
- 512B sektory.
- FAT16.
- RAW disk images.
- Bootování přes INT 13h.
- Podpora DMA.
- Perzistentní zápis.

## 30.3 Disk Cache

Dedikovaná SRAM 128 KiB.

- Track buffer.
- Sector buffer.
- Read-ahead.
- Background streaming.
- Asynchronní přenosy.
- Spolupráce s DreamCodec.
- Přímý přístup M68000-D.
- Přímý přístup SuperDMA.
- Invalidace při výměně média.
- Konzistentní zápis mezi jednotlivými přístupovými cestami.

---

# 31. GAME DISK

Vestavěné nevolatilní zapisovatelné úložiště
přímo na Dream Game Card.

## 31.1 Parametry

- Kapacita 8 MiB.
- 16 384 sektorů.
- Velikost sektoru 512 B.
- FAT12.
- Velikost clusteru 4 KiB.
- Podpora bootování.
- Podpora autonomního DMA.
- Přímá datová apertura M68000-D.
- Bankovaný přístup SX86.
- Perzistentní uživatelská data.

## 31.2 Výchozí obsah

| Obsah                         | Rozpočet |
|-------------------------------|---------:|
| Výstavní demoverze hry 1      | 2 MiB    |
| Výstavní demoverze hry 2      | 2 MiB    |
| Výstavní demoverze hry 3      | 2 MiB    |
| Spouštěcí menu a utility      | 256 KiB  |
| Volné místo a metadata        | 1,75 MiB |

Rozložení je orientační a jednotlivé hry mohou využívat
rozdílné množství prostoru.

Hry sdílejí podklady uložené v Game ROM.

Emulátor poskytne možnost obnovit tovární obraz disku
po explicitním potvrzení uživatelem.

---

# 32. GAME ROM

Vestavěná 1MiB knihovna grafických, zvukových
a vývojářských podkladů.

## 32.1 Orientační rozdělení

| Obsah                        | Kapacita |
|------------------------------|---------:|
| Editovatelné 3D modely       | 256 KiB  |
| Textury a materiály          | 192 KiB  |
| Sprity a dlaždice            | 96 KiB   |
| Zvukové efekty a samply      | 192 KiB  |
| OPL2, SID a POKEY nástroje   | 32 KiB   |
| Palety, fonty a LUT          | 64 KiB   |
| Adresář a metadata           | 16 KiB   |
| Rezerva pro budoucí IDE      | 176 KiB  |
| Celkem                       | 1024 KiB |

## 32.2 Obsah knihovny

- Základní geometrická primitiva.
- Editovatelné 3D objekty.
- Vozidla.
- Budovy.
- Architektura.
- Vegetace.
- Nábytek.
- Vybavení.
- Postavy.
- Základní animace.
- Materiály.
- Textury.
- Sprity.
- Tilemapy.
- Fonty.
- Palety.
- Světelné tabulky.
- Zvukové efekty.
- PCM a ADPCM samply.
- FM instrumenty.
- SID a POKEY presety.

### Výchozí postavy (low poly s kostrou)

- Humanoid.
- Čtyřnohé zvíře.
- Pavouk.
- Létající tvor (tělo, hlava, křídla, ocas).

Každá postava má animace idle, walk, attack, hit a death.

## 32.3 Editovatelné 3D objekty

Modely zachovávají:

- Vrcholy.
- Hrany.
- Polygony.
- UV souřadnice.
- Normály.
- Materiály.
- Pivoty.
- Hierarchii.
- Případná animační data.

Uživatel může objekt načíst, upravit a uložit
na Game Disk nebo jiné zapisovatelné médium.

## 32.4 Přímý přístup

- M68000-D.
- G3P V3.
- Audio Engine.
- SuperDMA.
- DreamCodec.
- SX86 prostřednictvím UMA.

RAW8, DTC2 a DTC4 textury lze přímo vzorkovat z ROM.

LZSS a RLE data lze předat příslušným hardwarovým jednotkám.

## 32.5 ROM API

    ROM_FIND
    ROM_INFO
    ROM_LIST
    ROM_MAP
    ROM_LOAD
    ROM_COPY

Game ROM zůstává během provozu neměnná.

---

# 33. KOMBINOVANÉ KOMPRESNÍ WORKFLOW

## 33.1 Textury pro přímé použití

    Indexed 8bit
        → DTC2 / DTC4
        → Game ROM
        → G3P Texture Cache
        → Rasterizace

## 33.2 Textury pro diskovou distribuci

    Indexed 8bit
        → DTC4
        → Volitelné LZSS
        → Game Disk

Načtení:

    Game Disk
        → DreamCodec LZSS
        → VRAM ve formátu DTC4
        → G3P Texture Cache
        → Rasterizace

## 33.3 Editovatelné 3D modely

    3D model
        → LZSS
        → Game ROM
        → DreamCodec
        → Fast RAM
        → M68000-D
        → G3P V3

## 33.4 Sprity

    RLE8 sprite
        → Game ROM
        → DreamCodec TRANSPARENT
        → Framebuffer

Alternativně:

    DTC4 sprite + maska
        → Game ROM
        → Sprite Engine
        → Scanout

## 33.5 Zvuk

    PCM16
        → IMA ADPCM encoding v SDK
        → Game ROM / Game Disk
        → Audio DMA
        → ADPCM dekodér
        → 12bit DAC
        → Stereo mixer

## 33.6 Ukládání uživatelských projektů

    Editovatelná data
        → EMS / Fast RAM
        → DreamCodec LZSS
        → Game Disk / FDD / HDD

## 33.7 Automatická volba formátu v SDK

SDK může pro každý asset porovnat:

- RAW.
- RLE8.
- RLE16.
- LZSS.
- DTC2.
- DTC4.
- IMA ADPCM.

Výběr respektuje:

- Typ dat.
- Požadavek bezeztrátovosti.
- Maximální přípustnou vizuální chybu.
- Velikost výsledku.
- Náhodný přístup.
- Přímé hardwarové použití.
- Náklady na dekompresi.
- Požadovanou editovatelnost.

Ztrátová komprese se pro zdrojové editovatelné podklady
použije pouze tehdy, pokud to formát projektu výslovně dovoluje.

---

# 34. SYSTÉMOVÉ PORTY

Navržené výchozí přiřazení.

| Porty       | Zařízení                 |
|-------------|--------------------------|
| 0020–0021   | Master PIC               |
| 0040–0043   | PIT                      |
| 0060–0064   | Klávesnice a řadič       |
| 0070–0071   | RTC / CMOS               |
| 00A0–00A1   | Slave PIC                |
| 0200–0207   | Joysticky a gamepady     |
| 0280–0281   | MPU-401 MIDI             |
| 0290–029F   | EMS a systémové řízení   |
| 02A0–02BF   | DreamLink                |
| 02F8–02FF   | COM2                     |
| 0300–031F   | Dream Game Card          |
| 0320–033F   | DreamCodec               |
| 0340–037F   | DTC                      |
| 0388–0389   | AdLib / OPL2             |
| 03B0–03DF   | Video kompatibilita      |
| 03F8–03FF   | COM1                     |
| 0400–04FF   | SuperDMA                 |
| 0500–05FF   | G3P V3                   |
| 0600–06FF   | Audio Engine             |
| 0700–071F   | Rozšířené systémové I/O  |
| 0278–027F   | LPT                      |

Port LPT je umístěn na 0278h kvůli kolizi původního
rozsahu 0378h s registry DTC.

## 34.1 Dream Game Card

| Port | Registr          |
|------|------------------|
| 300h | CARD_CTRL        |
| 302h | CARD_STATUS      |
| 304h | UMA_BANK         |
| 306h | CMD_DOORBELL     |
| 308h | DISK_COMMAND     |
| 30Ah | DISK_SECTOR      |
| 30Ch | DISK_TRACK       |
| 30Eh | DISK_STATUS      |
| 310h | IRQ_STATUS       |
| 312h | IRQ_MASK         |
| 314h | IRQ_ACK          |
| 316h | FRAME_COUNTER    |
| 318h | CARD_VERSION     |
| 31Ah | CARD_CAPS        |
| 31Ch | HOST_MESSAGE     |
| 31Eh | CARD_MESSAGE     |

Rozšířené diskové operace používají descriptory
ve sdílené paměti.

---

# 35. PŘERUŠENÍ

Systém používá dva kompatibilní řadiče 8259.

| IRQ | Zařízení                       |
|----:|--------------------------------|
| 0   | Systémový časovač              |
| 1   | Klávesnice                     |
| 2   | Kaskáda druhého PIC            |
| 3   | COM2                           |
| 4   | COM1                           |
| 5   | Audio Engine                   |
| 6   | FDD kompatibilní režim         |
| 7   | LPT                            |
| 8   | RTC                            |
| 9   | DreamLink                      |
| 10  | G3P V3 / DTC / Copper          |
| 11  | Diskový řadič / DreamCodec     |
| 12  | Myš                            |
| 13  | SX87 výjimky                   |
| 14  | SuperDMA                       |
| 15  | M68000-D / komunikační mailbox |

## 35.1 IRQ 10

- VBlank.
- Frame Complete.
- Raster IRQ.
- Copper IRQ.
- DTC Complete.
- DTC Error.
- DTC CLUT Ready.

## 35.2 IRQ 11

- Disk Complete.
- Disk Change.
- Disk Error.
- DCC Complete.
- DCC Error.
- DCC Queue Empty.

Každý zdroj sdíleného IRQ lze samostatně maskovat
a potvrzovat.

Potvrzení jednoho zdroje nesmí zrušit ostatní
čekající přerušení.

---

# 36. BIOS A SYSTÉMOVÉ API

## 36.1 Standardní BIOS služby

| Přerušení | Funkce                  |
|-----------|-------------------------|
| INT 10h   | Video BIOS              |
| INT 11h   | Konfigurace hardware    |
| INT 12h   | Velikost Base RAM       |
| INT 13h   | Diskové služby          |
| INT 14h   | Sériová komunikace      |
| INT 15h   | Systémové služby        |
| INT 16h   | Klávesnice              |
| INT 17h   | Tiskárna                |
| INT 19h   | Bootstrap               |
| INT 1Ah   | Čas a RTC               |
| INT 21h   | DOS API                 |
| INT 33h   | Ovladač myši            |
| INT 60h   | Dream BIOS              |
| INT 61h   | Dream Game Card         |
| INT 67h   | EMS                     |

INT 21h poskytuje operační systém.

Dream BIOS je dostupný i před zavedením DOS.

## 36.2 Dream BIOS — INT 60h

Rozhraní instaluje Dream Option ROM.

Rozdělení služeb:

| AH      | Subsystém                     |
|---------|-------------------------------|
| 00h–0Fh | DreamCodec systémové služby   |
| 10h–1Fh | DreamCodec synchronní služby  |
| 20h–2Fh | DreamCodec asynchronní služby |
| 30h–3Fh | DreamCodec grafické služby    |
| 40h–4Fh | DTC                           |
| 50h–5Fh | G3P V3                        |
| 60h–6Fh | SuperDMA                      |
| 70h–7Fh | Audio Engine                  |
| 80h–8Fh | Game ROM                      |
| 90h–9Fh | Game Disk                     |
| A0h–AFh | M68000-D                      |
| B0h–BFh | DreamLink                     |
| C0h–CFh | Vstupní zařízení              |
| D0h–DFh | Systémové informace           |
| E0h–EFh | Rezerva                       |
| F0h–FFh | Diagnostika                   |

## 36.3 Volací konvence

- AH = služba.
- AL = doplňující parametr.
- DS:SI = ukazatel na descriptor.
- BX = identifikátor požadavku.
- DX:AX = 32bitový výsledek.
- CF = 0 při úspěchu.
- CF = 1 při chybě.
- AX = chybový kód při CF = 1.

Registry mimo definované návratové hodnoty zůstávají zachovány.

## 36.4 DreamCodec služby

| AH  | Funkce                 |
|-----|------------------------|
| 00h | DCC_DETECT             |
| 01h | DCC_GET_VERSION        |
| 02h | DCC_GET_CAPS           |
| 03h | DCC_GET_STATUS         |
| 04h | DCC_RESET              |
| 05h | DCC_SELF_TEST          |
| 10h | DCC_ENCODE             |
| 11h | DCC_DECODE             |
| 12h | DCC_GET_SIZE           |
| 13h | DCC_VALIDATE           |
| 14h | DCC_COPY               |
| 20h | DCC_SUBMIT             |
| 21h | DCC_POLL               |
| 22h | DCC_WAIT               |
| 23h | DCC_ABORT              |
| 24h | DCC_WAIT_ALL           |
| 25h | DCC_GET_PROGRESS       |
| 26h | DCC_GET_RESULT         |
| 30h | DCC_DECODE_SPRITE      |
| 31h | DCC_READ_HEADER        |

## 36.5 DTC služby

| AH  | Funkce                 |
|-----|------------------------|
| 40h | DTC_DETECT             |
| 41h | DTC_GET_CAPS           |
| 42h | DTC_ENCODE2            |
| 43h | DTC_ENCODE4            |
| 44h | DTC_DECODE2            |
| 45h | DTC_DECODE4            |
| 46h | DTC_BLIT               |
| 47h | DTC_LOAD_CLUT          |
| 48h | DTC_CACHE_FLUSH        |
| 49h | DTC_GET_STATUS         |
| 4Ah | DTC_WAIT               |
| 4Bh | DTC_SUBMIT             |
| 4Ch | DTC_GET_RESULT         |
| 4Dh | DTC_GET_STATISTICS     |
| 4Eh | DTC_RESET              |
| 4Fh | DTC_SELF_TEST          |

## 36.5A Dream Game Card — INT 61h

Karta má vlastní přerušení. DreamCodec a ostatní služby Dream BIOS zůstávají na INT 60h.
Volací konvence je stejná jako v 36.3.

| AH  | Funkce          | Popis                                  |
|-----|-----------------|----------------------------------------|
| 00h | CARD_DETECT     | Je karta přítomná, verze               |
| 01h | CARD_GET_CAPS   | Jednotky a velikosti pamětí            |
| 02h | CARD_RESET      | Reset celé karty                       |
| 03h | CARD_GET_STATUS | Stav a čekající přerušení              |
| 04h | CARD_MAP        | Banka a prostor UMA okna (BX)          |
| 05h | CARD_LOAD       | Nahrání programu M68000-D do Fast RAM  |
| 06h | CARD_START      | Spuštění M68000-D                      |
| 07h | CARD_STOP       | Zastavení M68000-D                     |
| 08h | CARD_SUBMIT     | Předání Command Listu (doorbell)       |
| 09h | CARD_WAIT       | Čekání na fence                        |
| 0Ah | CARD_LOAD_PART  | Kus dat do Fast RAM nebo Game ROM      |

U CARD_MAP nese BX číslo banky a prostoru, ne identifikátor požadavku.

## 36.6 Vybrané chybové kódy

    0000h  OK
    0001h  INVALID_COMMAND
    0002h  INVALID_CODEC
    0003h  INVALID_DESCRIPTOR
    0004h  INVALID_SOURCE
    0005h  INVALID_TARGET
    0006h  SOURCE_OUT_OF_RANGE
    0007h  TARGET_OUT_OF_RANGE
    0008h  OUTPUT_OVERFLOW
    0009h  CORRUPTED_STREAM
    000Ah  INVALID_REFERENCE
    000Bh  INVALID_ALIGNMENT
    000Ch  UNSUPPORTED_MODE
    000Dh  QUEUE_FULL
    000Eh  DEVICE_BUSY
    000Fh  DMA_ERROR
    0010h  DISK_ERROR
    0011h  WRITE_PROTECTED
    0012h  OPERATION_ABORTED
    0013h  INVALID_JOB_ID
    0014h  INVALID_HEADER
    0015h  SELF_TEST_FAILED

---

# 37. KOMUNIKACE MEZI PROCESORY

## 37.1 Endianita

- SX86 používá Little Endian.
- M68000-D používá Big Endian.
- Společné descriptory používají Little Endian.
- DCC1 používá Little Endian.
- DTC masky používají Little Endian.
- DMA podporuje SWAP16 a SWAP32.

Grafické indexy a komprimované datové proudy
se automaticky nepřevádějí.

## 37.2 Komunikační okno

64KiB vyhrazená oblast Fast RAM.

Výchozí rozdělení:

| Oblast               | Velikost |
|----------------------|---------:|
| Command Buffer A     | 24 KiB   |
| Command Buffer B     | 24 KiB   |
| Mailbox              | 4 KiB    |
| DMA descriptory      | 4 KiB    |
| Výsledky a události  | 4 KiB    |
| Řídicí struktury     | 4 KiB    |

Komunikační oblast lze po dohodě procesorů přerozdělit.

## 37.3 Command List

Příklad logického příkazového seznamu:

    CMD_BEGIN
    CMD_CLEAR
    CMD_CAMERA
    CMD_LIGHT

    CMD_TRANSFORM
    CMD_TRANSFORM
    CMD_TRANSFORM

    CMD_DRAW_LIST
    CMD_SPRITE_BATCH
    CMD_OVERLAY

    CMD_FENCE
    CMD_FLIP
    CMD_END

Zápis na port 0306h oznámí M68000-D připravený seznam.

Každý seznam obsahuje:

- Identifikátor.
- Velikost.
- Počet příkazů.
- Verzi formátu.
- Sekvenční číslo.
- Výstupní fence.
- Příznaky dokončení.

Vlastnictví aktivních bufferů je řízeno atomickým
předáním a potvrzením dokončení.

---

# 38. ASYNCHRONNÍ ŽIVOTNÍ CYKLUS SNÍMKU

## Fáze N+1 — SX86 a SX87

- Zpracování vstupu.
- Herní logika.
- AI.
- Fyzika.
- Kolize.
- Kamera.
- Příprava dalšího Command Listu.

## Fáze N — M68000-D

- Převzetí Command Listu.
- Transformace objektů.
- Osvětlení.
- Clipping.
- Projekce.
- Příprava polygonů.
- Správa audio událostí.
- Řízení streamingu.

## Fáze N-1 — G3P V3

- Rasterizace polygonů.
- DTC texture fetch.
- Z-buffer.
- Osvětlení.
- Blending.
- Sprity.
- Kompozice vrstev.
- Výměna framebufferů při VBlank.

## Paralelní jednotky

- Audio Engine přehrává připravené události.
- DreamCodec komprimuje nebo dekomprimuje data.
- SuperDMA přenáší data.
- Diskový řadič přednačítá další bloky.
- Copper řídí scanout a rasterové efekty.

Systém podporuje backpressure při zaplnění front.

Žádná jednotka nesmí přepsat buffer, který jiná
jednotka stále používá.

---

# 39. VSTUPNÍ A VÝSTUPNÍ ZAŘÍZENÍ

## 39.1 Klávesnice

- XT/AT kompatibilní režim.
- Scancody.
- Make/break události.
- Programovatelné opakování.
- Přístup přes INT 16h.
- Přímý přístup přes I/O.

## 39.2 Myš

- PS/2 kompatibilní.
- Relativní režim.
- Volitelný absolutní režim.
- Tři tlačítka.
- Volitelné kolečko.
- Rozhraní INT 33h prostřednictvím ovladače.

## 39.3 Joysticky a gamepady

- Dva nezávislé porty.
- Digitální nebo analogový režim.
- Osm směrů.
- Šest akčních tlačítek.
- Start.
- Select.
- Kalibrace analogových os.
- Programovatelné mapování hostitelských zařízení.

## 39.4 Další zařízení

- PC Speaker.
- Dva UART porty.
- Paralelní port.
- RTC.
- CMOS.
- 8KiB NVRAM.
- Volitelný watchdog.
- Seedovatelný PRNG.

---

# 40. DREAMLINK

Virtuální paketová síťová karta.

- Nominální rychlost 10 Mbit/s.
- RX ring buffer.
- TX ring buffer.
- Adresování zařízení.
- Broadcast.
- IRQ při přijetí paketu.
- IRQ při dokončení přenosu.
- Virtuální null-modem.
- Propojení více instancí emulátoru.
- Volitelný LAN backend.
- Záznam síťových událostí pro replay.

RX a TX buffery využívají přidělenou systémovou paměť.

Síťová komunikace s externím prostředím je ve výchozím
nastavení vypnutá.

---

# 41. ČASOVÁNÍ SYSTÉMU

## 41.1 Výchozí obrazové časování

- Aktivní rozlišení 640×360.
- Obnovovací frekvence 60 Hz.
- 360 aktivních řádků.
- 40 blanking řádků.
- 400 celkových řádků.
- 24 000 řádků za sekundu.
- Jeden řádek 41,6667 µs.
- Jeden snímek 16,6667 ms.

Ostatní obrazové režimy používají odpovídající
samostatné časovací profily.

## 41.2 Virtuální časová základna

    13 200 000 000 jednotek za sekundu (u64).

| Zařízení      | Frekvence | Jednotek na cyklus |
|---------------|-----------|-------------------:|
| SX86 COMPAT   | 16 MHz    | 825                |
| SX86 STANDARD | 33 MHz    | 400                |
| SX86 TURBO    | 50 MHz    | 264                |
| Karta COMPAT  | 8 MHz     | 1650               |
| Karta STANDARD| 16 MHz    | 825                |
| Karta TURBO   | 25 MHz    | 528                |
| Scanline      | 24 kHz    | 550 000            |
| Audio         | 48 kHz    | 275 000            |
| Frame         | 60 Hz     | 220 000 000        |

Všechny tyto poměry jsou celočíselné. Hodiny zvukových čipů a PIT se počítají racionálním akumulátorem.

## 41.3 Cykly na snímek

Viz kapitola 5A. Zlomkové části se přesně přenášejí mezi snímky.

---

# 42. ARCHITEKTURA EMULÁTORU

## 42.1 Implementace

- Rust.
- Jedno hlavní simulační vlákno.
- Event-driven plánování.
- Deterministické vykonávání.
- Nativní implementace specializovaných instrukcí.
- Softwarový rasterizér.
- Volitelná SIMD optimalizace.
- Pevně alokované paměťové oblasti.
- Headless-first architektura.
- Oddělení jádra emulátoru od UI.
- Oddělení jádra emulátoru od MCP transportu.

## 42.2 Doporučené moduly

    core/
        machine
        scheduler
        clock
        bus
        memory
        interrupts
        savestate
        replay

    cpu/
        sx86
        sx86_decode
        sx86_extended
        sx87
        m68000
        m68000_d
        geometry
        collision

    gpu/
        g3p
        rasterizer
        framebuffer
        zbuffer
        texture
        dtc
        dtc_cache
        clut
        sprites
        tilemap
        copper
        scanout

    audio/
        mixer
        opl2
        pokey
        sid
        pcm
        adpcm
        sequencer
        midi
        resampler

    storage/
        fdd
        hdd
        game_disk
        game_rom
        disk_cache
        disk_controller

    dma/
        controller
        descriptors
        arbitration

    compression/
        dcc
        rle8
        rle16
        lzss
        dcc_container

    system/
        bios
        option_rom
        video_bios
        pic
        pit
        rtc
        ems
        keyboard
        mouse
        gamepad
        uart
        lpt
        dreamlink

    development/
        debugger
        disassembler
        profiler
        hardware_monitor
        mcp
        benchmark

    frontend/
        display
        input
        audio_output
        crt
        settings

## 42.3 Event-driven plánovač

Plánované události:

- Timer.
- VBlank.
- Raster IRQ.
- Copper event.
- GPU completion.
- DMA completion.
- DCC completion.
- DTC completion.
- Disk completion.
- Audio deadline.
- Mailbox event.
- Síťový paket.
- Vstupní zařízení.

Zařízení čekající na událost nemusí vykonávat
prázdné instrukční smyčky.

Zápisy do MMIO a synchronizační instrukce mohou
předčasně ukončit aktuální vykonávací interval.

## 42.4 Optimalizace

- Dekódovací cache instrukcí.
- Přímý přístup do běžné RAM.
- Specializované cesty pro MMIO.
- Optimalizace REP MOVS a REP STOS.
- Nativní blokové kopírování.
- Nativní výplně.
- Dávkové zpracování geometrie.
- Specializované rasterizační smyčky.
- Nativní komprese a dekomprese.
- Předpočítané LUT.
- Pevné fronty descriptorů.
- Minimum dynamických alokací.
- Žádné systémové vlákno pro každý virtuální čip.

Virtuální výkon musí zůstat nezávislý na rychlosti
skutečného hostitelského počítače.

## 42.5 Výkonnostní rozpočty

Specializované operace mají definované virtuální náklady.

Platí zejména pro:

- Geometrické transformace.
- Rasterizaci.
- Texturování.
- DTC cache misses.
- Kompresi.
- Dekompresi.
- DMA přenosy.
- Diskové operace.
- Přístupy do sdílených pamětí.

Hromadná instrukce nemůže zpracovat neomezené množství
dat za jediný virtuální takt.

---

# 43. SAVE STATE A DETERMINISTICKÝ REPLAY

Kompletní stav stroje zahrnuje:

- Registry SX86.
- Registry SX87.
- Registry M68000-D.
- Veškerou pracovní RAM.
- EMS mapování.
- UMA mapování.
- VRAM.
- Z-RAM.
- CLUT.
- DTC cache.
- Sprite OAM.
- Copper.
- Stav GPU pipeline.
- DMA descriptory.
- DreamCodec SRAM.
- Stav komprese a dekomprese.
- Audio registry.
- Stav oscilátorů a filtrů.
- ADPCM prediktory.
- Audio ring buffery.
- Disk Cache.
- Stav mechanik.
- IRQ.
- Časovače.
- Plánované události.
- Stav PRNG.
- Virtuální čas.

Externí disková média musí být identifikována
a jejich změny konzistentně zahrnuty do obnovení stavu.

Podporované funkce:

- Save state.
- Load state.
- Deterministický replay.
- Frame stepping.
- Instruction stepping.
- Rewind.
- Reverse debugging prostřednictvím checkpointů.
- Porovnání stavů.
- Kontrolní součty stavů.

---

# 44. DEBUGGER A HARDWARE MONITOR

## 44.1 Debugger

- Breakpointy.
- Watchpointy.
- Disassembler SX86.
- Disassembler M68000-D.
- Inspekce registrů.
- Výpis zásobníku.
- Hex editor.
- Inspekce segmentů.
- EMS inspektor.
- DMA inspektor.
- IRQ historie.
- Virtuální logic analyzer.
- Trasování instrukcí.
- Profilování funkcí.
- Profilování jednotlivých čipů.
- Zachytávání neplatných přístupů.

## 44.2 Grafická diagnostika

- Front Buffer.
- Back Buffer.
- Overlay.
- Jednotlivé paralaxní vrstvy.
- Sprite OAM.
- Z-buffer.
- Stencil.
- LightCLUT.
- BlendCLUT.
- DTC CLUT.
- DTC cache.
- Wireframe.
- Overdraw.
- Grafické Command Listy.
- Export geometrie.
- Porovnání originálních a komprimovaných textur.

## 44.3 Monitor výkonu

- Vytížení SX86.
- Vytížení SX87.
- Vytížení M68000-D.
- Vytížení G3P V3.
- Vytížení DMA kanálů.
- Vytížení sběrnic.
- Vytížení DreamCodec.
- DTC cache hit ratio.
- Disková aktivita.
- Obsazenost diskové cache.
- Audio aktivita.
- Přenosové rychlosti.
- Počet polygonů.
- Počet spritů.
- Počet zpracovaných pixelů.
- Skutečná rychlost emulace.

---

# 45. MCP ROZHRANÍ

Emulátor musí být plně ovladatelný prostřednictvím MCP
bez závislosti na grafickém uživatelském rozhraní.

## 45.1 Machine

    machine.power_on
    machine.power_off
    machine.reset
    machine.pause
    machine.resume
    machine.step
    machine.run_frames
    machine.run_until
    machine.set_turbo
    machine.status
    machine.capabilities

## 45.2 Procesory

    cpu.registers
    cpu.disassemble
    cpu.breakpoint
    cpu.watchpoint
    cpu.profile
    cpu.trace

    fpu.registers
    fpu.stack
    fpu.status

    m68k.registers
    m68k.disassemble
    m68k.breakpoint
    m68k.profile
    m68k.trace

## 45.3 Paměť

    memory.read
    memory.write
    memory.dump
    memory.compare
    memory.search
    memory.watch
    memory.ems_pages
    memory.uma_bank

## 45.4 Grafika

    gpu.capture
    gpu.command_list
    gpu.inspect_vram
    gpu.inspect_zbuffer
    gpu.inspect_palette
    gpu.inspect_clut
    gpu.inspect_sprites
    gpu.inspect_layers
    gpu.inspect_copper
    gpu.overdraw
    gpu.export_geometry

## 45.5 DTC

    gpu.dtc.status
    gpu.dtc.encode
    gpu.dtc.decode
    gpu.dtc.inspect_block
    gpu.dtc.inspect_cache
    gpu.dtc.inspect_clut
    gpu.dtc.compare
    gpu.dtc.benchmark
    gpu.dtc.statistics

## 45.6 DreamCodec

    codec.status
    codec.capabilities
    codec.registers
    codec.queue
    codec.active_job
    codec.inspect_buffer
    codec.inspect_dictionary
    codec.inspect_hash_table
    codec.compress
    codec.decompress
    codec.validate
    codec.benchmark
    codec.statistics

## 45.7 Zvuk

    audio.inspect
    audio.inspect_chip
    audio.inspect_channel
    audio.mute_channel
    audio.solo_channel
    audio.capture
    audio.export_wav
    audio.inspect_adpcm
    audio.inspect_sequencer

## 45.8 Disky

    disk.insert
    disk.eject
    disk.inspect
    disk.mount
    disk.unmount
    disk.read_sector
    disk.write_sector
    disk.cache_status
    disk.export_image

    rom.list
    rom.inspect
    rom.extract
    rom.preview

## 45.9 DMA

    dma.status
    dma.channels
    dma.descriptors
    dma.submit
    dma.wait
    dma.statistics

## 45.10 Debugger

    debug.screenshot
    debug.save_state
    debug.load_state
    debug.compare_state
    debug.replay
    debug.rewind
    debug.benchmark
    debug.hardware_monitor
    debug.export_report

## 45.11 Vstup

    input.key_down
    input.key_up
    input.type_text
    input.mouse_move
    input.mouse_button
    input.joystick
    input.gamepad
    input.record
    input.playback

MCP diagnostické operace musí rozlišovat přímou inspekci
stavu emulátoru od operací prováděných uvnitř virtuálního
hardware s účtováním virtuálního času.

---

# 46. VÝVOJOVÉ PROSTŘEDÍ A SDK

## 46.1 Podporované jazyky

- SX86 assembler.
- M68000-D assembler.
- C pro šestnáctibitové cíle.
- Vlastní assemblerová makra.
- Budoucí vyšší programovací jazyky.

## 46.2 SDK

- Definice všech registrů.
- BIOS hlavičky.
- Instrukční makra.
- Grafická knihovna.
- Geometrická knihovna.
- Audio knihovna.
- Tracker knihovna.
- DMA knihovna.
- DreamCodec knihovna.
- DTC knihovna.
- EMS knihovna.
- Diskové služby.
- Game ROM asset API.
- Síťové služby.
- Debugging API.

## 46.3 Asset nástroje

- Konverze obrázků do Indexed 8bit.
- Generování RGB666 palety.
- Optimalizace palet.
- Generování LightCLUT.
- Generování BlendCLUT.
- Generování DTC CLUT.
- RLE8 encoder/decoder.
- RLE16 encoder/decoder.
- LZSS encoder/decoder.
- DTC2 encoder/decoder.
- DTC4 encoder/decoder.
- IMA ADPCM encoder/decoder.
- Import 3D modelů.
- Konverze do fixed-point geometrie.
- Generování sprite sheetů.
- Generování tilemap.
- Sestavení Game ROM.
- Sestavení Game Disku.
- Tvorba bootovatelných obrazů disket.

## 46.4 Budoucí vestavěné IDE

Game ROM obsahuje rezervu pro pozdější doplnění
základního vývojového prostředí.

Plánované funkce:

- Textový editor.
- Assembler.
- Sprite editor.
- Tilemap editor.
- Editor palet.
- Editor materiálů.
- Editor základních 3D objektů.
- Tracker.
- Editor instrumentů.
- Správa projektů.
- Komprese a dekomprese assetů.
- Spuštění a ladění vlastních programů.

Rozsáhlejší části IDE mohou být uloženy na Game Disku
a využívat EMS jako pracovní prostor.

---

# 47. CÍLOVÝ VÝKON EMULÁTORU

Referenční nízkovýkonný hostitelský procesor:

    Intel Celeron N4020

Výchozí výkonnostní cíle:

| Parametr                  | Cíl                |
|---------------------------|--------------------|
| Výstup                    | 640×360            |
| Obnovovací frekvence      | 60 Hz              |
| SX86                      | 50 MHz (TURBO)     |
| M68000-D                  | 25 MHz (TURBO)     |
| Audio                     | 48 kHz stereo      |
| Simulační vlákna          | 1                  |
| Hostitelská RAM jádra     | Do 64 MiB          |
| Povinná GPU akcelerace    | Ne                 |
| Minimální rychlost        | 100 % realtime     |
| Požadovaná rezerva        | 200 % realtime     |

Požadované hodnoty představují vývojové cíle.

Skutečný výkon musí být ověřen benchmarky
na referenčním hardware.

---

# 48. MINIMÁLNÍ TESTOVACÍ SADA

## CPU

- Instrukční sada SX86.
- Segmentace.
- Přerušení.
- Rozšířené instrukce.
- Fixed-point matematika.
- SX87.
- M68000-D.
- Geometrické instrukce.

## Paměť

- Hranice segmentů.
- EMS mapování.
- UMA bankování.
- Přenos přes hranice bank.
- Endianita.
- Ochrana ROM.
- Přístup mimo rozsah paměti.

## Grafika

- Framebuffer.
- Double buffering.
- Rasterizace.
- Texturování.
- Gouraud.
- CLUT.
- Z-buffer.
- Copper.
- Sprity.
- Paralax.

## DreamCodec

- RLE8 roundtrip.
- RLE16 roundtrip.
- LZSS roundtrip.
- Nekompresibilní data.
- RAW fallback.
- Maximální velikost bloku.
- Přetočení slovníku.
- Překrývající se reference.
- Poškozený datový proud.
- Nedostatečná cílová kapacita.
- Transparentní blitting.
- Asynchronní fronta.

## DTC

- DTC2 encode/decode.
- DTC4 encode/decode.
- Jednobarevné bloky.
- Neúplné krajní bloky.
- Transparentní masky.
- Invalidace cache.
- Změny CLUT.
- Přímé texturování z ROM.
- Porovnání obrazové chyby.
- Shoda hardwarového a SDK dekodéru.

## Audio

- OPL2.
- POKEY.
- SID.
- PCM.
- IMA ADPCM.
- Přesnost smyček.
- DMA ring buffery.
- Synchronizace obrazu a zvuku.

## Integrace

- Boot z Game Disku.
- Boot z FDD.
- Boot z HDD.
- Paralelní CPU a GPU operace.
- Souběžné DMA.
- Sdílená IRQ.
- Streaming komprimovaných assetů.
- Save/load uprostřed rozpracované operace.
- Deterministický replay.
- Headless MCP ovládání.

---

# 49. ZÁVAZNÁ FINÁLNÍ KONFIGURACE

SuperXT DREAM představuje jediný pevně definovaný
virtuální počítač.

Základní konfigurace:

- SX86 16/33/50 MHz.
- SX87 16/33/50 MHz.
- 640 KiB Base RAM.
- 4 MiB EMS.
- Motorola M68000-D 8/16/25 MHz.
- 512 KiB Fast RAM.
- G3P V3.
- 1 MiB VRAM.
- 512 KiB Z-RAM.
- 64 KiB LightCLUT.
- 64 KiB BlendCLUT.
- 64 KiB DTC Interpolation CLUT.
- 1 KiB DTC Texture Cache.
- 8 KiB Sprite OAM.
- 256 hardwarových spritů.
- Osm obrazových vrstev.
- Dream Copper.
- Geometrická a kolizní jednotka.
- SuperDMA s osmi kanály.
- DreamCodec DCC-1 s vlastními 72 KiB SRAM.
- Hardwarová komprese a dekomprese RLE8.
- Hardwarová komprese a dekomprese RLE16.
- Hardwarová komprese a dekomprese LZSS.
- Hardwarová komprese a dekomprese DTC2.
- Hardwarová komprese a dekomprese DTC4.
- Přímé hardwarové texturování komprimovaných dat.
- Hardwarová dekomprese IMA ADPCM.
- OPL2.
- 2× POKEY.
- SID 6581.
- SID 8580.
- 2× 12bit PCM/ADPCM DAC.
- Stereo audio mixer.
- MIDI.
- 128 KiB Disk Cache.
- 8 MiB vestavěný Game Disk.
- Tři výstavní herní demoverze.
- 1 MiB Game ROM s editovatelnými assety.
- Připravenost pro vestavěné IDE.
- Dvě disketové mechaniky.
- Dva volitelné pevné disky.
- DreamLink.
- Vlastní BIOS API.
- Rust emulátor.
- Deterministický provoz.
- Vestavěný debugger.
- Kompletní MCP rozhraní.

Další rozšiřování hardware podléhá samostatnému
rozhodnutí o změně specifikace.

Prioritou je dokončení, stabilita, programovatelnost,
rychlost emulace a praktické využití již definovaného
hardware.