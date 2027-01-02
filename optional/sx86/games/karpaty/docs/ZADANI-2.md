# KARPATY 1476 — Stíny pod klášterem
## DEMO 01 — RPG systém, UX, inventář, vybavení a bestiář
### Rozšiřující specifikace herních mechanik

---

# 1. KONCEPCE HRÁČSKÉ POSTAVY

Hráč ovládá jednu samostatnou postavu z pohledu vlastních očí.

Hra nepoužívá družinu několika samostatně ovládaných hrdinů.

Ve světě se mohou nacházet NPC, která hráče dočasně doprovázejí,
pomáhají mu v souboji nebo potřebují ochranu.

Každá hráčská postava disponuje:

- Vlastním jménem.
- Portrétem.
- Vzhledem.
- Základními atributy.
- Odvozenými statistikami.
- Dovednostmi.
- Inventářem.
- Vybavením.
- Aktivními stavovými efekty.
- Osobním deníkem.
- Mapou prozkoumaného světa.
- Reputací u obyvatel.

Hráč musí mít možnost svou postavu postupně rozvíjet
a přizpůsobovat vlastnímu hernímu stylu.

---

# 2. VYTVOŘENÍ POSTAVY

## 2.1 Základní volby

Při zahájení nové hry hráč postupně zvolí:

1. Jméno postavy.
2. Mužskou nebo ženskou postavu.
3. Portrét.
4. Výchozí povolání.
5. Rozdělení bonusových atributů.
6. Dominantní ruku.
7. Potvrzení výsledné postavy.

Výběr pohlaví ani portrétu nemění základní herní statistiky.

Dominantní ruka ovlivňuje zobrazení zbraně, štítu
a pochodně v pohledu první osoby.

## 2.2 Portréty

Pro demo připravit minimálně:

- 4 mužské portréty.
- 4 ženské portréty.

Portréty mají odpovídat dobovému prostředí Karpat.

Každý portrét má několik stavových variant:

- Zdravý.
- Unavený.
- Lehce zraněný.
- Těžce zraněný.
- Otrávený.
- Vystrašený.
- Mrtvý.

Stavové varianty lze realizovat pomocí překryvných
grafických vrstev.

## 2.3 Výchozí povolání

Povolání určuje výchozí statistiky, dovednosti a vybavení.

Další vývoj postavy je otevřený.

### Vysloužilý voják

Zkušený bojovník, který přežil několik vojenských tažení.

Výhody:

- Vysoká síla.
- Vysoká odolnost.
- Dobrá obrana.
- Zkušenosti s mečem.

Výchozí vybavení:

- Krátký meč.
- Malý dřevěný štít.
- Kožená zbroj.
- Kožené boty.
- Dvě pochodně.
- Chléb.
- Obvaz.
- 12 mincí.

### Lovec

Samotář zvyklý pohybovat se v horských lesích.

Výhody:

- Vysoká obratnost.
- Dobrá střelba.
- Plížení.
- Znalost přírody.

Výchozí vybavení:

- Lovecký luk.
- 20 šípů.
- Lovecký nůž.
- Kožená vesta.
- Kožené boty.
- Dvě pochodně.
- Sušené maso.
- 8 mincí.

### Potulný ranhojič

Vzdělaný cestovatel se znalostí bylin, nemocí
a místních pověr.

Výhody:

- Vysoká vůle.
- Léčitelství.
- Okultismus.
- Rozpoznávání neobvyklých předmětů.

Výchozí vybavení:

- Dřevěná hůl.
- Látkový oděv.
- Boty.
- Lucerna.
- Olej.
- Léčivá mast.
- Dva obvazy.
- Léčivé byliny.
- 15 mincí.

---

# 3. ZÁKLADNÍ ATRIBUTY

Rozsah základních atributů je 1–20.

| Atribut    | Zkratka | Význam                              |
|------------|---------|-------------------------------------|
| Síla       | STR     | Poškození, nosnost, těžké předměty  |
| Obratnost  | DEX     | Přesnost, pohyb, střelba, páčení    |
| Odolnost   | END     | Zdraví, výdrž, odolnost vůči zimě   |
| Vůle       | WIL     | Strach, soustředění, nadpřirozeno   |

## 3.1 Výchozí hodnoty

| Povolání          | STR | DEX | END | WIL |
|-------------------|----:|----:|----:|----:|
| Vysloužilý voják  | 14  | 10  | 13  | 7   |
| Lovec             | 10  | 15  | 11  | 8   |
| Potulný ranhojič  | 8   | 10  | 11  | 15  |

Hráč získá další 4 body k volnému rozdělení.

Maximální hodnota atributu při vytváření postavy je 17.

## 3.2 Síla

Ovlivňuje:

- Poškození zbraněmi zblízka.
- Maximální nosnost.
- Použití těžkých zbraní.
- Manipulaci s těžkými předměty.
- Vyrážení poškozených dveří.
- Vzdálenost hodu předmětem.

## 3.3 Obratnost

Ovlivňuje:

- Přesnost střelby.
- Rychlost přípravy zbraně.
- Plížení.
- Páčení zámků.
- Stabilitu při pohybu.
- Rychlost zotavení po útoku.

## 3.4 Odolnost

Ovlivňuje:

- Maximální zdraví.
- Maximální výdrž.
- Regeneraci výdrže.
- Odolnost proti chladu.
- Odolnost proti jedům.
- Následky zranění.

## 3.5 Vůle

Ovlivňuje:

- Odolnost proti strachu.
- Odolnost proti působení nadpřirozených bytostí.
- Schopnost porozumět okultním textům.
- Účinnost některých předmětů.
- Stabilitu postavy při setkání s neznámým.

---

# 4. ODVOZENÉ STATISTIKY

Výchozí návrh výpočtů:

    MAX_HP       = 40 + END * 5
    MAX_STAMINA  = 40 + END * 4 + STR * 2
    MAX_RESOLVE  = 30 + WIL * 5
    MAX_WEIGHT   = 15 + STR * 2
    MELEE_BONUS  = (STR - 10) / 2
    RANGE_BONUS  = (DEX - 10) / 2

Hmotnost je uváděna v kilogramech.

Interně lze hmotnost reprezentovat v desetinách kilogramu.

Výpočty používat deterministicky v celočíselné
nebo fixed-point aritmetice.

## 4.1 Zdraví — HP

- Klesá při zásahu, pádu, otravě nebo jiném zranění.
- Obnovuje se léčením a odpočinkem.
- Nízké zdraví ovlivňuje vzhled portrétu.
- Při dosažení nuly postava umírá.

## 4.2 Výdrž — STA

Spotřebovává se při:

- Běhu.
- Skoku.
- Útoku.
- Krytí.
- Plavání nebo náročném brodění.
- Přesouvání těžkých předmětů.

Obnovuje se v klidu a při pomalé chůzi.

Vyčerpání znemožní běh a výrazně oslabí silné útoky.

## 4.3 Odhodlání — RES

Aktuální psychická odolnost postavy odvozená od vůle.

Klesá při:

- Setkání s nadpřirozenými bytostmi.
- Pobytu v některých částech podzemí.
- Působení prokletých předmětů.
- Vybraných příběhových událostech.

Obnovuje se:

- Odpočinkem.
- Pobytu na bezpečném místě.
- Modlitbou.
- Použitím ochranných předmětů.

Při nízkém odhodlání:

- Zesílení dechových zvuků.
- Jemné chvění ruky.
- Snížení přesnosti.
- Možnost krátkých sluchových klamů.

Hráč nesmí dlouhodobě ztrácet kontrolu nad postavou.

## 4.4 Nosnost

| Zatížení  | Důsledek                         |
|-----------|----------------------------------|
| 0–60 %    | Bez omezení                      |
| 61–80 %   | Vyšší spotřeba výdrže            |
| 81–100 %  | Pomalejší pohyb                  |
| 101–120 % | Výrazně pomalejší pohyb, bez běhu|
| Nad 120 % | Nelze přidat další náklad        |

## 4.5 Hlad

Rozsah 0–100.

- 100 = nasycený.
- 50 = běžný stav.
- 25 = hladový.
- 0 = vyhladovělý.

Hlad ovlivňuje především obnovu výdrže.

V demu bude jeho postup pomalý.

## 4.6 Prochladnutí

Rozsah 0–100.

Zvyšuje se při:

- Pobytu ve studené vodě.
- Dlouhém pobytu venku v noci.
- Nedostatečném oblečení.
- Sněžení a větru.

Snižuje se:

- U ohně.
- V hostinci.
- Použitím teplého oblečení.
- Konzumací teplého jídla.

---

# 5. DOVEDNOSTI

Každá dovednost má rozsah 0–100.

| Rozsah | Stupeň       |
|--------|--------------|
| 0–19   | Nezkušený    |
| 20–39  | Začátečník   |
| 40–59  | Zkušený      |
| 60–79  | Pokročilý    |
| 80–94  | Expert       |
| 95–100 | Mistr        |

## 5.1 Výchozí dovednosti

| Dovednost      | Voják | Lovec | Ranhojič |
|----------------|------:|------:|---------:|
| Meče           | 40    | 15    | 10       |
| Sekery         | 30    | 20    | 5        |
| Luky           | 15    | 45    | 10       |
| Obrana         | 40    | 15    | 10       |
| Plížení        | 5     | 35    | 10       |
| Páčení zámků   | 5     | 15    | 10       |
| Léčitelství    | 10    | 20    | 45       |
| Okultismus     | 5     | 5     | 40       |

## 5.2 Meče

- Rychlost útoku.
- Účinnost bodnutí.
- Spotřeba výdrže.
- Zotavení po úderu.
- Použití nožů a mečů.

## 5.3 Sekery

- Účinnost těžkých úderů.
- Poškození dřevěných překážek.
- Průraznost.
- Manipulace s těžkými zbraněmi.

## 5.4 Luky

- Stabilita míření.
- Rychlost natažení.
- Rozptyl.
- Účinný dostřel.
- Spotřeba výdrže při míření.

## 5.5 Obrana

- Účinnost krytu.
- Spotřeba výdrže při blokování.
- Stabilita po zásahu.
- Obrana zbraní a štítem.
- Používání hole a kopí v obranném postoji.

## 5.6 Plížení

- Hlasitost kroků.
- Viditelnost při přikrčení.
- Možnost nepozorovaného přiblížení.
- Účinnost pohybu ve stínu.
- Pravděpodobnost odhalení při manipulaci s předměty.

## 5.7 Páčení zámků

- Obtížnost dostupných zámků.
- Citlivost mechaniky páčení.
- Riziko zlomení paklíče.
- Rozpoznání poškozeného mechanismu.
- Možnost odhalení jednoduchých pastí.

## 5.8 Léčitelství

- Účinnost obvazů.
- Účinnost léčivých mastí.
- Rozpoznávání rostlin.
- Výroba léčiv.
- Léčba otravy.
- Ošetření dalších postav.

## 5.9 Okultismus

- Rozpoznávání symbolů.
- Identifikace neobvyklých předmětů.
- Čtení starých svitků.
- Odhalování prokletých předmětů.
- Rozpoznávání slabin nadpřirozených bytostí.
- Použití ochranných rituálů.

---

# 6. VÝVOJ POSTAVY

Hlavním způsobem rozvoje je používání dovedností.

Smysluplné použití přidává zkušenost příslušné dovednosti.

Příklady:

- Úspěšný zásah mečem zlepšuje Meče.
- Úspěšné vykrytí útoku zlepšuje Obranu.
- Odemknutí skutečného zámku zlepšuje Páčení.
- Úspěšné ošetření zranění zlepšuje Léčitelství.
- Rozluštění symbolu zlepšuje Okultismus.

Prázdné útoky do vzduchu ani opakované používání
již vyřešeného mechanismu nepřidávají zkušenosti.

## 6.1 Úroveň postavy

Zkušenosti postavy lze získávat:

- Dokončením questu.
- Objevením významného místa.
- Překonáním protivníka.
- Vyřešením hádanky.
- Záchranou NPC.
- Objevením tajemství.

Výchozí úrovně pro demo:

| Úroveň | Potřebné celkové XP |
|--------|--------------------:|
| 1      | 0                   |
| 2      | 200                 |
| 3      | 500                 |
| 4      | 900                 |
| 5      | 1400                |

Při získání úrovně:

- Jeden bod základního atributu.
- Tři bonusové body dovedností.
- Přepočítání odvozených statistik.

Získání nové úrovně zobrazit nenápadnou zprávou.
Rozdělení bodů provádí hráč v obrazovce postavy.

---

# 7. HLAVNÍ HERNÍ UX

## 7.1 Vizuální koncepce

Rozhraní má působit jako součást světa Karpat roku 1476.

Grafické prvky:

- Tmavé opracované dřevo.
- Zčernalé železo.
- Kované přezky.
- Patinovaný bronz.
- Opotřebovaná kůže.
- Zažloutlý pergamen.
- Voskové pečeti.
- Ručně kreslené ikony.
- Střídmé ornamenty.
- Dobře čitelné bitmapové písmo.

Používat výrazné siluety jednotlivých předmětů.

Zachovat dobrou čitelnost také při 320×180.

Rozhraní musí fungovat v nativním rozlišení cílové platformy.

## 7.2 Hlavní herní obrazovka

Výchozí zobrazení obsahuje:

- Perspektivní pohled z vlastních očí.
- Viditelnou pravou a levou ruku.
- Aktivní zbraň.
- Štít, pochodeň nebo jiný předmět v druhé ruce.
- Kompas.
- Portrét postavy.
- Zdraví.
- Výdrž.
- Odhodlání.
- Rychlé sloty.
- Kontextovou informaci.
- Krátké systémové zprávy.

### Horní část

- Uprostřed jednoduchý horizontální kompas.
- Značky světových stran.
- Volitelný symbol denní doby.
- Drobné ikony aktivních stavových efektů.

### Levá dolní část

- Portrét postavy.
- Červený ukazatel zdraví.
- Zelený ukazatel výdrže.
- Modrý nebo světle fialový ukazatel odhodlání.

### Pravá dolní část

- Aktivní zbraň.
- Symbol druhé ruky.
- Počet šípů při použití luku.
- Stav pochodně nebo lucerny.
- Indikace připravenosti útoku.

### Spodní střed

- Osm rychlých slotů.
- Kontextové zprávy.
- Název zaměřeného objektu.
- Dostupná akce.

## 7.3 Režimy HUD

### Plný HUD

Všechny informační prvky a rychlé sloty.

### Kompaktní HUD

Pouze základní ukazatele, kompas a důležité informace.

### Automatický HUD

Prvky se zobrazují při změně hodnoty, souboji,
zaměření objektu nebo vyvolání příslušné funkce.

### Skrytý HUD

Pouze herní pohled a ruce postavy.

Vhodné pro screenshoty, technologické demo a průzkum.

---

# 8. INTERAKCE S HERNÍM SVĚTEM

## 8.1 Režim průzkumu

Myš přímo ovládá pohled postavy.

Zaměřený objekt je určen paprskem vedeným ze středu obrazu.

Při zaměření interaktivního objektu se zobrazí:

- Název.
- Drobná ikona dostupné akce.
- Případná informace o nedostupnosti.

Příklady:

    Dřevěné dveře
    [E] Otevřít

    Rezavý klíč
    [E] Sebrat

    Kovář
    [E] Promluvit

    Kamenný sarkofág
    [F] Prozkoumat

## 8.2 Režim volného kurzoru

Aktivace klávesou Tab nebo příslušnou akcí gamepadu.

- Kamera přestane sledovat pohyb myši.
- Objeví se stylizovaný kurzor.
- Hráč může vybírat objekty přímo v obraze.
- Je možné přesouvat předměty do inventáře.
- Je možné použít předmět na jiný předmět.
- Je možné položit předmět do herního světa.

## 8.3 Kontextové akce

| Ikona          | Akce                         |
|----------------|------------------------------|
| Oko            | Prozkoumat                   |
| Otevřená ruka  | Sebrat                       |
| Sevřená ruka   | Manipulovat                  |
| Ústa           | Promluvit                    |
| Klíč           | Odemknout                    |
| Dveře          | Otevřít nebo zavřít          |
| Meč            | Zaútočit                     |
| Kniha          | Číst                         |
| Váček          | Obchodovat                   |
| Plamen         | Zapálit                      |
| Kapka          | Naplnit nádobu               |
| Ozubené kolo   | Aktivovat mechanismus        |

## 8.4 Prozkoumání objektů

Každý významný předmět i objekt má krátký popis.

Příklad:

    Starý železný klíč

    Zrezivělý klíč s neobvykle dlouhým dříkem.
    Na jeho očku je vyrytý malý kříž.

Dovednosti mohou zpřístupnit dodatečné informace.

Příklad při dostatečném Okultismu:

    Stejný symbol jsi viděl na kamenných dveřích
    pod klášterní kaplí.

---

# 9. OBRAZOVKA POSTAVY

Aktivace klávesou C.

Obrazovka je rozdělena do tří logických oblastí.

## 9.1 Levá část — identita postavy

- Velký portrét.
- Jméno.
- Povolání.
- Úroveň.
- Aktuální zkušenosti.
- Zkušenosti potřebné k další úrovni.
- Počet dostupných bodů.
- Aktuální zdravotní stav.

## 9.2 Střední část — atributy

Zobrazit:

- Sílu.
- Obratnost.
- Odolnost.
- Vůli.
- Zdraví.
- Výdrž.
- Odhodlání.
- Nosnost.
- Hlad.
- Prochladnutí.
- Celkovou ochranu.
- Útočné hodnoty aktivní zbraně.

Rozlišit základní a upravené hodnoty.

Příklad:

    Síla          14 +2
    Obratnost     10 -1
    Odolnost      13
    Vůle           7 +1

Zelená barva označuje bonus.
Červená barva označuje postih.

## 9.3 Pravá část — dovednosti

Každá dovednost obsahuje:

- Ikonu.
- Název.
- Číselnou hodnotu.
- Grafický ukazatel pokroku.
- Slovní označení stupně.

Po výběru dovednosti se zobrazí její vysvětlení
a konkrétní účinky.

## 9.4 Stavové efekty

Samostatná část obrazovky:

- Aktivní efekt.
- Příčina.
- Předpokládané trvání.
- Dopad na statistiky.
- Způsob odstranění, pokud jej postava zná.

---

# 10. INVENTÁŘ

Aktivace klávesou I.

Inventář kombinuje vizuální reprezentaci vybavené postavy,
mřížku batohu a detail vybraného předmětu.

## 10.1 Rozložení při 640×360

### Levá část — vybavená postava

Přibližně 30 % šířky obrazovky.

- Postava v celé výšce.
- Grafická reprezentace aktuálního vybavení.
- Sloty rozmístěné kolem postavy.
- Přímé přetahování vybavení.

### Střední část — batoh

Přibližně 40 % šířky obrazovky.

- Mřížka předmětů.
- Záložky otevřených kontejnerů.
- Hmotnost.
- Počet mincí.
- Ovládání třídění.

### Pravá část — detail předmětu

Přibližně 30 % šířky obrazovky.

- Zvětšená ikona.
- Název.
- Popis.
- Hmotnost.
- Cena.
- Stav.
- Statistiky.
- Požadavky.
- Porovnání s aktuální výbavou.
- Dostupné akce.

## 10.2 Rozložení při nízkém rozlišení

Použít přepínatelné stránky:

- Postava a vybavení.
- Batoh.
- Detail předmětu.
- Statistiky.
- Dovednosti.

Zachovat stejnou funkčnost i bez současného
zobrazení všech panelů.

## 10.3 Čas během práce s inventářem

Ve výchozím nastavení:

- Inventář pozastaví simulaci.
- Obrazovka postavy pozastaví simulaci.
- Mapa pozastaví simulaci.
- Deník pozastaví simulaci.
- Dialog pozastaví běžný průběh souboje až po bezpečném
  zahájení rozhovoru.

Volitelně lze později přidat režim pokračujícího času.

---

# 11. VYBAVENÍ POSTAVY

## 11.1 Pozice vybavení

| Slot              | Povolené vybavení                |
|-------------------|----------------------------------|
| Hlava             | Přilba, čapka, kapuce            |
| Krk               | Amulet, křížek, náhrdelník       |
| Trup              | Oděv, kožená zbroj, kroužky      |
| Ramena / záda     | Plášť, kožešina                  |
| Ruce              | Rukavice                         |
| Pravá ruka        | Zbraň, štít, nástroj             |
| Levá ruka         | Štít, pochodeň, zbraň, nástroj   |
| Opasek            | Opasek                           |
| Nohy              | Kalhoty, ochrana nohou           |
| Chodidla          | Boty                             |
| Levý prsten       | Prsten                           |
| Pravý prsten      | Prsten                           |
| Záda — batoh      | Batoh                            |
| Toulec            | Šípy                             |

Celkem 14 vybavovacích pozic.

## 11.2 Vizuální reprezentace

Postava v inventáři se skládá z překryvných vrstev:

- Základní tělo v oděvu.
- Kalhoty.
- Boty.
- Trup.
- Zbroj.
- Opasek.
- Plášť.
- Rukavice.
- Přilba.
- Zbraň.
- Štít.

Vybavení musí být po nasazení vizuálně rozpoznatelné.

Na slabších platformách lze použít statickou postavu
s měnícími se ikonami vybavení.

## 11.3 Obouruční zbraně

Obouruční zbraň zabere obě ruce.

Při vybavení obouruční zbraně se předmět z druhé ruky
automaticky přesune do batohu, pokud je dostatek prostoru.

Pokud prostor chybí, zobrazit hráči důvod odmítnutí akce.

---

# 12. BATOH A KONTEJNERY

## 12.1 Základní batoh

Výchozí mřížka:

- 8 sloupců.
- 5 řádků.
- 40 základních buněk.

Předměty mohou zabírat různý počet buněk.

| Předmět        | Rozměr |
|----------------|--------|
| Klíč           | 1×1    |
| Prsten         | 1×1    |
| Jablko         | 1×1    |
| Lahvička       | 1×1    |
| Nůž            | 1×2    |
| Pochodeň       | 1×2    |
| Meč            | 1×3    |
| Sekera         | 2×2    |
| Luk            | 2×3    |
| Štít           | 2×2    |
| Zbroj          | 2×3    |
| Kniha          | 2×2    |

Podporovat otočení vhodného předmětu o 90°.

## 12.2 Vnořené kontejnery

- Měšec.
- Pouzdro na klíče.
- Vak na byliny.
- Brašna.
- Toulec.
- Schránka na svitky.

Pro demo omezit vnoření na jednu úroveň.

Kontejnery nezmenšují skutečnou hmotnost obsahu.

## 12.3 Slučování předmětů

| Předmět          | Maximální stack |
|------------------|----------------:|
| Mince            | 999             |
| Šípy             | 30              |
| Paklíče          | 10              |
| Byliny           | 10              |
| Obvazy           | 5               |
| Jablka           | 5               |
| Sušené maso      | 5               |
| Pochodně         | 3               |

Jedinečné předměty s rozdílným stavem se neslučují.

## 12.4 Manipulace

- Drag & drop.
- Dvojklik pro výchozí použití.
- Kontextová nabídka pravým tlačítkem.
- Rozdělení skupiny.
- Přesun celé skupiny.
- Automatické uspořádání.
- Třídění podle typu.
- Třídění podle hmotnosti.
- Třídění podle hodnoty.
- Přesun do rychlého slotu.
- Odložení do světa.

Platné cíle při přetahování zvýraznit zeleně.
Neplatné cíle zvýraznit červeně.

## 12.5 Kontextové menu předmětu

Podle typu předmětu:

- Prozkoumat.
- Vybavit.
- Sundat.
- Použít.
- Použít na...
- Sníst.
- Vypít.
- Číst.
- Zapálit.
- Zhasnout.
- Naplnit.
- Opravit.
- Rozdělit.
- Přesunout.
- Zahodit.
- Hodit.
- Prodat.

---

# 13. RYCHLÉ SLOTY

Osm pozic dostupných přímo během hry.

Příklad:

| Slot | Předmět        |
|-----:|----------------|
| 1    | Meč            |
| 2    | Luk            |
| 3    | Štít           |
| 4    | Pochodeň       |
| 5    | Obvaz          |
| 6    | Léčivá mast    |
| 7    | Svatá voda     |
| 8    | Paklíč         |

Rychlý slot obsahuje odkaz na předmět v inventáři.

Nevytváří další kopii předmětu.

Po spotřebování posledního kusu se slot vyprázdní
nebo automaticky propojí s další kompatibilní skupinou.

---

# 14. STATISTIKY PŘEDMĚTŮ

Každý předmět musí mít datově definované základní vlastnosti.

    id
    name
    description
    category
    icon
    world_model
    inventory_width
    inventory_height
    weight
    value
    stack_limit
    durability
    max_durability
    equipment_slot
    required_strength
    required_skill
    modifiers
    use_action
    quest_flags

Volitelné vlastnosti zbraní:

    damage_min
    damage_max
    damage_type
    attack_speed
    attack_range
    stamina_cost
    handedness
    block_strength

Volitelné vlastnosti ochranného vybavení:

    armor
    slash_resistance
    pierce_resistance
    blunt_resistance
    cold_resistance
    movement_penalty

Volitelné vlastnosti spotřebních předmětů:

    health_restore
    stamina_restore
    hunger_restore
    warmth_restore
    effect_duration
    poison_strength
    charges

Veškeré hodnoty musí být jednoduše upravitelné
prostřednictvím datových definic.

---

# 15. ZBRANĚ

Výchozí hodnoty pro první balancing dema.

## 15.1 Zbraně zblízka

| Zbraň          | DMG   | Dosah | STA | Hmotnost | Cena |
|----------------|-------|------:|----:|---------:|-----:|
| Pěsti          | 1–3   | 0,7 m | 3   | 0 kg     | 0    |
| Lovecký nůž    | 3–7   | 0,9 m | 4   | 0,4 kg   | 5    |
| Dřevěná hůl    | 4–9   | 1,7 m | 6   | 1,2 kg   | 4    |
| Krátký meč     | 6–12  | 1,3 m | 8   | 1,1 kg   | 25   |
| Dlouhý meč     | 9–16  | 1,6 m | 12  | 1,6 kg   | 45   |
| Sekera         | 10–19 | 1,3 m | 15  | 1,8 kg   | 30   |
| Lovecké kopí   | 7–15  | 2,1 m | 10  | 1,7 kg   | 20   |
| Železný kyj    | 8–17  | 1,2 m | 13  | 2,0 kg   | 28   |

## 15.2 Střelné zbraně

| Zbraň          | DMG   | Dostřel | Hmotnost | Cena |
|----------------|-------|--------:|---------:|-----:|
| Lovecký luk    | 7–15  | 25 m    | 0,8 kg   | 25   |
| Válečný luk    | 12–22 | 40 m    | 1,2 kg   | 55   |

## 15.3 Střelivo

- Dřevěný šíp.
- Lovecký šíp.
- Šíp s železným hrotem.
- Poškozený šíp.

Po zásahu do měkkého materiálu lze část šípů získat zpět.

## 15.4 Typy poškození

- Sečné.
- Bodné.
- Drtivé.
- Střelné.
- Ohnivé.
- Nadpřirozené.

Každý protivník může mít odlišné odolnosti.

## 15.5 Stav zbraní

Rozsah životnosti 0–100 %.

| Stav      | Účinek                       |
|-----------|------------------------------|
| 76–100 %  | Plná účinnost                |
| 51–75 %   | Lehké opotřebení             |
| 26–50 %   | Snížená účinnost             |
| 1–25 %    | Výrazně snížená účinnost     |
| 0 %       | Rozbitá, nelze používat      |

Kovář může poškozené vybavení opravit za úplatu.

Opotřebení nastavit mírně, aby hráč během dema
nemusel neustále opravovat vybavení.

---

# 16. ŠTÍTY

| Štít                  | Kryt | Hmotnost | Cena |
|-----------------------|-----:|---------:|-----:|
| Malý dřevěný štít     | 30 % | 1,5 kg   | 10   |
| Zpevněný kulatý štít  | 45 % | 2,5 kg   | 25   |
| Železem pobitý štít   | 60 % | 3,5 kg   | 45   |
| Starý klášterní štít  | 65 % | 3,0 kg   | 70   |

Štít funguje především při aktivním krytí.

Účinnost ovlivňuje:

- Směr příchozího útoku.
- Dovednost Obrana.
- Aktuální výdrž.
- Stav štítu.
- Typ útoku.

Útok zezadu nelze běžným čelním krytem blokovat.

Štít lze použít také ke krátkému odstrčení protivníka
za zvýšenou spotřebu výdrže.

---

# 17. ZBROJE A OBLEČENÍ

## 17.1 Hlava

| Předmět          | Ochrana | Hmotnost | Cena |
|------------------|--------:|---------:|-----:|
| Látková kapuce   | 1       | 0,2 kg   | 2    |
| Kožená čapka     | 2       | 0,4 kg   | 5    |
| Železná přilba   | 5       | 1,5 kg   | 20   |

## 17.2 Trup

| Předmět            | Ochrana | Hmotnost | Cena |
|--------------------|--------:|---------:|-----:|
| Látkový oděv       | 1       | 0,8 kg   | 3    |
| Prošívanice        | 4       | 2,5 kg   | 15   |
| Kožená vesta       | 5       | 2,0 kg   | 20   |
| Kožená zbroj       | 7       | 3,5 kg   | 35   |
| Kroužková košile   | 12      | 8,0 kg   | 90   |

## 17.3 Ostatní vybavení

- Kožené rukavice.
- Železné rukavice.
- Látkové kalhoty.
- Kožené kalhoty.
- Kožené boty.
- Vysoké lovecké boty.
- Zpevněné boty.
- Vlněný plášť.
- Kožešinový plášť.
- Opasek.
- Lovecký toulec.
- Malý batoh.
- Velký batoh.

## 17.4 Vedlejší vlastnosti

Oblečení ovlivňuje:

- Ochranu proti chladu.
- Hlučnost pohybu.
- Spotřebu výdrže.
- Maximální rychlost.
- Viditelnost při plížení.

Těžká zbroj poskytuje vyšší ochranu za cenu vyšší
hmotnosti, hlučnosti a spotřeby výdrže.

---

# 18. PRSTENY, AMULETY A RELIKVIE

Vzácné předměty mají střídmé účinky odpovídající
folklornímu charakteru hry.

## 18.1 Prsteny

| Předmět                | Účinek                        |
|------------------------|-------------------------------|
| Měděný prsten          | Dekorativní, obchodní hodnota |
| Stříbrný prsten        | +1 vůle                       |
| Prsten lovce           | +5 luky                       |
| Prsten ranhojiče       | +5 léčitelství                |
| Pečetní prsten opata   | Questový předmět              |
| Černý železný prsten   | +2 síla, −2 vůle              |

## 18.2 Amulety

- Dřevěný křížek.
- Stříbrný kříž.
- Medailon svatého.
- Vlčí zub.
- Ochranný váček s bylinami.
- Starý pohřební amulet.

## 18.3 Relikvie

- Úlomek klášterní pečeti.
- Posvěcený hřeb.
- Zlomený kříž.
- Část zvonového srdce.
- Opatova pečeť.

## 18.4 Identifikace

Některé předměty mají zpočátku skryté vlastnosti.

Identifikaci může provést:

- Postava s dostatečným Okultismem.
- Kněz.
- Bylinkářka.
- Přečtení odpovídajícího dokumentu.

Prokleté předměty musí být možné odstranit
prostřednictvím dostupné herní mechaniky.

---

# 19. KLÍČE A NÁSTROJE

## 19.1 Klíče

- Rezavý klíč.
- Klíč od hostinského sklepa.
- Klíč od mlýna.
- Klíč od sakristie.
- Klíč od klášterní brány.
- Klíč od krypty.
- Klíč od vězeňské cely.
- Opatův klíč.

Každý klíč má vlastní identifikátor.

Při interakci se zamčenými dveřmi hra automaticky
ověří dostupnost odpovídajícího klíče.

Klíče lze také použít ručně prostřednictvím inventáře.

## 19.2 Svazek klíčů

Samostatný kontejner pro klíče.

Podporuje:

- Automatické ukládání nalezených klíčů.
- Zobrazení seznamu.
- Prozkoumání jednotlivých klíčů.
- Výběr konkrétního klíče.

## 19.3 Nástroje

- Paklíč.
- Svazek paklíčů.
- Kladivo.
- Kleště.
- Provaz.
- Lopata.
- Páčidlo.
- Vědro.
- Prázdná láhev.
- Křesadlo.
- Brousek.
- Jehla a nit.

Nástroje zpřístupňují konkrétní interakce se světem.

Příklady:

- Provaz umožní bezpečný sestup.
- Páčidlo otevře poškozenou bednu.
- Lopata umožní prozkoumat narušenou zeminu.
- Vědro umožní získat vodu.
- Brousek částečně obnoví ostří zbraně.

---

# 20. JÍDLO A PITÍ

## 20.1 Potraviny

| Předmět          | Nasycení | Hmotnost | Cena |
|------------------|---------:|---------:|-----:|
| Jablko           | 8        | 0,2 kg   | 1    |
| Chléb            | 20       | 0,5 kg   | 2    |
| Sýr              | 15       | 0,3 kg   | 3    |
| Sušené maso      | 25       | 0,4 kg   | 4    |
| Pečené maso      | 30       | 0,5 kg   | 5    |
| Kaše             | 20       | 0,5 kg   | 3    |
| Polévka          | 25       | 0,6 kg   | 4    |
| Lesní plody      | 5        | 0,1 kg   | 1    |
| Houby            | 8        | 0,2 kg   | 1    |

## 20.2 Nápoje

- Studniční voda.
- Pramenitá voda.
- Bylinný odvar.
- Pivo.
- Víno.
- Medovina.

Teplé pokrmy mohou snižovat prochladnutí.

Některé nalezené potraviny mohou být zkažené.

Rozpoznání nebezpečných hub a bylin ovlivňuje
dovednost Léčitelství.

---

# 21. SUROVINY, KŮŽE A ŘEMESLA

## 21.1 Živočišné suroviny

- Vlčí kůže.
- Zaječí kůže.
- Jelení kůže.
- Kožešina.
- Vlčí zub.
- Kost.
- Šlacha.
- Zvířecí tuk.
- Peří.
- Syrové maso.

## 21.2 Rostlinné suroviny

- Léčivá bylina.
- Suchá tráva.
- Pryskyřice.
- Kůra.
- Lesní plody.
- Houby.
- Česnek.
- Dřevo.
- Dřevěná násada.

## 21.3 Ostatní materiály

- Látka.
- Kožený řemínek.
- Železný hřeb.
- Kus železa.
- Železný hrot.
- Dřevěné uhlí.
- Vosk.
- Olej.
- Sůl.

## 21.4 Jednoduché recepty

| Surovina A       | Surovina B    | Výsledek           |
|------------------|---------------|--------------------|
| Léčivá bylina    | Tuk           | Léčivá mast        |
| Čistá látka      | Léčivá bylina | Léčivý obvaz       |
| Dřevo            | Látka a tuk   | Pochodeň           |
| Dřevěná násada   | Železný hrot  | Nedokončený šíp    |
| Nedokončený šíp  | Peří          | Šíp                |
| Lucerna          | Olej          | Doplněná lucerna   |
| Láhev            | Zdroj vody    | Láhev vody         |
| Vlčí kůže        | Kožený řemínek| Kožešinový přehoz  |

Vybrané recepty vyžadují odpovídající nástroje
nebo přítomnost řemeslníka.

Pro demo postačí pevný seznam receptů.

---

# 22. LÉČENÍ A SPOTŘEBNÍ PŘEDMĚTY

| Předmět          | Základní účinek             |
|------------------|-----------------------------|
| Obvaz            | +10 HP, zastavení krvácení  |
| Léčivý obvaz     | +18 HP, zastavení krvácení  |
| Léčivá mast      | +20 HP                      |
| Bylinný odvar    | +15 STA                     |
| Protijed         | Potlačení otravy            |
| Teplá polévka    | Nasycení a zahřátí          |
| Svatá voda       | Účinek proti nemrtvým       |
| Ochranné byliny  | Dočasná ochrana před strachem|

Hodnoty léčiv modifikuje dovednost Léčitelství.

Používání léčiv musí mít krátkou dobu provedení,
aby okamžitá opakovaná konzumace nenarušovala souboje.

---

# 23. SVĚTELNÉ PŘEDMĚTY

## 23.1 Pochodeň

- Držena v jedné ruce.
- Dosah přibližně 5 metrů.
- Kolísající intenzita.
- Teplé světlo.
- Výdrž přibližně 10 minut herního času.
- Možnost odhození.
- Možnost umístění do držáku.
- Možnost zapálení další pochodně.
- Možnost použití jako nouzové zbraně.

## 23.2 Lucerna

- Držena v jedné ruce.
- Dosah přibližně 7 metrů.
- Stabilní světlo.
- Spotřeba oleje.
- Výdrž přibližně 25 minut herního času na plnou nádrž.
- Možnost zhasnutí.
- Možnost doplnění oleje.

## 23.3 Svíčka

- Malý světelný dosah.
- Nízká hmotnost.
- Vhodná pro průzkum interiérů.
- Možnost umístění na zem.

## 23.4 Křesadlo

Umožňuje zapálit:

- Pochodeň.
- Lucernu.
- Svíčku.
- Ohniště.
- Připravený hořlavý materiál.

---

# 24. KNIHY, DOPISY A SVITKY

## 24.1 Typy písemností

- Soukromý dopis.
- Kupní smlouva.
- Účetní záznam.
- Klášterní kronika.
- Deník mnicha.
- Modlitební kniha.
- Léčitelský rukopis.
- Starý svitek.
- Mapa.
- Útržek pergamenu.
- Příkaz vojenské hlídky.

## 24.2 Uživatelské rozhraní čtení

Po otevření se zobrazí grafický pergamen nebo kniha.

Podporovat:

- Více stran.
- Listování.
- Ilustrace.
- Ručně kreslené symboly.
- Barevné iniciály.
- Automatické zalamování textu.
- Klávesnicové ovládání.
- Přepis relevantní informace do deníku.

## 24.3 Významné dokumenty

### Poslední zápis bratra Matěje

Obsahuje svědectví o událostech před požárem zvonice.

### Plán starého odvodnění

Odhaluje souvislost mezi mlýnem a podzemními chodbami.

### Opatův dopis

Naznačuje skutečný původ pohřbeného strážce.

### Pohřební svitek

Obsahuje část rituálu potřebného pro alternativní zakončení.

### Seznam pohřešovaných

Poskytuje informace o obětech posledních událostí.

## 24.4 Rituální svitky

Vzácné svitky umožňují provedení konkrétního obřadu.

- Ochranná modlitba.
- Požehnání.
- Odhalení skrytého znamení.
- Uklidnění neklidného mrtvého.
- Dokončení pohřebního obřadu.

Použití může vyžadovat:

- Dostatečný Okultismus.
- Přítomnost na konkrétním místě.
- Odpovídající předmět.
- Pomoc kněze.

---

# 25. STAVOVÉ EFEKTY

| Efekt          | Důsledek                     | Odstranění          |
|----------------|------------------------------|---------------------|
| Krvácení       | Postupná ztráta HP           | Obvaz               |
| Otrava         | Ztráta HP a výdrže           | Protijed            |
| Vyčerpání      | Omezený běh a útoky          | Odpočinek           |
| Hlad           | Pomalejší regenerace         | Jídlo               |
| Prochladnutí   | Pokles výdrže                | Teplo               |
| Přetížení      | Pomalejší pohyb              | Odložení předmětů   |
| Strach         | Horší přesnost a soustředění | Bezpečí, ochrana    |
| Prokletí       | Specifické postihy           | Obřad, kněz         |
| Požehnání      | Dočasné zvýšení vůle         | Vypršení účinku     |
| Mokré oblečení | Rychlejší prochladnutí       | Oheň, čas           |

Každý stavový efekt musí mít:

- Vlastní ikonu.
- Název.
- Popis.
- Jasně definovaný účinek.
- Způsob odstranění.
- Případnou dobu trvání.

---

# 26. SOUBOJ A STATISTIKY

## 26.1 Základní pravidla

Souboj probíhá v reálném čase.

Hráč ovlivňuje výsledek:

- Pozicí.
- Vzdáleností.
- Směrem útoku.
- Načasováním.
- Výběrem zbraně.
- Krytím.
- Pohybem.
- Využitím prostředí.

Statistiky postavy upravují účinnost těchto akcí.

## 26.2 Výpočet zásahu

Zásah vzniká geometrickým průnikem útoku s cílem.

Výchozí výpočet poškození:

    weapon_damage = random(DMG_MIN, DMG_MAX)

    attack_damage =
        weapon_damage
        + attribute_bonus
        + skill_bonus

    final_damage =
        attack_damage
        * attack_strength
        * resistance_modifier

Poté aplikovat:

- Ochranu zbroje.
- Aktivní kryt.
- Stav zbraně.
- Specifické imunity.

Poškození nemůže být záporné.

## 26.3 Typy útoků

| Útok          | Poškození | Spotřeba STA |
|---------------|----------:|-------------:|
| Rychlý        | 75 %      | 70 %         |
| Standardní    | 100 %     | 100 %        |
| Silný         | 150 %     | 170 %        |
| Vyčerpaný     | 50 %      | Dle rezervy  |

## 26.4 Zpětná vazba

- Animace nápřahu.
- Viditelná trajektorie zbraně.
- Zvuk podle zasaženého materiálu.
- Reakce protivníka.
- Krátké zavrávorání.
- Viditelné známky zranění.
- Zvuk vyčerpání hráče.

Číselné poškození a přesné HP nepřítele budou standardně
skryté a dostupné prostřednictvím diagnostiky.

---

# 27. BESTIÁŘ

Bestiář obsahuje všechny základní protivníky plánované
pro demo Karpaty 1476.

Údaje představují výchozí hodnoty pro balancing.

## 27.1 Přehled

| Protivník         | HP  | DMG   | Rychlost | Nebezpečnost |
|-------------------|----:|-------|---------:|--------------|
| Krysa             | 8   | 1–3   | 2,4 m/s  | Nízká        |
| Vlk               | 28  | 5–10  | 4,5 m/s  | Střední      |
| Loupežník         | 45  | 6–13  | 2,8 m/s  | Střední      |
| Kostlivec         | 38  | 6–12  | 1,7 m/s  | Střední      |
| Neklidný mrtvý    | 65  | 9–17  | 1,2 m/s  | Vysoká       |
| Bludička          | 16  | 2–6   | 2,0 m/s  | Proměnlivá   |
| Strážce svatyně   | 180 | 12–25 | 2,1 m/s  | Boss         |

---

# 28. KRYSA

## Vzhled

- Tmavá srst.
- Dlouhý ocas.
- Rychlé drobné pohyby.
- Velikost odpovídající běžnému hlodavci.

## Výskyt

- Sklepy.
- Sklady.
- Opuštěné místnosti.
- Zatopené chodby.

## Chování

- Pohybuje se ve skupinách.
- Vyhýbá se světlu.
- Utíká před přibližující se pochodní.
- Při zahnaní do kouta útočí.
- Reaguje na zbytky potravin.

## Útok

- Krátké kousnutí.
- Nízká spotřeba času mezi útoky.
- Malá pravděpodobnost otravy.

## Kořist

- Drobné zvířecí suroviny.
- Příležitostně žádná kořist.

---

# 29. VLK

## Vzhled

- Šedá nebo tmavě hnědá srst.
- Nízký postoj.
- Výrazná silueta.
- Animace běhu, vrčení a výpadu.

## Výskyt

- Les.
- Horský průsmyk.
- Okolí opuštěného ohniště.
- Cesta ke klášteru.

## Chování

- Pozoruje hráče z dálky.
- Obíhá jej.
- Pokouší se dostat k jeho boku.
- Útočí krátkým výpadem.
- Po zásahu může ustoupit.
- Reaguje na oheň.
- Lze jej odlákat masem.

## Slabiny

- Lovecké kopí.
- Luk.
- Oheň.
- Zastrašení.

## Kořist

- Vlčí kůže.
- Vlčí zub.
- Syrové maso.
- Zvířecí tuk.

---

# 30. LOUPEŽNÍK

## Vzhled

- Opotřebovaný oděv.
- Kožená vesta.
- Nůž, meč nebo sekera.
- Případně malý štít.

## Výskyt

- Lesní stezka.
- Opuštěný tábor.
- Okolí ruin.
- Část klášterních sklepů.

## Chování

- Hlídkuje.
- Reaguje na zvuk.
- Vyhledává hráče.
- Používá aktivní kryt.
- Snaží se využít překážky.
- Může přivolat společníka.
- Při nízkém zdraví může uprchnout nebo se vzdát.

## Alternativní řešení

- Vyjednávání.
- Úplatek.
- Zastrašení.
- Obejití.
- Překvapení ze zálohy.

## Kořist

- Skutečně používaná zbraň.
- Část vybavení.
- Mince.
- Potraviny.
- Paklíč.
- Dopis nebo jiná informace.

---

# 31. KOSTLIVEC

## Vzhled

- Lidská kostra.
- Zbytky pohřebního oděvu.
- Rezavá zbraň.
- Případně poškozený štít.

## Výskyt

- Krypta.
- Pohřební komory.
- Uzavřené klášterní chodby.

## Chování

- Může nehybně ležet mezi ostatními kostmi.
- Aktivuje se při přiblížení hráče.
- Pomalu, ale vytrvale pronásleduje.
- Nepodléhá běžnému strachu.
- Nespotřebovává výdrž.

## Odolnosti

- Vysoká odolnost proti bodání.
- Vysoká odolnost proti šípům.
- Imunita vůči krvácení.
- Imunita vůči jedu.

## Slabiny

- Drtivé zbraně.
- Železný kyj.
- Těžké údery.
- Svatá voda.

## Kořist

- Kost.
- Rezavá zbraň.
- Staré mince.
- Prsten.
- Fragment pohřební výbavy.

---

# 32. NEKLIDNÝ MRTVÝ

## Vzhled

- Pohřební oděv.
- Nepravidelná chůze.
- Pomalé pohyby.
- Částečně zachované lidské rysy.

## Výskyt

- Hřbitov během noci.
- Zatopené chodby.
- Prostory bývalého vězení.
- Hlubší části krypty.

## Chování

- Reaguje na přítomnost živých.
- Pronásleduje hráče i po krátké ztrátě viditelnosti.
- Neutíká.
- Dokáže otevřít nezamčené dveře.
- Může vstát po zdánlivém poražení, pokud nebyla
  splněna podmínka jeho definitivního uklidnění.

## Útoky

- Silný úder.
- Uchopení.
- Působení strachu.

## Slabiny

- Oheň.
- Posvěcené předměty.
- Svatá voda.
- Pohřební rituál.

## Kořist

- Osobní předměty.
- Mince.
- Klíče.
- Dopisy.
- Amulety.

---

# 33. BLUDIČKA

## Vzhled

- Malá světélkující koule.
- Modrozelené nebo bledě žluté světlo.
- Jemná animace.
- Proměnlivá intenzita.
- Krátká světelná stopa.

## Výskyt

- Les během soumraku.
- Hřbitov.
- Mokřiny.
- Jeskyně.
- Podzemní kaple.

## Chování

Bludička nemusí být vždy nepřátelská.

Možné varianty:

- Zavede hráče k tajnému předmětu.
- Zavede hráče k nebezpečné oblasti.
- Reaguje na přítomnost ochranného amuletu.
- Sleduje hráče.
- Pokouší se zhasnout pochodeň.
- Snižuje odhodlání.

## Odolnosti

- Vysoká odolnost vůči běžným fyzickým útokům.
- Imunita vůči krvácení.
- Imunita vůči jedům.

## Slabiny

- Ochranné předměty.
- Rituální svitek.
- Vybrané světelné zdroje.

## Kořist

- Příležitostné odhalení skrytého místa.
- Informace.
- Nadpřirozený fragment pro vedlejší quest.

---

# 34. STRÁŽCE SVATYNĚ

Závěrečný protivník dema.

## 34.1 Vzhled

- Vysoká lidská postava.
- Zbytky staré zbroje.
- Poškozený klášterní plášť.
- Těžká železná zbraň.
- Pohřební symboly.
- Tlumené nadpřirozené světlo.

## 34.2 Statistiky

| Vlastnost     | Hodnota |
|---------------|--------:|
| HP            | 180     |
| Základní DMG  | 12–25   |
| Ochrana       | 10      |
| Rychlost      | 2,1 m/s |
| Dosah         | 2,2 m   |

## 34.3 Útoky

- Široký boční úder.
- Těžký úder shora.
- Odstrčení.
- Krátký výpad.
- Úder do země.
- Vyvolání rezonance zvonu.

## 34.4 Fáze souboje

### Fáze 1 — Probuzení

100–65 % zdraví.

- Pomalé čitelné útoky.
- Testování vzdálenosti.
- Pronásledování hráče.
- Možnost využít sloupy jako kryt.

### Fáze 2 — Hněv

65–30 % zdraví.

- Agresivnější pohyb.
- Častější výpady.
- Rezonance zvonu snižující odhodlání.
- Kratší prodlevy mezi útoky.

### Fáze 3 — Poslední přísaha

Pod 30 % zdraví.

- Silnější těžké údery.
- Delší zranitelnost po minutí cíle.
- Možnost dokončení alternativního řešení.

## 34.5 Slabiny

- Aktivace vybraných mechanismů ve svatyni.
- Posvěcené předměty.
- Odhalení původního jména strážce.
- Dokončení pohřebního obřadu.

## 34.6 Zakončení

Strážce lze:

- Porazit v přímém souboji.
- Oslabit průzkumem a předchozími questy.
- Uklidnit dokončením rituálu.

Alternativní řešení musí být plnohodnotnou cestou
k dokončení dema.

---

# 35. HERNÍ BESTIÁŘ JAKO SOUČÁST DENÍKU

Bestiář se postupně doplňuje podle zkušeností hráče.

Při prvním setkání:

- Název nebo označení neznámé bytosti.
- Silueta.
- Krátký popis pozorování.

Po dalších setkáních:

- Kreslená ilustrace.
- Obvyklý výskyt.
- Způsob útoku.
- Pozorované chování.
- Zjištěné slabiny.
- Zjištěné odolnosti.

Informace lze získat:

- Přímým pozorováním.
- Soubojem.
- Rozhovorem s NPC.
- Čtením knih.
- Dovedností Okultismus.
- Prozkoumáním pozůstatků.

Bestiář nemá automaticky zobrazovat přesné číselné
statistiky protivníků.

Příklad zápisu:

    NEKLIDNÝ MRTVÝ

    Našel jsem jej v zatopené části klášterních sklepů.
    Šel pomalu, ale nezastavil se ani poté, co jsem
    mu zasadil několik ran.

    Zdá se, že se vyhýbá otevřenému ohni.

    Kněz tvrdí, že někteří mrtví potřebují dokončit
    pohřeb, který jim byl kdysi odepřen.

---

# 36. OBCHODNÍ ROZHRANÍ

Dvě přehledné části:

- Inventář obchodníka.
- Inventář hráče.

Uprostřed nebo dole:

- Cena vybraného předmětu.
- Aktuální množství mincí.
- Výsledná cena transakce.
- Potvrzení nákupu.
- Potvrzení prodeje.

Obchodník může odmítnout:

- Předměty bez hodnoty.
- Některé questové předměty.
- Předměty, na které nemá dostatek mincí.
- Předměty mimo oblast svého zájmu.

Specializace obchodníků:

- Kovář — zbraně, zbroje, opravy.
- Hostinský — jídlo, nápoje, nocleh.
- Bylinkářka — byliny, léčiva, identifikace.
- Lovec — kůže, maso, luky, šípy.
- Obchodník — běžné předměty a nástroje.
- Kněz — identifikace relikvií a odstranění prokletí.

---

# 37. SMRT A OBNOVENÍ HRY

Po smrti postavy:

- Kamera krátce klesne k zemi.
- Zvuky postupně utichnou.
- Obraz se ztmaví.
- Zobrazí se příslušný text podle příčiny smrti.

Nabídka:

- Načíst poslední pozici.
- Vybrat uloženou pozici.
- Nová hra.
- Hlavní menu.

Uložené pozice nesmějí být smrtí automaticky odstraněny.

---

# 38. DATOVÁ ARCHITEKTURA

Veškerý obsah navrhovat datově.

Samostatné definice:

    characters
    archetypes
    attributes
    skills
    items
    weapons
    shields
    armor
    clothing
    rings
    amulets
    keys
    tools
    food
    ingredients
    recipes
    scrolls
    documents
    status_effects
    creatures
    loot_tables
    merchants
    dialogs
    quests
    bestiary

Zdrojová data mohou být během vývoje uložena
v přehledném textovém formátu.

Build systém je převede do kompaktního binárního formátu
vhodného pro jednotlivé cílové platformy.

Používat:

- Číselné identifikátory.
- Sdílené tabulky vlastností.
- Odkazy místo duplikovaných dat.
- Fixed-point hodnoty.
- Bitové příznaky.
- Komprimované textové bloky.
- Oddělené lokalizační tabulky.
- Sdílené grafické assety.

Dynamická instance předmětu ukládá pouze hodnoty,
které se liší od jeho základní definice.

---

# 39. MCP DIAGNOSTIKA RPG

Vývojové sestavení umožní inspekci a změnu herních dat.

    rpg.character
    rpg.attributes
    rpg.skills
    rpg.experience
    rpg.status_effects
    rpg.inventory
    rpg.equipment
    rpg.give_item
    rpg.remove_item
    rpg.equip
    rpg.unequip
    rpg.use_item
    rpg.open_container
    rpg.inspect_item
    rpg.inspect_weapon
    rpg.inspect_armor
    rpg.inspect_creature
    rpg.spawn_creature
    rpg.damage
    rpg.heal
    rpg.combat_log
    rpg.quest_state
    rpg.bestiary
    rpg.merchant
    rpg.stats_report

Diagnostické funkce budou dostupné také v headless režimu.

---

# 40. PRIORITY IMPLEMENTACE PRO PRVNÍ DEMO

## P0 — Vertikální řez DEMO.01

Implementovat okamžitě:

- Jednu hráčskou postavu.
- Čtyři základní atributy.
- Osm dovedností.
- Zdraví, výdrž a odhodlání.
- Portrét postavy.
- Hlavní HUD.
- Obrazovku postavy.
- Batoh s mřížkou.
- Vybavovací sloty.
- Pravou a levou ruku.
- Sebrání a odložení předmětu.
- Truhlu.
- Klíč a zamčené dveře.
- Pochodeň.
- Meč.
- Štít.
- Jídlo.
- Obvaz.
- Jeden čitelný dopis.
- Jednoho NPC.
- Dialog.
- Jednoho kostlivce.
- Souboj zblízka.
- Krytí.
- Kořist.
- Uložení a načtení stavu.

## P1 — Kompletní hratelné demo

- Všechny tři archetypy.
- Vývoj postavy.
- Kompletní vybavení.
- Prsteny a amulety.
- Luky a střelivo.
- Obchodování.
- Léčitelství.
- Jednoduchá řemesla.
- Hlad a prochladnutí.
- Kompletní základní bestiář.
- Deník a automapping.
- Questové předměty.
- Alternativní zakončení.

## P2 — Rozšíření a polishing

- Další varianty předmětů.
- Více portrétů.
- Pokročilé vizuální poškození vybavení.
- Rozšířené stavové efekty.
- Detailnější obchodování.
- Další recepty.
- Rozšířené ilustrace bestiáře.
- Plynulé animace inventáře.
- Další grafické a zvukové detaily.

Katalog předmětů v této specifikaci představuje zásobník
obsahu pro demo a následné rozšíření.

Pro první dokončitelnou demoverzi vybrat přibližně
35–50 skutečně využitelných druhů předmětů.
Nevyžaduje se umístění všech uvedených variant do světa.

---

# 41. AKCEPTAČNÍ SCÉNÁŘ DEMO.01

Hráč zahájí hru jako vysloužilý voják.

1. Objeví se na zasněžené návsi.
2. Otevře obrazovku postavy.
3. Prohlédne si atributy a dovednosti.
4. Otevře inventář.
5. Nasadí koženou zbroj.
6. Vybaví krátký meč a štít.
7. Vstoupí do hostince.
8. Promluví s hostinským.
9. Získá klíč od sklepa.
10. Sebere ze stolu chléb.
11. Přečte nalezený dopis.
12. Odemkne dveře.
13. Vymění štít za pochodeň.
14. Zapálí pochodeň.
15. Sestoupí do sklepa.
16. Otevře nalezenou truhlu.
17. Prohlédne si nalezený prsten.
18. Nasadí prsten.
19. Ověří změnu statistik.
20. Odloží pochodeň na zem.
21. Vybaví štít.
22. Utíká před prvním útokem kostlivce.
23. Vykryje další útok.
24. Zasáhne kostlivce mečem.
25. Porazí protivníka.
26. Prohledá jeho pozůstatky.
27. Získá mince a starý klíč.
28. Ošetří případné zranění obvazem.
29. Sní chléb.
30. Prohlédne si nový zápis v bestiáři.
31. Uloží hru.
32. Načte uloženou pozici.
33. Ověří zachování stavu vybavení a okolního světa.
34. Sebere odloženou pochodeň, pokud stále existuje.
35. Vrátí se na povrch.

Celý scénář musí být možné dokončit standardním
uživatelským ovládáním bez použití debuggeru nebo MCP.

---

# 42. ZÁVĚREČNÉ POŽADAVKY

- Jedna plně ovladatelná hráčská postava.
- Vizuálně propracovaný inventář.
- Viditelné vybavení na postavě.
- Funkční RPG statistiky.
- Smysluplný rozvoj dovedností.
- Interaktivní předměty.
- Rozdílné vlastnosti zbraní a štítů.
- Propojení inventáře s herním světem.
- Atmosférické a dobře čitelné uživatelské rozhraní.
- Jednotná pravidla na všech platformách.
- Žádné závislosti herní logiky na snímkové frekvenci.
- Žádné povinné moderní grafické efekty.
- Plná ovladatelnost klávesnicí, myší nebo joystickem.
- Zachování charakteru pozdně středověkých Karpat.
- Priorita dokončitelného vertikálního řezu před množstvím obsahu.

Tato specifikace rozšiřuje původní zadání Karpaty 1476
a zachovává jeho svět, příběh, lokace, povolání,
atributy, dovednosti, protivníky a základní mechaniky.