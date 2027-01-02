# Atari 7800 Dream

**Specifikace 0.6 (návrh), zvuk ENH 1.1.** Smyšlené rozšíření pro Atari 7800, které vzniklo pro MD.js Ultra. Připojuje se dvířky na levém boku konzole. Cartridge zůstává volná pro hru.

Nejstarší kusy 7800 měly na levém boku rozšiřující port. Vedly na něj hlavně obrazové a zvukové signály a hodiny, ne adresy a data, a nic pro něj nevyšlo. Dream předpokládá port doplněný o celou sběrnici.

| | Legacy 7800 | s Dream |
|---|---|---|
| Procesor | SALLY (6502C) 1,79 MHz | + 68000 14,318 MHz |
| RAM | 4 KB | + 128 KB sdílených + 4 KB pro ADPCM |
| Obraz | MARIA | stejná MARIA, čte i z 128 KB |
| Zvuk | TIA mono | TIA uprostřed (basy), POKEY vlevo, POKEY vpravo, 8bitový DAC s dekodérem ADPCM uprostřed |

## 1. Dvířka: signály

| Signál | Směr z konzole | K čemu |
|---|---|---|
| A0–A15, D0–D7, R/W | oba | celá sběrnice 6502 |
| PHI2, krystal 14,318 MHz, RESET | ven | společné hodiny, vše běží synchronně |
| MHALT | ven | právě čte MARIA |
| /BR, /BG | dovnitř, ven | žádost o sběrnici a její přidělení |
| /EXTSEL | dovnitř | odpojí vnitřní dekodér a cartridge, odpovídá Dream |
| /IRQ | dovnitř | přerušení pro 6502 |
| HSYNC, VBLANK | ven | přerušení pro 68k |
| AUDIO | ven | TIA do stereo směšovače |

Dream má vlastní stereo výstup. Přes anténní výstup konzole jde dál jen TIA.

## 2. Kdo má sběrnici konzole

Pořadí: **MARIA, 68k, 6502.** 68k si bere sběrnici po jednom cyklu a 6502 zatím stojí, stejně jako při DMA MARIE.

- 68k jede přímo na krystalu konzole: **14,318 MHz = 2× MARIA = 8× 6502.** Všechny tři čipy mění stav ve společných okamžicích, nic se nemusí přizpůsobovat.
- Bajt v okně konzole trvá jeden cyklus 6502, tedy 8 taktů 68k, a navíc 0 až 7 taktů zarovnání na PHI2. Slovo jsou dva bajty za sebou.
- Když sběrnici drží MARIA, 68k u okna konzole čeká na konec jejího DMA. Ve své RAM běží dál.
- TIA a RIOT běží na 1,19 MHz, přístup k nim trvá 12 taktů 68k.
- 6502 ztratí přesně ty cykly, které si 68k vzala.
- Bit BUSLOCK sběrnici podrží pro delší přenos. MARIA má přednost i tak.
- **128 KB RAM je dvoubránová.** 68k v ní pracuje bez čekání, i když odtud MARIA nebo 6502 zrovna čte.

Rozpočet na snímek NTSC (262 řádků po 454 taktech): 237 896 taktů 68k (118 948 taktů MARIE), nejvýš 29 737 cyklů 6502 bez odečtení DMA.

## 3. Paměť očima 68k

| Adresa | Obsah |
|---|---|
| $000000–$01FFFF | 128 KB sdílené RAM, na začátku vektory |
| $080000–$080FFF | 4 KB RAM dekodéru ADPCM, trvale jen pro zvuk |
| $100000–$10FFFF | **celý prostor konzole** $0000–$FFFF: 4 KB hlavní RAM, MARIA, TIA, RIOT, cartridge |
| $200000–$20001F | registry Dream |
| $200080–$2000FF | směšovač ENH, na lichých adresách (kapitola 7a) |
| $200140–$20017F | SID 6581, na lichých adresách (registr n = $200141 + 2n) |
| $200100–$20011F | POKEY vlevo, na lichých adresách |
| $200120–$20013F | POKEY vpravo, na lichých adresách |

68k tedy přímo zapisuje palety MARIE (`$100020` a dál), čte joysticky, pracuje s hlavní RAM i s daty v cartridgi. S kartou **G3P V2 Lite** přibudou proudy slov na `$200040–$20007F`, popisuje je [`docs/TECH_SPEC.md`](../../docs/TECH_SPEC.md), kapitola 15. Ostatní adresy končí chybou sběrnice.

## 4. Paměť očima 6502 a MARIE

| Adresa | Obsah |
|---|---|
| $0450–$045F | POKEY vlevo |
| $0460–$046F | POKEY vpravo |
| $0700–$071F | registry Dream |
| $0800–$0FFF | okno 2 KB do 128 KB RAM, stránka v WINPAGE |
| $4000–$7FFF, $8000–$BFFF, $C000–$FFFF | cartridge, nebo libovolných 16 KB z RAM Dream |

Tři velká okna se nastavují **zvlášť pro 6502 a zvlášť pro MARII**. 6502 tak dál běží z cartridge, zatímco MARIA na stejných adresách čte display listy a grafiku, které připravila 68k. Nic se nekopíruje. 6502 smí do svých oken i zapisovat.

POKEY na $0450 a $0460 odpovídají zvyklostem existujících rozšíření, takže hry s POKEY na $0450 by hrály bez úprav.

## 5. Registry Dream

6502 je vidí od $0700, 68k na lichých adresách od $200001 (registr n = $200001 + 2n).

| n | Název | Čtení | Zápis |
|---|---|---|---|
| 0, 1 | ID | `D`, `R` | nic |
| 2 | CONTROL | stav | bit 0 68k běží, bit 1 BUSLOCK (jen 68k), bit 7 zapnout Dream |
| 3 | TO68K | schránka | zápis od 6502 vyvolá přerušení 68k úrovně 2 |
| 4 | TO6502 | schránka | zápis od 68k vyvolá IRQ 6502 |
| 5 | FLAGS | bit 0 schránka 68k plná, 1 schránka 6502 plná, čekající přerušení: 2 VBLANK, 3 DAC, 4 POKEY, 5 řádek; 6 teď je zatemnění, 7 MARIA má sběrnici | jednička v bitech 2–5 přerušení potvrdí |
| 6 | WINPAGE | stránka 2 KB (0–63) | totéž |
| 7, 8, 9 | CPU0–CPU2 | okna 6502 | bit 7 RAM Dream, bity 0–2 číslo 16KB bloku |
| 10, 11, 12 | MAR0–MAR2 | okna MARIE | stejně, navíc bit 6 obraz z karty G3P |
| 13 | LINE | číslo řádku / 2 | řádek / 2 pro přerušení |
| 14 | IRQEN | povolená přerušení | bit 0 schránka, 1 řádek, 2 VBLANK, 3 DAC, 4 POKEY |
| 16 | DACCTRL | stav | bit 0 běh, 1 smyčka, 2 přerušení v půlce a na konci, 3 při návratu na začátek vynulovat dekodér |
| 17 | DACRATE | vzorkování | 0 = 6 kHz, 1 = 8 kHz, 2 = 11 kHz, 3 = 16 kHz |
| 18, 19 | DACLEN | délka v bajtech ADPCM, 1 až 4096 | vyšší, nižší bajt |
| 20, 21 | DACPOS | kde dekodér čte | nic |
| 22 | DACVOL | hlasitost 0–63 | totéž |
| 23 | AUDIOID | $E1 = je tu směšovač ENH | nic |
| 24–31 | G3P | registry karty, je-li zasunutá | totéž |

Po zapnutí je Dream **vypnutý a neviditelný**, 68k stojí v resetu a konzole se chová jako obyčejná 7800. Odpovídají jen registry ID a CONTROL. Zapne ho až zápis $80 do CONTROL.

## 6. Přerušení 68k (autovektory)

| Úroveň | Zdroj |
|---|---|
| 2 | schránka od 6502 |
| 3 | časovače obou POKEY |
| 4 | zvolený řádek |
| 5 | DAC: konec půlky bufferu |
| 6 | VBLANK |

## 7. DAC s dekodérem ADPCM

Mono, ovládá ho jen 68k. Cesta zvuku: **4 KB RAM → hardwarový dekodér ADPCM → 8bitový DAC → hlasitost → střed sterea.** Jiná data než ADPCM dekodér nepřijímá, přímý zápis vzorků do DAC neexistuje.

**Formát:** IMA ADPCM, 4 bity na vzorek, bez hlaviček. V bajtu hraje nejdřív dolní čtveřice bitů, stejně jako ve WAV. Dekodér počítá v 16 bitech, na DAC jde horních 8. Spuštění nastaví předpověď i krok na nulu.

| DACRATE | Vzorkování | Dělič hodin 7,159 MHz | Skutečně | 2 KB vydrží | Spotřeba dat |
|---|---|---|---|---|---|
| 0 | 6 kHz | 1193 | 6 001 Hz | 683 ms | 3,0 KB/s |
| 1 | 8 kHz | 895 | 7 999 Hz | 512 ms | 4,0 KB/s |
| 2 | 11 kHz | 651 | 10 997 Hz | 372 ms | 5,5 KB/s |
| 3 | 16 kHz | 447 | 16 016 Hz | 256 ms | 8,0 KB/s |

Buffer je trvale vyhrazený a nesahá na sdílenou RAM ani na sběrnici konzole. Hraje dokola po půlkách: dohraná půlka vyvolá přerušení úrovně 5 a 68k ji doplní, zatímco hraje druhá. I při 16 kHz stačí zkopírovat 2 KB jednou za 256 ms.

Dekodér má jeden kanál. Míchat víc vzorků naráz by znamenalo, že je 68k za běhu sečte a znovu zakóduje. Běžně proto DAC hraje bicí, efekty a hlas a melodii obstarají oba POKEY s TIA. Krátký zvuk se pustí bez smyčky s vlastní délkou.

## 7a. Směšovač ENH a SID

Přidal ho THE DUSK. Ovládá ho jen 68k. **Po resetu je vypnutý** a starší hry hrají přesně jako dřív. Hra ho pozná podle registru 23 (`$E1`) a podle dvou registrů směšovače: `$200081` = `$11` (verze 1.1), `$200083` = 5 (co umí).

| Adresa | Název | Význam |
|---|---|---|
| $200085 | CTRL | bit 0 zapne směšovač, bit 1 podrží změny |
| $200087 | COMMIT | zápis 1 provede podržené změny naráz |
| $200089 | MASTER | celková hlasitost 0–255 |
| $200091 + 4i | PAN i | 0 vlevo, 128 střed, 255 vpravo |
| $200093 + 4i | VOL i | hlasitost 0–255 |

Zdroje i: 0–3 hlasy levého POKEY, 4–7 pravého, 8 ADPCM, 11 celý SID (posouvá a násobí 12–14), 12–14 hlasy SID.

Změna hlasitosti nebo pozice přejede za 2 ms a zapnutí za 5 ms, takže nic nelupne. SID běží na 985 248 Hz. Jeho tři hlasy se rozdělí až za společným filtrem, který je lineární, takže jejich součet je týž zvuk jako z jednoho čipu. Emulace: [`Mixer.js`](Mixer.js), [`SID.js`](../c64/SID.js), [`POKEY.js`](../m6502/POKEY.js).

## 8. Start

1. BIOS konzole pustí cartridge jako vždycky.
2. 6502 ověří ID a zapne Dream. Když ho nenajde, spustí Legacy verzi.
3. Přes okno $0800 nahraje program 68k do sdílené RAM, začíná vektory.
4. Zapíše $81 do CONTROL. 68k si z adresy 0 načte zásobník a začátek programu.
5. Zápis $80 vrátí 68k do resetu.

## 9. Jak si procesory rozdělí práci

- **68k:** 3D a fyzika, display listy pro MARII, doplňování ADPCM, skladba.
- **6502:** přepnutí hotového obrazu, přerušení MARIE v přesný okamžik, joysticky, TIA.
- **Dvojitý obraz:** 68k píše do jednoho bloku 16 KB, MARIA čte druhý. Výměna je jeden zápis do MAR0 ve VBLANK.

## 10. Dvě dema

**Legacy:** nápis MD.js ULTRA s duhou po řádcích, scroll, pohyblivé objekty MARIE, hudba na TIA. Všechno 6502 a 4 KB RAM.

**Dream:** začne stejnou scénou. Pak se otevřou dvířka, rozjede se 68k a scéna přejde na plná 3D tělesa a desítky objektů, zvuk se roztáhne do sterea, TIA zůstane na basech a DAC přidá bicí a hlas z ADPCM. Počítadlo ukazuje obrázky za sekundu a vytížení obou procesorů. Bez Dreamu stejný soubor pustí Legacy.

## Co je potřeba ověřit při stavbě emulátoru

- Přesnou cenu DMA MARIE z RAM Dream (návrh počítá se stejnou jako u cartridge).
- Kolik taktů stojí předání sběrnice mezi MARIÍ, 68k a 6502.
- Kolize $0700–$071F a $0800–$0FFF s existujícími cartridgemi.
