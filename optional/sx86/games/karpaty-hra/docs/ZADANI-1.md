# KARPATY 1476 — Stíny pod klášterem
## Zadání vývoje hratelného technologického dema
### First-person immersive RPG | DEMO 01

---

# 1. KONCEPCE

Karpaty 1476 je atmosférické first-person akční RPG zasazené
do prostředí pozdně středověkých Karpat.

Hra kombinuje průzkum otevřené krajiny, interaktivní prostředí,
rozhovory s obyvateli, souboje v reálném čase, práci s inventářem,
řešení prostorových hádanek a průzkum rozsáhlého podzemí.

Hráč se pohybuje plynule trojrozměrným prostředím.
Svět je pozorován výhradně z vlastních očí postavy.

Základním cílem dema je vytvořit malý, ale plně funkční
a dokončitelný výsek hry, který současně prověří možnosti
grafických akcelerátorů G3P a DREAM.

Prioritou je hratelnost, atmosféra, prostorová orientace,
interaktivita a plynulost pohybu.

Demo musí působit jako skutečná hra.

---

# 2. CÍLOVÉ PLATFORMY

Primární vývojová platforma:

- SuperXT DREAM 33/50 MHz + G3P V3.

Další cílové platformy:

- Amiga 500 + G3P V2.
- Atari ST + G3P V2.
- Atari 7800 + DREAM.
- Apple II + G3P.

Používat skutečné možnosti implementovaných virtuálních
grafických akcelerátorů a jejich existujících API.

Před zahájením implementace prostudovat aktuální specifikace
hardware, SDK, existující hry a dostupné příklady.

Nevytvářet duplicitní implementace funkcí, které již poskytuje
hardware nebo existující knihovny.

Herní logiku, mapy, questy, dialogy a většinu assetů navrhovat
pro sdílení mezi všemi platformami.

Jednotlivé platformy se mohou lišit:

- Rozlišením.
- Barevnou hloubkou.
- Komplexností geometrie.
- Kvalitou textur.
- Způsobem osvětlení.
- Dohledovou vzdáleností.
- Počtem dekorativních efektů.
- Reprezentací postav.
- Zvukovým zpracováním.
- Snímkovou frekvencí.

Zachovat společné:

- Herní svět.
- Topologii map.
- Plynulý pohyb.
- Pravidla soubojů.
- Rozmístění zásadních předmětů.
- Herní mechaniky.
- NPC.
- Questy.
- Hratelnost.
- Příběh a zakončení.

---

# 3. PŘÍBĚH A ATMOSFÉRA

Pozdní podzim roku 1476.

Karpatské průsmyky zahaluje mlha a první sníh.
Krajem procházejí vojáci, uprchlíci a obchodníci.
Z jihu přicházejí znepokojivé zprávy o bojích o valašský trůn.

V malé horské vesnici začali mizet lidé.

Každou noc se z ruin kláštera nad vesnicí ozývá zvon.
Podle místního kněze však zvonice vyhořela již před třiceti lety.

Posledním pohřešovaným je mladý syn místního kováře.

Hráč přichází do vesnice krátce před soumrakem.
Horskou cestu za jeho zády postupně uzavírá sníh.

Jeho přítomnost nabízí obyvatelům poslední naději.

## 3.1 Výtvarné směřování

- Pozdně středověká střední a východní Evropa.
- Karpatská horská krajina.
- Slovanský a rumunský folklor.
- Dřevěné stavby.
- Kamenné základy.
- Šindelové střechy.
- Blátivé cesty.
- Vlhké kamenné zdivo.
- Holé listnaté stromy.
- Tmavé jehličnany.
- Podzimní vegetace.
- Studená modrošedá mlha.
- Teplé světlo ohně, svíček a luceren.

Používat historicky uvěřitelné prostředí s postupně
odhalovanými nadpřirozenými prvky.

Vyhnout se generické high-fantasy estetice.

---

# 4. ROZSAH DEMA

| Obsah                         | Rozsah             |
|-------------------------------|--------------------|
| Povrchová mapa                | 128 × 128 metrů    |
| Podzemí                       | 1 rozsáhlé patro   |
| Povrchové objekty             | 10–15 staveb       |
| Přístupné interiéry           | Minimálně 5        |
| Podzemní místnosti            | 15–25              |
| NPC                           | 8–12               |
| Druhy nepřátel                | 5–7                |
| Závěrečný protivník           | 1                  |
| Předměty                      | 35–50              |
| Zbraně                        | 6–8                |
| Hlavní quest                  | 1                  |
| Vedlejší questy               | 3                  |
| Tajné prostory                | Minimálně 3        |
| Alternativní zakončení        | 2                  |
| Předpokládaná herní doba      | 45–90 minut        |

Veškerý obsah má být ručně navržený.

Procedurální nástroje lze použít pro výrobu geometrie,
textur, vegetace, dekorací a dalších assetů.

Výsledné rozmístění a topologie herního světa budou pevné.

---

# 5. HERNÍ SVĚT — POVRCH

Povrch tvoří jedna souvislá horská oblast.

Rozměry přibližně 128 × 128 metrů s přirozenými
výškovými rozdíly.

Mapa nesmí působit jako pravidelná čtvercová aréna.

Hranice světa vytvářejí:

- Skalní stěny.
- Prudké svahy.
- Hustý les.
- Sesuv půdy.
- Zasněžený horský průsmyk.
- Hluboké údolí.

## 5.1 Horský průsmyk

Výchozí pozice hráče.

- Úzká horská cesta.
- Dřevěný rozcestník.
- Poškozený povoz.
- Stopy v blátě.
- Drobné předměty k nalezení.
- Výhled na vesnici.
- Vzdálená silueta kláštera.

První bezpečný prostor pro seznámení s ovládáním.

## 5.2 Vesnická náves

Centrální orientační bod.

- Kamenná studna.
- Dřevěný přístřešek.
- Obchodník.
- Povoz.
- Sudy a bedny.
- Hromady dřeva.
- Domácí zvířata.
- Obyvatelé reagující na přítomnost hráče.

Z návsi musí být vizuálně rozpoznatelné hlavní směry
k hostinci, kostelu, kovárně a klášteru.

## 5.3 Hostinec

Plně přístupný interiér.

- Výčep.
- Stoly a lavice.
- Krb.
- Svíčky.
- Jídlo a pití.
- Hostinský.
- Cestující.
- Uzamykatelná komora.
- Možnost odpočinku.
- Informace o zmizeních.

## 5.4 Kovárna

- Výheň.
- Kovadlina.
- Měchy.
- Nástroje.
- Stojan se zbraněmi.
- Kovář.
- Možnost nákupu a prodeje.
- Zadání hlavního questu.

## 5.5 Dřevěný kostel

- Malá loď.
- Oltář.
- Ikony.
- Svíčky.
- Lavice.
- Kněz.
- Sakristie.
- Staré písemnosti.
- Informace o historii kláštera.

## 5.6 Hřbitov

- Nepravidelně rozmístěné hroby.
- Dřevěné a kamenné kříže.
- Otevřený hrob.
- Rozbitá hrobka.
- Hustší mlha.
- Alternativní vstup do podzemí.

## 5.7 Vodní mlýn

- Potok.
- Dřevěný most.
- Animované mlýnské kolo.
- Interiér mlýna.
- Pytle obilí.
- Mlynář.
- Mechanismus ovlivňující hladinu vody v části podzemí.

## 5.8 Les a okolní krajina

- Nepravidelný terén.
- Kameny.
- Padlé stromy.
- Pařezy.
- Keře.
- Houby.
- Léčivé rostliny.
- Vlci.
- Opuštěné ohniště.
- Skrytá stezka.

## 5.9 Ruiny kláštera

Dominanta celé povrchové mapy.

- Zbytky obvodových zdí.
- Rozpadlá zvonice.
- Kamenné oblouky.
- Zarostlé nádvoří.
- Zbytky fresek.
- Zřícená střecha.
- Polorozpadlá kaple.
- Schodiště do podzemí.
- Stopy nedávné lidské činnosti.

Klášter musí být viditelný z několika míst vesnice.

---

# 6. HERNÍ SVĚT — PODZEMÍ

Jedno rozsáhlé propojené podzemní patro.

Podzemí může obsahovat lokální změny výšky,
schodiště, vyvýšené ochozy, propadlé podlahy,
šachty a zatopené oblasti.

Jednotlivé části musí mít odlišnou vizuální identitu.

## 6.1 Vstupní schodiště

- Postupný přechod z venkovního světla do tmy.
- Vlhké kamenné stěny.
- Pochodeň v držáku.
- Rozbité nádoby.
- První zvukové náznaky nebezpečí.

## 6.2 Klášterní sklepení

- Sklady.
- Police.
- Sudy.
- Bedny.
- Potraviny.
- Staré nářadí.
- První jednoduchý souboj.
- Uzamčené dveře.
- Alternativní cesta přes nízký průlez.

## 6.3 Krypta

- Kamenné sarkofágy.
- Pohřební výklenky.
- Kosterní pozůstatky.
- Sloupy.
- Poškozené reliéfy.
- Tajná místnost.
- Neklidní mrtví.

## 6.4 Zatopené chodby

- Mělká voda.
- Zpomalený pohyb.
- Zvuky kroků ve vodě.
- Odlesky světla.
- Zatopený průchod.
- Stavidlo.
- Propojení s mechanismem vodního mlýna.

## 6.5 Prostory bývalého vězení

- Mříže.
- Cely.
- Řetězy.
- Zbytky vybavení.
- Stopy po nedávném věznění.
- Dochovaný deník.
- Pohřešovaný vesničan.

## 6.6 Podzemní kaple

- Oltář.
- Rozbité sochy.
- Zbytky nástěnných maleb.
- Svíčky.
- Mechanismus otevírající další cestu.
- Prostorová hádanka.

## 6.7 Přírodní jeskyně

- Nepravidelná geometrie.
- Neopracované skalní stěny.
- Krápníky.
- Podzemní potok.
- Úzké průchody.
- Přirozená propast.
- Dřevěná lávka.
- Alternativní cesta do závěrečné oblasti.

## 6.8 Pohřební komora

- Významný hrob.
- Předměty související s historií kláštera.
- Důležitá příběhová informace.
- Skrytá výbava.
- Volitelný náročnější souboj.

## 6.9 Závěrečná svatyně

- Větší otevřený prostor.
- Vyvýšené části.
- Sloupy a překážky.
- Zavěšený klášterní zvon.
- Závěrečný protivník.
- Možnost alternativního řešení hlavního questu.

## 6.10 Topologie

Podzemí musí obsahovat:

- Minimálně dva vstupy z povrchu.
- Minimálně dvě uzavírající se průchozí smyčky.
- Odemykatelné zkratky.
- Tajné dveře.
- Vedlejší místnosti.
- Alternativní cesty.
- Volitelná nebezpečná místa.
- Přirozené orientační body.

Hráč nesmí být nucen opakovaně procházet celé podzemí
stejnou cestou.

---

# 7. POHYB HRÁČE

## 7.1 Základní princip

Plynulý pohyb v prostoru bez krokování po dlaždicích
a bez pevně stanovených úhlů otáčení.

Interní mapa může používat grid, sektory nebo jejich kombinaci.

Poloha hráče je spojitá a nezávislá na velikosti mapových buněk.

## 7.2 Podporované pohyby

- Chůze vpřed.
- Chůze vzad.
- Úkrok vlevo a vpravo.
- Plynulé otáčení kolem svislé osy.
- Pohled nahoru a dolů.
- Běh.
- Přikrčení.
- Skok.
- Chůze po schodech.
- Chůze po šikmých plochách.
- Pád z vyvýšeného místa.
- Brodění vodou.
- Procházení nízkých prostorů.

## 7.3 Výchozí fyzikální parametry

| Parametr                | Hodnota      |
|-------------------------|--------------|
| Výška postavy           | 1,75 m       |
| Výška očí               | 1,60 m       |
| Kolizní poloměr         | 0,28 m       |
| Výška při přikrčení     | 1,10 m       |
| Rychlost chůze          | 2,8 m/s      |
| Rychlost běhu           | 5,0 m/s      |
| Rychlost při přikrčení  | 1,5 m/s      |
| Automatický výstup      | 0,30 m       |
| Výška skoku             | 0,50 m       |
| Dosah interakce         | 1,8 m        |
| Dosah útoku             | Dle zbraně   |

Parametry musí být datově konfigurovatelné.

## 7.4 Kolize

- Hráč nesmí pronikat stěnami.
- Při šikmém nárazu musí přirozeně klouzat podél stěny.
- Dveře respektují skutečný stav otevření.
- Přikrčení ovlivňuje kolizní výšku.
- Nízké stropy znemožňují narovnání postavy.
- Schody musí umožnit plynulý výstup.
- Pád z větší výšky způsobuje zranění.
- Voda a terén ovlivňují rychlost pohybu.
- Diagonální pohyb nesmí být rychlejší než přímý.

## 7.5 Kamera

- Perspektiva z vlastních očí.
- Výchozí horizontální FOV přibližně 80–90°.
- Plynulé otáčení.
- Jemný volitelný head bob.
- Zřetelné zrychlení při běhu.
- Krátká reakce kamery na zásah.
- Plynulé snížení při přikrčení.
- Plynulé změny výšky při chůzi po schodech.

Pohyby kamery nesmějí komplikovat míření ani způsobovat
nadměrné kývání obrazu.

---

# 8. OVLÁDÁNÍ

## 8.1 Klávesnice a myš

| Vstup              | Akce                         |
|--------------------|------------------------------|
| W / S              | Pohyb vpřed / vzad           |
| A / D              | Úkrok vlevo / vpravo         |
| Myš                | Rozhlížení                   |
| Šipky vlevo/vpravo | Otáčení                      |
| Šipky nahoru/dolů  | Pohyb vpřed / vzad           |
| Shift              | Běh                          |
| Ctrl               | Přikrčení                    |
| Space              | Skok                         |
| E                  | Kontextová interakce         |
| F                  | Prozkoumat                   |
| Levé tlačítko      | Útok / použití               |
| Pravé tlačítko     | Kryt / sekundární akce       |
| Q                  | Tasit / schovat zbraň        |
| R                  | Připravení střelné zbraně    |
| T                  | Pochodeň / lucerna           |
| I                  | Inventář                     |
| C                  | Postava                      |
| M                  | Mapa                         |
| J                  | Deník                        |
| Tab                | Přepnutí kurzorového režimu  |
| 1–8                | Rychlé sloty                 |
| Esc                | Zpět / systémové menu        |

Veškeré klávesy musí být přemapovatelné.

## 8.2 Klávesnicový režim bez myši

Hru musí být možné kompletně dokončit pouze klávesnicí.

- Otáčení pomocí šipek.
- Úkroky pomocí samostatných kláves.
- Pohled nahoru a dolů pomocí Page Up / Page Down.
- Vycentrování pohledu pomocí Home.
- Výběr akcí pomocí Enter.
- Navigace inventářem pomocí směrových kláves.

## 8.3 Joystick a gamepad

Připravit společnou abstrakci vstupních akcí.

Dvouspínačový joystick:

- Nahoru/dolů — pohyb.
- Vlevo/vpravo — otáčení.
- Fire — kontextová akce nebo útok.
- Druhé tlačítko — modifikátor.
- Modifikátor + vlevo/vpravo — úkrok.
- Modifikátor + nahoru — skok.
- Modifikátor + dolů — přikrčení.
- Podržení modifikátoru — radiální nabídka akcí.

Radiální nabídka zpřístupní:

- Inventář.
- Mapu.
- Deník.
- Kryt.
- Pochodeň.
- Výběr zbraně.
- Rozhlížení.
- Další kontextové akce.

Rozšířený gamepad poskytne přímé mapování většího
počtu akcí.

---

# 9. UŽIVATELSKÉ ROZHRANÍ A UX

## 9.1 Základní obrazovka

Herní pohled musí využívat maximální dostupnou plochu.

HUD bude tvořen samostatnou překryvnou vrstvou.

Výchozí rozložení:

- Vlevo dole portrét postavy.
- Vedle portrétu ukazatel zdraví.
- Ukazatel výdrže.
- Ukazatel vůle.
- Vpravo dole aktivní zbraň.
- Druhá ruka s pochodní, štítem nebo předmětem.
- Dole uprostřed rychlé sloty.
- Nahoře uprostřed jednoduchý kompas.
- Kontextové informace o zaměřeném objektu.

Vizuální styl:

- Tmavé dřevo.
- Zčernalé železo.
- Kůže.
- Pergamen.
- Střídmé ornamenty.
- Dobře čitelné bitmapové písmo.
- Ručně působící ikony.

Vyhnout se moderním neonovým prvkům, velkým plovoucím
panelům a nadměrnému množství ukazatelů.

HUD musí být možné skrýt.

## 9.2 Dva režimy interakce

### Režim průzkumu

- Myš ovládá kameru.
- Střed pohledu určuje zaměřený objekt.
- Kontextový kurzor mění podobu podle dostupné akce.
- Jednoduchá interakce jediným tlačítkem.

### Režim kurzoru

- Kamera zůstává stabilní.
- Myš ovládá ukazatel.
- Hráč může vybírat viditelné objekty.
- Přetahovat předměty.
- Manipulovat s inventářem.
- Používat předměty na objekty ve světě.

Přepnutí pomocí Tab.

Na platformách bez myši je k dispozici výběr
dostupných objektů pomocí směrového ovládání.

## 9.3 Kontextové kurzory

| Symbol          | Akce                     |
|-----------------|--------------------------|
| Oko             | Prozkoumat               |
| Ruka            | Sebrat / manipulovat     |
| Ústa            | Promluvit                |
| Dveře           | Otevřít / zavřít         |
| Klíč            | Odemknout                |
| Meč             | Útok                     |
| Ozubené kolo    | Použít mechanismus       |
| Váček           | Obchodovat               |
| Kniha           | Číst                     |

Kurzor musí poskytovat okamžitou zpětnou vazbu.

## 9.4 Zprávy

Krátké textové zprávy se zobrazují ve spodní části obrazu.

Příklady:

    Dveře jsou zamčené.
    Ze sklepa vane studený vzduch.
    Našel jsi rezavý klíč.
    Pochodeň pomalu dohořívá.
    Z dálky se ozval zvon.

Zprávy postupně mizí a jsou dostupné v historii deníku.

---

# 10. INTERAKTIVNÍ PROSTŘEDÍ

Herní svět obsahuje fyzicky přítomné interaktivní objekty.

Hráč může:

- Otevírat a zavírat dveře.
- Odemykat dveře klíčem.
- Páčit zámky.
- Otevírat truhly.
- Prohledávat sudy.
- Sbírat předměty ze země.
- Pokládat předměty na zem.
- Házet předměty.
- Přesouvat lehké bedny.
- Aktivovat páky.
- Otáčet mechanismy.
- Zapalovat pochodně.
- Zhasínat světla.
- Číst knihy a dopisy.
- Prohlížet náhrobky.
- Brát vodu ze studny.
- Používat předměty na jiné objekty.

## 10.1 Dveře

- Plynulá animace otevírání.
- Rozlišení otevřeného a zavřeného stavu.
- Zamčení.
- Klíče.
- Páčení.
- Možnost zablokování překážkou.
- Zvuk otevírání.
- Zachování stavu po opuštění lokace.

## 10.2 Kontejnery

Každá truhla, bedna nebo sud má vlastní obsah.

Otevření kontejneru zobrazí dva inventáře:

- Obsah kontejneru.
- Inventář hráče.

Podpora:

- Přesunu jednotlivých předmětů.
- Přesunu celé skupiny.
- Sebrání všeho.
- Uložení předmětů.
- Zachování obsahu po návratu.

## 10.3 Manipulace s předměty

Předměty mají:

- Hmotnost.
- Hodnotu.
- Ikonu.
- Reprezentaci ve světě.
- Popis.
- Typ.
- Stav.
- Případné vlastnosti použití.

Předmět odložený hráčem zůstává v herním světě
a lze jej později znovu získat.

---

# 11. POSTAVA A RPG SYSTÉM

## 11.1 Základní atributy

| Atribut    | Význam                              |
|------------|-------------------------------------|
| Síla       | Poškození, nosnost, těžké předměty  |
| Obratnost  | Přesnost, střelba, páčení, pohyb    |
| Odolnost   | Zdraví, výdrž, odolnost proti zimě  |
| Vůle       | Strach, odolnost vůči nadpřirozenu  |

Rozsah základních atributů 1–20.

## 11.2 Dovednosti

- Meče.
- Sekery.
- Luky.
- Obrana.
- Plížení.
- Páčení zámků.
- Léčitelství.
- Okultismus.

Dovednosti se zlepšují používáním.

Hra musí rozlišovat úspěšné smysluplné použití
od opakovaného provádění prázdné akce.

## 11.3 Stavové veličiny

- Zdraví.
- Výdrž.
- Vůle.
- Hlad.
- Zatížení.
- Prochladnutí.

Pro demo bude hlad a prochladnutí mírné,
aby zbytečně nepřerušovaly průzkum.

## 11.4 Výchozí postava

Demo nabídne tři připravené archetypy:

### Vysloužilý voják

- Vyšší síla a odolnost.
- Meč.
- Malý štít.
- Kožená zbroj.

### Lovec

- Vyšší obratnost.
- Luk.
- Nůž.
- Zásoba šípů.
- Lepší plížení.

### Potulný ranhojič

- Vyšší vůle.
- Hůl.
- Léčivé byliny.
- Znalost léčitelství.
- Základní znalost okultismu.

Každý archetyp musí být schopen dokončit demo
bez povinného získání konkrétní specializace.

---

# 12. INVENTÁŘ

## 12.1 Organizace

- Inventář s ikonami předmětů.
- Mřížka pro přehledné rozmístění.
- Omezení celkovou hmotností.
- Slučování identických drobných předmětů.
- Přetahování pomocí myši.
- Plnohodnotná klávesnicová alternativa.
- Kontextová nabídka.
- Detailní popis předmětu.
- Porovnání vybavení.

## 12.2 Vybavení

Samostatné pozice:

- Hlava.
- Trup.
- Ruce.
- Nohy.
- Obuv.
- Pravá ruka.
- Levá ruka.
- Opasek.
- Amulet.

Postava je v inventáři zobrazena jako silueta
nebo kreslený portrét celé postavy.

## 12.3 Rychlé sloty

Osm rychlých slotů.

Příklady:

- Meč.
- Luk.
- Pochodeň.
- Léčivá mast.
- Jídlo.
- Klíč.
- Svatá voda.
- Paklíč.

## 12.4 Předměty v demu

Zbraně:

- Nůž.
- Krátký meč.
- Dlouhý meč.
- Sekera.
- Hůl.
- Luk.
- Lovecké kopí.

Ochrana:

- Malý štít.
- Přilba.
- Kožená zbroj.
- Kroužková košile.
- Kožené rukavice.
- Boty.

Ostatní:

- Pochodeň.
- Lucerna.
- Olej.
- Křesadlo.
- Provaz.
- Paklíče.
- Klíče.
- Mince.
- Jídlo.
- Léčivé byliny.
- Obvazy.
- Léčivá mast.
- Svatá voda.
- Dopisy.
- Knihy.
- Questové předměty.

---

# 13. SOUBOJOVÝ SYSTÉM

Souboj probíhá přímo v herním prostoru v reálném čase.

Bez přepínání do samostatné bojové obrazovky.

## 13.1 Útok zblízka

- Krátké stisknutí provede rychlý útok.
- Podržení připraví silnější úder.
- Uvolnění provede úder.
- Směr pohybu myši může určit směr útoku.
- Klávesnice a joystick používají výchozí sekvenci úderů.

Podporované útoky:

- Sek zprava.
- Sek zleva.
- Úder shora.
- Bodnutí.

Každá zbraň má vlastní:

- Dosah.
- Rychlost.
- Poškození.
- Spotřebu výdrže.
- Dobu přípravy.
- Dobu zotavení.
- Typ útoku.

## 13.2 Obrana

- Aktivní kryt zbraní.
- Aktivní kryt štítem.
- Ústup.
- Úkrok.
- Možnost vyhnout se útoku pohybem.
- Spotřeba výdrže při krytí.
- Krátké zavrávorání při silném zásahu.

## 13.3 Střelba

- Plynulé natahování luku.
- Síla výstřelu podle délky natažení.
- Fyzická trajektorie šípu.
- Pokles střely vzdáleností.
- Kolize se světem.
- Omezená zásoba střeliva.
- Možnost získat část vystřelených šípů zpět.

## 13.4 Vyhodnocení zásahu

Zásah závisí na:

- Skutečné vzdálenosti.
- Směru útoku.
- Poloze cíle.
- Kolizní geometrii.
- Aktivním krytu.
- Vlastnostech zbraně.
- Dovednostech postavy.
- Výdrži.
- Zbroji protivníka.

Správně provedený geometrický zásah nesmí být běžně
anulován náhodným hodem kostkou.

Dovednosti mohou ovlivnit rozptyl, sílu, rychlost,
spotřebu výdrže a účinnost útoku.

## 13.5 Zpětná vazba

- Animace nápřahu.
- Animace zásahu.
- Zvuk podle materiálu.
- Reakce protivníka.
- Krátký vizuální efekt.
- Změna postoje při vyčerpání.
- Zvuk dechu hráče.
- Omezené množství krve odpovídající atmosféře.

Nezobrazovat běžně plovoucí čísla poškození.

---

# 14. NEPŘÁTELÉ A AI

## 14.1 Druhy nepřátel

### Vlk

- Rychlý pohyb.
- Obíhání hráče.
- Krátké výpady.
- Ústup při zranění.
- Reakce na oheň.

### Loupežník

- Používá zbraň a kryt.
- Dokáže pronásledovat hráče.
- Reaguje na hluk.
- Může se vzdát nebo uprchnout.

### Krysa

- Pohybuje se v malých skupinách.
- Vyhýbá se světlu.
- Nízká odolnost.

### Kostlivec

- Pomalejší pohyb.
- Vysoká odolnost proti některým typům útoků.
- Charakteristické zvuky pohybu.

### Neklidný mrtvý

- Pomalý a vytrvalý.
- Vysoká odolnost.
- Silný útok zblízka.

### Bludička

- Pohybuje se vzduchem.
- Vydává vlastní světlo.
- Může hráče zavést do nebezpečí.
- Nemusí být vždy nepřátelská.

### Strážce svatyně

Závěrečný protivník.

- Více typů útoků.
- Rozpoznatelná příprava silného úderu.
- Reakce na hráčovu vzdálenost.
- Využívání prostoru svatyně.
- Možnost oslabení prostřednictvím prostředí.

## 14.2 Stavový automat AI

- Idle.
- Patrol.
- Investigate.
- Suspicious.
- Alert.
- Chase.
- Attack.
- Defend.
- Search.
- Flee.
- Return.
- Dead.

## 14.3 Vnímání

Nepřátelé reagují na:

- Přímou viditelnost.
- Vzdálenost.
- Zorné pole.
- Hluk kroků.
- Běh.
- Otevírání dveří.
- Dopady předmětů.
- Souboje.
- Světlo pochodně.
- Zranění spojence.

Hráče musí být možné obejít, skrýt se před ním
nebo protivníka odlákat.

## 14.4 Navigace

- Sektorový navigační graf.
- Předpočítané průchody mezi sektory.
- Respektování zavřených dveří.
- Vyhýbání překážkám.
- Omezené přepočítávání trasy.
- Jednoduchá lokální navigace.
- Redukovaná frekvence aktualizace vzdálených NPC.

---

# 15. SVĚTLO A TMA

Světlo je důležitou herní mechanikou.

## 15.1 Zdroje světla

- Slunce.
- Měsíc.
- Oheň.
- Krb.
- Svíčky.
- Pochodně.
- Lucerny.
- Bludičky.
- Speciální nadpřirozené zdroje.

## 15.2 Pochodeň

- Omezená doba hoření.
- Dynamické kolísání intenzity.
- Postupné slábnutí před zhasnutím.
- Možnost zapálit jinou pochodeň.
- Možnost odhodit zapálenou pochodeň.
- Ovlivnění viditelnosti hráče nepřáteli.

## 15.3 Lucerna

- Delší životnost.
- Spotřeba oleje.
- Možnost zhasnutí a opětovného zapálení.
- Stabilnější světlo.

## 15.4 Tma

Podzemí obsahuje oblasti s minimálním osvětlením.

Hráč bez světla musí mít omezenou schopnost orientace,
ale nesmí být trvale uvězněn v absolutní tmě.

Nouzové možnosti:

- Slabé ambientní světlo.
- Nástěnné pochodně.
- Svíčky.
- Světélkující objekty.
- Přirozené světlo z otvorů.

---

# 16. DENNÍ DOBA A POČASÍ

## 16.1 Denní cyklus

- Odpoledne.
- Soumrak.
- Noc.
- Úsvit.
- Den.

Demo začíná pozdě odpoledne.

Průběh času ovlivňuje:

- Barvu oblohy.
- Dohlednost.
- Venkovní osvětlení.
- Aktivitu NPC.
- Výskyt některých nepřátel.
- Dostupnost vybraných událostí.

Čas se řídí herní simulací nezávislou na FPS.

## 16.2 Počasí

- Zataženo.
- Proměnlivá mlha.
- Slabý déšť.
- Déšť se sněhem.
- Sněžení.
- Poryvy větru.

## 16.3 Vizuální efekty

- Pohyb oblačnosti.
- Částicový sníh.
- Větrem unášené listí.
- Kouř z komínů.
- Jiskry.
- Prach v podzemí.
- Kapky vody.
- Pohyb hladiny.
- Lokální mlha.

Efekty musí mít nastavitelnou intenzitu podle výkonu platformy.

---

# 17. NPC A DIALOGY

## 17.1 Hlavní NPC

### Kovář

Otec pohřešovaného chlapce.
Zadává hlavní quest.

### Hostinský

Zdroj místních informací, jídla a ubytování.

### Kněz

Zná historii kláštera a význam nalezených symbolů.

### Mlynář

Zná staré podzemní vodní kanály.

### Bylinkářka

Poskytuje léčivé prostředky a informace o místních pověrách.

### Lovec

Zná okolní les a alternativní cestu ke klášteru.

### Obchodník

Nakupuje a prodává běžné vybavení.

### Pohřešovaný chlapec

Důležitá postava hlavního příběhu.

## 17.2 Dialogový systém

- Portrét NPC.
- Jméno postavy.
- Text rozhovoru.
- Volitelné odpovědi.
- Témata odemčená předchozím průzkumem.
- Podmíněné reakce na předměty v inventáři.
- Reakce na splněné questy.
- Možnost nabídnout předmět.
- Možnost ukončit rozhovor.

Dialogy musí být krátké, atmosférické a dobře čitelné.

## 17.3 Chování obyvatel

- Jednoduchý denní režim.
- Přechody mezi několika pracovními body.
- Reakce na příchod hráče.
- Reakce na tasenou zbraň.
- Reakce na napadení.
- Útěk před nebezpečím.
- Zachování stavu mezi návštěvami.

---

# 18. QUESTY

## 18.1 Hlavní quest — Zvon, který neměl znít

1. Promluvit s kovářem.
2. Zjistit okolnosti zmizení jeho syna.
3. Prozkoumat okolí kláštera.
4. Najít cestu do podzemí.
5. Objevit stopy po věznění vesničanů.
6. Získat přístup do svatyně.
7. Nalézt pohřešovaného chlapce.
8. Odhalit příčinu nočního zvonění.
9. Rozhodnout o osudu zvonu.
10. Vrátit se do vesnice.

Quest nesmí vyžadovat jedinou přesně předepsanou
sekvenci návštěv a rozhovorů.

Hráč může důležité informace objevit samostatně.

## 18.2 Vedlejší quest — Zastavený mlýn

Mlynář potřebuje obnovit chod mechanismu.

Odměna:

- Mince.
- Informace o podzemních kanálech.
- Možnost snížit hladinu vody v části podzemí.

## 18.3 Vedlejší quest — Jméno na kameni

Kněz žádá hráče o nalezení ztracené části náhrobního nápisu.

Odměna:

- Svatá voda.
- Informace o pohřbeném strážci.
- Alternativní přístup do krypty.

## 18.4 Vedlejší quest — Poslední lov

Lovec hledá svého pohřešovaného druha.

Odměna:

- Lovecký luk.
- Zásoba šípů.
- Tajná lesní cesta.

## 18.5 Zakončení dema

Minimálně dvě zakončení:

### Zničení zvonu

Hráč odstraní příčinu nočního zvonění násilným způsobem.
Část tajemství kláštera zůstane neobjasněna.

### Umlčení strážce

Hráč odhalí historii kláštera, nalezne potřebné předměty
a dokončí původní pohřební obřad.

Výsledek zohlední:

- Záchranu chlapce.
- Splněné vedlejší questy.
- Osud vybraných NPC.
- Způsob vyřešení závěrečné situace.

---

# 19. MAPA A AUTOMAPPING

Mapa se vytváří postupně během průzkumu.

## 19.1 Povrch

- Ručně stylizovaná mapa krajiny.
- Postupné odhalování navštívených oblastí.
- Budovy.
- Cesty.
- Mosty.
- Vodní toky.
- Důležité orientační body.

## 19.2 Podzemí

- Automatické zakreslování objevených stěn.
- Dveře.
- Schody.
- Mříže.
- Vodní plochy.
- Objevené tajné průchody.
- Vlastní značky hráče.
- Poznámky.

## 19.3 Ovládání mapy

- Posun.
- Přiblížení.
- Oddálení.
- Vycentrování na hráče.
- Přepnutí povrch/podzemí.
- Přidání vlastní poznámky.

Nezobrazovat automaticky polohu nepřátel, pokladů
ani dosud neobjevených tajných místností.

---

# 20. DENÍK

Graficky zpracovaná kniha s pergamenovými stránkami.

Obsahuje:

- Aktivní questy.
- Dokončené questy.
- Objevené informace.
- Historii významných rozhovorů.
- Nalezené dokumenty.
- Vlastní poznámky.
- Historii systémových zpráv.

Questy zapisovat přirozeným jazykem z pohledu postavy.

Příklad:

    Kovářův syn zmizel před dvěma dny.
    Hostinský ho naposledy viděl u cesty ke klášteru.
    Kněz se při zmínce o zvonu viditelně polekal.

Nevyužívat permanentní navigační šipku ukazující
přímo k cíli questu.

---

# 21. OBCHOD A ŘEMESLA

## 21.1 Obchod

- Nákup předmětů.
- Prodej předmětů.
- Měna v mincích.
- Rozdílné ceny podle obchodníka.
- Omezená nabídka.
- Zobrazení vlastností před nákupem.

## 21.2 Jednoduché léčitelství

Příklady receptů:

- Léčivá rostlina + čistý obvaz.
- Byliny + tuk = léčivá mast.
- Prázdná nádoba + voda.
- Lucerna + olej.

Pro demo postačí několik pevných kombinací.

## 21.3 Odpočinek

- Možnost odpočinku v hostinci.
- Obnova zdraví a výdrže.
- Posun herního času.
- Omezení odpočinku v přítomnosti nepřátel.

---

# 22. GRAFICKÝ ENGINE

## 22.1 Základní architektura

Použít sektorový prostorový engine s portálovým
vykreslováním a podporou polygonových objektů.

Alternativní implementace je přípustná, pokud poskytne
stejnou prostorovou svobodu a odpovídající výkon.

Podporovat:

- Nepravoúhlé stěny.
- Diagonální stěny.
- Proměnlivé výšky podlah.
- Proměnlivé výšky stropů.
- Šikmé podlahy.
- Schody.
- Rampy.
- Výklenky.
- Sloupy.
- Oblouky.
- Mosty.
- Propojené interiéry a exteriéry.
- Otevřené venkovní prostory.
- Samostatné 3D objekty.
- Billboardy.
- Orientované sprity.

Při použití sektorové reprezentace doplnit lokální
3D geometrii pro lávky, nábytek, překlady, kameny
a další objekty vyžadující překrývání prostoru ve výšce.

## 22.2 Povrchový terén

Použít kombinaci:

- Nízkopolygonálního výškového terénu.
- Sektorů cest a staveb.
- Samostatných skalních útvarů.
- Polygonových domů.
- Billboardové vegetace.
- Detailních objektů v blízkosti hráče.

Terén nesmí působit jako dokonale rovná deska.

## 22.3 Geometrická nepravidelnost

Stavební prvky mají vykazovat jemné nepravidelnosti
odpovídající ruční výrobě a stáří.

- Mírně prohnutá prkna.
- Nepravidelné hrany trámů.
- Nestejné délky dřevěných prvků.
- Posunuté a různě velké kameny.
- Nerovné cihly.
- Mírně vychýlené sloupy.
- Opotřebované hrany schodů.
- Propadlá dlažba.
- Nepravidelné přechody povrchů.

Používat deterministické deformace při generování assetů.

Zachovat uzavřenost geometrie, funkčnost kolizí
a čitelnost jednotlivých objektů.

## 22.4 Viditelnost

- Frustum culling.
- Backface culling.
- Portal culling.
- Sektorová viditelnost.
- Předpočítané potenciálně viditelné oblasti.
- Omezená dohledová vzdálenost.
- Distance fog.
- Úrovně detailu.
- Vypínání vzdálených dekorací.

---

# 23. GRAFICKÉ MATERIÁLY A EFEKTY

## 23.1 Základní materiály

- Suché dřevo.
- Mokré dřevo.
- Hrubě opracovaný kámen.
- Kamenné zdivo.
- Omítka.
- Hlína.
- Bláto.
- Tráva.
- Mech.
- Sníh.
- Rezavé železo.
- Leštěné železo.
- Kůže.
- Látka.
- Kosti.
- Voda.
- Sklo.
- Oheň.

## 23.2 Textury

Výchozí rozměry:

- 16×16 pro drobné detaily.
- 32×32 pro malé objekty.
- 64×64 pro běžné povrchy.
- 128×128 pro významné materiály.
- 256×256 pouze u vybraných podkladů.

Textury připravit s ohledem na:

- Omezenou barevnou paletu.
- Čitelnost při nízkém rozlišení.
- Opakovatelnost.
- Vizuální odlišnost materiálů.
- Možnost komprese.

## 23.3 SuperXT DREAM

Využít existující funkce G3P V3:

- Flat shading.
- Gouraud shading.
- Texturované polygony.
- Perspektivní korekce podle dostupnosti.
- LightCLUT.
- BlendCLUT.
- Bayer dithering.
- Distance Fog.
- UV warp.
- DTC2.
- DTC4.
- Transparentní sprity.
- Z-buffer.
- Hardwarové vrstvy.
- Copper.
- Sprite Engine.

## 23.4 Speciální efekty

### Voda

- Animovaná textura.
- Posun UV souřadnic.
- Jemné vlnění.
- Odlesky.
- Ztmavení pod hladinou.

### Oheň

- Animované plameny.
- Jiskry.
- Kolísání intenzity světla.
- Lokální barevné osvětlení.
- Kouř.

### Mlha

- Zeslabování kontrastu se vzdáleností.
- Odlišná barva venku a uvnitř.
- Proměnlivá hustota podle místa.

### Podzemí

- Teplé světelné zdroje.
- Studené stíny.
- Lokálně osvětlené stěny.
- Kapající voda.
- Prach.
- Jemné pohyby stínů podle možností platformy.

---

# 24. POSTAVY A ANIMACE

Podporované reprezentace:

- Nízkopolygonální 3D modely.
- Osmisměrné animované sprity.
- Čtyřsměrné sprity na slabších konfiguracích.
- Kombinace polygonového těla a samostatného vybavení.

Společné animační stavy:

- Idle.
- Walk.
- Run.
- Attack.
- Block.
- Hit.
- Death.
- Talk.
- Use.
- Flee.

Animace nesmí být závislé na vykreslovací frekvenci.

U vzdálených postav lze snížit frekvenci animace.

Portréty NPC připravit samostatně pro dialogové rozhraní.

---

# 25. ZVUKOVÝ DESIGN

Zvuk musí poskytovat prostorové a herní informace.

## 25.1 Prostředí

- Vítr v lese.
- Šum stromů.
- Praskání větví.
- Tekoucí voda.
- Mlýnské kolo.
- Praskání ohně.
- Vzdálené vytí vlků.
- Kroky obyvatel.
- Kovářské kladivo.
- Vrzání dveří.
- Kapání vody.
- Ozvěny v podzemí.
- Pohyb nepřátel.
- Záhadný zvon.

## 25.2 Kroky

Rozlišovat povrchy:

- Hlína.
- Tráva.
- Kámen.
- Dřevo.
- Sníh.
- Voda.

Výška a hlasitost se mění podle rychlosti pohybu.

## 25.3 Prostorový zvuk

- Stereo panoráma.
- Zeslabení podle vzdálenosti.
- Útlum zvuku za zavřenými dveřmi.
- Sektorová akustika.
- Odlišná charakteristika exteriéru a podzemí.

## 25.4 Hudba

Původní adaptivní hudební doprovod.

Motivy:

- Hlavní menu.
- Horský průsmyk.
- Vesnice.
- Hostinec.
- Soumrak.
- Les.
- Podzemí.
- Nebezpečí.
- Souboj.
- Závěrečná svatyně.
- Zakončení.

SuperXT DREAM využije hybridní kombinaci:

- OPL2.
- Dvojice SID.
- Dvojice POKEY.
- PCM/ADPCM samplů.

Hudba má ponechávat prostor okolním ruchům,
tichu a zvukovým příběhovým událostem.

---

# 26. VYUŽITÍ HARDWARE SUPERXT DREAM

## 26.1 SX86

- Herní logika.
- Questy.
- Dialogy.
- Inventář.
- Vstup.
- AI.
- Správa světa.
- Příprava Command Listů.

## 26.2 SX87

- Výpočty kamery.
- Vybrané fyzikální operace.
- Geometrické výpočty podle potřeby.

## 26.3 M68000-D

- Transformace vrcholů.
- Viditelnost.
- Geometrické zpracování.
- Příprava polygonů.
- Animace.
- Řízení streamingu.
- Audio sekvence.

## 26.4 G3P V3

- Rasterizace.
- Texturování.
- Osvětlení.
- Mlha.
- Dithering.
- Sprity.
- Overlay.
- HUD.
- Grafické efekty.

## 26.5 SuperDMA

- Přenosy mezi EMS a Fast RAM.
- Načítání textur do VRAM.
- Přenos geometrie.
- Streaming map.
- Audio buffery.
- Aktualizace CLUT.

## 26.6 DreamCodec

- RLE8 pro sprity a grafické prvky.
- RLE16 pro mapová a atributová data.
- LZSS pro geometrii, mapy, dialogy a savegames.
- Asynchronní dekomprese při přechodu mezi oblastmi.

## 26.7 DTC

- DTC2 pro vzdálený terén a méně významné materiály.
- DTC4 pro běžné textury.
- RAW8 pro kritické detaily.
- Přímé texturování komprimovaných dat.
- Využití hardwarové texture cache.

Používat skutečně implementované schopnosti hardware.

Chybějící funkce zaznamenat do technického reportu.
Nevytvářet skryté náhrady vykonávající herní logiku
nebo grafiku mimo emulovaný počítač.

---

# 27. VÝKONNOSTNÍ PROFILY

## 27.1 SuperXT DREAM

| Režim    | SX86   | M68000-D | Rozlišení | Cílové FPS |
|----------|--------|----------|-----------|-----------:|
| COMPAT   | 16 MHz | 8 MHz    | 320×180   | 25–30      |
| STANDARD | 33 MHz | 16 MHz   | 640×360   | 30         |
| TURBO    | 50 MHz | 25 MHz   | 640×360   | 50–60      |

Hra musí správně reagovat na změnu výkonového režimu
během provozu.

Rychlost simulace, pohyb hráče, čas, AI a hudba
nesmějí být přímo závislé na FPS.

## 27.2 Ostatní platformy

| Platforma          | Cílové FPS | Grafický profil          |
|--------------------|-----------:|--------------------------|
| Apple II + G3P     | 15–25      | Úsporné polygonové 3D    |
| Atari 7800 + DREAM | 20–25      | Barevné polygonové 3D    |
| Amiga 500 + G3P V2 | 25–30      | Texturované 3D           |
| Atari ST + G3P V2  | 25–30      | Texturované 3D           |

Výkonnostní hodnoty jsou cíle k ověření praktickými testy.

## 27.3 Pořadí optimalizací

Při nedostatku výkonu postupně omezovat:

1. Počet částic.
2. Dekorativní vegetaci.
3. Vzdálené objekty.
4. Frekvenci animací.
5. Počet současných dynamických světel.
6. Kvalitu perspektivní korekce.
7. Rozlišení textur.
8. Texturování vzdálených podlah.
9. Dohledovou vzdálenost.
10. Interní vykreslovací rozlišení.

Zachovat plynulý pohyb, kolize, souboje a logiku světa.

---

# 28. PAMĚŤOVÝ ROZPOČET SUPERXT

## 28.1 Base RAM — 640 KiB

Orientační rozpočet:

| Oblast                  | Kapacita |
|-------------------------|---------:|
| DOS a ovladače          | 80 KiB   |
| Herní program           | 144 KiB  |
| Aktivní svět            | 96 KiB   |
| AI a herní logika       | 64 KiB   |
| RPG a inventář          | 32 KiB   |
| Kolize a navigace       | 64 KiB   |
| Komunikace a buffery    | 32 KiB   |
| Stack a heap            | 64 KiB   |
| Rezerva                 | 64 KiB   |

## 28.2 EMS — 4 MiB

- Neaktivní části mapy.
- Geometrické modely.
- Komprimované assety.
- Animace.
- Dialogy.
- Zvukové podklady.
- Přednačtené lokace.
- Pracovní paměť.

## 28.3 Fast RAM — 512 KiB

- Program M68000-D.
- Aktivní geometrie.
- Transformované vrcholy.
- Command Listy.
- Audio ring buffery.
- Pomocná grafická data.

## 28.4 VRAM — 1 MiB

Při 640×360:

- Front Buffer 225 KiB.
- Back Buffer 225 KiB.
- Zbývajících 574 KiB pro textury, sprity a HUD.

Preferovat dlaždicový nebo částečný overlay,
pokud tím lze ušetřit grafickou paměť.

## 28.5 Z-RAM — 512 KiB

- Volitelný 16bitový Z-buffer 450 KiB.
- Zbývajících 62 KiB pro pomocná data.

## 28.6 Distribuční velikost

Cílová velikost SuperXT demoverze:

- Preferovaně do 2 MiB.
- Využívat sdílené Game ROM assety, pokud jsou vhodné.
- Udržovat přehled o velikosti jednotlivých kategorií dat.
- Připravit variantu distribuovatelnou na disketách.

Velikost je optimalizační cíl.
Neomezovat kvůli ní předčasně hratelnost prototypu.

---

# 29. UKLÁDÁNÍ HRY

Podporovat:

- Ruční uložení.
- Ruční načtení.
- Minimálně tři pozice.
- Rychlé uložení.
- Rychlé načtení.
- Volitelný autosave při důležitém přechodu.

Save obsahuje:

- Verzi formátu.
- Pozici a orientaci hráče.
- Atributy a dovednosti.
- Inventář.
- Vybavení.
- Stav questů.
- Stav NPC.
- Stav nepřátel.
- Stav dveří.
- Stav kontejnerů.
- Odložené předměty.
- Aktivované mechanismy.
- Denní dobu.
- Počasí.
- Objevenou mapu.
- Deník.
- Stav PRNG.

Ukládat pouze dynamické změny oproti původním datům světa,
pokud je to praktické.

Na SuperXT využít hardwarovou kompresi LZSS.

Herní save musí fungovat nezávisle na save state emulátoru.

---

# 30. HLAVNÍ MENU

Nabídka:

- Nová hra.
- Pokračovat.
- Načíst hru.
- Nastavení.
- Ovládání.
- Autoři.
- Ukončit.

Pozadí:

- Animovaný pohled na horskou vesnici.
- Pomalu padající sníh.
- Kouř z komínů.
- Světla oken.
- Ruiny kláštera na horizontu.
- Občasný vzdálený zvuk zvonu.

Název hry:

    KARPATY
      1476

    Stíny pod klášterem

Typografie inspirovaná pozdně středověkými rukopisy
a raným knihtiskem při zachování čitelnosti.

---

# 31. LOKALIZACE

Výchozí jazyky:

- Čeština.
- Angličtina.

Veškeré texty oddělit od programového kódu.

- Dialogy.
- Popisy předmětů.
- Questy.
- Deník.
- Uživatelské rozhraní.
- Systémové zprávy.

Zajistit podporu české diakritiky prostřednictvím
vlastního bitmapového fontu.

---

# 32. MCP A VÝVOJÁŘSKÁ DIAGNOSTIKA

Využít existující MCP emulátoru a připravit herní
diagnostické rozhraní dostupné ve vývojovém sestavení.

## 32.1 Herní stav

    game.status
    game.new
    game.load
    game.save
    game.time
    game.weather
    game.location
    game.quest_state

## 32.2 Hráč

    player.position
    player.teleport
    player.rotate
    player.move
    player.attributes
    player.inventory
    player.equipment
    player.give_item

## 32.3 Svět

    world.list_sectors
    world.inspect_sector
    world.list_objects
    world.inspect_object
    world.list_npc
    world.list_enemies
    world.door_state
    world.trigger
    world.light_sources

## 32.4 Grafická diagnostika

    render.capture
    render.wireframe
    render.visibility
    render.overdraw
    render.texture_usage
    render.dtc_statistics
    render.light_debug
    render.collision_debug
    render.performance

## 32.5 Automatizované testování

- Přehrávání vstupních sekvencí.
- Automatické průchody mezi lokacemi.
- Screenshoty na definovaných pozicích.
- Testování kolizí.
- Testování dostupnosti oblastí.
- Testování questů.
- Testování soubojů.
- Testování ukládání a načítání.
- Porovnání výkonových režimů.

Diagnostické funkce nesmějí být nutné pro běžnou hru.

---

# 33. IMPLEMENTAČNÍ ETAPY

## DEMO.00 — Audit platformy

- Prostudovat existující emulátor.
- Prostudovat SDK.
- Prostudovat grafické příklady.
- Prostudovat portované hry.
- Ověřit skutečné funkce G3P.
- Ověřit dostupnost kompresních jednotek.
- Ověřit vstupy, zvuk a DOS.
- Změřit základní výkon.
- Zaznamenat případné rozdíly proti specifikaci.

## DEMO.01 — Technický vertikální řez

Vytvořit jednu kompletní testovací scénu.

Hráč stojí před zasněženým hostincem.

Scéna obsahuje:

- Část vesnické návsi.
- Hostinec s přístupným interiérem.
- Studnu.
- Dřevěný plot.
- Několik stromů.
- Viditelnou siluetu kláštera.
- Sněžení.
- Světlo v oknech.
- Hořící krb.
- Jednoho NPC.
- Otevíratelné dveře.
- Schodiště do sklepa.
- Podzemní chodbu.
- Pochodeň.
- Truhlu.
- Meč.
- Prvního kostlivce.

Požadovaný průchod:

1. Hráč se rozhlédne po návsi.
2. Projde kolem studny.
3. Otevře dveře hostince.
4. Vstoupí dovnitř.
5. Promluví s hostinským.
6. Sebere pochodeň.
7. Otevře dveře do sklepa.
8. Plynule sestoupí po schodech.
9. Zapálí pochodeň.
10. Otevře truhlu.
11. Vezme meč.
12. Vybaví postavu.
13. Porazí kostlivce.
14. Vrátí se zpět na povrch.

Celý průchod musí proběhnout:

- Z pohledu vlastních očí.
- Bez krokového pohybu.
- Bez skokového otáčení.
- Bez povinného přepnutí kamery.
- Bez oddělené bojové obrazovky.
- Bez přerušení herního prostoru mezi hostincem a sklepem.

Tato etapa je nejvyšší prioritou.

## DEMO.02 — Povrch

- Kompletní terén.
- Vesnice.
- Všechny základní budovy.
- Les.
- Mlýn.
- Potok.
- Hřbitov.
- Ruiny kláštera.
- Základní počasí.
- Denní cyklus.

## DEMO.03 — Podzemí

- Kompletní topologie.
- Krypta.
- Zatopené chodby.
- Vězení.
- Jeskyně.
- Kaple.
- Svatyně.
- Zkratky.
- Tajné prostory.
- Mechanismy a hádanky.

## DEMO.04 — RPG

- Atributy.
- Dovednosti.
- Inventář.
- Vybavení.
- Obchod.
- Léčitelství.
- Únava.
- Ukládání.

## DEMO.05 — Souboje a AI

- Zbraně.
- Střelba.
- Krytí.
- Nepřátelé.
- Navigace.
- Reakce na světlo.
- Reakce na zvuk.
- Závěrečný protivník.

## DEMO.06 — Příběh

- NPC.
- Dialogy.
- Hlavní quest.
- Vedlejší questy.
- Deník.
- Automapping.
- Obě zakončení.

## DEMO.07 — Audiovizuální dokončení

- Materiály.
- Osvětlení.
- Grafické efekty.
- Animace.
- HUD.
- Portréty.
- Hudba.
- Zvuky prostředí.
- Hlavní menu.

## DEMO.08 — Optimalizace SuperXT

- COMPAT.
- STANDARD.
- TURBO.
- Profilování CPU a koprocesoru.
- Profilování GPU.
- Optimalizace VRAM.
- Optimalizace EMS.
- Testování DTC.
- Testování DreamCodec.
- Streaming.
- Velikost distribučního obrazu.

## DEMO.09 — Multiplatformní adaptace

- Amiga 500.
- Atari ST.
- Atari 7800.
- Apple II.

V každé platformě nejprve ověřit scénu DEMO.01.

Podle měření upravit grafický profil, reprezentaci objektů,
formáty assetů a dohledovou vzdálenost.

## DEMO.10 — Release Candidate

- Kompletní průchod.
- Kontrola obou zakončení.
- Kontrola všech vedlejších questů.
- Kontrola ukládání.
- Kontrola lokalizace.
- Kontrola ovládání.
- Výkonnostní benchmark.
- Finální obrazy médií.
- Stručný manuál.

---

# 34. MINIMÁLNÍ AKCEPTAČNÍ TESTY

- Hra se spustí z DOSu.
- Hráč se může plynule pohybovat ve všech směrech.
- Otáčení není omezeno pevnými úhly.
- Hráč může plynule procházet dveřmi.
- Fungují schody a šikmé podlahy.
- Hráč neprochází stěnami.
- Funguje přikrčení a nízký průlez.
- Funguje sbírání a pokládání předmětů.
- Funguje inventář a vybavení.
- Funguje pochodeň a její dohoření.
- Funguje dialog.
- Funguje souboj.
- Nepřítel reaguje na hráče.
- Zavřené dveře blokují průchod.
- Mapa se odhaluje průzkumem.
- Stav světa lze uložit a obnovit.
- Existuje dokončitelný hlavní quest.
- Obě zakončení jsou dosažitelná.
- Přepnutí výkonového režimu nezmění rychlost simulace.
- Hra nevyžaduje zásah vývojářského debuggeru.
- Hra běží uvnitř skutečně emulovaného hardware.

---

# 35. ZÁVĚREČNÉ VÝVOJOVÉ PRIORITY

1. Plynulý pohyb a kvalitní ovládání.
2. Přesvědčivý pocit přítomnosti v prostoru.
3. Funkční kolize a interakce.
4. Atmosférické osvětlení.
5. Čitelné a pohodlné uživatelské rozhraní.
6. Smysluplný průzkum.
7. Souboje v reálném čase.
8. Interaktivní a persistentní svět.
9. Dobře navržené propojené lokace.
10. Využití specializovaného hardware.
11. Výkon na slabších platformách.
12. Dokončitelný příběh.

Začít etapami DEMO.00 a DEMO.01.

Další obsah stavět nad ověřeným funkčním základem.

Průběžně kontrolovat skutečný obrazový výstup,
hratelnost, výkon a využití jednotlivých částí hardware.

Neomezovat se na úspěšnou kompilaci a automatické testy.

Každá významná grafická nebo herní změna musí být
ověřena také vizuálně a praktickým průchodem.

Cílem je vytvořit malé, obsahově hutné a atmosférické
pozdně středověké RPG, ve kterém má hráč skutečný pocit,
že může sejít z cesty, otevřít dveře, vstoupit do domu,
vzít předmět ze stolu a s hořící pochodní sestoupit
do temného podzemí, aniž by opustil herní svět.